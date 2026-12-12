/**
 * RTÜ ÖBS — Ders Sonuçlandırma Trigger/View Güncellemesi &
 * Tüm 18 Akademisyen İçin Tam 4 Dolu / 1 Boş Günlük Haftalık Program (İdempotent)
 *
 * Korunanlar:
 * - Mevcut 2. sınıf öğrenci kayıtları (ders_kayit), notlar ve AGNO değerleri
 * - Mevcut 2. sınıf derslerinin (ABM2101, ABM2103, ABM2105, ABM2107, AİT209, MAT2171, SSD2950)
 *   20 adet ders_programi oturumu (Şube 2 dahil) olduğu gibi korunur.
 */

import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

const SECOND_YEAR_CODES = [
  "ABM2101",
  "ABM2103",
  "ABM2105",
  "ABM2107",
  "AİT209",
  "MAT2171",
  "SSD2950",
];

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

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

function physicalRoomKey(derslikKodu) {
  const base = derslikKodu.split("(")[0].trim();
  if (base === "Uzaktan Eğitim") return null;
  return base;
}

// 1., 3. ve 4. sınıf derslerinin 18 akademisyene dağılımı
// Hedef: Mevcut 2. sınıf oturumlarıyla birlikte HER akademisyenin
// Pazartesi–Cuma arasında TAM 4 dolu günü ve TAM 1 boş günü olması.
const NON_SECOND_YEAR_SESSIONS = [
  // ================= PAZARTESİ =================
  // Mevcut 2. sınıf: 10:15-12:00 (1007@B102, 1005@B108), 13:15-16:00 (1007@B102, 1006@B108)
  { dersKodu: "ABM1103", sicilNo: 1001, gun: "Pazartesi", bas: "08:30", bit: "10:15", derslik: "B101 (Şb.1)" },
  { dersKodu: "ABM3101", sicilNo: 1004, gun: "Pazartesi", bas: "08:30", bit: "10:15", derslik: "B104 (Şb.1)" },
  { dersKodu: "ABM4113", sicilNo: 1002, gun: "Pazartesi", bas: "08:30", bit: "10:15", derslik: "B105 (Seçmeli)" },
  { dersKodu: "MAT1161", sicilNo: 1017, gun: "Pazartesi", bas: "08:30", bit: "10:15", derslik: "B103 (Şb.1)" },
  { dersKodu: "ABM1101", sicilNo: 1016, gun: "Pazartesi", bas: "08:30", bit: "10:15", derslik: "Yazılım Lab (Şb.1)" },

  { dersKodu: "ABM3103", sicilNo: 1008, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "B106 (Şb.1)" },
  { dersKodu: "ABM3107", sicilNo: 1009, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "B107 (Şb.1)" },
  { dersKodu: "ABM4101", sicilNo: 1003, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "B104 (Şb.1)" },
  { dersKodu: "ABM1103", sicilNo: 1010, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "Adli Lab (Şb.1)" },
  { dersKodu: "ABM3107", sicilNo: 1011, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "Siber Lab (Şb.1)" },

  { dersKodu: "TRD109",  sicilNo: 1018, gun: "Pazartesi", bas: "15:15", bit: "17:00", derslik: "Uzaktan Eğitim (UE)" },

  // ================= SALI =================
  // Mevcut 2. sınıf: 09:15-12:00 (1006@B108), 10:15-12:00 (1005@B102), 13:15-15:00 (1012@Delil Lab, 1013@Siber Lab), 15:15-17:00 (1012@Delil Lab, 1013@Siber Lab)
  { dersKodu: "MAT1161", sicilNo: 1017, gun: "Salı", bas: "08:30", bit: "10:15", derslik: "B101 (Şb.2)" },
  { dersKodu: "ABM4111", sicilNo: 1008, gun: "Salı", bas: "08:30", bit: "10:15", derslik: "B104 (Ortak)" },
  { dersKodu: "ABM4117", sicilNo: 1009, gun: "Salı", bas: "08:30", bit: "10:15", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM3101", sicilNo: 1004, gun: "Salı", bas: "08:30", bit: "10:15", derslik: "B106 (Şb.2)" },

  { dersKodu: "ABM1103", sicilNo: 1001, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "B101 (Şb.2)" },
  { dersKodu: "ABM3111", sicilNo: 1002, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM3115", sicilNo: 1007, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "B106 (Seçmeli)" },
  { dersKodu: "ABM4119", sicilNo: 1009, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "B107 (Seçmeli)" },
  { dersKodu: "ABM1105", sicilNo: 1018, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "B104 (Ortak)" },
  { dersKodu: "ABM3101", sicilNo: 1015, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "Adli Lab (Şb.1)" },

  { dersKodu: "ABM1103", sicilNo: 1010, gun: "Salı", bas: "13:15", bit: "15:00", derslik: "Adli Lab (Şb.2)" },
  { dersKodu: "ABM3107", sicilNo: 1011, gun: "Salı", bas: "13:15", bit: "15:00", derslik: "Yazılım Lab (Şb.2)" },
  { dersKodu: "ABM3103", sicilNo: 1015, gun: "Salı", bas: "13:15", bit: "15:00", derslik: "B101 Lab (Şb.1)" },

  { dersKodu: "ABM3111", sicilNo: 1010, gun: "Salı", bas: "15:15", bit: "17:00", derslik: "Yazılım Lab (Seçmeli)" },
  { dersKodu: "ABM4117", sicilNo: 1011, gun: "Salı", bas: "15:15", bit: "17:00", derslik: "Adli Lab (Seçmeli)" },
  { dersKodu: "ABM3115", sicilNo: 1014, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "Siber Lab (Seçmeli)" },
  { dersKodu: "ABM1101", sicilNo: 1016, gun: "Salı", bas: "15:15", bit: "17:00", derslik: "B103 Lab (Şb.2)" },

  // ================= ÇARŞAMBA =================
  // Mevcut 2. sınıf: 10:15-12:00 (1017@B102), 15:15-17:00 (1018@B109)
  { dersKodu: "ABM3105", sicilNo: 1004, gun: "Çarşamba", bas: "08:30", bit: "10:15", derslik: "B106 (Şb.1)" },
  { dersKodu: "ABM3103", sicilNo: 1008, gun: "Çarşamba", bas: "08:30", bit: "10:15", derslik: "B107 (Şb.2)" },
  { dersKodu: "ABM3107", sicilNo: 1009, gun: "Çarşamba", bas: "08:30", bit: "10:15", derslik: "B104 (Şb.2)" },
  { dersKodu: "ABM4123", sicilNo: 1003, gun: "Çarşamba", bas: "08:30", bit: "10:15", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM3105", sicilNo: 1015, gun: "Çarşamba", bas: "08:30", bit: "10:15", derslik: "Delil Lab (Şb.1)" },

  { dersKodu: "ABM1101", sicilNo: 1006, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "B101 (Şb.1)" },
  { dersKodu: "ABM3109", sicilNo: 1005, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "B104 (Seçmeli)" },
  { dersKodu: "ABM3123", sicilNo: 1007, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM3105", sicilNo: 1015, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "Delil Lab (Şb.2)" },
  { dersKodu: "ABM4119", sicilNo: 1011, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "Adli Lab (Seçmeli)" },
  { dersKodu: "ABM3109", sicilNo: 1013, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "Siber Lab (Seçmeli)" },

  { dersKodu: "ABM4109", sicilNo: 1001, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "B104 (Ortak)" },
  { dersKodu: "ABM4109", sicilNo: 1002, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "B105 (Ortak)" },
  { dersKodu: "ABM4111", sicilNo: 1012, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "Delil Lab (Şb.1)" },
  { dersKodu: "ABM3119", sicilNo: 1010, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "Yazılım Lab (Seçmeli)" },
  { dersKodu: "ABM3125", sicilNo: 1014, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "Siber Lab (Seçmeli)" },
  { dersKodu: "ABM1101", sicilNo: 1016, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "Adli Lab (Ek)" },

  // ================= PERŞEMBE =================
  // Mevcut 2. sınıf: 08:15-10:00 (1017@B102), 13:15-15:00 (1014@Delil Lab, 1018@UE), 15:15-17:00 (1014@Delil Lab)
  { dersKodu: "ABM3105", sicilNo: 1004, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "B106 (Şb.2)" },
  { dersKodu: "ABM4147", sicilNo: 1004, gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "B107 (Seçmeli)" },
  { dersKodu: "ABM1101", sicilNo: 1006, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "B101 (Şb.2)" },
  { dersKodu: "ABM3125", sicilNo: 1007, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM4121", sicilNo: 1009, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "B107 (Seçmeli)" },
  { dersKodu: "ABM4145", sicilNo: 1010, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "Adli Lab (Seçmeli)" },
  { dersKodu: "ABM4121", sicilNo: 1011, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "Siber Lab (Seçmeli)" },
  { dersKodu: "ABM4127", sicilNo: 1013, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "Yazılım Lab (Seçmeli)" },
  { dersKodu: "ABM4113", sicilNo: 1015, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "Delil Lab (Seçmeli)" },

  { dersKodu: "ABM4145", sicilNo: 1001, gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM4127", sicilNo: 1002, gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "B106 (Seçmeli)" },
  { dersKodu: "ABM4101", sicilNo: 1003, gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "B104 (Şb.2)" },
  { dersKodu: "ABM4125", sicilNo: 1005, gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "B103 (Seçmeli)" },
  { dersKodu: "ABM3119", sicilNo: 1008, gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "B108 (Seçmeli)" },
  { dersKodu: "ABM4123", sicilNo: 1012, gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "Siber Lab (Seçmeli)" },
  { dersKodu: "ABM4147", sicilNo: 1015, gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "Adli Lab (Seçmeli)" },

  { dersKodu: "YDİ107",  sicilNo: 1018, gun: "Perşembe", bas: "15:15", bit: "17:00", derslik: "Uzaktan Eğitim (UE)" },

  // ================= CUMA =================
  // Mevcut 2. sınıf: 10:00-12:00 (1003@B108, 1016@Delil Lab), 13:15-15:00 (1003@B108, 1016@Delil Lab)
  // Bu güne yalnız Pazartesi günü boş olan hocalar (1012, 1013, 1014, 1015) eklenir -> 4 günleri Sal-Çar-Per-Cum olur!
  { dersKodu: "ABM4111", sicilNo: 1012, gun: "Cuma", bas: "10:00", bit: "12:00", derslik: "Adli Lab (Şb.2)" },
  { dersKodu: "ABM4125", sicilNo: 1013, gun: "Cuma", bas: "10:00", bit: "12:00", derslik: "Yazılım Lab (Seçmeli)" },
  { dersKodu: "ABM3123", sicilNo: 1014, gun: "Cuma", bas: "10:00", bit: "12:00", derslik: "Siber Lab (Seçmeli)" },
  { dersKodu: "ABM3101", sicilNo: 1015, gun: "Cuma", bas: "10:00", bit: "12:00", derslik: "B101 Lab (Şb.2)" },

  { dersKodu: "ABM3103", sicilNo: 1015, gun: "Cuma", bas: "13:15", bit: "15:00", derslik: "Adli Lab (Şb.2)" },
];

async function main() {
  const connectionString = loadDatabaseUrl();
  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 3,
  });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // -------------------------------------------------------------------
    // PART A: DERS SONUÇLANDIRMA SÜTUNLARI, TRIGGER'LAR VE VIEW GÜNCELLEMESİ
    // -------------------------------------------------------------------
    await client.query(`
      ALTER TABLE sinav_sonuc
        ADD COLUMN IF NOT EXISTS sonuclandirildi BOOLEAN NOT NULL DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS sonuclandirmatarihi TIMESTAMP NULL;
    `);

    // Mevcut notlandırılmış 2. sınıf derslerini koru (trigger değişmeden önce)
    await client.query(`
      UPDATE sinav_sonuc
      SET sonuclandirildi = TRUE,
          sonuclandirmatarihi = COALESCE(sonuclandirmatarihi, CURRENT_TIMESTAMP)
      WHERE harfnotu IS NOT NULL
        AND sonuclandirildi = FALSE;
    `);

    // Trigger 1: Sonuçlandırılmadan harfNotu & durum NULL kalır; sonuçlandırılınca hesaplanır.
    await client.query(`
      CREATE OR REPLACE FUNCTION fn_otomatik_not_hesapla()
      RETURNS TRIGGER AS $$
      DECLARE
          v_eff NUMERIC(5,2);
          v_ort NUMERIC(5,2);
      BEGIN
          v_eff := COALESCE(NEW.butNotu, NEW.finalNotu);

          IF NEW.vizeNotu IS NULL AND v_eff IS NULL THEN
              NEW.ortalama := NULL;
          ELSE
              v_ort := ROUND((COALESCE(NEW.vizeNotu, 0) * 0.40) + (COALESCE(v_eff, 0) * 0.60), 2);
              NEW.ortalama := v_ort;
          END IF;

          IF COALESCE(NEW.sonuclandirildi, FALSE) = FALSE THEN
              NEW.harfNotu := NULL;
              NEW.durum := NULL;
              NEW.sonuclandirmatarihi := NULL;
              RETURN NEW;
          END IF;

          NEW.sonuclandirmatarihi := COALESCE(NEW.sonuclandirmatarihi, CURRENT_TIMESTAMP);

          IF v_eff IS NULL THEN
              NEW.harfNotu := NULL;
              NEW.durum := NULL;
          ELSIF v_eff < 40 THEN
              NEW.harfNotu := 'FF';
              NEW.durum := 'Kaldı';
          ELSIF NEW.ortalama >= 80 THEN
              NEW.harfNotu := 'AA'; NEW.durum := 'Geçti';
          ELSIF NEW.ortalama >= 74 THEN
              NEW.harfNotu := 'BA'; NEW.durum := 'Geçti';
          ELSIF NEW.ortalama >= 66 THEN
              NEW.harfNotu := 'BB'; NEW.durum := 'Geçti';
          ELSIF NEW.ortalama >= 60 THEN
              NEW.harfNotu := 'CB'; NEW.durum := 'Geçti';
          ELSIF NEW.ortalama >= 54 THEN
              NEW.harfNotu := 'CC'; NEW.durum := 'Geçti';
          ELSIF NEW.ortalama >= 48 THEN
              NEW.harfNotu := 'DC'; NEW.durum := 'Geçti';
          ELSIF NEW.ortalama >= 44 THEN
              NEW.harfNotu := 'DD'; NEW.durum := 'Geçti';
          ELSE
              NEW.harfNotu := 'FF'; NEW.durum := 'Kaldı';
          END IF;

          RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Trigger 2: AGNO hesabına yalnızca sonuclandirildi = TRUE olan dersler dahil edilir.
    await client.query(`
      CREATE OR REPLACE FUNCTION fn_otomatik_agno_guncelle()
      RETURNS TRIGGER AS $$
      DECLARE
          v_ogrenci_no INT;
          v_yeni_agno NUMERIC(3,2);
      BEGIN
          SELECT dk.ogrenciNo INTO v_ogrenci_no
          FROM ders_kayit dk
          WHERE dk.kayitID = COALESCE(NEW.kayitID, OLD.kayitID);

          IF v_ogrenci_no IS NOT NULL THEN
              SELECT COALESCE(ROUND(
                  SUM(d.akts * CASE s.harfNotu
                      WHEN 'AA' THEN 4.00 WHEN 'BA' THEN 3.50 WHEN 'BB' THEN 3.00
                      WHEN 'CB' THEN 2.50 WHEN 'CC' THEN 2.00 WHEN 'DC' THEN 1.50
                      WHEN 'DD' THEN 1.00 WHEN 'FD' THEN 0.50 ELSE 0.00
                  END) / NULLIF(SUM(d.akts::NUMERIC), 0), 2
              ), 0.00) INTO v_yeni_agno
              FROM ders_kayit dk
              INNER JOIN ders d ON dk.dersKodu = d.dersKodu
              INNER JOIN sinav_sonuc s ON dk.kayitID = s.kayitID
              WHERE dk.ogrenciNo = v_ogrenci_no
                AND s.sonuclandirildi = TRUE
                AND s.harfNotu IS NOT NULL;

              UPDATE ogrenci SET agno = COALESCE(v_yeni_agno, 0.00)
              WHERE ogrenciNo = v_ogrenci_no;
          END IF;

          RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // View güncellemesi: sonuclandirildi & sonuclandirmatarihi sütunları eklenir
    await client.query(`
      CREATE OR REPLACE VIEW vw_ogrencitranskript AS
      SELECT
          o.ogrenciNo,
          o.ad || ' ' || o.soyad AS adSoyad,
          b.bolumAdi,
          o.agno,
          dk.kayitID,
          dk.danismanOnayi,
          d.dersKodu,
          d.dersAdi,
          d.kredi,
          d.akts,
          s.vizeNotu,
          s.finalNotu,
          s.butNotu,
          s.ortalama,
          s.harfNotu,
          s.durum,
          COALESCE(s.sonuclandirildi, FALSE) AS sonuclandirildi,
          s.sonuclandirmatarihi
      FROM ogrenci o
      INNER JOIN bolum b ON o.bolumKodu = b.bolumKodu
      INNER JOIN ders_kayit dk ON o.ogrenciNo = dk.ogrenciNo
      INNER JOIN ders d ON dk.dersKodu = d.dersKodu
      LEFT JOIN sinav_sonuc s ON dk.kayitID = s.kayitID;
    `);

    // -------------------------------------------------------------------
    // PART B: HER AKADEMİSYENE TAM 4 DOLU / 1 BOŞ GÜN (2. SINIF KORUNUR)
    // -------------------------------------------------------------------
    const existingSecondYear = await client.query(
      `SELECT programid, derskodu, sicilno, gun,
              TO_CHAR(baslangicsaati, 'HH24:MI') AS bas,
              TO_CHAR(bitissaati, 'HH24:MI') AS bit,
              derslikkodu
       FROM ders_programi
       WHERE derskodu = ANY($1::TEXT[])`,
      [SECOND_YEAR_CODES]
    );

    const timeline = existingSecondYear.rows.map((r) => ({
      dersKodu: r.derskodu,
      sicilNo: Number(r.sicilno),
      gun: r.gun,
      bas: r.bas,
      bit: r.bit,
      derslik: r.derslikkodu,
    }));

    // Programatik çakışma doğrulaması
    for (const s of NON_SECOND_YEAR_SESSIONS) {
      if (s.derslik.length > 25) {
        throw new Error(`derslikKodu 25 karakteri aşıyor: "${s.derslik}"`);
      }
      const room = physicalRoomKey(s.derslik);
      for (const other of timeline) {
        if (other.gun !== s.gun) continue;
        if (!overlaps(s.bas, s.bit, other.bas, other.bit)) continue;

        if (other.sicilNo === s.sicilNo) {
          throw new Error(
            `Hoca çakışması: sicilNo=${s.sicilNo} (${s.gun} ${s.bas}-${s.bit} ${s.dersKodu} vs ${other.bas}-${other.bit} ${other.dersKodu})`
          );
        }
        const otherRoom = physicalRoomKey(other.derslik);
        if (room && otherRoom && room === otherRoom) {
          throw new Error(
            `Derslik çakışması: "${room}" (${s.gun} ${s.bas}-${s.bit} ${s.dersKodu} vs ${other.bas}-${other.bit} ${other.dersKodu})`
          );
        }
      }
      timeline.push({
        dersKodu: s.dersKodu,
        sicilNo: s.sicilNo,
        gun: s.gun,
        bas: s.bas,
        bit: s.bit,
        derslik: s.derslik,
      });
    }

    // 2. sınıf dışındaki oturumları temizleyip dengeli 4-gün oturumlarını yaz (idempotent)
    await client.query(
      `DELETE FROM ders_programi WHERE NOT (derskodu = ANY($1::TEXT[]))`,
      [SECOND_YEAR_CODES]
    );

    for (const s of NON_SECOND_YEAR_SESSIONS) {
      await client.query(
        `INSERT INTO ders_programi
           (derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu)
         VALUES ($1::VARCHAR(10), $2::INT, '2026-2027', 'Güz', $3::VARCHAR(15), $4::TIME, $5::TIME, $6::VARCHAR(25))`,
        [s.dersKodu, s.sicilNo, s.gun, s.bas, s.bit, s.derslik]
      );
    }

    await client.query("COMMIT");

    // -------------------------------------------------------------------
    // DOĞRULAMA RAPORU
    // -------------------------------------------------------------------
    const daySummary = await client.query(`
      WITH days AS (
        SELECT UNNEST(ARRAY['Pazartesi','Salı','Çarşamba','Perşembe','Cuma']) AS gun
      )
      SELECT
        a.sicilno,
        k.kullaniciadi,
        a.unvan || ' ' || a.ad || ' ' || a.soyad AS akademisyen,
        COUNT(DISTINCT dp.gun)::INT AS dolu_gun,
        (5 - COUNT(DISTINCT dp.gun))::INT AS bos_gun,
        COUNT(dp.programid)::INT AS oturum,
        STRING_AGG(DISTINCT dp.gun, ', ' ORDER BY dp.gun) AS dolu_gunler,
        (SELECT STRING_AGG(d.gun, ', ')
         FROM days d
         WHERE NOT EXISTS (
           SELECT 1 FROM ders_programi dp2 WHERE dp2.sicilno = a.sicilno AND dp2.gun = d.gun
         )) AS bos_gun_adi
      FROM akademisyen a
      INNER JOIN kullanici k ON a.kullaniciid = k.kullaniciid
      LEFT JOIN ders_programi dp ON dp.sicilno = a.sicilno
      GROUP BY a.sicilno, k.kullaniciadi, akademisyen
      ORDER BY a.sicilno
    `);

    console.log("\n--- 18 AKADEMİSYEN 4 DOLU / 1 BOŞ GÜN ÖZETİ ---");
    console.table(daySummary.rows);

    const invalidDays = daySummary.rows.filter((r) => Number(r.dolu_gun) !== 4);
    if (invalidDays.length > 0) {
      throw new Error(
        `Tam 4 dolu günü olmayan akademisyen(ler) var: ${JSON.stringify(invalidDays)}`
      );
    }

    const hocaConflicts = await client.query(`
      SELECT a.programid AS p1, b.programid AS p2, a.sicilno, a.gun
      FROM ders_programi a
      INNER JOIN ders_programi b ON a.programid < b.programid
       AND a.sicilno = b.sicilno
       AND a.gun = b.gun
       AND a.baslangicsaati < b.bitissaati
       AND b.baslangicsaati < a.bitissaati
    `);

    const roomConflicts = await client.query(`
      SELECT a.programid AS p1, b.programid AS p2, a.derslikkodu AS r1, b.derslikkodu AS r2, a.gun
      FROM ders_programi a
      INNER JOIN ders_programi b ON a.programid < b.programid
       AND a.gun = b.gun
       AND TRIM(SPLIT_PART(a.derslikkodu, '(', 1)) = TRIM(SPLIT_PART(b.derslikkodu, '(', 1))
       AND TRIM(SPLIT_PART(a.derslikkodu, '(', 1)) <> 'Uzaktan Eğitim'
       AND a.baslangicsaati < b.bitissaati
       AND b.baslangicsaati < a.bitissaati
    `);

    console.log(`SQL Hoca çakışması: ${hocaConflicts.rows.length}`);
    console.log(`SQL Derslik çakışması: ${roomConflicts.rows.length}`);
    if (hocaConflicts.rows.length > 0 || roomConflicts.rows.length > 0) {
      throw new Error("Veritabanında çakışma tespit edildi!");
    }

    const integrity = await client.query(`
      SELECT
        (SELECT COUNT(*)::INT FROM ders_kayit) AS toplam_kayit,
        (SELECT COUNT(*)::INT FROM sinav_sonuc WHERE sonuclandirildi = TRUE) AS sonuclandirilan_not,
        (SELECT COUNT(*)::INT FROM ders_programi WHERE derskodu = ANY($1::TEXT[])) AS ikinci_sinif_oturum,
        (SELECT agno FROM ogrenci WHERE ogrencino = 230541001) AS ornek_agno
    `, [SECOND_YEAR_CODES]);
    console.log("\n--- VERİ BÜTÜNLÜĞÜ ---");
    console.table(integrity.rows);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("HATA:", err);
  process.exit(1);
});
