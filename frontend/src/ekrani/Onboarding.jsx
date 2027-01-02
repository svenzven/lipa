import { useState } from 'react'
import { api } from '../lib/api'
import { supabase } from '../lib/supabase'
import { procitajIznos } from '../lib/iznos'

const STATUSI = [
  ['student', 'Student'],
  ['student_koji_radi', 'Student koji radi'],
  ['zaposlen', 'Zaposlen/a'],
  ['ostalo', 'Nešto drugo'],
]

const VRSTE_PRIHODA = [
  ['dzeparac', 'Džeparac'],
  ['stipendija', 'Stipendija'],
  ['studentski_posao', 'Studentski posao'],
  ['placa', 'Plaća'],
  ['ostalo', 'Ostalo'],
]

const KATEGORIJE_FIKSNIH = [
  ['stanovanje', 'Stanovanje'],
  ['rezije', 'Režije'],
  ['prijevoz', 'Prijevoz'],
  ['pretplate', 'Pretplate'],
  ['hrana', 'Hrana'],
  ['obrazovanje', 'Obrazovanje'],
  ['zdravlje', 'Zdravlje'],
  ['ostalo', 'Ostalo'],
]

const KATEGORIJE_CILJA = [
  ['putovanje', 'Putovanje', 'npr. Putovanje u Maroko'],
  ['tehnologija', 'Tehnologija', 'npr. Novi laptop'],
  ['auto', 'Auto', 'npr. Prvi auto'],
  ['stan', 'Stan', 'npr. Učešće za stan'],
  ['rezerva', 'Rezerva', 'npr. Rezerva za hitne slučajeve'],
  ['obrazovanje', 'Obrazovanje', 'npr. Tečaj njemačkog'],
  ['ostalo', 'Nešto drugo', 'npr. Koncert u Beču'],
]

const MJESECI = [
  'siječanj', 'veljača', 'ožujak', 'travanj', 'svibanj', 'lipanj',
  'srpanj', 'kolovoz', 'rujan', 'listopad', 'studeni', 'prosinac',
]

let brojac = 1
const noviId = () => brojac++

const oznaka = (popis, vrijednost) => popis.find((s) => s[0] === vrijednost)?.[1] ?? vrijednost
const imaSatnicu = (status) => status && status !== 'student'
const zadnjiDanMjeseca = (godina, mjesec) => new Date(godina, mjesec, 0) // mjesec: 1-12
const uEure = (tekst) => procitajIznos(tekst).toFixed(2)

function iznosDo(prihod) {
  return prihod.do.trim() ? procitajIznos(prihod.do) : procitajIznos(prihod.od)
}

function provjeriKorak(korak, s) {
  if (korak === 1) {
    if (!s.status) return 'Odaberi što trenutno radiš.'
    if (imaSatnicu(s.status) && s.satnica.trim()) {
      const n = procitajIznos(s.satnica)
      if (n === null || n <= 0 || n > 1000) return 'Satnica nije ispravna (npr. 6,50).'
    }
  }

  if (korak === 2 && !s.bezPrihoda) {
    if (s.prihodi.length === 0) return 'Dodaj barem jedan prihod ili označi da nemaš redovan prihod.'
    for (const p of s.prihodi) {
      const od = procitajIznos(p.od)
      const doo = iznosDo(p)
      const ime = oznaka(VRSTE_PRIHODA, p.vrsta)
      if (od === null || doo === null) return `Upiši ispravan iznos za "${ime}" (npr. 150 ili 150,50).`
      if (doo <= 0) return `Iznos za "${ime}" mora biti veći od 0.`
      if (doo < od) return `Kod "${ime}" iznos "do" ne smije biti manji od iznosa "od".`
      if (doo > 100000) return `Iznos za "${ime}" je prevelik.`
    }
  }

  if (korak === 3) {
    const procjena = procitajIznos(s.procjena)
    if (procjena === null) return 'Upiši koliko otprilike mjesečno potrošiš (npr. 250).'
    if (procjena > 100000) return 'Procjena potrošnje je prevelika.'
    for (const f of s.fiksni) {
      if (!f.naziv.trim()) return 'Upiši naziv za svaki fiksni trošak.'
      if (f.naziv.trim().length > 100) return 'Naziv fiksnog troška je predug.'
      const n = procitajIznos(f.iznos)
      if (n === null || n <= 0 || n > 100000) return `Iznos za "${f.naziv.trim()}" nije ispravan.`
      const dan = Number(f.dan)
      if (!Number.isInteger(dan) || dan < 1 || dan > 31) return `Dan plaćanja za "${f.naziv.trim()}" mora biti od 1 do 31.`
    }
  }

  if (korak === 4 && !s.ciljKasnije) {
    const c = s.cilj
    if (!c.naziv.trim()) return 'Upiši naziv cilja.'
    if (c.naziv.trim().length > 100) return 'Naziv cilja je predug.'
    const n = procitajIznos(c.iznos)
    if (n === null || n <= 0) return 'Upiši koliko novca trebaš za cilj (npr. 900).'
    if (n > 5000000) return 'Iznos cilja je prevelik.'
    const danas = new Date()
    danas.setHours(0, 0, 0, 0)
    if (zadnjiDanMjeseca(Number(c.godina), Number(c.mjesec)) <= danas) return 'Rok cilja mora biti u budućnosti.'
  }

  return null
}

