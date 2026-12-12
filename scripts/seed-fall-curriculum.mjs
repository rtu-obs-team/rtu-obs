/**
 * RTÜ ÖBS — 2026-2027 Güz Dönemi Adli Bilişim Mühendisliği Müfredat ve
 * Akademisyen Haftalık Ders Programı Doldurma Betiği (İdempotent).
 *
 * Kurallar:
 * - Mevcut 2. sınıf (III. Yarıyıl) öğrenci kayıtları (ders_kayit), notlar (sinav_sonuc),
 *   AGNO değerleri ve mevcut 20 ders_programi satırı KESİNLİKLE değiştirilmez.
 * - Tüm 18 akademisyenin haftalık programları çakışmasız Teorik / Lab oturumlarıyla doldurulur.
 * - Çalıştırmadan önce hem akademisyen hem fiziksel derslik çakışma kontrolü yapılır.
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

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

function physicalRoomKey(derslikKodu) {
  // "B102 (Şb.1)" -> "B102", "Delil Lab (Şb.2)" -> "Delil Lab"
  // Uzaktan Eğitim / Uygulama sanal/bireysel oturumdur, fiziksel sınıf çakışmasına tabi değil.
  const base = derslikKodu.split("(")[0].trim();
  if (base === "Uzaktan Eğitim") return null;
  return base;
}

// =========================================================================
// 1. EKLENECEK GÜZ DÖNEMİ DERSLERİ (I., V. ve VII. Yarıyıl)
// =========================================================================
const COURSES = [
  // I. Yarıyıl (1. Sınıf Güz)
  { dersKodu: "ABM1101", dersAdi: "Algoritma ve Programlama-I", kredi: 4, akts: 5, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "ABM1103", dersAdi: "Adli Bilişim Mühendisliğinin Temelleri", kredi: 4, akts: 5, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "ABM1105", dersAdi: "Temel Hukuk", kredi: 2, akts: 2, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "MAT1161", dersAdi: "Matematik-I", kredi: 4, akts: 6, zorunluMu: true, bolumKodu: 3 },
  { dersKodu: "TRD109", dersAdi: "Türk Dili-I", kredi: 2, akts: 2, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "YDİ107", dersAdi: "İngilizce-I", kredi: 2, akts: 2, zorunluMu: true, bolumKodu: 1 },

  // V. Yarıyıl (3. Sınıf Güz — Zorunlu)
  { dersKodu: "ABM3101", dersAdi: "Elektronik Deliller", kredi: 3, akts: 4, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "ABM3103", dersAdi: "Mobil Adli Bilişim", kredi: 3, akts: 4, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "ABM3105", dersAdi: "Bilişim Suçu İnceleme Donanımları", kredi: 3, akts: 4, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "ABM3107", dersAdi: "Sistem Güvenliği", kredi: 3, akts: 3, zorunluMu: true, bolumKodu: 1 },

  // V. Yarıyıl (3. Sınıf Güz — Alan Seçmeli)
  { dersKodu: "ABM3109", dersAdi: "İşletim Sistemleri", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM3111", dersAdi: "Veri Bilimi", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM3115", dersAdi: "Kablosuz Ağ Güvenliği", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM3119", dersAdi: "Sosyal Medya Analizi", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM3123", dersAdi: "IoT Güvenliği", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM3125", dersAdi: "Ağ Programlama", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },

  // VII. Yarıyıl (4. Sınıf Güz — Zorunlu)
  { dersKodu: "ABM4101", dersAdi: "İş Yeri Eğitimi", kredi: 4, akts: 5, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "ABM4109", dersAdi: "Bitirme Projesi", kredi: 3, akts: 3, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "ABM4111", dersAdi: "Delil Analizi", kredi: 3, akts: 3, zorunluMu: true, bolumKodu: 1 },

  // VII. Yarıyıl (4. Sınıf Güz — Alan Seçmeli)
  { dersKodu: "ABM4113", dersAdi: "Kriptoloji", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM4117", dersAdi: "Zaafiyet Analizi", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM4119", dersAdi: "Zararlı Yazılım Analizi", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM4121", dersAdi: "Etik Hacker ve Uygulamaları", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM4123", dersAdi: "Siber Suç Takibi", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM4125", dersAdi: "Prompt Mühendisliği", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM4127", dersAdi: "Siber Güvenlikte Yapay Zeka Uygulamaları", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM4145", dersAdi: "Yapay Zeka", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
  { dersKodu: "ABM4147", dersAdi: "Bilişim Etiği", kredi: 4, akts: 6, zorunluMu: false, bolumKodu: 1 },
];

// =========================================================================
// 2. TÜM 18 AKADEMİSYEN İÇİN ÇAKIŞMASIZ OTURUMLAR (2026-2027 Güz)
// Not: "Lab" içeren derslikKodları otomatik "Lab", diğerleri "Teorik" rozeti alır.
// =========================================================================
const SESSIONS = [
  // --- PAZARTESİ ---
  // Mevcut: 10:15-12:00 (1007@B102, 1005@B108), 13:15-16:00 (1007@B102, 1006@B108)
  { dersKodu: "ABM1103", sicilNo: 1001, gun: "Pazartesi", bas: "08:30", bit: "10:15", derslik: "B101 (Şb.1)" },
  { dersKodu: "ABM1101", sicilNo: 1006, gun: "Pazartesi", bas: "08:30", bit: "10:15", derslik: "B103 (Şb.1)" },
  { dersKodu: "ABM3101", sicilNo: 1004, gun: "Pazartesi", bas: "08:30", bit: "10:15", derslik: "B104 (Şb.1)" },
  { dersKodu: "ABM4113", sicilNo: 1002, gun: "Pazartesi", bas: "08:30", bit: "10:15", derslik: "B105 (Seçmeli)" },

  { dersKodu: "ABM1103", sicilNo: 1001, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "B101 (Şb.2)" },
  { dersKodu: "ABM3101", sicilNo: 1004, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "B104 (Şb.2)" },
  { dersKodu: "ABM3111", sicilNo: 1002, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM3103", sicilNo: 1008, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "B106 (Şb.1)" },
  { dersKodu: "ABM3107", sicilNo: 1009, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "B107 (Şb.1)" },
  { dersKodu: "ABM1101", sicilNo: 1016, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "Yazılım Lab (Şb.1)" },
  { dersKodu: "ABM3101", sicilNo: 1015, gun: "Pazartesi", bas: "10:15", bit: "12:00", derslik: "Adli Lab (Şb.1)" },

  { dersKodu: "ABM4145", sicilNo: 1001, gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM4127", sicilNo: 1002, gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "B106 (Seçmeli)" },
  { dersKodu: "ABM3103", sicilNo: 1008, gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "B107 (Şb.2)" },
  { dersKodu: "ABM3107", sicilNo: 1009, gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "B104 (Şb.2)" },
  { dersKodu: "ABM1103", sicilNo: 1010, gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "Adli Lab (Şb.1)" },
  { dersKodu: "ABM3107", sicilNo: 1011, gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "Siber Lab (Şb.1)" },
  { dersKodu: "ABM1101", sicilNo: 1016, gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "Yazılım Lab (Şb.2)" },

  { dersKodu: "ABM1103", sicilNo: 1010, gun: "Pazartesi", bas: "15:15", bit: "17:00", derslik: "Adli Lab (Şb.2)" },
  { dersKodu: "ABM3107", sicilNo: 1011, gun: "Pazartesi", bas: "15:15", bit: "17:00", derslik: "Siber Lab (Şb.2)" },
  { dersKodu: "ABM3101", sicilNo: 1015, gun: "Pazartesi", bas: "15:15", bit: "17:00", derslik: "Delil Lab (Şb.2)" },
  { dersKodu: "TRD109",  sicilNo: 1018, gun: "Pazartesi", bas: "15:15", bit: "17:00", derslik: "Uzaktan Eğitim (UE)" },

  // --- SALI ---
  // Mevcut: 09:15-12:00 (1006@B108), 10:15-12:00 (1005@B102), 13:15-15:00 (1012@Delil Lab, 1013@Siber Lab), 15:15-17:00 (1012@Delil Lab, 1013@Siber Lab)
  { dersKodu: "MAT1161", sicilNo: 1017, gun: "Salı", bas: "08:30", bit: "10:15", derslik: "B101 (Ortak)" },
  { dersKodu: "ABM4111", sicilNo: 1008, gun: "Salı", bas: "08:30", bit: "10:15", derslik: "B104 (Ortak)" },
  { dersKodu: "ABM4117", sicilNo: 1009, gun: "Salı", bas: "08:30", bit: "10:15", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM3105", sicilNo: 1004, gun: "Salı", bas: "08:30", bit: "10:15", derslik: "B106 (Şb.1)" },

  { dersKodu: "ABM3105", sicilNo: 1004, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "B106 (Şb.2)" },
  { dersKodu: "ABM3115", sicilNo: 1007, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM4119", sicilNo: 1009, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "B107 (Seçmeli)" },
  { dersKodu: "ABM3103", sicilNo: 1015, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "Adli Lab (Şb.1)" },
  { dersKodu: "ABM1105", sicilNo: 1018, gun: "Salı", bas: "10:15", bit: "12:00", derslik: "B101 (Ortak)" },

  { dersKodu: "ABM1101", sicilNo: 1006, gun: "Salı", bas: "13:15", bit: "15:00", derslik: "B101 (Şb.2)" },
  { dersKodu: "ABM3109", sicilNo: 1005, gun: "Salı", bas: "13:15", bit: "15:00", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM3125", sicilNo: 1007, gun: "Salı", bas: "13:15", bit: "15:00", derslik: "B106 (Seçmeli)" },
  { dersKodu: "ABM3103", sicilNo: 1015, gun: "Salı", bas: "13:15", bit: "15:00", derslik: "Adli Lab (Şb.2)" },
  { dersKodu: "ABM4117", sicilNo: 1011, gun: "Salı", bas: "13:15", bit: "15:00", derslik: "Yazılım Lab (Seçmeli)" },

  { dersKodu: "ABM4125", sicilNo: 1005, gun: "Salı", bas: "15:15", bit: "17:00", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM3119", sicilNo: 1008, gun: "Salı", bas: "15:15", bit: "17:00", derslik: "B106 (Seçmeli)" },
  { dersKodu: "ABM3111", sicilNo: 1010, gun: "Salı", bas: "15:15", bit: "17:00", derslik: "Yazılım Lab (Seçmeli)" },
  { dersKodu: "ABM3115", sicilNo: 1014, gun: "Salı", bas: "15:15", bit: "17:00", derslik: "Adli Lab (Seçmeli)" },

  // --- ÇARŞAMBA ---
  // Mevcut: 10:15-12:00 (1017@B102), 15:15-17:00 (1018@B109)
  { dersKodu: "ABM4121", sicilNo: 1009, gun: "Çarşamba", bas: "08:30", bit: "10:15", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM4123", sicilNo: 1003, gun: "Çarşamba", bas: "08:30", bit: "10:15", derslik: "B106 (Seçmeli)" },
  { dersKodu: "ABM4147", sicilNo: 1004, gun: "Çarşamba", bas: "08:30", bit: "10:15", derslik: "B107 (Seçmeli)" },
  { dersKodu: "ABM3105", sicilNo: 1015, gun: "Çarşamba", bas: "08:30", bit: "10:15", derslik: "Delil Lab (Şb.1)" },

  { dersKodu: "ABM3123", sicilNo: 1007, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "B105 (Seçmeli)" },
  { dersKodu: "ABM3105", sicilNo: 1015, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "Delil Lab (Şb.2)" },
  { dersKodu: "ABM3109", sicilNo: 1013, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "Siber Lab (Seçmeli)" },
  { dersKodu: "ABM4119", sicilNo: 1011, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "Adli Lab (Seçmeli)" },
  { dersKodu: "YDİ107",  sicilNo: 1018, gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "Uzaktan Eğitim (UE)" },

  { dersKodu: "ABM4109", sicilNo: 1001, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "B104 (Ortak)" },
  { dersKodu: "ABM4109", sicilNo: 1002, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "B105 (Ortak)" },
  { dersKodu: "ABM4111", sicilNo: 1012, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "Delil Lab (Ortak)" },
  { dersKodu: "ABM3119", sicilNo: 1010, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "Yazılım Lab (Seçmeli)" },
  { dersKodu: "ABM3125", sicilNo: 1014, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "Siber Lab (Seçmeli)" },

  { dersKodu: "ABM4101", sicilNo: 1003, gun: "Çarşamba", bas: "15:15", bit: "17:00", derslik: "B104 (Ortak)" },
  { dersKodu: "ABM4121", sicilNo: 1011, gun: "Çarşamba", bas: "15:15", bit: "17:00", derslik: "Siber Lab (Seçmeli)" },
  { dersKodu: "ABM4123", sicilNo: 1012, gun: "Çarşamba", bas: "15:15", bit: "17:00", derslik: "Delil Lab (Seçmeli)" },
  { dersKodu: "ABM4125", sicilNo: 1013, gun: "Çarşamba", bas: "15:15", bit: "17:00", derslik: "Yazılım Lab (Seçmeli)" },

  // --- PERŞEMBE ---
  // Mevcut: 08:15-10:00 (1017@B102), 13:15-15:00 (1014@Delil Lab, 1018@UE), 15:15-17:00 (1014@Delil Lab)
  { dersKodu: "ABM4113", sicilNo: 1015, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "Siber Lab (Seçmeli)" },
  { dersKodu: "ABM4127", sicilNo: 1013, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "Yazılım Lab (Seçmeli)" },
  { dersKodu: "ABM4145", sicilNo: 1010, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "Adli Lab (Seçmeli)" },
  { dersKodu: "MAT1161", sicilNo: 1017, gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "B102 (Ortak)" },

  { dersKodu: "ABM4147", sicilNo: 1015, gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "Adli Lab (Seçmeli)" },

  // --- CUMA ---
  // Mevcut: 10:00-12:00 (1003@B108, 1016@Delil Lab), 13:15-15:00 (1003@B108, 1016@Delil Lab)
  { dersKodu: "ABM3123", sicilNo: 1014, gun: "Cuma", bas: "10:00", bit: "12:00", derslik: "Siber Lab (Seçmeli)" },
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
    // 1. Mevcut ders_programi satırlarını çek
    const existingRes = await client.query(`
      SELECT programid, derskodu, sicilno, gun,
             TO_CHAR(baslangicsaati, 'HH24:MI') AS bas,
             TO_CHAR(bitissaati, 'HH24:MI') AS bit,
             derslikkodu
      FROM ders_programi
    `);
    const existing = existingRes.rows;

    // 2. Programatik çakışma doğrulaması (mevcut + yeni oturumlar)
    const timeline = existing.map((r) => ({
      source: "DB",
      dersKodu: r.derskodu,
      sicilNo: Number(r.sicilno),
      gun: r.gun,
      bas: r.bas,
      bit: r.bit,
      derslik: r.derslikkodu,
    }));

    const toInsert = [];
    for (const s of SESSIONS) {
      if (s.derslik.length > 25) {
        throw new Error(`derslikKodu 25 karakteri aşıyor: "${s.derslik}"`);
      }

      // Aynı oturum zaten DB'de var mı? (idempotent kontrol)
      const duplicate = existing.some(
        (e) =>
          e.derskodu === s.dersKodu &&
          Number(e.sicilno) === s.sicilNo &&
          e.gun === s.gun &&
          e.bas === s.bas &&
          e.bit === s.bit &&
          e.derslikkodu === s.derslik
      );
      if (duplicate) continue;

      // Hoca ve fiziksel derslik çakışma kontrolü
      const room = physicalRoomKey(s.derslik);
      for (const other of timeline) {
        if (other.gun !== s.gun) continue;
        if (!overlaps(s.bas, s.bit, other.bas, other.bit)) continue;

        if (other.sicilNo === s.sicilNo) {
          throw new Error(
            `Hoca çakışması! sicilNo=${s.sicilNo} (${s.gun} ${s.bas}-${s.bit} ${s.dersKodu} vs ${other.bas}-${other.bit} ${other.dersKodu})`
          );
        }
        const otherRoom = physicalRoomKey(other.derslik);
        if (room && otherRoom && room === otherRoom) {
          throw new Error(
            `Derslik çakışması! derslik="${room}" (${s.gun} ${s.bas}-${s.bit} ${s.dersKodu} vs ${other.bas}-${other.bit} ${other.dersKodu})`
          );
        }
      }

      timeline.push({
        source: "NEW",
        dersKodu: s.dersKodu,
        sicilNo: s.sicilNo,
        gun: s.gun,
        bas: s.bas,
        bit: s.bit,
        derslik: s.derslik,
      });
      toInsert.push(s);
    }

    // 3. Transaction içinde idempotent INSERT
    await client.query("BEGIN");

    let insertedCourses = 0;
    for (const c of COURSES) {
      const res = await client.query(
        `INSERT INTO ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (derskodu) DO NOTHING`,
        [c.dersKodu, c.dersAdi, c.kredi, c.akts, c.zorunluMu, c.bolumKodu]
      );
      insertedCourses += res.rowCount ?? 0;
    }

    let insertedSessions = 0;
    for (const s of toInsert) {
      const res = await client.query(
        `INSERT INTO ders_programi
           (derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu)
         SELECT $1::VARCHAR(10), $2::INT, '2026-2027', 'Güz', $3::VARCHAR(15), $4::TIME, $5::TIME, $6::VARCHAR(25)
         WHERE NOT EXISTS (
           SELECT 1 FROM ders_programi
           WHERE derskodu = $1::VARCHAR(10)
             AND sicilno = $2::INT
             AND akademikyil = '2026-2027'
             AND donem = 'Güz'
             AND gun = $3::VARCHAR(15)
             AND baslangicsaati = $4::TIME
             AND bitissaati = $5::TIME
             AND derslikkodu = $6::VARCHAR(25)
         )`,
        [s.dersKodu, s.sicilNo, s.gun, s.bas, s.bit, s.derslik]
      );
      insertedSessions += res.rowCount ?? 0;
    }

    await client.query("COMMIT");

    // 4. Doğrulama Raporu
    console.log(`Eklenen yeni ders sayısı: ${insertedCourses}`);
    console.log(`Eklenen yeni program oturumu sayısı: ${insertedSessions}`);

    const summaryRes = await client.query(`
      SELECT
        a.sicilno,
        k.kullaniciadi,
        a.unvan || ' ' || a.ad || ' ' || a.soyad AS akademisyen,
        COUNT(dp.programid)::INT AS toplam_oturum,
        COUNT(DISTINCT dp.derskodu)::INT AS farkli_ders,
        COALESCE(SUM(CASE WHEN dp.derslikkodu ILIKE '%Lab%' THEN 1 ELSE 0 END), 0)::INT AS lab_oturum,
        COALESCE(SUM(CASE WHEN dp.derslikkodu NOT ILIKE '%Lab%' THEN 1 ELSE 0 END), 0)::INT AS teorik_oturum
      FROM akademisyen a
      INNER JOIN kullanici k ON a.kullaniciid = k.kullaniciid
      LEFT JOIN ders_programi dp ON dp.sicilno = a.sicilno
      GROUP BY a.sicilno, k.kullaniciadi, akademisyen
      ORDER BY a.sicilno
    `);
    console.log("\n--- 18 AKADEMİSYEN HAFTALIK PROGRAM ÖZETİ ---");
    console.table(summaryRes.rows);

    const zeroInstructors = summaryRes.rows.filter((r) => Number(r.toplam_oturum) === 0);
    if (zeroInstructors.length > 0) {
      throw new Error(`Programı boş kalan akademisyen var: ${JSON.stringify(zeroInstructors)}`);
    }

    // SQL çakışma kontrolü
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
      console.error(hocaConflicts.rows, roomConflicts.rows);
      throw new Error("Veritabanında çakışma tespit edildi!");
    }

    // Mevcut 2. sınıf öğrenci kayıtları ve AGNO kontrolü
    const studentCheck = await client.query(`
      SELECT
        (SELECT COUNT(*)::INT FROM ders_kayit) AS toplam_kayit,
        (SELECT COUNT(*)::INT FROM ders) AS toplam_ders,
        (SELECT COUNT(*)::INT FROM ders_programi) AS toplam_oturum,
        (SELECT agno FROM ogrenci WHERE ogrencino = 230541001) AS ornek_agno
    `);
    console.log("\n--- ÖĞRENCİ VE VERİ BÜTÜNLÜĞÜ ---");
    console.table(studentCheck.rows);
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
