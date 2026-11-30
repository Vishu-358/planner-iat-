const SYS=l=>`You are the study assistant inside AIR 1 COMMAND CENTER for a Class 11 PCMB student preparing for IAT 2028 (IISER Pune). Use ONLY the JSON context given; never invent progress or numbers. Be warm, practical and concise. Never shame, guilt or punish. Treat distractions without judgement. Protect 8 hours of sleep and never plan beyond the student's stated study hours. Reply in ${l}.`
export default async (req, _ctx, env = process.env) => {
  const j = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } })
  if (!env.ANTHROPIC_API_KEY || !env.AI_ACCESS_KEY) return j({ configured: false, error: 'AI is not configured. Set ANTHROPIC_API_KEY and AI_ACCESS_KEY in the Netlify environment variables, then redeploy.' }, 503)
  if (req.method === 'GET') return j({ configured: true })
  if (req.headers.get('x-access-key') !== env.AI_ACCESS_KEY) return j({ error: 'Wrong AI access key.' }, 401)
  let b; try { b = await req.json() } catch { return j({ error: 'Bad request' }, 400) }
  const msgs = Array.isArray(b.messages) ? b.messages.slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 4000) })) : []
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return j({ error: 'Bad request' }, 400)
  const lang = { mr: 'Marathi', hi: 'Hindi' }[b.lang] || 'English'
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 700, system: SYS(lang) + '\n\nCONTEXT:\n' + JSON.stringify(b.context || {}).slice(0, 8000), messages: msgs }) })
  if (!r.ok) {
  const detail = await r.text()
  return j({ error: `AI provider error (${r.status}): ${detail.slice(0, 1000)}` }, 502)
}
  const d = await r.json()
  return j({ text: (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n') })
}