function pripremi(s) {
  const saljiSatnicu = imaSatnicu(s.status) && s.satnica.trim()
  return {
    status: s.status,
    satnica: saljiSatnicu ? uEure(s.satnica) : null,
    procjena_mjesecne_potrosnje: uEure(s.procjena),
    vremenska_zona: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Zagreb',
    prihodi: s.bezPrihoda
      ? []
      : s.prihodi.map((p) => ({
          naziv: oznaka(VRSTE_PRIHODA, p.vrsta),
          vrsta: p.vrsta,
          iznos_min: procitajIznos(p.od).toFixed(2),
          iznos_max: iznosDo(p).toFixed(2),
        })),
    fiksni_troskovi: s.fiksni.map((f) => ({
      naziv: f.naziv.trim(),
      iznos: uEure(f.iznos),
      kategorija: f.kategorija,
      dan_u_mjesecu: Number(f.dan),
    })),
    cilj: s.ciljKasnije
      ? null
      : {
          naziv: s.cilj.naziv.trim(),
          kategorija: s.cilj.kategorija,
          iznos: uEure(s.cilj.iznos),
          rok_mjesec: Number(s.cilj.mjesec),
          rok_godina: Number(s.cilj.godina),
        },
  }
}

const polje =
  'w-full bg-surface border border-border rounded-[14px] px-4 py-3 text-[15px] text-text placeholder:text-text-muted focus:outline-none focus:border-primary'

