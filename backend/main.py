from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from baza import supabase
from auth import trenutni_korisnik
import calendar
from datetime import date, datetime
from zoneinfo import ZoneInfo
from postgrest.exceptions import APIError
from modeli import Onboarding

app = FastAPI(title="Lipa API")

#dopusta frontendu (localhost:5173) da šalje zahtjeve backendu
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/zdravo")
def zdravo():
    return {"poruka": "Lipa backend radi"}


@app.get("/api/ja")
def ja(korisnik_id: str = Depends(trenutni_korisnik)):
    """Profil prijavljenog korisnika."""
    odgovor = (
        supabase.table("profili")
        .select("ime, status, plan, onboarding_zavrsen, vremenska_zona")
        .eq("id", korisnik_id)
        .maybe_single()
        .execute()
    )
    if not odgovor or not odgovor.data:
        raise HTTPException(status_code=404, detail="Profil nije pronađen.")
    return odgovor.data

def zadnji_dan_mjeseca(godina: int, mjesec: int) -> date:
    return date(godina, mjesec, calendar.monthrange(godina, mjesec)[1])


@app.post("/api/onboarding")
def onboarding(podaci: Onboarding, korisnik_id: str = Depends(trenutni_korisnik)):
    danas = datetime.now(ZoneInfo(podaci.vremenska_zona)).date()

    cilj = None
    if podaci.cilj:
        rok = zadnji_dan_mjeseca(podaci.cilj.rok_godina, podaci.cilj.rok_mjesec)
        if rok <= danas:
            raise HTTPException(status_code=422, detail="Rok cilja mora biti u budućnosti.")
        if rok.year > danas.year + 40:
            raise HTTPException(status_code=422, detail="Rok cilja može biti najviše 40 godina unaprijed.")
        cilj = {
            "naziv": podaci.cilj.naziv,
            "kategorija": podaci.cilj.kategorija,
            "iznos": str(podaci.cilj.iznos),
            "rok": rok.isoformat(),
        }

    paket = podaci.model_dump(mode="json", exclude={"cilj"})
    paket["cilj"] = cilj
    paket["danas"] = danas.isoformat()

    try:
        supabase.rpc("zavrsi_onboarding", {"p_korisnik_id": korisnik_id, "p": paket}).execute()
    except APIError as greska:
        if "ONBOARDING_VEC_ZAVRSEN" in str(greska):
            raise HTTPException(status_code=409, detail="Uvod je već završen.")
        raise HTTPException(status_code=500, detail="Spremanje nije uspjelo. Pokušaj ponovno.")

    return {"ok": True}