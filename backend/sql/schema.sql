-- QuickCount Paskib V2 - PostgreSQL Schema
-- Generated from backend/src/types/index.ts & backend/src/lib/store.ts

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
  avatar_url TEXT,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS regions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('NATIONAL', 'PROVINCE', 'REGENCY_CITY')),
  code TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS competitions (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  scope TEXT NOT NULL CHECK (scope IN ('NATIONAL', 'PROVINCE', 'REGENCY_CITY')),
  region TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'OPEN', 'CLOSED', 'FINAL')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  total_votes INTEGER NOT NULL DEFAULT 0 CHECK (total_votes >= 0),
  total_teams INTEGER NOT NULL DEFAULT 0 CHECK (total_teams >= 0),
  demo_state TEXT NOT NULL DEFAULT 'DEMO' CHECK (demo_state IN ('DEMO', 'LIVE')),
  CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY,
  competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  contingent_number TEXT NOT NULL,
  name TEXT NOT NULL,
  school TEXT NOT NULL,
  region TEXT NOT NULL,
  province TEXT NOT NULL,
  rank INTEGER NOT NULL DEFAULT 0 CHECK (rank >= 0),
  verified_votes INTEGER NOT NULL DEFAULT 0 CHECK (verified_votes >= 0),
  image_url TEXT,
  tagline TEXT NOT NULL DEFAULT '',
  leader_name TEXT NOT NULL,
  coach_name TEXT NOT NULL,
  demo_state TEXT NOT NULL DEFAULT 'DEMO' CHECK (demo_state IN ('DEMO', 'LIVE')),
  UNIQUE (competition_id, contingent_number)
);

CREATE TABLE IF NOT EXISTS wallets (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance_rupiah BIGINT NOT NULL DEFAULT 0 CHECK (balance_rupiah >= 0),
  estimated_votes BIGINT GENERATED ALWAYS AS (balance_rupiah / 1000) STORED,
  demo_state TEXT NOT NULL DEFAULT 'DEMO' CHECK (demo_state IN ('DEMO', 'LIVE')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_options (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('QRIS', 'VIRTUAL_ACCOUNT', 'E_WALLET')),
  fee_rupiah INTEGER NOT NULL DEFAULT 0 CHECK (fee_rupiah >= 0),
  description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  kind TEXT NOT NULL CHECK (kind IN ('TOP_UP', 'VOTE')),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  amount_rupiah BIGINT NOT NULL CHECK (amount_rupiah > 0),
  fee_rupiah INTEGER NOT NULL DEFAULT 0 CHECK (fee_rupiah >= 0),
  total_paid_rupiah BIGINT NOT NULL CHECK (total_paid_rupiah > 0),
  votes_count INTEGER CHECK (votes_count IS NULL OR votes_count > 0),
  team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  team_name TEXT,
  payment_method TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED')),
  reference_number TEXT NOT NULL UNIQUE,
  demo_state TEXT NOT NULL DEFAULT 'DEMO' CHECK (demo_state IN ('DEMO', 'LIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vote_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  competition_id TEXT NOT NULL REFERENCES competitions(id) ON DELETE RESTRICT,
  team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE RESTRICT,
  team_name TEXT NOT NULL,
  contingent_number TEXT NOT NULL,
  votes_count INTEGER NOT NULL CHECK (votes_count > 0),
  cost_rupiah BIGINT NOT NULL CHECK (cost_rupiah = votes_count * 1000),
  status TEXT NOT NULL DEFAULT 'VERIFIED_DEMO' CHECK (status IN ('VERIFIED_DEMO', 'VERIFIED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('USER', 'ADMIN')),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_competitions_scope_status ON competitions (scope, status);
CREATE INDEX IF NOT EXISTS idx_teams_comp_votes ON teams (competition_id, verified_votes DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user_created ON transactions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vote_records_user_created ON vote_records (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vote_records_comp_team ON vote_records (competition_id, team_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs (created_at DESC);
