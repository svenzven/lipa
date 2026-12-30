import { useState } from 'react'
import { supabase } from '../lib/supabase'

const PORUKE_GRESAKA = {
  invalid_credentials: 'Pogrešan e-mail ili lozinka.',
  user_already_exists: 'Račun s tim e-mailom već postoji. Prijavi se.',
  email_exists: 'Račun s tim e-mailom već postoji. Prijavi se.',
  weak_password: 'Lozinka je preslaba. Koristi barem 8 znakova, slova i brojke.',
  email_address_invalid: 'E-mail adresa nije ispravna.',
  over_request_rate_limit: 'Previše pokušaja. Pričekaj minutu pa pokušaj ponovno.',
  over_email_send_rate_limit: 'Previše pokušaja. Pričekaj malo pa pokušaj ponovno.',
}

function provjeri({ nacin, ime, email, lozinka, uvjeti }) {
  if (nacin === 'registracija') {
    if (!ime.trim()) return 'Upiši svoje ime.'
    if (ime.trim().length > 50) return 'Ime može imati najviše 50 znakova.'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Upiši ispravnu e-mail adresu.'
  if (nacin === 'registracija') {
    if (lozinka.length < 8) return 'Lozinka mora imati barem 8 znakova.'
    if (!/[A-Za-z]/.test(lozinka) || !/\d/.test(lozinka)) return 'Lozinka mora sadržavati slova i brojke.'
    if (!uvjeti) return 'Za nastavak prihvati uvjete korištenja.'
  } else if (!lozinka) {
    return 'Upiši lozinku.'
  }
  return null
}

export default function Prijava() {
  const [nacin, setNacin] = useState('registracija')
  const [ime, setIme] = useState('')
  const [email, setEmail] = useState('')
  const [lozinka, setLozinka] = useState('')
  const [prikaziLozinku, setPrikaziLozinku] = useState(false)
  const [uvjeti, setUvjeti] = useState(false)
  const [greska, setGreska] = useState(null)
  const [salje, setSalje] = useState(false)

  const registracija = nacin === 'registracija'

  function promijeniNacin() {
    setNacin(registracija ? 'prijava' : 'registracija')
    setGreska(null)
  }

  async function posalji(e) {
    e.preventDefault()
    if (salje) return 

    const cistiEmail = email.trim().toLowerCase()
    const problem = provjeri({ nacin, ime, email: cistiEmail, lozinka, uvjeti })
    if (problem) {
      setGreska(problem)
      return
    }

    setGreska(null)
    setSalje(true)
    try {
      const { error } = registracija
        ? await supabase.auth.signUp({
            email: cistiEmail,
            password: lozinka,
            options: { data: { ime: ime.trim(), uvjeti_prihvaceni: true } },
          })
        : await supabase.auth.signInWithPassword({ email: cistiEmail, password: lozinka })

      if (error) {
        setGreska(PORUKE_GRESAKA[error.code] ?? 'Nešto nije u redu. Provjeri vezu i pokušaj ponovno.')
      }
    } catch {
      setGreska('Nema veze sa serverom. Provjeri internet i pokušaj ponovno.')
    } finally {
      setSalje(false)
    }
  }

  const polje =
    'w-full bg-surface border border-border rounded-[14px] px-4 py-3 text-[15px] text-text placeholder:text-text-muted focus:outline-none focus:border-primary'

  return (
    <div className="min-h-screen max-w-[390px] mx-auto px-5 py-10 flex flex-col">
      <h1 className="font-display text-[34px] font-bold text-primary">Lipa</h1>
      <p className="text-[15px] text-text-muted mt-1 mb-8">
        {registracija ? 'Napravi račun i postavi prvi cilj.' : 'Dobro došao natrag.'}
      </p>

      <form onSubmit={posalji} className="flex flex-col gap-3" noValidate>
        {registracija && (
          <input
            className={polje}
            placeholder="Ime"
            autoComplete="given-name"
            maxLength={50}
            value={ime}
            onChange={(e) => setIme(e.target.value)}
          />
        )}

        <input
          className={polje}
          type="email"
          placeholder="E-mail"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <div className="relative">
          <input
            className={`${polje} pr-20`}
            type={prikaziLozinku ? 'text' : 'password'}
            placeholder="Lozinka"
            autoComplete={registracija ? 'new-password' : 'current-password'}
            value={lozinka}
            onChange={(e) => setLozinka(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setPrikaziLozinku(!prikaziLozinku)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-text-muted"
          >
            {prikaziLozinku ? 'Sakrij' : 'Prikaži'}
          </button>
        </div>

        {registracija && (
          <>
            <p className="text-[12px] text-text-muted -mt-1">Barem 8 znakova, slova i brojke.</p>
            <label className="flex items-start gap-2.5 text-[13px] text-text-muted mt-1">
              <input
                type="checkbox"
                className="mt-0.5 accent-primary w-4 h-4"
                checked={uvjeti}
                onChange={(e) => setUvjeti(e.target.checked)}
              />
              <span>Prihvaćam uvjete korištenja. Lipa daje informacije, a ne financijske savjete.</span>
            </label>
          </>
        )}

        {greska && (
          <p className="bg-warning-soft text-warning text-[13px] rounded-[12px] px-3.5 py-2.5" role="alert">
            {greska}
          </p>
        )}

        <button
          type="submit"
          disabled={salje}
          className="bg-primary text-on-primary rounded-[14px] py-3.5 text-[15px] font-semibold mt-2 active:bg-primary-pressed disabled:opacity-60"
        >
          {salje ? 'Samo trenutak...' : registracija ? 'Napravi račun' : 'Prijavi se'}
        </button>
      </form>

      <button type="button" onClick={promijeniNacin} className="text-[14px] text-text-muted mt-6">
        {registracija ? 'Već imaš račun? ' : 'Nemaš račun? '}
        <span className="text-primary font-semibold">{registracija ? 'Prijavi se' : 'Registriraj se'}</span>
      </button>
    </div>
  )
}