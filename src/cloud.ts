import {createClient} from '@supabase/supabase-js'
const u=import.meta.env.VITE_SUPABASE_URL as string|undefined,k=import.meta.env.VITE_SUPABASE_ANON_KEY as string|undefined
export const sb=u&&k?createClient(u,k):null
