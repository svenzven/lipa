import { useEffect, useState } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import { api } from './lib/api'
import Prijava from './ekrani/Prijava'

export default function App() {
  // undefined = jos provjerava, null = nije prijavljen
  const [sesija, setSesija] = useState(undefined)
  const [profil, setProfil] = useState(null)
  const [greska, setGreska] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesija(data.session))
    const { data } = supabase.auth.onAuthStateChange((_dogadaj, novaSesija) => setSesija(novaSesija))
    return () => data.subscription.unsubscribe()
  }, [])

  const korisnikId = sesija?.user.id

  useEffect(() => {
    setProfil(null)
    setGreska(null)
    if (!korisnikId) return
    api('/ja').then(setProfil).catch((e) => setGreska(e.message))
  }, [korisnikId])

  if (sesija === undefined) {
    return <p className="p-5 text-[13px] text-text-muted">Učitavam...</p>
  }

  if (!sesija) return <Prijava />

  return (
    <div className="max-w-[390px] mx-auto p-5 flex flex-col gap-3.5">
      {greska && (
        <p className="bg-warning-soft text-warning text-[13px] rounded-[12px] px-3.5 py-2.5" role="alert">
          {greska}
        </p>
      )}
      {!profil && !greska && <p className="text-[13px] text-text-muted">Učitavam profil...</p>}
      {profil && (
        <>
          <h1 className="font-display text-[26px] font-bold">Bok, {profil.ime}</h1>
          <p className="text-[13px] text-text-muted">Plan: {profil.plan}</p>
        </>
      )}
      <button
        onClick={() => supabase.auth.signOut()}
        className="self-start border border-border rounded-[12px] px-4 py-2 text-[14px]"
      >
        Odjava
      </button>
    </div>
  )
}