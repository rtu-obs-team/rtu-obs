/**
 * RTÜ ÖBS — Matematik (bolumkodu=3) ve Yazılım Mühendisliği (bolumkodu=2)
 * Her Sınıfta 5'er Öğrenci (Toplam 40 Yeni Öğrenci), Dersler, Notlar ve Devamsızlıklar
 *
 * Korunanlar:
 * - Adli Bilişim Mühendisliği (bolumkodu=1) ve mevcut 36 ABM öğrencisi
 * - Mevcut ders_programi oturumları ve MAT1161 / MAT2171 ortak ders kayıtları
 */

import crypto from "node:crypto";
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

function sha256(plain) {
  return crypto.createHash("sha256").update(plain).digest("hex");
}

// Matematik (bolumkodu = 3) ve Yazılım Mühendisliği (bolumkodu = 2) dersleri
// Her sınıfta 5 ders = 7 + 6 + 6 + 6 + 5 = 30 AKTS
const DEPT_COURSES = {
  3: {
    1: [
      { code: "MAT1101", name: "Analiz-I", kredi: 5, akts: 7, zor: true, tier: "hard" },
      { code: "MAT1103", name: "Soyut Matematik", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "MAT1105", name: "Lineer Cebir-I", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "MAT1107", name: "Analitik Geometri-I", kredi: 4, akts: 6, zor: true, tier: "medium" },
      { code: "MAT1109", name: "Matematiksel Programlamaya Giriş", kredi: 3, akts: 5, zor: true, tier: "medium" },
    ],
    2: [
      { code: "MAT2101", name: "Analiz-III", kredi: 5, akts: 7, zor: true, tier: "hard" },
      { code: "MAT2103", name: "Adi Diferansiyel Denklemler", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "MAT2105", name: "Soyut Cebir-I", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "MAT2107", name: "Sayısal Analiz-I", kredi: 4, akts: 6, zor: true, tier: "medium" },
      { code: "MAT2109", name: "Olasılık Kuramı", kredi: 3, akts: 5, zor: true, tier: "medium" },
    ],
    3: [
      { code: "MAT3101", name: "Reel Analiz-I", kredi: 5, akts: 7, zor: true, tier: "hard" },
      { code: "MAT3103", name: "Kompleks Analiz-I", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "MAT3105", name: "Genel Topoloji", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "MAT3107", name: "Kısmi Diferansiyel Denklemler", kredi: 4, akts: 6, zor: true, tier: "medium" },
      { code: "MAT3109", name: "Uygulamalı İstatistik", kredi: 3, akts: 5, zor: false, tier: "medium" },
    ],
    4: [
      { code: "MAT4101", name: "Fonksiyonel Analiz", kredi: 5, akts: 7, zor: true, tier: "hard" },
      { code: "MAT4103", name: "Diferansiyel Geometri", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "MAT4105", name: "Matematiksel Modelleme", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "MAT4107", name: "Optimizasyon Yöntemleri", kredi: 4, akts: 6, zor: false, tier: "medium" },
      { code: "MAT4109", name: "Matematik Bitirme Çalışması", kredi: 3, akts: 5, zor: true, tier: "medium" },
    ],
  },
  2: {
    1: [
      { code: "YAZ1101", name: "Algoritma ve Programlama-I", kredi: 5, akts: 7, zor: true, tier: "hard" },
      { code: "YAZ1103", name: "Ayrık Matematik", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "YAZ1105", name: "Bilgisayar Sistemleri ve Mimarisi", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "YAZ1107", name: "Yazılım Mühendisliğine Giriş", kredi: 4, akts: 6, zor: true, tier: "medium" },
      { code: "YAZ1109", name: "Web Teknolojilerine Giriş", kredi: 3, akts: 5, zor: true, tier: "medium" },
    ],
    2: [
      { code: "YAZ2101", name: "Nesne Yönelimli Programlama", kredi: 5, akts: 7, zor: true, tier: "hard" },
      { code: "YAZ2103", name: "Veri Yapıları ve Algoritmalar", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "YAZ2105", name: "Veritabanı Sistemleri", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "YAZ2107", name: "Yazılım Gereksinim Mühendisliği", kredi: 4, akts: 6, zor: true, tier: "medium" },
      { code: "YAZ2109", name: "Bilgisayar Organizasyonu", kredi: 3, akts: 5, zor: true, tier: "medium" },
    ],
    3: [
      { code: "YAZ3101", name: "Yazılım Mimarisi ve Tasarımı", kredi: 5, akts: 7, zor: true, tier: "hard" },
      { code: "YAZ3103", name: "İşletim Sistemleri", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "YAZ3105", name: "Biçimsel Diller ve Otomata", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "YAZ3107", name: "Web Uygulama Geliştirme", kredi: 4, akts: 6, zor: true, tier: "medium" },
      { code: "YAZ3109", name: "Mobil Uygulama Geliştirme", kredi: 3, akts: 5, zor: false, tier: "medium" },
    ],
    4: [
      { code: "YAZ4101", name: "Dağıtık Sistemler", kredi: 5, akts: 7, zor: true, tier: "hard" },
      { code: "YAZ4103", name: "Bulut Bilişim Mimarileri", kredi: 4, akts: 6, zor: true, tier: "hard" },
      { code: "YAZ4105", name: "Makine Öğrenmesi", kredi: 4, akts: 6, zor: false, tier: "hard" },
      { code: "YAZ4107", name: "Yazılım Proje Yönetimi", kredi: 4, akts: 6, zor: true, tier: "medium" },
      { code: "YAZ4109", name: "Yazılım Mühendisliği Tasarım Projesi", kredi: 3, akts: 5, zor: true, tier: "medium" },
    ],
  },
};

