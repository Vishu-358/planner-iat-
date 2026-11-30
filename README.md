# AIR 1 COMMAND CENTER (v0.1 — first working build)
Evolved from the Rank 1 Mission ZIP. NOT the live Scholar's Observatory site; that site is untouched.

## Run / test / build
    npm install
    npm run typecheck && npm test && npm run build
    npm run dev

## Separate Netlify TEST deployment (does not touch production)
1. Push this folder to a NEW GitHub repo (or drag the built `dist/` folder into Netlify "Add new site > Deploy manually").
2. Create a NEW Netlify site (new name, e.g. air1-test). Build command `npm run build`, publish dir `dist` (already in netlify.toml).
3. Never point this at your existing air1final site until you have tested and approved it.

## Your data
- Data is stored in this browser (localStorage). A daily snapshot (last 7) is kept automatically; imports create a restore point.
- If the old `iat28` key exists in the same browser origin it is imported once (original untouched). A new Netlify site is a different origin, so use Export in the old app and Import here.
- Backup: More > Export JSON. Restore: More > Import (validated; rejected if corrupt or if 365 != allocated + unassigned).

## Supabase (optional, NOT yet wired to the app)
Run `supabase/migrations/001_init.sql` in the Supabase SQL editor, then copy `.env.example` to `.env` and fill the two VITE_ variables. Cloud sync, login and the parent view still need to be built on this schema.

## v0.2 additions
XP ledger + reward popups (100 XP CapCut, 560 photo-frame, 1000 milestone), fixed deadline 2027-01-31 with full date-wise plan and risk report, ID-preserving carry-forward, no automatic live lectures, Parent section (needs Supabase, migrations 001 + 002), AI section (needs Netlify env vars ANTHROPIC_API_KEY + AI_ACCESS_KEY; function in netlify/functions/ai.mjs).

## Needs setup / not built yet
Not built: tests/revision/mock screens, analytics charts, health tracker, screenshot reading, Career HQ, random hobby-reward pool, XP spending, FRAMEORA hours in the planner, push while closed. Parent and AI code paths are NOT tested against live services.
(older list:)
Cloud auth + sync, parent dashboard UI, background push (needs a push server), AI assistant and screenshot reading (need server functions + API key), XP/rewards, health tracker, Career HQ, revision/test and screen-time screens (data is preserved).
