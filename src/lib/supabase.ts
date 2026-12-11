import { createClient } from '@supabase/supabase-js'
import type { Db } from '../engine/gameEngine'
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
/** null = modo local (sem login), usado quando o .env não está configurado. */
export const envStatus = { url: !!url, key: !!key }
export const supabase = url && key ? createClient(url, key) : null
export async function loadCloud(uid: string): Promise<Db | null> {
  const { data, error } = await supabase!.from('saves').select('data').eq('user_id', uid).maybeSingle()
  if (error) throw error
  return (data?.data as Db) ?? null
}
export async function saveCloud(uid: string, d: Db) {
  const { error } = await supabase!.from('saves').upsert({ user_id: uid, data: d, updated_at: new Date().toISOString() })
  if (error) throw error
}
