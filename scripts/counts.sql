CREATE TABLE IF NOT EXISTS counts (
 event TEXT PRIMARY KEY CHECK(event IN ('link_ready','share_intent','unwrap','arrival_failed')),
 total INTEGER NOT NULL DEFAULT 0 CHECK(total >= 0)
) WITHOUT ROWID;
INSERT OR IGNORE INTO counts(event) VALUES ('link_ready'),('share_intent'),('unwrap'),('arrival_failed');

-- Coarse 5°×5° (~550 km) anonymous region counts for the public map.
-- No exact cities, origin→destination routes, timestamps, or identifiers.
CREATE TABLE IF NOT EXISTS region_counts (
 bucket TEXT PRIMARY KEY,
 lat REAL NOT NULL CHECK(lat >= -90 AND lat <= 90),
 lon REAL NOT NULL CHECK(lon >= -180 AND lon <= 180),
 total INTEGER NOT NULL DEFAULT 0 CHECK(total >= 0)
) WITHOUT ROWID;
