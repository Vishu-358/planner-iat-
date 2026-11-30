
import * as C from './core'
import {sb} from './cloud'

export type CloudSnapshot = {
  state: C.AppState
  revision: number
  updatedAt: string
}

export async function readCloudSnapshot(
  userId: string
): Promise<CloudSnapshot | null> {
  if (!sb) throw new Error('Supabase is not configured')

  const {data, error} = await sb
    .from('app_state')
    .select('state, revision, updated_at')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  const revision = Number(data.revision)
  if (!Number.isSafeInteger(revision) || revision < 1) {
    throw new Error('Invalid cloud revision')
  }

  return {
    state: C.validateState(data.state),
    revision,
    updatedAt: data.updated_at
  }
}

export async function saveCloudSnapshot(
  state: C.AppState,
  expectedRevision: number
): Promise<{ok: true; revision: number; updatedAt: string} | {ok: false}> {
  if (!sb) throw new Error('Supabase is not configured')

  const {data, error} = await sb.rpc('save_app_state', {
    p_state: state,
    p_expected_revision: expectedRevision
  })

  if (error) throw error

  const result = Array.isArray(data) ? data[0] : null
  if (!result) return {ok: false}

  return {
    ok: true,
    revision: Number(result.revision),
    updatedAt: result.updated_at
  }
}
