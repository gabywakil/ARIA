import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { SUPABASE } from '../data/backend'

/** Cliente de Supabase, o null si todavía no está configurado (modo demostración) */
export const db: SupabaseClient | null = SUPABASE.url && SUPABASE.anonKey ? createClient(SUPABASE.url, SUPABASE.anonKey) : null

/** Sube una foto de producto y devuelve su enlace público */
export async function uploadPhoto(file: Blob, name: string): Promise<string> {
  if (!db) throw new Error('sin backend')
  const path = `${Date.now()}-${name.normalize('NFD').replace(/[^\w.-]+/g, '-').toLowerCase()}`
  const { error } = await db.storage.from('productos').upload(path, file, { contentType: file.type || 'image/webp', upsert: false })
  if (error) throw error
  return db.storage.from('productos').getPublicUrl(path).data.publicUrl
}