const STUDENTS = [
  // MATEMATİK (bolumkodu = 3)
  // 1. Sınıf (2026-09-14)
  { no: 240141001, ad: "Beril", soyad: "Şahin", sinif: 1, bolum: 3, kayit: "2026-09-14", dogum: "2006-02-11" },
  { no: 240141002, ad: "Mustafa Efe", soyad: "Çınar", sinif: 1, bolum: 3, kayit: "2026-09-14", dogum: "2006-06-19" },
  { no: 240141003, ad: "Hilal Sena", soyad: "Korkut", sinif: 1, bolum: 3, kayit: "2026-09-14", dogum: "2006-04-27" },
  { no: 240141004, ad: "Yiğit Alp", soyad: "Duman", sinif: 1, bolum: 3, kayit: "2026-09-14", dogum: "2006-09-03" },
  { no: 240141005, ad: "Buse Nur", soyad: "Karaman", sinif: 1, bolum: 3, kayit: "2026-09-14", dogum: "2006-11-15" },
  // 2. Sınıf (2024-09-16)
  { no: 230141001, ad: "Berkay", soyad: "Doğan", sinif: 2, bolum: 3, kayit: "2024-09-16", dogum: "2005-03-08" },
  { no: 230141002, ad: "Nazlıcan", soyad: "Kaya", sinif: 2, bolum: 3, kayit: "2024-09-16", dogum: "2005-07-24" },
  { no: 230141003, ad: "Tarık Emre", soyad: "Vural", sinif: 2, bolum: 3, kayit: "2024-09-16", dogum: "2005-01-30" },
  { no: 230141004, ad: "Gizem Su", soyad: "Bayram", sinif: 2, bolum: 3, kayit: "2024-09-16", dogum: "2005-05-12" },
  { no: 230141005, ad: "Semih Can", soyad: "Özer", sinif: 2, bolum: 3, kayit: "2024-09-16", dogum: "2005-10-21" },
  // 3. Sınıf (2023-09-18)
  { no: 220141001, ad: "Görkem", soyad: "Taş", sinif: 3, bolum: 3, kayit: "2023-09-18", dogum: "2004-04-05" },
  { no: 220141002, ad: "Sıla Nur", soyad: "Aktaş", sinif: 3, bolum: 3, kayit: "2023-09-18", dogum: "2004-08-17" },
  { no: 220141003, ad: "Ömer Faruk", soyad: "Sezer", sinif: 3, bolum: 3, kayit: "2023-09-18", dogum: "2004-02-28" },
  { no: 220141004, ad: "Pınar Ece", soyad: "Yalın", sinif: 3, bolum: 3, kayit: "2023-09-18", dogum: "2004-09-13" },
  { no: 220141005, ad: "Hakan Mert", soyad: "Keskin", sinif: 3, bolum: 3, kayit: "2023-09-18", dogum: "2004-12-01" },
  // 4. Sınıf (2022-09-12)
  { no: 210141001, ad: "Damla", soyad: "Özkan", sinif: 4, bolum: 3, kayit: "2022-09-12", dogum: "2003-03-19" },
  { no: 210141002, ad: "Emre Can", soyad: "Koçak", sinif: 4, bolum: 3, kayit: "2022-09-12", dogum: "2003-07-09" },
  { no: 210141003, ad: "Esma Nur", soyad: "Bilgin", sinif: 4, bolum: 3, kayit: "2022-09-12", dogum: "2003-05-22" },
  { no: 210141004, ad: "Dorukhan", soyad: "Tunç", sinif: 4, bolum: 3, kayit: "2022-09-12", dogum: "2003-11-04" },
  { no: 210141005, ad: "Merve Su", soyad: "Altuntaş", sinif: 4, bolum: 3, kayit: "2022-09-12", dogum: "2003-01-16" },

  // YAZILIM MÜHENDİSLİĞİ (bolumkodu = 2)
  // 1. Sınıf (2026-09-14)
  { no: 240241001, ad: "Efe Can", soyad: "Yalçın", sinif: 1, bolum: 2, kayit: "2026-09-14", dogum: "2006-03-21" },
  { no: 240241002, ad: "Zeynep Sıla", soyad: "Gündüz", sinif: 1, bolum: 2, kayit: "2026-09-14", dogum: "2006-07-04" },
  { no: 240241003, ad: "Poyraz Eymen", soyad: "Karataş", sinif: 1, bolum: 2, kayit: "2026-09-14", dogum: "2006-05-18" },
  { no: 240241004, ad: "Aslıhan Ece", soyad: "Tekelioğlu", sinif: 1, bolum: 2, kayit: "2026-09-14", dogum: "2006-10-09" },
  { no: 240241005, ad: "Deniz Aras", soyad: "Yüksel", sinif: 1, bolum: 2, kayit: "2026-09-14", dogum: "2006-12-23" },
  // 2. Sınıf (2024-09-16)
  { no: 230241001, ad: "Azra Nur", soyad: "Çoban", sinif: 2, bolum: 2, kayit: "2024-09-16", dogum: "2005-02-14" },
  { no: 230241002, ad: "Eren Kaan", soyad: "Acar", sinif: 2, bolum: 2, kayit: "2024-09-16", dogum: "2005-06-29" },
  { no: 230241003, ad: "Rüya Nur", soyad: "Şener", sinif: 2, bolum: 2, kayit: "2024-09-16", dogum: "2005-04-08" },
  { no: 230241004, ad: "Kutay Berk", soyad: "Sönmez", sinif: 2, bolum: 2, kayit: "2024-09-16", dogum: "2005-09-17" },
  { no: 230241005, ad: "Miray Su", soyad: "Karakuş", sinif: 2, bolum: 2, kayit: "2024-09-16", dogum: "2005-11-26" },
  // 3. Sınıf (2023-09-18)
  { no: 220241001, ad: "Tuğçe", soyad: "Yavuz", sinif: 3, bolum: 2, kayit: "2023-09-18", dogum: "2004-03-11" },
  { no: 220241002, ad: "Caner Ulaş", soyad: "Eroğlu", sinif: 3, bolum: 2, kayit: "2023-09-18", dogum: "2004-07-19" },
  { no: 220241003, ad: "Dilara Su", soyad: "Turan", sinif: 3, bolum: 2, kayit: "2023-09-18", dogum: "2004-01-25" },
  { no: 220241004, ad: "Barış Alp", soyad: "Çakmak", sinif: 3, bolum: 2, kayit: "2023-09-18", dogum: "2004-08-06" },
  { no: 220241005, ad: "Neslihan Nur", soyad: "Işık", sinif: 3, bolum: 2, kayit: "2023-09-18", dogum: "2004-10-30" },
  // 4. Sınıf (2022-09-12)
  { no: 210241001, ad: "Onur Deniz", soyad: "Kurtuluş", sinif: 4, bolum: 2, kayit: "2022-09-12", dogum: "2003-04-14" },
  { no: 210241002, ad: "Çağla Nur", soyad: "Erdem", sinif: 4, bolum: 2, kayit: "2022-09-12", dogum: "2003-08-21" },
  { no: 210241003, ad: "Batıkan Efe", soyad: "Soylu", sinif: 4, bolum: 2, kayit: "2022-09-12", dogum: "2003-02-07" },
  { no: 210241004, ad: "Kardelen Su", soyad: "Özbek", sinif: 4, bolum: 2, kayit: "2022-09-12", dogum: "2003-06-12" },
  { no: 210241005, ad: "Serkan Emre", soyad: "Akgün", sinif: 4, bolum: 2, kayit: "2022-09-12", dogum: "2003-11-28" },
];

