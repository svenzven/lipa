from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from baza import supabase
from auth import trenutni_korisnik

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