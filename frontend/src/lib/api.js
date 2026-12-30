import { supabase } from './supabase'

export async function api(putanja, opcije = {}) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  let odgovor
  try {
    odgovor = await fetch(`/api${putanja}`, {
      ...opcije,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...opcije.headers,
      },
    })
  } catch {
    throw new Error('Nema veze sa serverom. Provjeri internet i pokušaj ponovno.')
  }

  if (odgovor.status === 401) {
    await supabase.auth.signOut()
    throw new Error('Prijava je istekla. Prijavi se ponovno.')
  }

  const tijelo = await odgovor.json().catch(() => null)
  if (!odgovor.ok) {
    const poruka = typeof tijelo?.detail === 'string' ? tijelo.detail : 'Nešto nije u redu. Pokušaj ponovno.'
    throw new Error(poruka)
  }
  return tijelo
}