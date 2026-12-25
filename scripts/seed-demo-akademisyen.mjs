/**
 * RTÜ ÖBS — Demo Akademisyen (Doç. Dr. Tarık Karahan) Ekleme Betiği (İdempotent).
 *
 * Kullanım:
 *   node scripts/seed-demo-akademisyen.mjs              -> DRY-RUN (her şey çalışır, sonunda ROLLBACK)
 *   node scripts/seed-demo-akademisyen.mjs --dry-run    -> aynısı (açıkça)
 *   node scripts/seed-demo-akademisyen.mjs --apply      -> Değişiklikleri COMMIT eder
 *
 * Bağlantı: process.env.DATABASE_URL (yoksa .env.local içinden okunur). URL koda yazılmaz.
 *
 * Kurallar:
 * - Şema / trigger / view değişmez; diğer hocaların kullanıcı hesapları değişmez.
 * - ogrenci tablosunda YALNIZCA 240541009 (Defne Aydın) için danismanid = 1019 yapılır.
 * - 230541001 (İrem Erkan) öğrencisinin notu girilmemiş ABM1101 kaydı (ders_kayit + bağlı
 *   sinav_sonuc / devamsizlik) tek transaction içinde silinir; diğer kayıtlar, AGNO ve danışman
 *   değişmediği doğrulanır.
 * - Tarık Karahan 3 farklı derse girer: ABM1101 (1. sınıf), ABM2101 Bilgisayar Ağları (2. sınıf),
 *   ABM3111 Veri Bilimi (3. sınıf).
 * - Yalnızca ders_programi.sicilno (hoca) değişir; gün, saat, derslik ve öğrenci programı aynı kalır.
 * - Her programid, beklenen (ders, gün, saat) bilgisiyle doğrulanır; sapma varsa işlem iptal edilir.
 * - İşlem sonunda ABM'deki her akademisyenin tam 4 gün dersi olduğu ve hoca çakışması
 *   bulunmadığı doğrulanır; aksi hâlde ROLLBACK yapılır.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const APPLY = process.argv.includes("--apply") && !process.argv.includes("--dry-run");

// ---------------------------------------------------------------------------
// Bağlantı
// ---------------------------------------------------------------------------
function loadDatabaseUrl() {
  let raw = process.env.DATABASE_URL;
  if (!raw) {
    const envPath = path.resolve(process.cwd(), ".env.local");
    if (fs.existsSync(envPath)) {
      const line = fs
        .readFileSync(envPath, "utf8")
        .split(/\r?\n/)
        .find((l) => l.trim().startsWith("DATABASE_URL="));
      if (line) raw = line.slice(line.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "");
    }
  }
  if (!raw) throw new Error("DATABASE_URL tanımlı değil (ortam değişkeni veya .env.local).");
  const url = new URL(raw);
  url.searchParams.delete("sslmode");
  return url.toString();
}

// Projenin giriş mekanizmasıyla birebir aynı hash (lib/auth.ts -> sha256)
const sha256 = (text) => crypto.createHash("sha256").update(text, "utf8").digest("hex");

// ---------------------------------------------------------------------------
// Sabitler
// ---------------------------------------------------------------------------
const AKADEMISYEN = {
  kullaniciadi: "tkarahan",
  sicilno: 1019,
  unvan: "Doç. Dr.",
  ad: "Tarık",
  soyad: "Karahan",
  kurumsaleposta: "tkarahan@rota.edu.tr",
  brans: "Bilişim Sistemleri ve Programlama",
  bolumkodu: 1, // Adli Bilişim Mühendisliği
  sifre: "demosifrehoca",
};

const AKADEMIK_YIL = "2026-2027";
const DONEM = "Güz";

/**
 * Devredilecek oturumlar (hedef durum).
 * onceki: oturumun bu hocalardan birinde olmasına izin verilir (hedefteyse işlem yapılmaz),
 * ders/gun/bas: doğrulama bilgisi, yeni: oturumu üzerinde tutacak hoca.
 * 1019 = Tarık Karahan. 1006 (mkaya) ve 1016 (mkkarakutuk) boş kalan günlerini telafi eder.
 */
