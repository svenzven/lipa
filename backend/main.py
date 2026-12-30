from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from baza import supabase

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

#PRIVREMENA provjera veze s bazom
@app.get("/api/provjera-baze")
def provjera_baze():
    tablica = supabase.table("cijene_stanova").select("grad").execute()
    korisnici = supabase.auth.admin.list_users()
    return {
        "baza": "spojena",
        "redaka_u_cijene_stanova": len(tablica.data),
        "broj_korisnika": len(korisnici),
    }