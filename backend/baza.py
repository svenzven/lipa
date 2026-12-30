import os
from dotenv import load_dotenv
from supabase import create_client, Client

# za ucitavanje kljuceva iz backend/.env
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY")

#Ako kljucevi nedostaju, server se odmah rusi s jasnom porukom
if not SUPABASE_URL or not SUPABASE_SECRET_KEY:
    raise RuntimeError("Nedostaje SUPABASE_URL ili SUPABASE_SECRET_KEY u backend/.env")

#jedan klijent za cijeli backend
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SECRET_KEY)