const TAKE_OVERS = [
  // ABM1101 Algoritma ve Programlama-I: Tarık Karahan 3 oturum tutar, 2 oturum mkkarakutuk'a döner
  { programid: 156, ders: "ABM1101", gun: "Pazartesi", bas: "08:30", onceki: [1016, 1019], yeni: 1019 },
  { programid: 179, ders: "ABM1101", gun: "Salı", bas: "15:15", onceki: [1016, 1019], yeni: 1016 },
  { programid: 185, ders: "ABM1101", gun: "Çarşamba", bas: "10:15", onceki: [1006, 1019], yeni: 1019 },
  { programid: 196, ders: "ABM1101", gun: "Çarşamba", bas: "13:15", onceki: [1016, 1019], yeni: 1016 },
  { programid: 199, ders: "ABM1101", gun: "Perşembe", bas: "10:15", onceki: [1006, 1019], yeni: 1019 },
  // ABM2101 Bilgisayar Ağları (2. sınıf) — yalnızca Şb.1 oturumları (2. sınıf Şb.2 programına dokunulmaz)
  { programid: 1, ders: "ABM2101", gun: "Pazartesi", bas: "10:15", onceki: [1007, 1019], yeni: 1019 },
  { programid: 16, ders: "ABM2101", gun: "Perşembe", bas: "15:15", onceki: [1014, 1019], yeni: 1019 },
  // ABM3111 Veri Bilimi (3. sınıf)
  { programid: 176, ders: "ABM3111", gun: "Salı", bas: "15:15", onceki: [1010, 1019], yeni: 1019 },
  // Telafi: mkaya (1006) -> Perşembe ve Cuma
  { programid: 197, ders: "ABM3105", gun: "Perşembe", bas: "10:15", onceki: [1004, 1006], yeni: 1006 },
  { programid: 217, ders: "ABM3101", gun: "Cuma", bas: "10:00", onceki: [1015, 1006], yeni: 1006 },
  // Telafi: mkkarakutuk (1016) -> Salı ve Çarşamba
  { programid: 174, ders: "ABM3107", gun: "Salı", bas: "13:15", onceki: [1011, 1016], yeni: 1016 },
  { programid: 184, ders: "ABM3105", gun: "Çarşamba", bas: "08:30", onceki: [1015, 1016], yeni: 1016 },
];

// İrem Erkan'ın (2. sınıf) notu girilmemiş ABM1101 ders kaydı temizlenir.
const IREM_ABM1101 = { ogrencino: 230541001, derskodu: "ABM1101" };

// Demo danışman bağlantısı: yalnızca bu öğrencinin danismanid değeri değişir.
const DEMO_OGRENCI = { ogrencino: 240541009, ad: "Defne", soyad: "Aydın", demoSifre: "demosifreogr" };

const log = (...a) => console.log(...a);

