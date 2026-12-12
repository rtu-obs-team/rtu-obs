/**
 * RTÜ ÖBS — Matematik & Yazılım Mühendisliği Akademisyenleri ve
 * 2026-2027 Güz Haftalık Ders Programları (İdempotent)
 *
 * Korunanlar:
 * - Adli Bilişim Mühendisliği (bolumkodu=1) öğrencileri, notları, AGNO'ları
 *   ve mevcut ABM ders_programi oturumları (Şube 2 dahil) kesinlikle korunur.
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

const NEW_INSTRUCTORS = [
  // Matematik (bolumkodu = 3)
  { sicilNo: 2001, username: "meaydin", unvan: "Prof. Dr.", ad: "Mustafa Emre", soyad: "Aydın", brans: "Geometri", bolum: 3 },
  { sicilNo: 2002, username: "hkemaloglu", unvan: "Prof. Dr.", ad: "Hülya", soyad: "Kemaloğlu", brans: "Analiz ve Fonksiyonlar Teorisi", bolum: 3 },
  { sicilNo: 2003, username: "zkyuzbasi", unvan: "Doç. Dr.", ad: "Zühal", soyad: "Küçükarslan Yüzbaşı", brans: "Diferansiyel Geometri", bolum: 3 },
  { sicilNo: 2004, username: "vasil", unvan: "Doç. Dr.", ad: "Veli", soyad: "Asıl", brans: "Lineer Cebir", bolum: 3 },
  { sicilNo: 2005, username: "myyilmaz", unvan: "Prof. Dr.", ad: "Mehmet Yıldırım", soyad: "Yılmaz", brans: "Cebir ve Sayılar Teorisi", bolum: 3 },
  { sicilNo: 2006, username: "eyilmaz", unvan: "Prof. Dr.", ad: "Etibar", soyad: "Yılmaz", brans: "Fonksiyonel Analiz", bolum: 3 },
  { sicilNo: 2007, username: "cbektas", unvan: "Doç. Dr.", ad: "Çiğdem", soyad: "Bektaş", brans: "Topoloji", bolum: 3 },
  { sicilNo: 2008, username: "haltinok", unvan: "Prof. Dr.", ad: "Hıfsı", soyad: "Altınok", brans: "Analiz ve Fonksiyonlar Teorisi", bolum: 3 },
  { sicilNo: 2009, username: "sakpinar", unvan: "Dr. Öğr. Üyesi", ad: "Serkan", soyad: "Akpınar", brans: "Genel Fizik ve Mekanik", bolum: 3 },
  { sicilNo: 2010, username: "ayokus", unvan: "Doç. Dr.", ad: "Asıf", soyad: "Yokuş", brans: "Adi Diferansiyel Denklemler", bolum: 3 },
  { sicilNo: 2011, username: "kfirildak", unvan: "Öğr. Gör.", ad: "Kenan", soyad: "Fırıldak", brans: "Bilgisayar Bilimleri", bolum: 3 },
  { sicilNo: 2012, username: "minc", unvan: "Prof. Dr.", ad: "Mustafa", soyad: "İnç", brans: "Kısmi Diferansiyel Denklemler", bolum: 3 },
  { sicilNo: 2013, username: "gasuroglu", unvan: "Dr. Öğr. Üyesi", ad: "Gökhan", soyad: "Aşuroğlu", brans: "Cebir ve Sayılar Teorisi", bolum: 3 },
  { sicilNo: 2014, username: "ecavlakaslan", unvan: "Dr. Öğr. Üyesi", ad: "Esra", soyad: "Çavlak Aslan", brans: "Nümerik Analiz", bolum: 3 },
  { sicilNo: 2015, username: "aoogrenmis", unvan: "Prof. Dr.", ad: "Ahmet", soyad: "Öğrenmiş", brans: "Diferansiyel Geometri", bolum: 3 },
  { sicilNo: 2016, username: "tgulsen", unvan: "Doç. Dr.", ad: "Tuba", soyad: "Gülşen", brans: "Kompleks Fonksiyonlar Teorisi", bolum: 3 },
  { sicilNo: 2017, username: "hoztekin", unvan: "Prof. Dr.", ad: "Handan", soyad: "Öztekin", brans: "Diferansiyel Geometri", bolum: 3 },
  { sicilNo: 2018, username: "mbektas", unvan: "Prof. Dr.", ad: "Mahmut", soyad: "Bektaş", brans: "Uygulamalı Matematik", bolum: 3 },
  { sicilNo: 2019, username: "mtuz", unvan: "Doç. Dr.", ad: "Müjgan", soyad: "Tüz", brans: "Uygulamalı Matematik", bolum: 3 },
  { sicilNo: 2020, username: "atbugatekin", unvan: "Dr. Öğr. Üyesi", ad: "Ayşe Tuğba", soyad: "Buğatekin", brans: "Olasılık ve İstatistik", bolum: 3 },
  { sicilNo: 2021, username: "myeneroglu", unvan: "Dr. Öğr. Üyesi", ad: "Murat", soyad: "Yeneroğlu", brans: "Bilimsel Araştırma Teknikleri", bolum: 3 },

  // Yazılım Mühendisliği (bolumkodu = 2)
  { sicilNo: 3001, username: "okaraduman", unvan: "Dr. Öğr. Üyesi", ad: "Onur", soyad: "Karaduman", brans: "Algoritmalar ve Programlama", bolum: 2 },
  { sicilNo: 3002, username: "mtalo", unvan: "Doç. Dr.", ad: "Muhammed", soyad: "Talo", brans: "Sayısal Görüntü İşleme", bolum: 2 },
  { sicilNo: 3003, username: "sakyol", unvan: "Doç. Dr.", ad: "Sinan", soyad: "Akyol", brans: "Nesne Yönelimli Sistemler", bolum: 2 },
  { sicilNo: 3004, username: "egundogan", unvan: "Dr. Öğr. Üyesi", ad: "Esra", soyad: "Gündoğan", brans: "Yazılım Geçerleme ve Sınama", bolum: 2 },
  { sicilNo: 3005, username: "fatihdemir", unvan: "Doç. Dr.", ad: "Fatih", soyad: "Demir", brans: "Yazılım Gereksinimi ve Proje Yönetimi", bolum: 2 },
  { sicilNo: 3006, username: "ysantur", unvan: "Doç. Dr.", ad: "Yunus", soyad: "Santur", brans: "Yazılım Ekonomisi ve Yapay Zeka", bolum: 2 },
  { sicilNo: 3007, username: "irfankilic", unvan: "Dr. Öğr. Üyesi", ad: "İrfan", soyad: "Kılıç", brans: "Yazılım Mimarisi ve Ağlar", bolum: 2 },
  { sicilNo: 3008, username: "mturk", unvan: "Doç. Dr.", ad: "Mustafa", soyad: "Türk", brans: "Mantık Devreleri", bolum: 2 },
  { sicilNo: 3009, username: "satuncer", unvan: "Doç. Dr.", ad: "Seda Arslan", soyad: "Tuncer", brans: "Sayısal Yöntemler", bolum: 2 },
  { sicilNo: 3010, username: "y.aydin", unvan: "Dr. Öğr. Üyesi", ad: "Yavuz", soyad: "Aydın", brans: "Mobil Yazılım Geliştirme", bolum: 2 },
  { sicilNo: 3011, username: "balatas", unvan: "Prof. Dr.", ad: "Bilal", soyad: "Alataş", brans: "Programlama Dilleri ve Optimizasyon", bolum: 2 },
  { sicilNo: 3012, username: "fatihozyurt", unvan: "Doç. Dr.", ad: "Fatih", soyad: "Özyurt", brans: "Yapay Sinir Ağları", bolum: 2 },
];

const SESSIONS = [
  // ================= MATEMATİK — 1. SINIF =================
  { dersKodu: "MAT1109", username: "meaydin", gun: "Pazartesi", bas: "09:15", bit: "11:00", derslik: "A7" },
  { dersKodu: "MAT1101", username: "hkemaloglu", gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "A7" },
  { dersKodu: "MAT1107", username: "zkyuzbasi", gun: "Pazartesi", bas: "15:15", bit: "17:00", derslik: "A7" },
  { dersKodu: "MAT1101", username: "hkemaloglu", gun: "Salı", bas: "08:15", bit: "10:00", derslik: "A7" },
  { dersKodu: "MAT1107", username: "zkyuzbasi", gun: "Salı", bas: "10:15", bit: "12:00", derslik: "A7" },
  { dersKodu: "MAT1105", username: "vasil", gun: "Salı", bas: "13:15", bit: "15:00", derslik: "A7" },
  { dersKodu: "MAT1101", username: "hkemaloglu", gun: "Çarşamba", bas: "08:15", bit: "10:00", derslik: "A7" },
  { dersKodu: "MAT1103", username: "myyilmaz", gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "A7" },
  { dersKodu: "MAT1105", username: "vasil", gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "A8" },
  { dersKodu: "MAT1105", username: "vasil", gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "A7" },
  { dersKodu: "MAT1103", username: "myyilmaz", gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "A7" },
  { dersKodu: "MAT1109", username: "eyilmaz", gun: "Cuma", bas: "08:15", bit: "10:00", derslik: "A7" },

  // ================= MATEMATİK — 2. SINIF =================
  { dersKodu: "MAT2105", username: "cbektas", gun: "Pazartesi", bas: "09:15", bit: "11:00", derslik: "A8" },
  { dersKodu: "MAT2101", username: "haltinok", gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "A8" },
  { dersKodu: "MAT2107", username: "sakpinar", gun: "Salı", bas: "08:15", bit: "10:00", derslik: "Fiz.Lab" },
  { dersKodu: "MAT2109", username: "eyilmaz", gun: "Salı", bas: "10:15", bit: "12:00", derslik: "A8" },
  { dersKodu: "MAT2101", username: "haltinok", gun: "Salı", bas: "13:15", bit: "15:00", derslik: "A8" },
  { dersKodu: "MAT2105", username: "cbektas", gun: "Çarşamba", bas: "08:15", bit: "10:00", derslik: "A8" },
  { dersKodu: "MAT2103", username: "ayokus", gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "A8" },
  { dersKodu: "MAT2107", username: "sakpinar", gun: "Perşembe", bas: "08:15", bit: "10:00", derslik: "A8" },
  { dersKodu: "MAT2103", username: "ayokus", gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "A8" },
  { dersKodu: "MAT2101", username: "haltinok", gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "A8" },
  { dersKodu: "MAT2109", username: "kfirildak", gun: "Cuma", bas: "08:15", bit: "12:00", derslik: "K.S." },

  // ================= MATEMATİK — 3. SINIF =================
  { dersKodu: "MAT3107", username: "minc", gun: "Pazartesi", bas: "09:15", bit: "11:00", derslik: "A9" },
  { dersKodu: "MAT3105", username: "gasuroglu", gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "A9" },
  { dersKodu: "MAT3109", username: "ecavlakaslan", gun: "Pazartesi", bas: "15:15", bit: "17:00", derslik: "A9" },
  { dersKodu: "MAT3109", username: "ecavlakaslan", gun: "Salı", bas: "10:15", bit: "12:00", derslik: "Enf. Lb." },
  { dersKodu: "MAT3101", username: "aoogrenmis", gun: "Salı", bas: "13:15", bit: "15:00", derslik: "A9" },
  { dersKodu: "MAT3103", username: "tgulsen", gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "A9" },
  { dersKodu: "MAT3101", username: "aoogrenmis", gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "A7" },
  { dersKodu: "MAT3103", username: "tgulsen", gun: "Perşembe", bas: "08:15", bit: "10:00", derslik: "A9" },
  { dersKodu: "MAT3107", username: "minc", gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "A9" },
  { dersKodu: "MAT3109", username: "kfirildak", gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "Enf. Lb." },
  { dersKodu: "MAT3105", username: "gasuroglu", gun: "Cuma", bas: "13:15", bit: "17:00", derslik: "K.S." },

  // ================= MATEMATİK — 4. SINIF =================
  { dersKodu: "MAT4103", username: "hoztekin", gun: "Pazartesi", bas: "13:15", bit: "15:00", derslik: "K.S." },
  { dersKodu: "MAT4105", username: "hkemaloglu", gun: "Pazartesi", bas: "15:15", bit: "17:00", derslik: "A8" },
  { dersKodu: "MAT4105", username: "mbektas", gun: "Salı", bas: "08:15", bit: "10:00", derslik: "A9" },
  { dersKodu: "MAT4107", username: "mbektas", gun: "Salı", bas: "10:15", bit: "12:00", derslik: "A9" },
  { dersKodu: "MAT4101", username: "eyilmaz", gun: "Salı", bas: "13:15", bit: "15:00", derslik: "K.S." },
  { dersKodu: "MAT4101", username: "eyilmaz", gun: "Çarşamba", bas: "08:15", bit: "10:00", derslik: "A9" },
  { dersKodu: "MAT4107", username: "mtuz", gun: "Çarşamba", bas: "10:15", bit: "12:00", derslik: "K.S." },
  { dersKodu: "MAT4109", username: "atbugatekin", gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "K.S." },
  { dersKodu: "MAT4109", username: "myeneroglu", gun: "Perşembe", bas: "08:15", bit: "10:00", derslik: "K.S." },
  { dersKodu: "MAT4103", username: "hoztekin", gun: "Perşembe", bas: "13:15", bit: "15:00", derslik: "A9" },
  { dersKodu: "MAT4107", username: "mtuz", gun: "Perşembe", bas: "15:15", bit: "17:00", derslik: "A9" },

  // ================= YAZILIM MÜHENDİSLİĞİ — 1. SINIF =================
  { dersKodu: "YAZ1103", username: "mat.hoca", gun: "Pazartesi", bas: "10:30", bit: "12:15", derslik: "Amfi-1" },
  { dersKodu: "YAZ1105", username: "sakpinar", gun: "Pazartesi", bas: "12:15", bit: "14:00", derslik: "Amfi-4" },
  { dersKodu: "YAZ1103", username: "mat.hoca", gun: "Salı", bas: "10:30", bit: "12:15", derslik: "Amfi-1" },
  { dersKodu: "YAZ1109", username: "okaraduman", gun: "Salı", bas: "12:15", bit: "14:00", derslik: "PC-Lab" },
  { dersKodu: "YAZ1105", username: "sakpinar", gun: "Salı", bas: "15:15", bit: "17:00", derslik: "Amfi-1" },
  { dersKodu: "YAZ1105", username: "sakpinar", gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "Fizik Lab" },
  { dersKodu: "YAZ1107", username: "mtalo", gun: "Perşembe", bas: "08:15", bit: "10:00", derslik: "Amfi-1" },
  { dersKodu: "YAZ1101", username: "okaraduman", gun: "Perşembe", bas: "12:15", bit: "15:00", derslik: "Amfi-4" },
  { dersKodu: "YAZ1101", username: "okaraduman", gun: "Perşembe", bas: "16:15", bit: "18:00", derslik: "PC-Lab" },

  // ================= YAZILIM MÜHENDİSLİĞİ — 2. SINIF =================
  { dersKodu: "YAZ2101", username: "sakyol", gun: "Pazartesi", bas: "12:15", bit: "15:00", derslik: "Amfi-1" },
  { dersKodu: "YAZ2103", username: "sakyol", gun: "Salı", bas: "09:15", bit: "12:00", derslik: "Amfi-2" },
  { dersKodu: "YAZ2101", username: "sakyol", gun: "Salı", bas: "13:15", bit: "15:00", derslik: "Amfi-1" },
  { dersKodu: "YAZ2109", username: "mat.hoca", gun: "Çarşamba", bas: "08:15", bit: "10:00", derslik: "Amfi-1" },
  { dersKodu: "YAZ2103", username: "egundogan", gun: "Çarşamba", bas: "10:15", bit: "13:00", derslik: "Amfi-1" },
  { dersKodu: "YAZ2105", username: "ortak.hoca", gun: "Çarşamba", bas: "13:15", bit: "15:00", derslik: "Amfi-2" },
  { dersKodu: "YAZ2109", username: "mat.hoca", gun: "Perşembe", bas: "10:15", bit: "12:00", derslik: "Amfi-1" },
  { dersKodu: "YAZ2107", username: "fatihdemir", gun: "Perşembe", bas: "13:15", bit: "16:00", derslik: "Amfi-2" },
  { dersKodu: "YAZ2105", username: "ysantur", gun: "Cuma", bas: "10:15", bit: "12:00", derslik: "Amfi-2" },

  // ================= YAZILIM MÜHENDİSLİĞİ — 3. SINIF =================
  { dersKodu: "YAZ3101", username: "irfankilic", gun: "Pazartesi", bas: "09:15", bit: "12:00", derslik: "Amfi-2" },
  { dersKodu: "YAZ3105", username: "mturk", gun: "Pazartesi", bas: "13:15", bit: "16:00", derslik: "Amfi-2" },
  { dersKodu: "YAZ3103", username: "irfankilic", gun: "Salı", bas: "09:15", bit: "12:00", derslik: "Amfi-4" },
  { dersKodu: "YAZ3105", username: "satuncer", gun: "Çarşamba", bas: "13:15", bit: "16:00", derslik: "Amfi-1" },
  { dersKodu: "YAZ3101", username: "irfankilic", gun: "Çarşamba", bas: "16:15", bit: "18:00", derslik: "PC-Lab" },
  { dersKodu: "YAZ3109", username: "y.aydin", gun: "Perşembe", bas: "13:15", bit: "16:00", derslik: "Amfi-1" },
  { dersKodu: "YAZ3109", username: "y.aydin", gun: "Perşembe", bas: "16:15", bit: "18:00", derslik: "PC-Lab 2" },
  { dersKodu: "YAZ3107", username: "balatas", gun: "Cuma", bas: "09:15", bit: "12:00", derslik: "Amfi-1" },
  { dersKodu: "YAZ3107", username: "egundogan", gun: "Cuma", bas: "16:15", bit: "18:00", derslik: "PC-Lab" },

  // ================= YAZILIM MÜHENDİSLİĞİ — 4. SINIF =================
  { dersKodu: "YAZ4101", username: "irfankilic", gun: "Pazartesi", bas: "13:15", bit: "16:00", derslik: "Amfi-3" },
  { dersKodu: "YAZ4105", username: "fatihozyurt", gun: "Salı", bas: "09:15", bit: "12:00", derslik: "Amfi-3" },
  { dersKodu: "YAZ4103", username: "egundogan", gun: "Salı", bas: "13:15", bit: "16:00", derslik: "Amfi-2" },
  { dersKodu: "YAZ4103", username: "egundogan", gun: "Salı", bas: "16:15", bit: "18:00", derslik: "PC-Lab" },
  { dersKodu: "YAZ4101", username: "egundogan", gun: "Çarşamba", bas: "08:15", bit: "10:00", derslik: "PC-Lab" },
  { dersKodu: "YAZ4107", username: "fatihdemir", gun: "Çarşamba", bas: "10:15", bit: "13:00", derslik: "Amfi-2" },
  { dersKodu: "YAZ4107", username: "y.aydin", gun: "Perşembe", bas: "09:15", bit: "12:00", derslik: "Amfi-2" },
  { dersKodu: "YAZ4105", username: "mtalo", gun: "Perşembe", bas: "13:15", bit: "16:00", derslik: "Amfi-3" },
  { dersKodu: "YAZ4109", username: "fatihozyurt", gun: "Cuma", bas: "08:15", bit: "12:00", derslik: "PC-Lab" },
  { dersKodu: "YAZ4109", username: "satuncer", gun: "Cuma", bas: "14:15", bit: "16:00", derslik: "Amfi-3" },
];

async function main() {
  const pool = new Pool({
    connectionString: loadDatabaseUrl(),
    ssl: { rejectUnauthorized: false },
  });

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. 33 yeni akademisyen (şifre: hoca123)
    const passwordHash = sha256("hoca123");
    for (const h of NEW_INSTRUCTORS) {
      const uRes = await client.query(
        `INSERT INTO kullanici (kullaniciadi, sifrehash, rol, aktifmi)
         VALUES ($1, $2, 'Akademisyen', TRUE)
         ON CONFLICT (kullaniciadi) DO UPDATE SET aktifmi = TRUE
         RETURNING kullaniciid`,
        [h.username, passwordHash]
      );
      const kullaniciId = uRes.rows[0].kullaniciid;
      const email = `${h.username}@rtu.edu.tr`;

      await client.query(
        `INSERT INTO akademisyen
           (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (sicilno) DO NOTHING`,
        [h.sicilNo, kullaniciId, h.unvan, h.ad, h.soyad, email, h.brans, h.bolum]
      );
    }

    // 2. Kullanıcı adı -> sicilno eşlemesi
    const acadRows = (
      await client.query(`
        SELECT a.sicilno, k.kullaniciadi
        FROM akademisyen a
        JOIN kullanici k ON k.kullaniciid = a.kullaniciid
      `)
    ).rows;
    const sicilByUsername = new Map(acadRows.map((r) => [r.kullaniciadi, r.sicilno]));

    // Mevcut program oturumlarını al (çakışma kontrolü + idempotentlik için)
    const existing = (
      await client.query(`
        SELECT derskodu, sicilno, gun,
               TO_CHAR(baslangicsaati, 'HH24:MI') AS bas,
               TO_CHAR(bitissaati, 'HH24:MI') AS bit,
               derslikkodu
        FROM ders_programi
      `)
    ).rows;

    for (const s of SESSIONS) {
      const sicilNo = sicilByUsername.get(s.username);
      if (!sicilNo) {
        throw new Error(`Akademisyen bulunamadı: ${s.username}`);
      }

      const dup = existing.some(
        (r) =>
          r.derskodu === s.dersKodu &&
          r.sicilno === sicilNo &&
          r.gun === s.gun &&
          r.bas === s.bas
      );
      if (dup) continue;

      const tConflict = existing.find(
        (r) =>
          r.sicilno === sicilNo &&
          r.gun === s.gun &&
          overlaps(r.bas, r.bit, s.bas, s.bit)
      );
      if (tConflict) {
        throw new Error(
          `Hoca çakışması: ${s.username} (${s.gun} ${s.bas}-${s.bit} vs ${tConflict.derskodu} ${tConflict.bas}-${tConflict.bit})`
        );
      }

      const rConflict = existing.find(
        (r) =>
          r.gun === s.gun &&
          r.derslikkodu === s.derslik &&
          overlaps(r.bas, r.bit, s.bas, s.bit)
      );
      if (rConflict) {
        throw new Error(
          `Derslik çakışması: ${s.derslik} (${s.gun} ${s.bas}-${s.bit} vs ${rConflict.derskodu} ${rConflict.bas}-${rConflict.bit})`
        );
      }

      await client.query(
        `INSERT INTO ders_programi
           (derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu)
         VALUES ($1, $2, '2026-2027', 'Güz', $3, $4::TIME, $5::TIME, $6)`,
        [s.dersKodu, sicilNo, s.gun, s.bas, s.bit, s.derslik]
      );

      existing.push({
        derskodu: s.dersKodu,
        sicilno: sicilNo,
        gun: s.gun,
        bas: s.bas,
        bit: s.bit,
        derslikkodu: s.derslik,
      });
    }

    await client.query("COMMIT");
    console.log("Matematik ve Yazılım Mühendisliği ders programları eklendi.");

    // 3. SQL Doğrulaması: 9 örnek öğrenci + akademisyen oturum sayıları
    const sampleStudents = [
      240141001, 230141001, 220141001, 210141001,
      240241001, 230241001, 220241001, 210241001,
      230541001,
    ];

    const studentChecks = (
      await pool.query(
        `SELECT o.ogrencino, b.bolumadi, o.sinif,
                COUNT(v.programid)::INT AS oturum_sayisi
         FROM ogrenci o
         JOIN bolum b ON b.bolumkodu = o.bolumkodu
         LEFT JOIN ders_kayit dk ON dk.ogrencino = o.ogrencino
         LEFT JOIN vw_haftalikdersprogrami v
           ON v.derskodu = dk.derskodu
          AND (o.bolumkodu <> 1 OR v.derslikkodu NOT ILIKE '%Şb.1%')
         WHERE o.ogrencino = ANY($1::INT[])
         GROUP BY o.ogrencino, b.bolumadi, o.sinif
         ORDER BY b.bolumadi, o.sinif`,
        [sampleStudents]
      )
    ).rows;

    const zeroInstructors = (
      await pool.query(`
        SELECT a.sicilno, k.kullaniciadi
        FROM akademisyen a
        JOIN kullanici k ON k.kullaniciid = a.kullaniciid
        LEFT JOIN ders_programi dp ON dp.sicilno = a.sicilno
        GROUP BY a.sicilno, k.kullaniciadi
        HAVING COUNT(dp.programid) = 0
      `)
    ).rows;

    const iremCheck = (
      await pool.query(`SELECT agno FROM ogrenci WHERE ogrencino = 230541001`)
    ).rows[0];

    console.log("Örnek öğrenci oturum sayıları:", JSON.stringify(studentChecks));
    console.log("Programı boş akademisyen:", JSON.stringify(zeroInstructors));
    console.log("230541001 AGNO:", iremCheck.agno);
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