// 5 öğrenci x 5 ders (3 zor %60, 2 orta %80) için kalan indeks haritası:
// Her öğrenci 1 veya 2 dersten kalır, 3 veya 4 dersten geçer -> tüm AGNO > 0
const FAIL_MAP = [
  new Set([0, 1]), // ders 0 (hard -> 2 kalan)
  new Set([2, 3]), // ders 1 (hard -> 2 kalan)
  new Set([4, 0]), // ders 2 (hard -> 2 kalan)
  new Set([1]),    // ders 3 (medium -> 1 kalan)
  new Set([2]),    // ders 4 (medium -> 1 kalan)
];

function computeGrade(tier, isFail, seed) {
  if (isFail) {
    const vize = 26 + (seed % 5) * 3; // 26..38
    const final = 24 + (seed % 4) * 3; // 24..33 (< 40 garantili FF)
    const hasBut = seed % 3 === 0;
    return {
      vize,
      final: hasBut ? 22 : final,
      but: hasBut ? final : null,
    };
  }
  const scores =
    tier === "hard"
      ? [58, 68, 78] // 2 kalan(~30) + 3 geçen -> ort ~52.8 (45–62)
      : [64, 70, 76, 82]; // 1 kalan(~33) + 4 geçen -> ort ~65.0 (60–74)
  const target = scores[seed % scores.length];
  const vize = Math.max(48, Math.min(92, target - 4 + (seed % 5)));
  const eff = Math.max(48, Math.min(96, Math.round((target - vize * 0.4) / 0.6)));
  // Gerçekçi bütünleme örneği
  if (seed % 7 === 0 && tier === "medium") {
    return { vize, final: 34, but: eff };
  }
  return { vize, final: eff, but: null };
}

