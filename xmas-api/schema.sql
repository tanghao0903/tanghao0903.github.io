CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS winners (
  rank       INTEGER PRIMARY KEY,
  code       TEXT UNIQUE NOT NULL,
  ip_hash    TEXT NOT NULL,
  device     TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS attempts (
  ip_hash TEXT PRIMARY KEY,
  last_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS winners_ip_hash ON winners (ip_hash);
CREATE INDEX IF NOT EXISTS winners_device ON winners (device);
