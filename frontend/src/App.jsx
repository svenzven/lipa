import { useCallback, useEffect, useState } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import { api } from './lib/api'
import Prijava from './ekrani/Prijava'
import Onboarding from './ekrani/Onboarding'

export default function App() {
  const [sesija, setSesija] = useState(undefined)
  const [profil, setProfil] = useState(null)
  const [greska, setGreska] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesija(data.session))
    const { data } = supabase.auth.onAuthStateChange((_dogadaj, novaSesija) => setSesija(novaSesija))
    return () => data.subscription.unsubscribe()
  }, [])

  const ucitajProfil = useCallback(() => {
    setGreska(null)
    return api('/ja').then(setProfil).catch((e) => setGreska(e.message))
  }, [])

  const korisnikId = sesija?.user.id

  useEffect(() => {
    setProfil(null)
    if (korisnikId) ucitajProfil()
  }, [korisnikId, ucitajProfil])

  if (sesija === undefined) {
    return <p className="p-5 text-[13px] text-text-muted">Učitavam...</p>
  }

  if (!sesija) return <Prijava />

  if (greska) {
    return (
      <div className="max-w-[390px] mx-auto p-5 flex flex-col gap-3">
        <p className="bg-warning-soft text-warning text-[13px] rounded-[12px] px-3.5 py-2.5" role="alert">
          {greska}
        </p>
        <button onClick={ucitajProfil} className="self-start border border-border rounded-[12px] px-4 py-2 text-[14px]">
          Pokušaj ponovno
        </button>
      </div>
    )
  }

  if (!profil) return <p className="p-5 text-[13px] text-text-muted">Učitavam profil...</p>

  if (!profil.onboarding_zavrsen) return <Onboarding ime={profil.ime} onGotovo={ucitajProfil} />

  return (
    <div className="max-w-[390px] mx-auto p-5 flex flex-col gap-3.5">
      <h1 className="font-display text-[26px] font-bold">Bok, {profil.ime}</h1>
      <p className="text-[13px] text-text-muted">Uvod je završen. Početni ekran dolazi uskoro.</p>
      <button
        onClick={() => supabase.auth.signOut()}
        className="self-start border border-border rounded-[12px] px-4 py-2 text-[14px]"
      >
        Odjava
      </button>
    </div>
  )
}