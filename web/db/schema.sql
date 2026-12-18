-- Scheme Navigator schema (reconstructed from the queries in src/app/api and src/lib).
-- Idempotent: safe to run repeatedly. Apply with: pnpm db:setup
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'citizen',
  is_verified BOOLEAN NOT NULL DEFAULT false,
  citizen_uid TEXT UNIQUE,
  household_uid TEXT,
  hashed_password TEXT NOT NULL DEFAULT '',
  auth_provider TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT,
  date_of_birth DATE,
  gender TEXT,
  state TEXT,
  district TEXT,
  annual_income NUMERIC,
  occupation TEXT,
  caste_category TEXT,
  residence_area TEXT,
  marital_status TEXT,
  has_land BOOLEAN,
  is_differently_abled BOOLEAN,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS schemes (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  ministry TEXT,
  state TEXT NOT NULL DEFAULT 'ALL_INDIA',
  category TEXT,
  tags TEXT,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  application_url TEXT,
  official_website TEXT,
  launch_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Data-quality columns (additive, idempotent). status: 'active' = published; 'quarantined' = hidden.
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS quality_score SMALLINT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS quality_flags TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS data_source TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS quality_checked_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS schemes_status_idx ON schemes (status);
-- Provenance + source text (ingestion). unverified_fields lists fields filled by AI/inference (never eligibility or amounts).
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS source_url TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS source_id TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS eligibility_text TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS exclusions_text TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS application_process TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS unverified_fields TEXT;
CREATE INDEX IF NOT EXISTS schemes_state_idx ON schemes (state);
CREATE INDEX IF NOT EXISTS schemes_category_idx ON schemes (category);
CREATE INDEX IF NOT EXISTS schemes_fts_idx ON schemes USING GIN (
  to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(ministry, '')));

-- Structured eligibility derived from the official text (additive; the original eligibility_text is never modified).
-- eligibility_parse_status: structured | partial | needs_manual_check | curated (hand-authored rules)
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS eligibility_parse_status TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS eligibility_parse_reason TEXT;
ALTER TABLE schemes ADD COLUMN IF NOT EXISTS eligibility_parsed_at TIMESTAMPTZ;
-- source: parsed (from a clause of the text) | structured (from a structured column) | NULL (legacy/curated); evidence = the clause
ALTER TABLE eligibility_rules ADD COLUMN IF NOT EXISTS source TEXT;
ALTER TABLE eligibility_rules ADD COLUMN IF NOT EXISTS evidence TEXT;

CREATE TABLE IF NOT EXISTS benefits (
  id SERIAL PRIMARY KEY,
  scheme_id INTEGER NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  amount NUMERIC,
  benefit_type TEXT,
  frequency TEXT
);
CREATE INDEX IF NOT EXISTS benefits_scheme_idx ON benefits (scheme_id);

CREATE TABLE IF NOT EXISTS eligibility_rules (
  id SERIAL PRIMARY KEY,
  scheme_id INTEGER NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  operator TEXT NOT NULL,
  rule_value TEXT,
  description TEXT
);
CREATE INDEX IF NOT EXISTS eligibility_rules_scheme_idx ON eligibility_rules (scheme_id);

CREATE TABLE IF NOT EXISTS required_documents (
  id SERIAL PRIMARY KEY,
  scheme_id INTEGER NOT NULL REFERENCES schemes(id) ON DELETE CASCADE,
  document_name TEXT NOT NULL,
  is_mandatory BOOLEAN NOT NULL DEFAULT true,
  description TEXT
);
CREATE INDEX IF NOT EXISTS required_documents_scheme_idx ON required_documents (scheme_id);

CREATE TABLE IF NOT EXISTS canonical_documents (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE,
  name TEXT NOT NULL,
  category TEXT,
  schemes_count INTEGER NOT NULL DEFAULT 0,
  overview TEXT,
  issuing_authorities TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_documents (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  household_member_id INTEGER,
  citizen_uid TEXT,
  document_type TEXT NOT NULL,
  document_number_masked TEXT,
  file_key TEXT,
  file_name TEXT,
  file_size_bytes BIGINT,
  mime_type TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  verified_at TIMESTAMPTZ,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS user_documents_user_idx ON user_documents (user_id);

CREATE TABLE IF NOT EXISTS user_saved_schemes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheme_slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, scheme_slug)
);

CREATE TABLE IF NOT EXISTS chat_sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  title TEXT,
  language_code TEXT NOT NULL DEFAULT 'en',
  session_uid TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS chat_sessions_user_idx ON chat_sessions (user_id);

CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  sender TEXT NOT NULL,
  content TEXT NOT NULL,
  citations JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS chat_messages_session_idx ON chat_messages (session_id);
