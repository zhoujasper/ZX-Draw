-- D1 schema for shared pages. Apply with:
--   npx wrangler d1 execute zx-draw-shares --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS shares (
  id      TEXT PRIMARY KEY,
  hash    TEXT NOT NULL UNIQUE,     -- sha256 of name + doc: the same page shared twice keeps one link
  name    TEXT NOT NULL,
  doc     TEXT NOT NULL,            -- the page's doc as JSON
  ip      TEXT NOT NULL,            -- salted hash of the address ('owner' for unlimited shares)
  created INTEGER NOT NULL          -- ms since epoch
);
CREATE INDEX IF NOT EXISTS shares_ip ON shares (ip, created);

CREATE TABLE IF NOT EXISTS unlock_fails (
  ip TEXT NOT NULL,
  t  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS unlock_fails_ip ON unlock_fails (ip, t);
