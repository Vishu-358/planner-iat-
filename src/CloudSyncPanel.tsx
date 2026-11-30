
import React, {useState} from 'react'
import type * as C from './core'
import {sb} from './cloud'
import {useAuth} from './AuthContext'
import {readCloudSnapshot, saveCloudSnapshot} from './cloudSync'

export function CloudSyncPanel({
  st,
  onUseCloud
}: {
  st: C.AppState
  onUseCloud: (state: C.AppState) => boolean
}) {
  const {session, loading, configured} = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState<number | null>(null)
  const [cloudState, setCloudState] = useState<C.AppState | null>(null)
  const [checked, setChecked] = useState(false)

  const userId = session?.user?.id
  const client = sb

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setNote('')
    try {
      await fn()
    } catch (e) {
      setNote(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const checkCloud = () => run(async () => {
    if (!userId) throw new Error('Sign in first')

    const remote = await readCloudSnapshot(userId)
    setChecked(true)

    if (!remote) {
      setRevision(0)
      setCloudState(null)
      setNote('No cloud planner exists yet. You can upload this device after reviewing.')
      return
    }

    setRevision(remote.revision)
    setCloudState(remote.state)
    setNote(`Cloud planner found. Revision ${remote.revision}. Choose which copy to keep.`)
  })

  const uploadLocal = () => run(async () => {
    if (revision === null) throw new Error('Check cloud status first')

    const result = await saveCloudSnapshot(st, revision)

    if (!result.ok) {
      setNote('Conflict detected. Another device may have saved newer data. Check cloud again.')
      setRevision(null)
      setChecked(false)
      return
    }

    setRevision(result.revision)
    setCloudState(st)
    setChecked(true)
    setNote(`Local planner uploaded successfully. Cloud revision ${result.revision}.`)
  })

  const useCloud = () => {
    if (!cloudState) return

    if (onUseCloud(cloudState)) {
      setNote('Cloud planner loaded. A local restore point was created first.')
    } else {
      setNote('Could not create a local backup. Cloud planner was not loaded.')
    }
  }

  if (!configured || !client) {
    return (
      <div className="card">
        Supabase is not configured. Cloud sync is unavailable.
      </div>
    )
  }

  if (loading) {
    return <div className="card">Checking account session…</div>
  }

  if (!session) {
    return (
      <div className="card">
        <h3>Account & Cloud Sync</h3>

        <input
          placeholder="Email"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />

        <input
          placeholder="Password"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />

        <div className="row" style={{justifyContent: 'flex-start', marginTop: 8}}>
          <button
            className="p"
            disabled={busy}
            onClick={() => run(async () => {
              const {error} = await client.auth.signInWithPassword({email, password})
              if (error) throw error
              setNote('Signed in.')
            })}
          >
            Sign in
          </button>

          <button
            disabled={busy}
            onClick={() => run(async () => {
              const {data, error} = await client.auth.signUp({email, password})
              if (error) throw error

              setNote(data.session
                ? 'Account created and signed in.'
                : 'Account created. Check your email if confirmation is required.')
            })}
          >
            Create account
          </button>
        </div>

        <button
          disabled={busy || !email}
          onClick={() => run(async () => {
            const {error} = await client.auth.resetPasswordForEmail(email)
            if (error) throw error
            setNote('Password reset email requested. Check your inbox.')
          })}
        >
          Reset password
        </button>

        {note && <p className="sm">{note}</p>}
        {busy && <p className="sm">Working…</p>}
      </div>
    )
  }

  return (
    <div className="card">
      <h3>Account & Cloud Sync</h3>
      <p className="sm">Signed in: {session.user.email}</p>

      <div className="row" style={{justifyContent: 'flex-start'}}>
        <button
          disabled={busy}
          onClick={() => run(async () => {
            const {error} = await client.auth.signOut()
            if (error) throw error
            setNote('Signed out.')
          })}
        >
          Sign out
        </button>

        <button className="p" disabled={busy} onClick={checkCloud}>
          Check cloud
        </button>
      </div>

      {checked && revision === 0 && (
        <div className="card">
          <p>No cloud planner exists.</p>
          <button className="p" disabled={busy} onClick={uploadLocal}>
            Upload this device's planner
          </button>
        </div>
      )}

      {checked && revision !== null && revision > 0 && (
        <div className="card">
          <p>Cloud revision: {revision}</p>
          <p className="sm">Choose which planner copy to keep.</p>

          <button disabled={busy} onClick={useCloud}>
            Use cloud planner on this device
          </button>

          <button className="p" disabled={busy} onClick={uploadLocal}>
            Keep this device's planner and upload
          </button>
        </div>
      )}

      {note && <p className="sm">{note}</p>}
      {busy && <p className="sm">Working…</p>}
    </div>
  )
}
