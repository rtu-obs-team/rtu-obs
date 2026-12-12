/**
 * RTÜ ÖBS — Öğrenci Bölüm & Sınıf Bazlı Danışman Ataması (İdempotent)
 *
 * - ogrenci.danismanid (REFERENCES akademisyen(sicilno)) sütununu ekler
 * - Matematik ve Yazılım Mühendisliği danışmanlarının unvan, ad, soyad ve
 *   @rota.edu.tr e-postalarını günceller
 * - Tüm 76 öğrenciyi kendi bölüm + sınıf danışmanına bağlar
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

const ADVISOR_PROFILES = [
  { username: "meaydin", unvan: "Prof. Dr.", ad: "Muhittin Evren", soyad: "Aydın", email: "meaydin@rota.edu.tr" },
  { username: "cbektas", unvan: "Prof. Dr.", ad: "Çiğdem", soyad: "Bektaş", email: "cbektas@rota.edu.tr" },
  { username: "tgulsen", unvan: "Prof. Dr.", ad: "Tuba", soyad: "Gülşen", email: "tgulsen@rota.edu.tr" },
  { username: "eyilmaz", unvan: "Prof. Dr.", ad: "Emrah", soyad: "Yılmaz", email: "eyilmaz@rota.edu.tr" },
  { username: "balatas", unvan: "Prof. Dr.", ad: "Bilal", soyad: "Alataş", email: "balatas@rota.edu.tr" },
  { username: "sakyol", unvan: "Doç. Dr.", ad: "Sinem", soyad: "Akyol", email: "sakyol@rota.edu.tr" },
  { username: "irfankilic", unvan: "Dr. Öğr. Üyesi", ad: "İrfan", soyad: "Kılıç", email: "irfankilic@rota.edu.tr" },
  { username: "fatihozyurt", unvan: "Prof. Dr.", ad: "Fatih", soyad: "Özyurt", email: "fatihozyurt@rota.edu.tr" },
];

const ADVISOR_ASSIGNMENTS = [
  // Adli Bilişim Mühendisliği (bolumkodu = 1) -> tüm sınıflar Orhan Yaman
  { bolum: 1, sinif: 1, username: "orhanyaman" },
  { bolum: 1, sinif: 2, username: "orhanyaman" },
  { bolum: 1, sinif: 3, username: "orhanyaman" },
  { bolum: 1, sinif: 4, username: "orhanyaman" },
  // Matematik (bolumkodu = 3)
  { bolum: 3, sinif: 1, username: "meaydin" },
  { bolum: 3, sinif: 2, username: "cbektas" },
  { bolum: 3, sinif: 3, username: "tgulsen" },
  { bolum: 3, sinif: 4, username: "eyilmaz" },
  // Yazılım Mühendisliği (bolumkodu = 2)
  { bolum: 2, sinif: 1, username: "balatas" },
  { bolum: 2, sinif: 2, username: "sakyol" },
  { bolum: 2, sinif: 3, username: "irfankilic" },
  { bolum: 2, sinif: 4, username: "fatihozyurt" },
];

async function main() {
  const pool = new Pool({
    connectionString: loadDatabaseUrl(),
    ssl: { rejectUnauthorized: false },
  });

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(`
      ALTER TABLE ogrenci
      ADD COLUMN IF NOT EXISTS danismanid INT REFERENCES akademisyen(sicilno);
    `);

    // @rtu.edu.tr kurumsal e-postaları @rota.edu.tr olarak normalize et
    await client.query(`
      UPDATE akademisyen
      SET kurumsaleposta = REPLACE(kurumsaleposta, '@rtu.edu.tr', '@rota.edu.tr')
      WHERE kurumsaleposta LIKE '%@rtu.edu.tr';
    `);

    for (const p of ADVISOR_PROFILES) {
      await client.query(
        `UPDATE akademisyen a
         SET unvan = $1,
             ad = $2,
             soyad = $3,
             kurumsaleposta = $4
         FROM kullanici k
         WHERE a.kullaniciid = k.kullaniciid
           AND k.kullaniciadi = $5`,
        [p.unvan, p.ad, p.soyad, p.email, p.username]
      );
    }

    for (const a of ADVISOR_ASSIGNMENTS) {
      const res = await client.query(
        `UPDATE ogrenci o
         SET danismanid = adv.sicilno
         FROM (
           SELECT ak.sicilno
           FROM akademisyen ak
           JOIN kullanici k ON k.kullaniciid = ak.kullaniciid
           WHERE k.kullaniciadi = $1
         ) AS adv
         WHERE o.bolumkodu = $2
           AND o.sinif = $3`,
        [a.username, a.bolum, a.sinif]
      );
      if (res.rowCount === 0) {
        throw new Error(`Öğrenci veya danışman bulunamadı: ${JSON.stringify(a)}`);
      }
    }

    await client.query("COMMIT");

    const nullAdvisors = (
      await pool.query(`SELECT COUNT(*)::INT AS c FROM ogrenci WHERE danismanid IS NULL`)
    ).rows[0].c;

    const summary = (
      await pool.query(`
        SELECT b.bolumadi, o.sinif,
               COUNT(o.ogrencino)::INT AS ogrenci_sayisi,
               ak.unvan || ' ' || ak.ad || ' ' || ak.soyad AS danisman,
               ak.kurumsaleposta,
               k.kullaniciadi
        FROM ogrenci o
        JOIN bolum b ON b.bolumkodu = o.bolumkodu
        LEFT JOIN akademisyen ak ON ak.sicilno = o.danismanid
        LEFT JOIN kullanici k ON k.kullaniciid = ak.kullaniciid
        GROUP BY b.bolumadi, o.sinif, ak.unvan, ak.ad, ak.soyad, ak.kurumsaleposta, k.kullaniciadi
        ORDER BY b.bolumadi, o.sinif
      `)
    ).rows;

    console.log("danismanid NULL öğrenci:", nullAdvisors);
    console.log("Bölüm & Sınıf Danışman Özeti:", JSON.stringify(summary));
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Hata:", err);
  process.exit(1);
});