const ABSENCE_DATES = [
  "2026-10-14",
  "2026-10-28",
  "2026-11-11",
  "2026-11-25",
  "2026-12-03",
];

async function main() {
  const pool = new Pool({
    connectionString: loadDatabaseUrl(),
    ssl: { rejectUnauthorized: false },
  });

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Matematik ve Yazılım Mühendisliği derslerini ekle
    for (const bolumKodu of [2, 3]) {
      for (const sinif of [1, 2, 3, 4]) {
        for (const c of DEPT_COURSES[bolumKodu][sinif]) {
          await client.query(
            `INSERT INTO ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (derskodu) DO NOTHING`,
            [c.code, c.name, c.kredi, c.akts, c.zor, bolumKodu]
          );
        }
      }
    }

    // 2. 40 öğrenci + kullanıcı + ders kayıtları + sonuçlandırılmış notlar + devamsızlık
    const passwordHash = sha256("123456");

    // Her (bolum, sinif) grubundaki 0..4 sırasını hesapla
    const groupIdx = new Map();

    for (const st of STUDENTS) {
      const gKey = `${st.bolum}-${st.sinif}`;
      const sIdx = groupIdx.get(gKey) ?? 0;
      groupIdx.set(gKey, sIdx + 1);

      const userRes = await client.query(
        `INSERT INTO kullanici (kullaniciadi, sifrehash, rol, aktifmi)
         VALUES ($1, $2, 'Ogrenci', TRUE)
         ON CONFLICT (kullaniciadi) DO UPDATE
           SET aktifmi = TRUE
         RETURNING kullaniciid`,
        [String(st.no), passwordHash]
      );
      const kullaniciId = userRes.rows[0].kullaniciid;

      await client.query(
        `INSERT INTO ogrenci
           (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu)
         VALUES ($1, $2, $3, $4, $5::DATE, $6::DATE, $7, 0.00, $8)
         ON CONFLICT (ogrencino) DO NOTHING`,
        [st.no, kullaniciId, st.ad, st.soyad, st.dogum, st.kayit, st.sinif, st.bolum]
      );

      const courses = DEPT_COURSES[st.bolum][st.sinif];
      for (let cIdx = 0; cIdx < courses.length; cIdx++) {
        const course = courses[cIdx];

        const regRes = await client.query(
          `INSERT INTO ders_kayit (ogrencino, derskodu, danismanonayi)
           VALUES ($1, $2, TRUE)
           ON CONFLICT (ogrencino, derskodu) DO NOTHING
           RETURNING kayitid`,
          [st.no, course.code]
        );

        let kayitId = regRes.rows[0]?.kayitid;
        if (!kayitId) {
          const existing = await client.query(
            `SELECT kayitid FROM ders_kayit WHERE ogrencino = $1 AND derskodu = $2`,
            [st.no, course.code]
          );
          kayitId = existing.rows[0].kayitid;
        }

        const isFail = FAIL_MAP[cIdx].has(sIdx);
        const seed = st.bolum * 13 + st.sinif * 7 + sIdx * 3 + cIdx;
        const g = computeGrade(course.tier, isFail, seed);

        await client.query(
          `INSERT INTO sinav_sonuc
             (kayitid, vizenotu, finalnotu, butnotu, sonuclandirildi, sonuclandirmatarihi)
           VALUES ($1, $2, $3, $4, TRUE, CURRENT_TIMESTAMP)
           ON CONFLICT (kayitid) DO NOTHING`,
          [kayitId, g.vize, g.final, g.but]
        );

        // Her öğrenciye 2–3 dersten devamsızlık kaydı (raporlumu = FALSE)
        if (cIdx === 0 || cIdx === 2 || (sIdx % 2 === 0 && cIdx === 4)) {
          const absDate = ABSENCE_DATES[(sIdx + cIdx) % ABSENCE_DATES.length];
          const hours = ((sIdx + cIdx) % 3) + 2; // 2, 3 veya 4 saat
          await client.query(
            `INSERT INTO devamsizlik (kayitid, tarih, saatsayisi, raporlumu)
             SELECT $1, $2::DATE, $3, FALSE
             WHERE NOT EXISTS (
               SELECT 1 FROM devamsizlik WHERE kayitid = $1 AND tarih = $2::DATE
             )`,
            [kayitId, absDate, hours]
          );
        }
      }
    }

    await client.query("COMMIT");
    console.log("Matematik ve Yazılım Mühendisliği seed işlemi tamamlandı.");

    // 3. Doğrulama Sorguları
    const deptGradeCounts = (
      await pool.query(`
        SELECT b.bolumkodu, b.bolumadi, o.sinif, COUNT(*)::INT AS adet,
               ROUND(MIN(o.agno), 2) AS min_agno,
               ROUND(AVG(o.agno), 2) AS avg_agno,
               ROUND(MAX(o.agno), 2) AS max_agno
        FROM ogrenci o
        JOIN bolum b ON b.bolumkodu = o.bolumkodu
        GROUP BY b.bolumkodu, b.bolumadi, o.sinif
        ORDER BY b.bolumkodu, o.sinif
      `)
    ).rows;

    const totalStudents = (
      await pool.query(`SELECT COUNT(*)::INT AS toplam FROM ogrenci`)
    ).rows[0].toplam;

    const crossGrade = (
      await pool.query(`
        SELECT COUNT(*)::INT AS ihlal
        FROM ders_kayit dk
        JOIN ogrenci o ON o.ogrencino = dk.ogrencino
        WHERE SUBSTRING(dk.derskodu FROM '[0-9]')::INT <> o.sinif
      `)
    ).rows[0].ihlal;

    // Matematik & Yazılım öğrencilerinde kendi bölümü dışındaki ders kaydı sayısı = 0 olmalı
    const crossDeptNew = (
      await pool.query(`
        SELECT COUNT(*)::INT AS ihlal
        FROM ders_kayit dk
        JOIN ogrenci o ON o.ogrencino = dk.ogrencino
        JOIN ders d ON d.derskodu = dk.derskodu
        WHERE o.bolumkodu IN (2, 3) AND d.bolumkodu <> o.bolumkodu
      `)
    ).rows[0].ihlal;

    const aktsViolations = (
      await pool.query(`
        SELECT o.ogrencino, COALESCE(SUM(d.akts), 0)::INT AS toplam_akts
        FROM ogrenci o
        LEFT JOIN ders_kayit dk ON dk.ogrencino = o.ogrencino
        LEFT JOIN ders d ON d.derskodu = dk.derskodu
        GROUP BY o.ogrencino
        HAVING COALESCE(SUM(d.akts), 0) <> 30
      `)
    ).rows;

    const zeroAgno = (
      await pool.query(`SELECT COUNT(*)::INT AS c FROM ogrenci WHERE agno IS NULL OR agno <= 0`)
    ).rows[0].c;

    const hundredPctCourses = (
      await pool.query(`
        SELECT derskodu, dersadi, kayitliogrenci::INT, sinifortalamasi, gecensayisi::INT, kalansayisi::INT
        FROM vw_dersbasariozeti
        WHERE kayitliogrenci > 0 AND kalansayisi = 0
        ORDER BY derskodu
      `)
    ).rows;

    const newCoursesSummary = (
      await pool.query(`
        SELECT v.derskodu, v.kayitliogrenci::INT, v.sinifortalamasi, v.gecensayisi::INT, v.kalansayisi::INT,
               ROUND((v.gecensayisi::NUMERIC / NULLIF(v.kayitliogrenci, 0)) * 100, 1) AS basari_pct
        FROM vw_dersbasariozeti v
        JOIN ders d ON d.derskodu = v.derskodu
        WHERE d.bolumkodu IN (2, 3) AND d.derskodu NOT IN ('MAT1161', 'MAT2171')
        ORDER BY v.derskodu
      `)
    ).rows;

    const abmCheck = (
      await pool.query(`
        SELECT COUNT(*)::INT AS abm_sayisi,
               (SELECT agno FROM ogrenci WHERE ogrencino = 230541001) AS irem_agno
        FROM ogrenci
        WHERE bolumkodu = 1
      `)
    ).rows[0];

    console.log("Bölüm & Sınıf Dağılımı:", JSON.stringify(deptGradeCounts));
    console.log("Toplam Öğrenci:", totalStudents, "| ABM:", JSON.stringify(abmCheck));
    console.log("Sınıf dışı ders kaydı:", crossGrade, "| Mat/Yaz bölüm dışı kayıt:", crossDeptNew);
    console.log("30 AKTS dışı öğrenci:", JSON.stringify(aktsViolations), "| AGNO<=0:", zeroAgno);
    console.log("vw_dersbasariozeti %100 başarılı ders sayısı:", hundredPctCourses.length, JSON.stringify(hundredPctCourses));
    console.log("Yeni 40 ders sayısı:", newCoursesSummary.length);
    console.log("Yeni ders min/max ort:", {
      minOrt: Math.min(...newCoursesSummary.map((r) => Number(r.sinifortalamasi))),
      maxOrt: Math.max(...newCoursesSummary.map((r) => Number(r.sinifortalamasi))),
      minPct: Math.min(...newCoursesSummary.map((r) => Number(r.basari_pct))),
      maxPct: Math.max(...newCoursesSummary.map((r) => Number(r.basari_pct))),
    });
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
