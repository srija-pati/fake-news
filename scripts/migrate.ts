import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const dbPath = process.env.DATABASE_URL ?? "./data/app.db";
const resolved = path.resolve(process.cwd(), dbPath);
fs.mkdirSync(path.dirname(resolved), { recursive: true });

const db = new Database(resolved);
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  preferred_language TEXT DEFAULT 'en',
  account_status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS analyses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  input_type TEXT NOT NULL,
  headline TEXT,
  original_text TEXT,
  extracted_text TEXT,
  source_url TEXT,
  source_name TEXT,
  author TEXT,
  language TEXT DEFAULT 'en',
  verdict TEXT,
  predicted_label TEXT NOT NULL,
  confidence_score REAL NOT NULL DEFAULT 0,
  confidence_level TEXT NOT NULL DEFAULT 'low',
  misinformation_risk_score REAL DEFAULT 0,
  summary TEXT,
  authenticity_score REAL DEFAULT 0,
  evidence_score REAL DEFAULT 0,
  source_credibility_score REAL DEFAULT 0,
  clickbait_score REAL DEFAULT 0,
  manipulation_score REAL DEFAULT 0,
  sentiment TEXT,
  bias_indicators TEXT DEFAULT '[]',
  claims TEXT DEFAULT '[]',
  keywords TEXT DEFAULT '[]',
  entities TEXT DEFAULT '[]',
  extracted_claims TEXT DEFAULT '[]',
  search_queries TEXT DEFAULT '[]',
  sources TEXT DEFAULT '[]',
  claim_results TEXT DEFAULT '[]',
  red_flags TEXT DEFAULT '[]',
  missing_information TEXT DEFAULT '[]',
  recommendation TEXT,
  error_code TEXT,
  explanation TEXT,
  limitations TEXT,
  model_name TEXT,
  model_version TEXT,
  processing_ms INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS evidence_items (
  id TEXT PRIMARY KEY,
  analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
  title TEXT,
  source_name TEXT,
  source_url TEXT,
  publication_date TEXT,
  evidence_type TEXT,
  stance TEXT,
  relevance_score REAL DEFAULT 0,
  credibility_score REAL DEFAULT 0,
  summary TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  analysis_id TEXT REFERENCES analyses(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'general',
  rating INTEGER,
  subject TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  admin_response TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  metadata TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS datasets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  default_label TEXT,
  source TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dataset_samples (
  id TEXT PRIMARY KEY,
  dataset_id TEXT NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
  headline TEXT,
  content TEXT NOT NULL,
  label TEXT NOT NULL,
  source_url TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_roles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, role)
);

CREATE INDEX IF NOT EXISTS analyses_user_created_idx ON analyses(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS evidence_analysis_idx ON evidence_items(analysis_id);
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_user_id_idx ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS dataset_samples_dataset_id_idx ON dataset_samples(dataset_id);
`);

function addColumnIfMissing(table: string, column: string, definition: string) {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!rows.some((row) => row.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

addColumnIfMissing("analyses", "verdict", "TEXT");
addColumnIfMissing("analyses", "misinformation_risk_score", "REAL DEFAULT 0");
addColumnIfMissing("analyses", "summary", "TEXT");
addColumnIfMissing("analyses", "extracted_claims", "TEXT DEFAULT '[]'");
addColumnIfMissing("analyses", "search_queries", "TEXT DEFAULT '[]'");
addColumnIfMissing("analyses", "sources", "TEXT DEFAULT '[]'");
addColumnIfMissing("analyses", "claim_results", "TEXT DEFAULT '[]'");
addColumnIfMissing("analyses", "red_flags", "TEXT DEFAULT '[]'");
addColumnIfMissing("analyses", "missing_information", "TEXT DEFAULT '[]'");
addColumnIfMissing("analyses", "recommendation", "TEXT");
addColumnIfMissing("analyses", "error_code", "TEXT");
addColumnIfMissing("evidence_items", "evidence_type", "TEXT");

console.log(`SQLite database migrated at ${resolved}`);
