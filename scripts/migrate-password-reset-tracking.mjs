/**
 * RTÜ ÖBS — Şifre Sıfırlama Taleplerine Takip Kodu ve Tamamlanma Durumu Ekleme (İdempotent)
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

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(`
      ALTER TABLE sifre_sifirlama_talebi
      ADD COLUMN IF NOT EXISTS takip_kodu VARCHAR(16);
    `);

    await client.query(`
      ALTER TABLE sifre_sifirlama_talebi
      ADD COLUMN IF NOT EXISTS tamamlanma_tarihi TIMESTAMP;
    `);

    // Mevcut CHECK kısıtlarını bulup kaldır, 'Tamamlandi' durumunu içerecek şekilde yeniden tanımla
    const checks = (
      await client.query(`
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'sifre_sifirlama_talebi'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ILIKE '%durum%'
      `)
    ).rows;

    for (const c of checks) {
      await client.query(
        `ALTER TABLE sifre_sifirlama_talebi DROP CONSTRAINT "${c.conname}";`
      );
    }

    await client.query(`
      ALTER TABLE sifre_sifirlama_talebi
      ADD CONSTRAINT chk_sifre_talep_durum
      CHECK (durum IN ('Bekliyor', 'Onaylandi', 'Tamamlandi', 'Reddedildi'));
    `);

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS uq_sifre_talep_takip_kodu
      ON sifre_sifirlama_talebi (takip_kodu)
      WHERE takip_kodu IS NOT NULL;
    `);

    await client.query("COMMIT");

    const cols = (
      await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = 'sifre_sifirlama_talebi'
        ORDER BY ordinal_position
      `)
    ).rows;

    const cons = (
      await pool.query(`
        SELECT conname, pg_get_constraintdef(oid) AS def
        FROM pg_constraint
        WHERE conrelid = 'sifre_sifirlama_talebi'::regclass AND contype = 'c'
      `)
    ).rows;

    console.log("Sütunlar:", JSON.stringify(cols));
    console.log("CHECK Kısıtları:", JSON.stringify(cons));
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration hatası:", err);
  process.exit(1);
});
