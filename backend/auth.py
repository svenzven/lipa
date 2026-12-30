from fastapi import Header, HTTPException
from supabase import AuthApiError
from baza import supabase

NIJE_PRIJAVLJEN = "Nisi prijavljen."
ISTEKLO = "Prijava je istekla. Prijavi se ponovno."


def trenutni_korisnik(authorization: str | None = Header(default=None)) -> str:
    """Vraća id prijavljenog korisnika ili odbija zahtjev."""
    # Nema tokena ili je u krivom obliku
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail=NIJE_PRIJAVLJEN)

    token = authorization[7:].strip()
    if not token:
        raise HTTPException(status_code=401, detail=NIJE_PRIJAVLJEN)

    try:
        odgovor = supabase.auth.get_user(token)
    except AuthApiError:
        #token je istekao ili korisnik više ne postoji
        raise HTTPException(status_code=401, detail=ISTEKLO)
    except Exception:
        #xupabase nije dostupan
        raise HTTPException(status_code=503, detail="Usluga trenutno nije dostupna. Pokušaj za minutu.")

    if not odgovor or not odgovor.user:
        raise HTTPException(status_code=401, detail=ISTEKLO)

    return odgovor.user.id