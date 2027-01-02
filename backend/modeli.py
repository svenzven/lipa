#opisano kako podaci moraju izgledati
from decimal import Decimal
from typing import Annotated, Literal
from zoneinfo import available_timezones
from pydantic import BaseModel, Field, StringConstraints, field_validator, model_validator

VREMENSKE_ZONE = available_timezones()

Naziv = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]

KategorijaTroska = Literal[
    "hrana", "izlasci", "prijevoz", "stanovanje", "rezije", "pretplate",
    "odjeca", "zdravlje", "obrazovanje", "zabava", "pokloni", "ostalo",
]

def iznos(najvise: int, moze_nula: bool = False):
    """Iznos u eurima: najvise 2 decimale i razumna gornja granica."""
    if moze_nula:
        return Annotated[Decimal, Field(ge=0, le=najvise, max_digits=10, decimal_places=2)]
    return Annotated[Decimal, Field(gt=0, le=najvise, max_digits=10, decimal_places=2)]

class Prihod(BaseModel):
    naziv: Naziv
    vrsta: Literal["dzeparac", "stipendija", "studentski_posao", "placa", "ostalo"]
    iznos_min: iznos(100_000, moze_nula=True)
    iznos_max: iznos(100_000)
    dan_u_mjesecu: int | None = Field(default=None, ge=1, le=31)

    @model_validator(mode="after")
    def raspon(self):
        if self.iznos_max < self.iznos_min:
            raise ValueError("Najveći iznos ne smije biti manji od najmanjeg.")
        return self

class FiksniTrosak(BaseModel):
    naziv: Naziv
    iznos: iznos(100_000)
    kategorija: KategorijaTroska
    dan_u_mjesecu: int = Field(default=1, ge=1, le=31)
    
class Cilj(BaseModel):
    naziv: Naziv
    kategorija: Literal["putovanje", "auto", "stan", "tehnologija", "rezerva", "obrazovanje", "ostalo"]
    iznos: iznos(5_000_000)
    rok_mjesec: int = Field(ge=1, le=12)
    rok_godina: int = Field(ge=2026, le=2100)

class Onboarding(BaseModel):
    status: Literal["student", "student_koji_radi", "zaposlen", "ostalo"]
    satnica: iznos(1_000) | None = None
    procjena_mjesecne_potrosnje: iznos(100_000, moze_nula=True)
    vremenska_zona: str = "Europe/Zagreb"
    prihodi: list[Prihod] = Field(default_factory=list, max_length=10)
    fiksni_troskovi: list[FiksniTrosak] = Field(default_factory=list, max_length=30)
    cilj: Cilj | None = None

    @field_validator("vremenska_zona")
    @classmethod
    def poznata_zona(cls, vrijednost: str) -> str:
        if vrijednost not in VREMENSKE_ZONE:
            raise ValueError("Nepoznata vremenska zona.")
        return vrijednost