// ---------------------------------------------------------------------------
// Adımlar
// ---------------------------------------------------------------------------
async function ensureAccount(client) {
  const a = AKADEMISYEN;
  const hash = sha256(a.sifre);

  const existingUser = (
    await client.query(
      "SELECT kullaniciid, rol FROM kullanici WHERE kullaniciadi = $1",
      [a.kullaniciadi]
    )
  ).rows[0];

  let kullaniciid;
  if (existingUser) {
    if (existingUser.rol !== "Akademisyen") {
      throw new Error(`'${a.kullaniciadi}' kullanıcı adı başka bir rolle kayıtlı.`);
    }
    kullaniciid = existingUser.kullaniciid;
    log(`= kullanici zaten var: ${a.kullaniciadi} (kullaniciid=${kullaniciid})`);
  } else {
    kullaniciid =
      (await client.query("SELECT COALESCE(MAX(kullaniciid), 0) + 1 AS id FROM kullanici")).rows[0].id;
    await client.query(
      `INSERT INTO kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi)
       VALUES ($1, $2, $3, 'Akademisyen', TRUE)`,
      [kullaniciid, a.kullaniciadi, hash]
    );
    log(`+ kullanici eklendi: ${a.kullaniciadi} (kullaniciid=${kullaniciid})`);
  }

  const bySicil = (
    await client.query("SELECT sicilno, kullaniciid FROM akademisyen WHERE sicilno = $1", [a.sicilno])
  ).rows[0];
  if (bySicil) {
    if (bySicil.kullaniciid !== kullaniciid) {
      throw new Error(`sicilno ${a.sicilno} başka bir kullanıcıya ait.`);
    }
    log(`= akademisyen zaten var: sicilno=${a.sicilno}`);
  } else {
    const emailTaken = (
      await client.query("SELECT 1 FROM akademisyen WHERE kurumsaleposta = $1", [a.kurumsaleposta])
    ).rowCount;
    if (emailTaken) throw new Error(`${a.kurumsaleposta} başka bir akademisyende kayıtlı.`);
    await client.query(
      `INSERT INTO akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [a.sicilno, kullaniciid, a.unvan, a.ad, a.soyad, a.kurumsaleposta, a.brans, a.bolumkodu]
    );
    log(`+ akademisyen eklendi: sicilno=${a.sicilno}`);
  }
}

async function applyTakeOvers(client) {
  for (const t of TAKE_OVERS) {
    const row = (
      await client.query(
        `SELECT sicilno, derskodu, gun, to_char(baslangicsaati, 'HH24:MI') AS bas
         FROM ders_programi WHERE programid = $1 AND akademikyil = $2 AND donem = $3`,
        [t.programid, AKADEMIK_YIL, DONEM]
      )
    ).rows[0];
    if (!row) throw new Error(`programid ${t.programid} bulunamadı.`);
    if (row.derskodu !== t.ders || row.gun !== t.gun || row.bas !== t.bas) {
      throw new Error(
        `programid ${t.programid} beklenen oturumla uyuşmuyor (${row.derskodu} ${row.gun} ${row.bas}).`
      );
    }
    if (row.sicilno === t.yeni) {
      log(`= program ${t.programid} (${t.ders} ${t.gun} ${t.bas}) zaten ${t.yeni} üzerinde`);
      continue;
    }
    if (!t.onceki.includes(row.sicilno)) {
      throw new Error(`programid ${t.programid} beklenmeyen hocada (${row.sicilno}), işlem iptal.`);
    }
    await client.query("UPDATE ders_programi SET sicilno = $1 WHERE programid = $2", [t.yeni, t.programid]);
    log(`~ program ${t.programid} (${t.ders} ${t.gun} ${t.bas}): ${row.sicilno} -> ${t.yeni}`);
  }
}

/** İrem Erkan'ın notu girilmemiş ABM1101 kaydını bağlı satırlarla birlikte siler ve başka bir şeye dokunulmadığını doğrular. */
async function removeIremAbm1101(client) {
  const { ogrencino, derskodu } = IREM_ABM1101;
  const snapshot = async () => {
    const ogr = (
      await client.query("SELECT agno, danismanid, sinif FROM ogrenci WHERE ogrencino = $1", [ogrencino])
    ).rows[0];
    const kayitlar = (
      await client.query(
        `SELECT dk.kayitid, dk.derskodu, dk.danismanonayi, s.vizenotu, s.finalnotu, s.butnotu, s.ortalama,
                s.harfnotu, s.durum, s.sonuclandirildi,
                (SELECT COUNT(*)::int FROM devamsizlik v WHERE v.kayitid = dk.kayitid) AS devam
         FROM ders_kayit dk LEFT JOIN sinav_sonuc s ON s.kayitid = dk.kayitid
         WHERE dk.ogrencino = $1 AND dk.derskodu <> $2 ORDER BY dk.kayitid`,
        [ogrencino, derskodu]
      )
    ).rows;
    const akts = (
      await client.query(
        `SELECT COALESCE(SUM(d.akts), 0)::int AS akts, COUNT(*)::int AS ders_sayisi
         FROM ders_kayit dk JOIN ders d ON d.derskodu = dk.derskodu WHERE dk.ogrencino = $1`,
        [ogrencino]
      )
    ).rows[0];
    return { ogr, kayitlar, akts };
  };

  const before = await snapshot();
  const target = (
    await client.query(
      `SELECT dk.kayitid, s.vizenotu, s.finalnotu, s.butnotu, s.harfnotu,
              (SELECT COUNT(*)::int FROM devamsizlik v WHERE v.kayitid = dk.kayitid) AS devam
       FROM ders_kayit dk LEFT JOIN sinav_sonuc s ON s.kayitid = dk.kayitid
       WHERE dk.ogrencino = $1 AND dk.derskodu = $2`,
      [ogrencino, derskodu]
    )
  ).rows[0];

  if (!target) {
    log(`= ${ogrencino} için ${derskodu} kaydı zaten yok`);
  } else {
    if (
      target.vizenotu !== null || target.finalnotu !== null || target.butnotu !== null ||
      target.harfnotu !== null || target.devam > 0
    ) {
      throw new Error(`${derskodu} kaydında not/devamsızlık var; güvenlik gereği silinmedi.`);
    }
    await client.query("DELETE FROM sinav_sonuc WHERE kayitid = $1", [target.kayitid]);
    await client.query("DELETE FROM devamsizlik WHERE kayitid = $1", [target.kayitid]);
    const del = await client.query("DELETE FROM ders_kayit WHERE kayitid = $1", [target.kayitid]);
    if (del.rowCount !== 1) throw new Error("ders_kayit silme tam 1 satırı etkilemedi.");
    log(`- ${ogrencino} ${derskodu} ders_kayit silindi (kayitid=${target.kayitid})`);
  }

  const after = await snapshot();
  const stillThere = (
    await client.query("SELECT 1 FROM ders_kayit WHERE ogrencino = $1 AND derskodu = $2", [ogrencino, derskodu])
  ).rowCount;
  const abm1101Count = (
    await client.query("SELECT COUNT(*)::int AS n FROM ders_kayit WHERE derskodu = $1", [derskodu])
  ).rows[0].n;

  log("\n— İrem Erkan (230541001) kayıt doğrulaması —");
  console.table([
    { alan: "AGNO (önce)", deger: before.ogr.agno },
    { alan: "AGNO (sonra)", deger: after.ogr.agno },
    { alan: "Danışman (sonra)", deger: after.ogr.danismanid },
    { alan: "Ders sayısı / AKTS (önce)", deger: `${before.akts.ders_sayisi} / ${before.akts.akts}` },
    { alan: "Ders sayısı / AKTS (sonra)", deger: `${after.akts.ders_sayisi} / ${after.akts.akts}` },
    { alan: `Toplam ${derskodu} kaydı (tüm öğrenciler)`, deger: abm1101Count },
  ]);
  console.table(
    after.kayitlar.map((k) => ({ kayitid: k.kayitid, ders: k.derskodu, ort: k.ortalama, harf: k.harfnotu, durum: k.durum }))
  );

  if (stillThere) throw new Error(`${derskodu} kaydı hâlâ mevcut.`);
  if (JSON.stringify(before.kayitlar) !== JSON.stringify(after.kayitlar)) {
    throw new Error("İrem Erkan'ın diğer ders/not kayıtları değişti, işlem iptal.");
  }
  if (String(before.ogr.agno) !== String(after.ogr.agno) || before.ogr.danismanid !== after.ogr.danismanid) {
    throw new Error("İrem Erkan'ın AGNO'su veya danışmanı değişti, işlem iptal.");
  }
}

/** Tarık Karahan'ın ders dağılımını raporlar; ABM1101 + ABM2101 + ABM3111 şartını doğrular. */
async function verifyCourseSpread(client) {
  const rows = (
    await client.query(
      `SELECT p.derskodu, d.dersadi, COUNT(*)::int AS oturum,
              string_agg(p.gun || ' ' || to_char(p.baslangicsaati, 'HH24:MI') || '-' || to_char(p.bitissaati, 'HH24:MI'),
                         ' | ' ORDER BY p.gun, p.baslangicsaati) AS oturumlar
       FROM ders_programi p JOIN ders d ON d.derskodu = p.derskodu
       WHERE p.sicilno = $1 AND p.akademikyil = $2 AND p.donem = $3
       GROUP BY p.derskodu, d.dersadi ORDER BY p.derskodu`,
      [AKADEMISYEN.sicilno, AKADEMIK_YIL, DONEM]
    )
  ).rows;
  log("\n— Tarık Karahan ders dağılımı —");
  console.table(rows);
  const codes = rows.map((r) => r.derskodu);
  if (!(codes.includes("ABM1101") && codes.includes("ABM2101") && codes.includes("ABM3111"))) {
    throw new Error("Tarık Karahan ABM1101 + ABM2101 + ABM3111 derslerine atanmadı.");
  }
}

async function linkDemoAdvisor(client) {
  const o = DEMO_OGRENCI;
  const row = (
    await client.query(
      "SELECT ad, soyad, sinif, bolumkodu, danismanid FROM ogrenci WHERE ogrencino = $1",
      [o.ogrencino]
    )
  ).rows[0];
  if (!row) throw new Error(`${o.ogrencino} numaralı öğrenci bulunamadı.`);
  if (row.ad !== o.ad || row.soyad !== o.soyad || row.sinif !== 1 || row.bolumkodu !== AKADEMISYEN.bolumkodu) {
    throw new Error(`${o.ogrencino} beklenen demo öğrenciyle (1. sınıf ABM Defne Aydın) uyuşmuyor.`);
  }
  if (row.danismanid === AKADEMISYEN.sicilno) {
    log(`= ${o.ogrencino} ${o.ad} ${o.soyad} danışmanı zaten ${AKADEMISYEN.sicilno}`);
    return;
  }
  const res = await client.query("UPDATE ogrenci SET danismanid = $1 WHERE ogrencino = $2", [
    AKADEMISYEN.sicilno,
    o.ogrencino,
  ]);
  if (res.rowCount !== 1) throw new Error("danismanid güncellemesi tam 1 satırı etkilemedi.");
  log(`~ ${o.ogrencino} ${o.ad} ${o.soyad}: danismanid ${row.danismanid} -> ${AKADEMISYEN.sicilno}`);
}

async function verifyAdvisor(client) {
  const o = DEMO_OGRENCI;
  const link = (
    await client.query(
      `SELECT o.ogrencino, o.ad, o.soyad, o.sinif, o.danismanid,
              a.unvan, a.ad AS hoca_ad, a.soyad AS hoca_soyad, a.kurumsaleposta,
              ku.sifrehash AS ogr_hash, ku.aktifmi AS ogr_aktif
       FROM ogrenci o
       JOIN akademisyen a ON a.sicilno = o.danismanid
       JOIN kullanici ku ON ku.kullaniciid = o.kullaniciid
       WHERE o.ogrencino = $1`,
      [o.ogrencino]
    )
  ).rows[0];
  const counts = (
    await client.query(
      `SELECT danismanid, COUNT(*)::int AS ogrenci_sayisi
       FROM ogrenci WHERE bolumkodu = 1 AND sinif = 1 GROUP BY danismanid ORDER BY danismanid`
    )
  ).rows;
  const tarikCount = (
    await client.query("SELECT COUNT(*)::int AS n FROM ogrenci WHERE danismanid = $1", [AKADEMISYEN.sicilno])
  ).rows[0].n;

  log("\n— Danışman bağlantısı —");
  console.table([
    {
      ogrencino: link?.ogrencino,
      ogrenci: link && `${link.ad} ${link.soyad}`,
      sinif: link?.sinif,
      danismanid: link?.danismanid,
      danisman: link && `${link.unvan} ${link.hoca_ad} ${link.hoca_soyad}`,
      eposta: link?.kurumsaleposta,
    },
  ]);
  log("ABM 1. sınıf danışman dağılımı:");
  console.table(counts);
  log(`danismanid = ${AKADEMISYEN.sicilno} olan toplam öğrenci: ${tarikCount}`);
  log(
    `Defne Aydın hesabı aktif: ${link?.ogr_aktif}; şifre '${o.demoSifre}' ile eşleşiyor: ${link?.ogr_hash === sha256(o.demoSifre)}`
  );

  if (!link || link.danismanid !== AKADEMISYEN.sicilno) throw new Error("Danışman bağlantısı doğrulanamadı.");
  if (tarikCount !== 1) throw new Error(`Tarık Karahan'ın tam 1 danışmanlık öğrencisi olmalı, bulunan: ${tarikCount}`);
}

async function verify(client) {
  // 1) ABM'deki her akademisyenin tam 4 günü olmalı
  const days = (
    await client.query(
      `SELECT a.sicilno, k.kullaniciadi, COUNT(DISTINCT p.gun)::int AS gun_sayisi,
              string_agg(DISTINCT p.gun, ', ') AS gunler
       FROM akademisyen a
       JOIN kullanici k ON k.kullaniciid = a.kullaniciid
       LEFT JOIN ders_programi p ON p.sicilno = a.sicilno AND p.akademikyil = $1 AND p.donem = $2
       WHERE a.bolumkodu = 1
       GROUP BY a.sicilno, k.kullaniciadi
       ORDER BY a.sicilno`,
      [AKADEMIK_YIL, DONEM]
    )
  ).rows;
  const badDays = days.filter((d) => d.gun_sayisi !== 4);

  // 2) Hoca çakışması olmamalı
  const conflicts = (
    await client.query(
      `SELECT a.sicilno, a.gun, a.derskodu AS ders_a, b.derskodu AS ders_b
       FROM ders_programi a
       JOIN ders_programi b
         ON a.sicilno = b.sicilno AND a.gun = b.gun AND a.programid < b.programid
        AND a.akademikyil = b.akademikyil AND a.donem = b.donem
        AND a.baslangicsaati < b.bitissaati AND b.baslangicsaati < a.bitissaati
       WHERE a.akademikyil = $1 AND a.donem = $2
         AND a.sicilno IN (SELECT sicilno FROM akademisyen WHERE bolumkodu = 1)`,
      [AKADEMIK_YIL, DONEM]
    )
  ).rows;

  const tarik = (
    await client.query(
      `SELECT p.programid, p.derskodu, d.dersadi, p.gun,
              to_char(p.baslangicsaati, 'HH24:MI') || '-' || to_char(p.bitissaati, 'HH24:MI') AS saat,
              p.derslikkodu
       FROM ders_programi p JOIN ders d ON d.derskodu = p.derskodu
       WHERE p.sicilno = $1 AND p.akademikyil = $2 AND p.donem = $3
       ORDER BY CASE p.gun WHEN 'Pazartesi' THEN 1 WHEN 'Salı' THEN 2 WHEN 'Çarşamba' THEN 3
                           WHEN 'Perşembe' THEN 4 ELSE 5 END, p.baslangicsaati`,
      [AKADEMISYEN_SICIL(), AKADEMIK_YIL, DONEM]
    )
  ).rows;

  log("\n— ABM akademisyen gün sayıları —");
  console.table(days.map((d) => ({ sicilno: d.sicilno, kullanici: d.kullaniciadi, gun: d.gun_sayisi, gunler: d.gunler })));
  log(`Hoca çakışması: ${conflicts.length}`);
  log("\n— Tarık Karahan haftalık programı —");
  console.table(tarik);

  const ogrCount = (
    await client.query(
      `SELECT COUNT(*)::int AS n FROM ogrenci WHERE danismanid = $1`,
      [AKADEMISYEN_SICIL()]
    )
  ).rows[0].n;
  log(`Tarık Karahan'ı danışman gösteren öğrenci sayısı: ${ogrCount}`);

  if (badDays.length) {
    throw new Error("Tam 4 gün kuralı bozuluyor: " + badDays.map((d) => `${d.kullaniciadi}=${d.gun_sayisi}`).join(", "));
  }
  if (conflicts.length) throw new Error("Hoca çakışması tespit edildi: " + JSON.stringify(conflicts));
  log("\nDoğrulama: OK (tüm ABM akademisyenleri tam 4 gün, çakışma yok).");
}

function AKADEMISYEN_SICIL() {
  return AKADEMISYEN.sicilno;
}

// ---------------------------------------------------------------------------
async function main() {
  const pool = new pg.Pool({
    connectionString: loadDatabaseUrl(),
    ssl: { rejectUnauthorized: false },
    max: 1,
  });
  const client = await pool.connect();
  try {
    log(APPLY ? "MOD: APPLY (COMMIT)" : "MOD: DRY-RUN (sonunda ROLLBACK)");
    await client.query("BEGIN");
    await ensureAccount(client);
    await applyTakeOvers(client);
    await verifyCourseSpread(client);
    await removeIremAbm1101(client);
    await linkDemoAdvisor(client);
    await verify(client);
    await verifyAdvisor(client);
    if (APPLY) {
      await client.query("COMMIT");
      log("\nCOMMIT yapıldı.");
    } else {
      await client.query("ROLLBACK");
      log("\nDRY-RUN: değişiklikler geri alındı (ROLLBACK). Uygulamak için --apply ekleyin.");
    }
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("\nHATA — işlem geri alındı:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
