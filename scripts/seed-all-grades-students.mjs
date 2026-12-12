/**
 * RTÜ ÖBS — 1., 3. ve 4. Sınıflara 27 Benzersiz Öğrenci, Ders Kayıtları,
 * Sonuçlandırılmış Sınav Notları ve Devamsızlık Kayıtları (İdempotent)
 *
 * Korunanlar:
 * - Mevcut 9 adet 2. sınıf öğrencisi (230541001–230541009),
 *   ders kayıtları, sınav sonuçları, devamsızlıkları, AGNO değerleri
 *   ve 2. sınıf Şube 2 ders programı oturumları kesinlikle değiştirilmez.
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

const MISSING_COURSES = [
  { dersKodu: "FİZ1111", dersAdi: "Fizik-I", kredi: 4, akts: 6, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "FİZ1105", dersAdi: "Fizik Laboratuvarı-I", kredi: 2, akts: 2, zorunluMu: true, bolumKodu: 1 },
  { dersKodu: "SSD3101", dersAdi: "Sosyal Seçmeli Ders-III", kredi: 3, akts: 3, zorunluMu: false, bolumKodu: 1 },
];

// Mevcut hocaların 4 dolu / 1 boş gün kuralını bozmayan, çakışmasız oturumlar:
// - 1017 (mat.hoca): dolu günler Pazartesi, Salı, Çarşamba, Perşembe (Cuma boş)
// - 1016 (mkkarakutuk): dolu günler Pazartesi, Salı, Çarşamba, Cuma (Perşembe boş)
// - 1018 (ortak.hoca): dolu günler Pazartesi, Salı, Çarşamba, Perşembe (Cuma boş)
const NEW_SCHEDULE_SESSIONS = [
  { dersKodu: "FİZ1111", sicilNo: 1017, gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "B102 (Ortak)" },
  { dersKodu: "FİZ1105", sicilNo: 1016, gun: "Pazartesi", bas: "15:15", bit: "17:00", derslik: "Fizik Lab (Ortak)" },
  { dersKodu: "SSD3101", sicilNo: 1018, gun: "Salı", bas: "13:15", bit: "15:00", derslik: "Uzaktan Eğitim (UE)" },
];

const GRADE1_STUDENTS = [
  { ogrenciNo: 240541001, ad: "Zeynep", soyad: "Karaca", dogum: "2006-03-14", kayit: "2026-09-14", sinif: 1 },
  { ogrenciNo: 240541002, ad: "Emirhan", soyad: "Yıldız", dogum: "2006-07-22", kayit: "2026-09-14", sinif: 1 },
  { ogrenciNo: 240541003, ad: "Elif Nur", soyad: "Demirtaş", dogum: "2006-05-09", kayit: "2026-09-14", sinif: 1 },
  { ogrenciNo: 240541004, ad: "Furkan", soyad: "Arslan", dogum: "2006-11-02", kayit: "2026-09-14", sinif: 1 },
  { ogrenciNo: 240541005, ad: "Sude Naz", soyad: "Polat", dogum: "2006-01-27", kayit: "2026-09-14", sinif: 1 },
  { ogrenciNo: 240541006, ad: "Kerem Can", soyad: "Şimşek", dogum: "2006-08-19", kayit: "2026-09-14", sinif: 1 },
  { ogrenciNo: 240541007, ad: "Ayşe Gül", soyad: "Koç", dogum: "2006-04-06", kayit: "2026-09-14", sinif: 1 },
  { ogrenciNo: 240541008, ad: "Batuhan", soyad: "Özdemir", dogum: "2006-09-30", kayit: "2026-09-14", sinif: 1 },
  { ogrenciNo: 240541009, ad: "Defne", soyad: "Aydın", dogum: "2006-12-11", kayit: "2026-09-14", sinif: 1 },
];

const GRADE3_STUDENTS = [
  { ogrenciNo: 220541001, ad: "Burak", soyad: "Yılmazer", dogum: "2004-02-18", kayit: "2023-09-18", sinif: 3 },
  { ogrenciNo: 220541002, ad: "Ece Su", soyad: "Korkmaz", dogum: "2004-06-25", kayit: "2023-09-18", sinif: 3 },
  { ogrenciNo: 220541003, ad: "Yunus Emre", soyad: "Güler", dogum: "2004-04-12", kayit: "2023-09-18", sinif: 3 },
  { ogrenciNo: 220541004, ad: "Melisa", soyad: "Aksoy", dogum: "2004-10-03", kayit: "2023-09-18", sinif: 3 },
  { ogrenciNo: 220541005, ad: "Arda", soyad: "Kılıç", dogum: "2004-01-15", kayit: "2023-09-18", sinif: 3 },
  { ogrenciNo: 220541006, ad: "Ceren", soyad: "Çetin", dogum: "2004-08-28", kayit: "2023-09-18", sinif: 3 },
  { ogrenciNo: 220541007, ad: "Mertcan", soyad: "Öztürk", dogum: "2004-05-19", kayit: "2023-09-18", sinif: 3 },
  { ogrenciNo: 220541008, ad: "İlayda", soyad: "Kurt", dogum: "2004-11-21", kayit: "2023-09-18", sinif: 3 },
  { ogrenciNo: 220541009, ad: "Kaan", soyad: "Tekin", dogum: "2004-07-07", kayit: "2023-09-18", sinif: 3 },
];

const GRADE4_STUDENTS = [
  { ogrenciNo: 210541001, ad: "Alperen", soyad: "Başaran", dogum: "2003-03-09", kayit: "2022-09-12", sinif: 4 },
  { ogrenciNo: 210541002, ad: "Beyza Nur", soyad: "Kaplan", dogum: "2003-09-14", kayit: "2022-09-12", sinif: 4 },
  { ogrenciNo: 210541003, ad: "Berat Caner", soyad: "Uçar", dogum: "2003-01-23", kayit: "2022-09-12", sinif: 4 },
  { ogrenciNo: 210541004, ad: "Yağmur", soyad: "Sarı", dogum: "2003-06-16", kayit: "2022-09-12", sinif: 4 },
  { ogrenciNo: 210541005, ad: "Emir Kaan", soyad: "Bulut", dogum: "2003-04-29", kayit: "2022-09-12", sinif: 4 },
  { ogrenciNo: 210541006, ad: "Selin", soyad: "Çakır", dogum: "2003-10-11", kayit: "2022-09-12", sinif: 4 },
  { ogrenciNo: 210541007, ad: "Umut Eren", soyad: "Yücel", dogum: "2003-02-04", kayit: "2022-09-12", sinif: 4 },
  { ogrenciNo: 210541008, ad: "Nisa Nur", soyad: "Şen", dogum: "2003-08-18", kayit: "2022-09-12", sinif: 4 },
  { ogrenciNo: 210541009, ad: "Enes Malik", soyad: "Erdoğan", dogum: "2003-12-05", kayit: "2022-09-12", sinif: 4 },
];

const GRADE1_COURSES = [
  "ABM1101",
  "ABM1103",
  "ABM1105",
  "MAT1161",
  "TRD109",
  "YDİ107",
  "FİZ1111",
  "FİZ1105",
]; // 5+5+2+6+2+2+6+2 = 30 AKTS

const GRADE3_CORE = ["ABM3101", "ABM3103", "ABM3105", "ABM3107", "SSD3101"]; // 4+4+4+3+3 = 18 AKTS
const GRADE3_ELECTIVE_COMBOS = [
  ["ABM3109", "ABM3111"],
  ["ABM3111", "ABM3115"],
  ["ABM3115", "ABM3119"],
  ["ABM3119", "ABM3123"],
  ["ABM3123", "ABM3125"],
  ["ABM3125", "ABM3109"],
  ["ABM3109", "ABM3115"],
  ["ABM3111", "ABM3123"],
  ["ABM3119", "ABM3125"],
]; // Her biri 2x6 = 12 AKTS -> Toplam 30 AKTS

const GRADE4_CORE = ["ABM4109", "ABM4111"]; // 3+3 = 6 AKTS
const GRADE4_ELECTIVES = [
  "ABM4113",
  "ABM4117",
  "ABM4119",
  "ABM4121",
  "ABM4123",
  "ABM4125",
  "ABM4127",
  "ABM4145",
  "ABM4147",
]; // Her öğrenciye 4x6 = 24 AKTS -> Toplam 30 AKTS

// 9 başarı profili: en yüksek (~3.75-3.85) -> en düşük (~1.85-1.95)
// Trigger eşikleri: AA>=80, BA>=74, BB>=66, CB>=60, CC>=54, DC>=48, DD>=44, FF<44 (veya v_eff<40)
const GRADE_PROFILES = [
  // 0: Yüksek onur (~3.78)
  [
    { vize: 86, final: 90, but: null },
    { vize: 82, final: 88, but: null },
    { vize: 78, final: 84, but: null },
    { vize: 72, final: 78, but: null },
    { vize: 90, final: 92, but: null },
    { vize: 84, final: 86, but: null },
    { vize: 76, final: 85, but: null },
    { vize: 88, final: 84, but: null },
  ],
  // 1: Onur (~3.45)
  [
    { vize: 80, final: 84, but: null },
    { vize: 74, final: 78, but: null },
    { vize: 82, final: 86, but: null },
    { vize: 68, final: 74, but: null },
    { vize: 76, final: 82, but: null },
    { vize: 70, final: 76, but: null },
    { vize: 85, final: 88, but: null },
    { vize: 74, final: 80, but: null },
  ],
  // 2: İyi (~3.15)
  [
    { vize: 74, final: 80, but: null },
    { vize: 66, final: 72, but: null },
    { vize: 80, final: 85, but: null },
    { vize: 62, final: 68, but: null },
    { vize: 72, final: 76, but: null },
    { vize: 78, final: 82, but: null },
    { vize: 64, final: 70, but: null },
    { vize: 75, final: 79, but: null },
  ],
  // 3: Orta-Üstü (~2.85, 1 ders bütünleme ile CB)
  [
    { vize: 68, final: 74, but: null },
    { vize: 64, final: 34, but: 64 },
    { vize: 78, final: 82, but: null },
    { vize: 58, final: 62, but: null },
    { vize: 72, final: 76, but: null },
    { vize: 66, final: 70, but: null },
    { vize: 74, final: 78, but: null },
    { vize: 60, final: 68, but: null },
  ],
  // 4: Orta (~2.60, 1 ders bütünleme ile CC)
  [
    { vize: 62, final: 68, but: null },
    { vize: 74, final: 78, but: null },
    { vize: 54, final: 36, but: 60 },
    { vize: 66, final: 70, but: null },
    { vize: 56, final: 62, but: null },
    { vize: 70, final: 74, but: null },
    { vize: 58, final: 64, but: null },
    { vize: 60, final: 66, but: null },
  ],
  // 5: Dengeli (~2.40, 1 ders DC)
  [
    { vize: 58, final: 64, but: null },
    { vize: 68, final: 72, but: null },
    { vize: 50, final: 54, but: null },
    { vize: 48, final: 52, but: null },
    { vize: 76, final: 82, but: null },
    { vize: 56, final: 60, but: null },
    { vize: 62, final: 68, but: null },
    { vize: 52, final: 58, but: null },
  ],
  // 6: Sınırda Geçen (~2.18, 1 FF + 1 bütten DC)
  [
    { vize: 52, final: 58, but: null },
    { vize: 64, final: 68, but: null },
    { vize: 38, final: 34, but: null },
    { vize: 58, final: 64, but: null },
    { vize: 70, final: 76, but: null },
    { vize: 50, final: 32, but: 52 },
    { vize: 54, final: 60, but: null },
    { vize: 60, final: 66, but: null },
  ],
  // 7: Düşük-Orta (~2.02, 1 FF + DD)
  [
    { vize: 48, final: 54, but: null },
    { vize: 60, final: 64, but: null },
    { vize: 44, final: 48, but: null },
    { vize: 36, final: 32, but: 35 },
    { vize: 68, final: 74, but: null },
    { vize: 54, final: 58, but: null },
    { vize: 50, final: 56, but: null },
    { vize: 58, final: 62, but: null },
  ],
  // 8: Riskli (~1.88, 1 FF + 1 bütten DD + DC)
  [
    { vize: 46, final: 52, but: null },
    { vize: 58, final: 62, but: null },
    { vize: 35, final: 30, but: null },
    { vize: 48, final: 34, but: 46 },
    { vize: 66, final: 70, but: null },
    { vize: 52, final: 58, but: null },
    { vize: 45, final: 49, but: null },
    { vize: 56, final: 60, but: null },
  ],
];

function coursesForStudent(sinif, idx) {
  if (sinif === 1) return GRADE1_COURSES;
  if (sinif === 3) return [...GRADE3_CORE, ...GRADE3_ELECTIVE_COMBOS[idx]];
  if (sinif === 4) {
    const electives = [
      GRADE4_ELECTIVES[idx],
      GRADE4_ELECTIVES[(idx + 1) % 9],
      GRADE4_ELECTIVES[(idx + 3) % 9],
      GRADE4_ELECTIVES[(idx + 6) % 9],
    ];
    return [...GRADE4_CORE, ...electives];
  }
  throw new Error(`Beklenmeyen sınıf: ${sinif}`);
}

const ABSENCE_DATES = [
  "2026-10-12",
  "2026-10-19",
  "2026-11-04",
  "2026-11-11",
  "2026-11-25",
  "2026-12-02",
];

async function main() {
  const pool = new Pool({
    connectionString: loadDatabaseUrl(),
    ssl: { rejectUnauthorized: false },
  });

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Eksik dersleri ekle
    for (const d of MISSING_COURSES) {
      await client.query(
        `INSERT INTO ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (derskodu) DO NOTHING`,
        [d.dersKodu, d.dersAdi, d.kredi, d.akts, d.zorunluMu, d.bolumKodu]
      );
    }

    // 2. Yeni 3 dersin ders_programi oturumlarını çakışma kontrolü ile ekle
    const existingSchedule = (
      await client.query(`
        SELECT derskodu, sicilno, gun,
               TO_CHAR(baslangicsaati, 'HH24:MI') AS bas,
               TO_CHAR(bitissaati, 'HH24:MI') AS bit,
               derslikkodu
        FROM ders_programi
      `)
    ).rows;

    for (const s of NEW_SCHEDULE_SESSIONS) {
      const alreadyExists = existingSchedule.some(
        (r) =>
          r.derskodu === s.dersKodu &&
          r.sicilno === s.sicilNo &&
          r.gun === s.gun &&
          r.bas === s.bas
      );
      if (alreadyExists) continue;

      const teacherDays = new Set(
        existingSchedule.filter((r) => r.sicilno === s.sicilNo).map((r) => r.gun)
      );
      if (!teacherDays.has(s.gun)) {
        throw new Error(
          `Boş gün ihlali: sicilno=${s.sicilNo} için ${s.gun} boş günüdür.`
        );
      }

      const teacherConflict = existingSchedule.find(
        (r) =>
          r.sicilno === s.sicilNo &&
          r.gun === s.gun &&
          overlaps(r.bas, r.bit, s.bas, s.bit)
      );
      if (teacherConflict) {
        throw new Error(
          `Hoca çakışması: sicilno=${s.sicilNo} (${s.gun} ${s.bas}-${s.bit})`
        );
      }

      const newRoomKey = physicalRoomKey(s.derslik);
      if (newRoomKey) {
        const roomConflict = existingSchedule.find(
          (r) =>
            r.gun === s.gun &&
            physicalRoomKey(r.derslikkodu) === newRoomKey &&
            overlaps(r.bas, r.bit, s.bas, s.bit)
        );
        if (roomConflict) {
          throw new Error(
            `Derslik çakışması: ${newRoomKey} (${s.gun} ${s.bas}-${s.bit})`
          );
        }
      }

      await client.query(
        `INSERT INTO ders_programi
           (derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu)
         VALUES ($1, $2, '2026-2027', 'Güz', $3, $4::TIME, $5::TIME, $6)`,
        [s.dersKodu, s.sicilNo, s.gun, s.bas, s.bit, s.derslik]
      );

      existingSchedule.push({
        derskodu: s.dersKodu,
        sicilno: s.sicilNo,
        gun: s.gun,
        bas: s.bas,
        bit: s.bit,
        derslikkodu: s.derslik,
      });
    }

    // 3. 27 yeni öğrenciyi (1., 3., 4. sınıf), ders kayıtlarını, notları ve devamsızlıkları ekle
    const passwordHash = sha256("123456");
    const allNewStudents = [
      ...GRADE1_STUDENTS.map((s, idx) => ({ ...s, idx })),
      ...GRADE3_STUDENTS.map((s, idx) => ({ ...s, idx })),
      ...GRADE4_STUDENTS.map((s, idx) => ({ ...s, idx })),
    ];

    for (const st of allNewStudents) {
      const userRes = await client.query(
        `INSERT INTO kullanici (kullaniciadi, sifrehash, rol, aktifmi)
         VALUES ($1, $2, 'Ogrenci', TRUE)
         ON CONFLICT (kullaniciadi) DO UPDATE
           SET aktifmi = TRUE
         RETURNING kullaniciid`,
        [String(st.ogrenciNo), passwordHash]
      );
      const kullaniciId = userRes.rows[0].kullaniciid;

      await client.query(
        `INSERT INTO ogrenci
           (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu)
         VALUES ($1, $2, $3, $4, $5::DATE, $6::DATE, $7, 0.00, 1)
         ON CONFLICT (ogrencino) DO NOTHING`,
        [st.ogrenciNo, kullaniciId, st.ad, st.soyad, st.dogum, st.kayit, st.sinif]
      );

      const courses = coursesForStudent(st.sinif, st.idx);
      // Profil sırası: sınıfa göre hafif kaydırma ile doğal çeşitlilik
      const profileIdx = (st.idx + (st.sinif === 3 ? 1 : st.sinif === 4 ? 2 : 0)) % 9;
      const profile = GRADE_PROFILES[profileIdx];

      for (let cIdx = 0; cIdx < courses.length; cIdx++) {
        const dersKodu = courses[cIdx];

        const regInsert = await client.query(
          `INSERT INTO ders_kayit (ogrencino, derskodu, danismanonayi)
           VALUES ($1, $2, TRUE)
           ON CONFLICT (ogrencino, derskodu) DO NOTHING
           RETURNING kayitid`,
          [st.ogrenciNo, dersKodu]
        );

        let kayitId = regInsert.rows[0]?.kayitid;
        if (!kayitId) {
          const existingReg = await client.query(
            `SELECT kayitid FROM ders_kayit WHERE ogrencino = $1 AND derskodu = $2`,
            [st.ogrenciNo, dersKodu]
          );
          kayitId = existingReg.rows[0].kayitid;
        }

        const g = profile[cIdx % profile.length];
        await client.query(
          `INSERT INTO sinav_sonuc
             (kayitid, vizenotu, finalnotu, butnotu, sonuclandirildi, sonuclandirmatarihi)
           VALUES ($1, $2, $3, $4, TRUE, CURRENT_TIMESTAMP)
           ON CONFLICT (kayitid) DO NOTHING`,
          [kayitId, g.vize, g.final, g.but]
        );

        // Gerçekçi devamsızlık kayıtları (her öğrencide 2 farklı derse 2-4 saat, raporlu = FALSE)
        if ((cIdx + st.idx) % 4 === 0 && cIdx < 6) {
          const absDate = ABSENCE_DATES[(st.idx + cIdx) % ABSENCE_DATES.length];
          const hours = ((st.idx + cIdx) % 3) + 2; // 2, 3 veya 4 saat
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
    console.log("Seed işlemi başarıyla tamamlandı.");

    // 4. Kapsamlı SQL Doğrulama Raporu
    const classCounts = (
      await pool.query(`
        SELECT sinif, COUNT(*)::INT AS adet,
               ROUND(MIN(agno), 2) AS min_agno,
               ROUND(AVG(agno), 2) AS avg_agno,
               ROUND(MAX(agno), 2) AS max_agno
        FROM ogrenci
        GROUP BY sinif
        ORDER BY sinif
      `)
    ).rows;

    const crossGradeViolations = (
      await pool.query(`
        SELECT COUNT(*)::INT AS ihlal
        FROM ders_kayit dk
        JOIN ogrenci o ON o.ogrencino = dk.ogrencino
        WHERE SUBSTRING(dk.derskodu FROM '[0-9]')::INT <> o.sinif
      `)
    ).rows[0].ihlal;

    const aktsMismatch = (
      await pool.query(`
        SELECT o.ogrencino, o.sinif, COALESCE(SUM(d.akts), 0)::INT AS toplam_akts
        FROM ogrenci o
        LEFT JOIN ders_kayit dk ON dk.ogrencino = o.ogrencino
        LEFT JOIN ders d ON d.derskodu = dk.derskodu
        GROUP BY o.ogrencino, o.sinif
        HAVING COALESCE(SUM(d.akts), 0) <> 30
      `)
    ).rows;

    const zeroAgnoCount = (
      await pool.query(`
        SELECT COUNT(*)::INT AS sifir_agno
        FROM ogrenci
        WHERE agno IS NULL OR agno <= 0
      `)
    ).rows[0].sifir_agno;

    const secondYearCheck = (
      await pool.query(`
        SELECT ogrencino, ad, soyad, agno
        FROM ogrenci
        WHERE sinif = 2
        ORDER BY ogrencino
      `)
    ).rows;

    const teacherDayCounts = (
      await pool.query(`
        SELECT a.sicilno, COUNT(DISTINCT dp.gun)::INT AS dolu_gun
        FROM akademisyen a
        LEFT JOIN ders_programi dp ON dp.sicilno = a.sicilno
        GROUP BY a.sicilno
        HAVING COUNT(DISTINCT dp.gun) <> 4
      `)
    ).rows;

    const teacherConflicts = (
      await pool.query(`
        SELECT COUNT(*)::INT AS cakis
        FROM ders_programi a
        JOIN ders_programi b
          ON a.programid < b.programid
         AND a.sicilno = b.sicilno
         AND a.gun = b.gun
         AND a.baslangicsaati < b.bitissaati
         AND b.baslangicsaati < a.bitissaati
      `)
    ).rows[0].cakis;

    const roomConflicts = (
      await pool.query(`
        SELECT COUNT(*)::INT AS cakis
        FROM ders_programi a
        JOIN ders_programi b
          ON a.programid < b.programid
         AND a.gun = b.gun
         AND SPLIT_PART(a.derslikkodu, '(', 1) = SPLIT_PART(b.derslikkodu, '(', 1)
         AND SPLIT_PART(a.derslikkodu, '(', 1) NOT LIKE 'Uzaktan Eğitim%'
         AND a.baslangicsaati < b.bitissaati
         AND b.baslangicsaati < a.bitissaati
      `)
    ).rows[0].cakis;

    const viewSummary = (
      await pool.query(`
        SELECT derskodu, kayitliogrenci::INT, sinifortalamasi, gecensayisi::INT, kalansayisi::INT
        FROM vw_dersbasariozeti
        ORDER BY derskodu
      `)
    ).rows;

    const zeroCourseView = viewSummary.filter((r) => r.kayitliogrenci === 0);

    console.log("Sınıf bazlı özet:", JSON.stringify(classCounts));
    console.log("Sınıf dışı ders kaydı ihlali:", crossGradeViolations);
    console.log("30 AKTS dışı öğrenci:", JSON.stringify(aktsMismatch));
    console.log("AGNO <= 0 öğrenci sayısı:", zeroAgnoCount);
    console.log("2. sınıf ilk öğrenci kontrol:", JSON.stringify(secondYearCheck[0]));
    console.log("4 dolu gün dışı akademisyen:", JSON.stringify(teacherDayCounts));
    console.log("Hoca çakışması:", teacherConflicts, "Derslik çakışması:", roomConflicts);
    console.log("vw_dersbasariozeti satır:", viewSummary.length, "Kayıtsız ders:", JSON.stringify(zeroCourseView));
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
