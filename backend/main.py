from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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