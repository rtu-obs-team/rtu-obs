/**
 * RTÜ ÖBS — Şifre Sıfırlama Talepleri Tablosu Migration (İdempotent)
 */

import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

function loadDatabaseUrl() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local dosyası bulunamadı.");
  }
  const content = fs.readFileSync(envPath, "utf8");
  const line = content
    .split(/\r?\n/)
    .find((l) => l.trim().startsWith("DATABASE_URL="));
  if (!line) {
    throw new Error(".env.local içinde DATABASE_URL tanımlı değil.");
  }
  const raw = line
    .slice(line.indexOf("=") + 1)
    .trim()
    .replace(/^["']|["']$/g, "");
  const url = new URL(raw);
  url.searchParams.delete("sslmode");
  return url.toString();
}

async function main() {
  const pool = new Pool({
    connectionString: loadDatabaseUrl(),
    ssl: { rejectUnauthorized: false },
  });

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sifre_sifirlama_talebi (
        talepid SERIAL PRIMARY KEY,
        kullaniciid INT NOT NULL REFERENCES kullanici(kullaniciid) ON DELETE CASCADE,
        durum VARCHAR(20) NOT NULL DEFAULT 'Bekliyor'
          CHECK (durum IN ('Bekliyor', 'Onaylandi', 'Reddedildi')),
        aciklama TEXT,
        talep_tarihi TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        islem_tarihi TIMESTAMP,
        islem_yapan_id INT REFERENCES kullanici(kullaniciid)
      );
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_sifre_talep_durum
      ON sifre_sifirlama_talebi (durum, talep_tarihi DESC);
    `);

    const cols = (
      await pool.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = 'sifre_sifirlama_talebi'
        ORDER BY ordinal_position
      `)
    ).rows;

    console.log("sifre_sifirlama_talebi tablosu hazır:", JSON.stringify(cols));
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration hatası:", err);
  process.exit(1);
});