function Chip({ odabran, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3.5 py-2 rounded-full text-[14px] border ${
        odabran ? 'bg-primary text-on-primary border-primary' : 'bg-surface text-text border-border'
      }`}
    >
      {children}
    </button>
  )
}

function Oblak({ children }) {
  return (
    <div className="bg-primary-soft text-text rounded-[18px] rounded-tl-[6px] px-4 py-3 text-[15px] self-start max-w-[92%]">
      {children}
    </div>
  )
}

function Ukloni({ onClick }) {
  return (
    <button type="button" onClick={onClick} className="text-[13px] text-text-muted self-end">
      Ukloni
    </button>
  )
}

export default function Onboarding({ ime, onGotovo }) {
  const danas = new Date()
  const zadaniRok = new Date(danas.getFullYear(), danas.getMonth() + 6, 1)
  const godine = Array.from({ length: 31 }, (_, i) => danas.getFullYear() + i)

  const [korak, setKorak] = useState(1)
  const [greska, setGreska] = useState(null)
  const [salje, setSalje] = useState(false)
  const [s, setS] = useState({
    status: '',
    satnica: '',
    prihodi: [{ id: noviId(), vrsta: 'dzeparac', od: '', do: '' }],
    bezPrihoda: false,
    procjena: '',
    fiksni: [],
    cilj: {
      kategorija: 'putovanje',
      naziv: '',
      iznos: '',
      mjesec: zadaniRok.getMonth() + 1,
      godina: zadaniRok.getFullYear(),
    },
    ciljKasnije: false,
  })

  const postavi = (promjene) => setS((st) => ({ ...st, ...promjene }))
  const postaviCilj = (promjene) => setS((st) => ({ ...st, cilj: { ...st.cilj, ...promjene } }))
  const promijeniStavku = (popis, id, promjene) =>
    setS((st) => ({ ...st, [popis]: st[popis].map((x) => (x.id === id ? { ...x, ...promjene } : x)) }))
  const ukloniStavku = (popis, id) => setS((st) => ({ ...st, [popis]: st[popis].filter((x) => x.id !== id) }))

  function natrag() {
    setGreska(null)
    setKorak(korak - 1)
    window.scrollTo(0, 0)
  }

  async function dalje() {
    if (salje) return
    const problem = provjeriKorak(korak, s)
    if (problem) {
      setGreska(problem)
      return
    }
    setGreska(null)

    if (korak < 4) {
      setKorak(korak + 1)
      window.scrollTo(0, 0)
      return
    }

    setSalje(true)
    try {
      await api('/onboarding', { method: 'POST', body: JSON.stringify(pripremi(s)) })
      onGotovo()
    } catch (e) {
      if (e.message === 'Uvod je već završen.') onGotovo()
      else setGreska(e.message)
    } finally {
      setSalje(false)
    }
  }

  return (
    <div className="min-h-screen max-w-[390px] mx-auto px-5 py-6 flex flex-col gap-4">
      {/* Zaglavlje */}
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-text-muted">Korak {korak} od 4</p>
        <button type="button" onClick={() => supabase.auth.signOut()} className="text-[13px] text-text-muted">
          Odjava
        </button>
      </div>
      <div className="h-1.5 bg-track rounded-full overflow-hidden">
        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${korak * 25}%` }} />
      </div>

      {/*STATUS */}
      {korak === 1 && (
        <>
          <Oblak>Bok, {ime}! Da ti mogu pomoći planirati, reci mi što trenutno radiš.</Oblak>
          <div className="flex flex-wrap gap-2">
            {STATUSI.map(([vrijednost, tekst]) => (
              <Chip key={vrijednost} odabran={s.status === vrijednost} onClick={() => postavi({ status: vrijednost })}>
                {tekst}
              </Chip>
            ))}
          </div>
          {imaSatnicu(s.status) && (
            <label className="flex flex-col gap-1.5">
              <span className="text-[14px]">Koliko zarađuješ po satu? (nije obavezno)</span>
              <input
                className={polje}
                inputMode="decimal"
                placeholder="npr. 6,50 €"
                value={s.satnica}
                onChange={(e) => postavi({ satnica: e.target.value })}
              />
              <span className="text-[12px] text-text-muted">
                Tako ćeš vidjeti koliko sati rada košta neka kupnja.
              </span>
            </label>
          )}
        </>
      )}

      {/* PRIHODI */}
      {korak === 2 && (
        <>
          <Oblak>
            Koliko novca dobiješ mjesečno? Ako se iznos mijenja, upiši raspon, npr. od 150 do 300 €.
          </Oblak>

          {!s.bezPrihoda &&
            s.prihodi.map((p) => (
              <div key={p.id} className="bg-surface border border-border rounded-[16px] p-3.5 flex flex-col gap-2.5">
                <select
                  className={polje}
                  value={p.vrsta}
                  onChange={(e) => promijeniStavku('prihodi', p.id, { vrsta: e.target.value })}
                >
                  {VRSTE_PRIHODA.map(([vrijednost, tekst]) => (
                    <option key={vrijednost} value={vrijednost}>
                      {tekst}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    className={polje}
                    inputMode="decimal"
                    placeholder="Od (€)"
                    value={p.od}
                    onChange={(e) => promijeniStavku('prihodi', p.id, { od: e.target.value })}
                  />
                  <input
                    className={polje}
                    inputMode="decimal"
                    placeholder="Do (€)"
                    value={p.do}
                    onChange={(e) => promijeniStavku('prihodi', p.id, { do: e.target.value })}
                  />
                </div>
                <span className="text-[12px] text-text-muted">Ako je iznos uvijek isti, upiši samo "Od".</span>
                {s.prihodi.length > 1 && <Ukloni onClick={() => ukloniStavku('prihodi', p.id)} />}
              </div>
            ))}

          {!s.bezPrihoda && s.prihodi.length < 10 && (
            <button
              type="button"
              onClick={() => postavi({ prihodi: [...s.prihodi, { id: noviId(), vrsta: 'studentski_posao', od: '', do: '' }] })}
              className="text-[14px] text-primary font-semibold self-start"
            >
              + Dodaj još jedan prihod
            </button>
          )}

          <label className="flex items-center gap-2.5 text-[14px]">
            <input
              type="checkbox"
              className="accent-primary w-4 h-4"
              checked={s.bezPrihoda}
              onChange={(e) => postavi({ bezPrihoda: e.target.checked })}
            />
            Nemam redovan prihod
          </label>
        </>
      )}

      {/* POTROŠNJA I FIKSNI TROŠKOVI */}
      {korak === 3 && (
        <>
          <Oblak>
            Koliko otprilike mjesečno potrošiš na hranu, izlaske i sitnice? Bez stanarine, pokaza i pretplata, njih
            upisujemo ispod.
          </Oblak>
          <input
            className={polje}
            inputMode="decimal"
            placeholder="npr. 250 €"
            value={s.procjena}
            onChange={(e) => postavi({ procjena: e.target.value })}
          />

          <p className="text-[14px] mt-2">
            Fiksni troškovi <span className="text-text-muted">(nije obavezno)</span>
          </p>
          <p className="text-[12px] text-text-muted -mt-2">Ono što plaćaš svaki mjesec: stanarina, pokaz, Netflix...</p>

          {s.fiksni.map((f) => (
            <div key={f.id} className="bg-surface border border-border rounded-[16px] p-3.5 flex flex-col gap-2.5">
              <input
                className={polje}
                placeholder="Naziv, npr. Pokaz"
                maxLength={100}
                value={f.naziv}
                onChange={(e) => promijeniStavku('fiksni', f.id, { naziv: e.target.value })}
              />
              <div className="flex gap-2">
                <input
                  className={polje}
                  inputMode="decimal"
                  placeholder="Iznos (€)"
                  value={f.iznos}
                  onChange={(e) => promijeniStavku('fiksni', f.id, { iznos: e.target.value })}
                />
                <input
                  className={`${polje} w-28`}
                  inputMode="numeric"
                  placeholder="Dan"
                  value={f.dan}
                  onChange={(e) => promijeniStavku('fiksni', f.id, { dan: e.target.value })}
                />
              </div>
              <select
                className={polje}
                value={f.kategorija}
                onChange={(e) => promijeniStavku('fiksni', f.id, { kategorija: e.target.value })}
              >
                {KATEGORIJE_FIKSNIH.map(([vrijednost, tekst]) => (
                  <option key={vrijednost} value={vrijednost}>
                    {tekst}
                  </option>
                ))}
              </select>
              <Ukloni onClick={() => ukloniStavku('fiksni', f.id)} />
            </div>
          ))}

          {s.fiksni.length < 30 && (
            <button
              type="button"
              onClick={() =>
                postavi({ fiksni: [...s.fiksni, { id: noviId(), naziv: '', iznos: '', dan: '1', kategorija: 'prijevoz' }] })
              }
              className="text-[14px] text-primary font-semibold self-start"
            >
              + Dodaj fiksni trošak
            </button>
          )}
        </>
      )}

      {/* PRVI CILJ */}
      {korak === 4 && (
        <>
          <Oblak>Za što štediš? Odaberi prvi cilj, a ja ću ti izračunati koliko trebaš odvajati.</Oblak>

          {!s.ciljKasnije && (
            <>
              <div className="flex flex-wrap gap-2">
                {KATEGORIJE_CILJA.map(([vrijednost, tekst]) => (
                  <Chip
                    key={vrijednost}
                    odabran={s.cilj.kategorija === vrijednost}
                    onClick={() => postaviCilj({ kategorija: vrijednost })}
                  >
                    {tekst}
                  </Chip>
                ))}
              </div>
              <input
                className={polje}
                placeholder={KATEGORIJE_CILJA.find((k) => k[0] === s.cilj.kategorija)?.[2]}
                maxLength={100}
                value={s.cilj.naziv}
                onChange={(e) => postaviCilj({ naziv: e.target.value })}
              />
              <input
                className={polje}
                inputMode="decimal"
                placeholder="Koliko trebaš? npr. 900 €"
                value={s.cilj.iznos}
                onChange={(e) => postaviCilj({ iznos: e.target.value })}
              />
              <p className="text-[14px]">Do kada?</p>
              <div className="flex gap-2">
                <select
                  className={polje}
                  value={s.cilj.mjesec}
                  onChange={(e) => postaviCilj({ mjesec: e.target.value })}
                >
                  {MJESECI.map((naziv, i) => (
                    <option key={naziv} value={i + 1}>
                      {naziv}
                    </option>
                  ))}
                </select>
                <select
                  className={`${polje} w-32`}
                  value={s.cilj.godina}
                  onChange={(e) => postaviCilj({ godina: e.target.value })}
                >
                  {godine.map((g) => (
                    <option key={g} value={g}>
                      {g}.
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <label className="flex items-center gap-2.5 text-[14px]">
            <input
              type="checkbox"
              className="accent-primary w-4 h-4"
              checked={s.ciljKasnije}
              onChange={(e) => postavi({ ciljKasnije: e.target.checked })}
            />
            Postavit ću cilj kasnije
          </label>
        </>
      )}

      {greska && (
        <p className="bg-warning-soft text-warning text-[13px] rounded-[12px] px-3.5 py-2.5" role="alert">
          {greska}
        </p>
      )}

      {/* Gumbi */}
      <div className="flex gap-2.5 mt-auto pt-4">
        {korak > 1 && (
          <button
            type="button"
            onClick={natrag}
            disabled={salje}
            className="border border-border rounded-[14px] px-5 py-3.5 text-[15px]"
          >
            Natrag
          </button>
        )}
        <button
          type="button"
          onClick={dalje}
          disabled={salje}
          className="flex-1 bg-primary text-on-primary rounded-[14px] py-3.5 text-[15px] font-semibold active:bg-primary-pressed disabled:opacity-60"
        >
          {salje ? 'Spremam...' : korak < 4 ? 'Nastavi' : 'Završi'}
        </button>
      </div>
    </div>
  )
}