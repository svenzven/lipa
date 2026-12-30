-- ===== KATEGORIJE =====
create domain kategorija_troska as text check (value in (
  'hrana', 'izlasci', 'prijevoz', 'stanovanje', 'rezije', 'pretplate',
  'odjeca', 'zdravlje', 'obrazovanje', 'zabava', 'pokloni', 'ostalo'
));

-- ===== AUTOMATSKI updated_at =====
create or replace function public.postavi_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ===== PROFILI (1:1 s korisnikom iz Supabase Auth) =====
create table profili (
  id uuid primary key references auth.users(id) on delete cascade,
  ime text check (char_length(ime) between 1 and 50),
  status text check (status in ('student', 'student_koji_radi', 'zaposlen', 'ostalo')),
  satnica numeric(6,2) check (satnica > 0),
  procjena_mjesecne_potrosnje numeric(10,2) check (procjena_mjesecne_potrosnje >= 0),
  vremenska_zona text not null default 'Europe/Zagreb',
  plan text not null default 'free' check (plan in ('free', 'premium')),
  onboarding_zavrsen boolean not null default false,
  podsjetnici_ukljuceni boolean not null default true,
  podsjetnik_vrijeme time not null default '20:00',
  uvjeti_prihvaceni_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Profil nastaje sam kad se korisnik registrira
create or replace function public.novi_korisnik()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profili (id, ime, uvjeti_prihvaceni_at)
  values (
    new.id,
    left(nullif(trim(new.raw_user_meta_data->>'ime'), ''), 50),
    case when (new.raw_user_meta_data->>'uvjeti_prihvaceni') = 'true' then now() end
  );
  return new;
end;
$$;

create trigger na_novog_korisnika
  after insert on auth.users
  for each row execute function public.novi_korisnik();

-- ===== PRIHODI =====
create table prihodi (
  id uuid primary key default gen_random_uuid(),
  korisnik_id uuid not null references profili(id) on delete cascade,
  naziv text not null check (char_length(naziv) between 1 and 100),
  vrsta text not null check (vrsta in ('dzeparac', 'stipendija', 'studentski_posao', 'placa', 'ostalo')),
  ponavljajuci boolean not null default true,
  iznos_min numeric(10,2) not null check (iznos_min >= 0),
  iznos_max numeric(10,2) not null,
  dan_u_mjesecu int check (dan_u_mjesecu between 1 and 31),
  datum date,
  aktivan boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (iznos_max >= iznos_min),
  check (ponavljajuci or datum is not null)
);
-- ===== FIKSNI TROŠKOVI =====
create table fiksni_troskovi (
  id uuid primary key default gen_random_uuid(),
  korisnik_id uuid not null references profili(id) on delete cascade,
  naziv text not null check (char_length(naziv) between 1 and 100),
  iznos numeric(10,2) not null check (iznos > 0),
  kategorija kategorija_troska not null,
  dan_u_mjesecu int not null default 1 check (dan_u_mjesecu between 1 and 31),
  vrijedi_od date not null default current_date,
  aktivan boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ===== TROŠKOVI =====
create table troskovi (
  id uuid primary key default gen_random_uuid(),
  korisnik_id uuid not null references profili(id) on delete cascade,
  naziv text not null check (char_length(naziv) between 1 and 100),
  iznos numeric(10,2) not null check (iznos > 0),
  kategorija kategorija_troska not null,
  datum date not null default current_date,
  izvor text not null default 'tekst' check (izvor in ('tekst', 'glas', 'prijedlog', 'fiksni', 'rucno')),
  izvorni_unos text check (char_length(izvorni_unos) <= 500),
  fiksni_trosak_id uuid references fiksni_troskovi(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Isti fiksni trošak samo jednom mjesečno
create unique index troskovi_fiksni_jednom_mjesecno
  on troskovi (fiksni_trosak_id, (date_trunc('month', datum::timestamp)))
  where fiksni_trosak_id is not null;

-- ===== DNEVNI UNOSI (za niz dana) =====
create table dnevni_unosi (
  korisnik_id uuid not null references profili(id) on delete cascade,
  datum date not null,
  bez_troskova boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (korisnik_id, datum)
);

-- ===== CILJEVI =====
create table ciljevi (
  id uuid primary key default gen_random_uuid(),
  korisnik_id uuid not null references profili(id) on delete cascade,
  naziv text not null check (char_length(naziv) between 1 and 100),
  kategorija text not null default 'ostalo'
    check (kategorija in ('putovanje', 'auto', 'stan', 'tehnologija', 'rezerva', 'obrazovanje', 'ostalo')),
  iznos numeric(10,2) not null check (iznos > 0),
  rok date not null,
  mjesecni_iznos numeric(10,2) check (mjesecni_iznos > 0),
  status text not null default 'aktivan' check (status in ('aktivan', 'ostvaren', 'pauziran', 'odustao')),
  prioritet int not null default 1 check (prioritet >= 1),
  ostvaren_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ===== UPLATE ZA CILJ (povijest štednje) =====
create table uplate_cilj (
  id uuid primary key default gen_random_uuid(),
  cilj_id uuid not null references ciljevi(id) on delete cascade,
  korisnik_id uuid not null references profili(id) on delete cascade,
  iznos numeric(10,2) not null check (iznos <> 0),
  datum date not null default current_date,
  napomena text check (char_length(napomena) <= 200),
  created_at timestamptz not null default now()
);

-- ===== LISTA ČEKANJA (kočnica) =====
create table lista_cekanja (
  id uuid primary key default gen_random_uuid(),
  korisnik_id uuid not null references profili(id) on delete cascade,
  naziv text not null check (char_length(naziv) between 1 and 150),
  cijena numeric(10,2) not null check (cijena > 0),
  link text check (char_length(link) <= 1000),
  cilj_id uuid references ciljevi(id) on delete set null,
  cekaj_do timestamptz not null,
  odluka text check (odluka in ('kupljeno', 'ne_kupujem')),
  odluceno_at timestamptz,
  trosak_id uuid references troskovi(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((odluka is null) = (odluceno_at is null))
);

-- ===== CIJENE STANOVA (kalkulator) =====
create table cijene_stanova (
  grad text primary key,
  cijena_m2 numeric(10,2) not null check (cijena_m2 > 0),
  izvor text not null,
  vrijedi_za date not null,
  updated_at timestamptz not null default now()
);

-- ===== KORIŠTENJE AI ASISTENTA (ograničenje poruka) =====
create table ai_koristenje (
  korisnik_id uuid not null references profili(id) on delete cascade,
  datum date not null default current_date,
  broj_poruka int not null default 0 check (broj_poruka >= 0),
  primary key (korisnik_id, datum)
);

-- ===== INDEKSI (brže dohvaćanje po korisniku) =====
create index on prihodi (korisnik_id);
create index on fiksni_troskovi (korisnik_id);
create index on troskovi (korisnik_id, datum desc);
create index on ciljevi (korisnik_id, status);
create index on uplate_cilj (cilj_id);
create index on lista_cekanja (korisnik_id, created_at desc);

-- ===== updated_at okidači =====
create trigger profili_updated before update on profili for each row execute function postavi_updated_at();
create trigger prihodi_updated before update on prihodi for each row execute function postavi_updated_at();
create trigger fiksni_updated before update on fiksni_troskovi for each row execute function postavi_updated_at();
create trigger troskovi_updated before update on troskovi for each row execute function postavi_updated_at();
create trigger ciljevi_updated before update on ciljevi for each row execute function postavi_updated_at();
create trigger cijene_updated before update on cijene_stanova for each row execute function postavi_updated_at();

-- ===== SIGURNOST: RLS na svim tablicama =====
alter table profili enable row level security;
alter table prihodi enable row level security;
alter table fiksni_troskovi enable row level security;
alter table troskovi enable row level security;
alter table dnevni_unosi enable row level security;
alter table ciljevi enable row level security;
alter table uplate_cilj enable row level security;
alter table lista_cekanja enable row level security;
alter table cijene_stanova enable row level security;
alter table ai_koristenje enable row level security;