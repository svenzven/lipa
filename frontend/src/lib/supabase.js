import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const kljuc = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !kljuc) {
  throw new Error('Nedostaje VITE_SUPABASE_URL ili VITE_SUPABASE_PUBLISHABLE_KEY u frontend/.env')
}

export const supabase = createClient(url, kljuc)