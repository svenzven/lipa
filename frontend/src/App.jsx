import { useEffect, useState } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import Prijava from './ekrani/Prijava'

export default function App() {
  const [sesija, setSesija] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesija(data.session))
    const { data } = supabase.auth.onAuthStateChange((_dogadaj, novaSesija) => setSesija(novaSesija))
    return () => data.subscription.unsubscribe()
  }, [])

  if (sesija === undefined) {
    return <p className="p-5 text-[13px] text-text-muted">Učitavam...</p>
  }

  if (!sesija) return <Prijava />

  return (
    <div className="max-w-[390px] mx-auto p-5 flex flex-col gap-3.5">
      <h1 className="font-display text-[26px] font-bold">Bok, {sesija.user.user_metadata.ime}</h1>
      <p className="text-[13px] text-text-muted">{sesija.user.email}</p>
      <button
        onClick={() => supabase.auth.signOut()}
        className="self-start border border-border rounded-[12px] px-4 py-2 text-[14px]"
      >
        Odjava
      </button>
    </div>
  )
}