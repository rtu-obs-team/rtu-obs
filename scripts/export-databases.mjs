import fs from 'fs';
import pg from 'pg';

pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1083, (v) => v);
pg.types.setTypeParser(1114, (v) => v);
pg.types.setTypeParser(1184, (v) => v);

const env = fs.readFileSync('.env.local', 'utf8');
const url = env.match(/^DATABASE_URL=(.+)$/m)[1].trim().replace(/^["']|["']$/g, '');
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();

const tableOrder = [
  { name: 'fakulte', pk: 'fakultekodu', identity: false },
  { name: 'bolum', pk: 'bolumkodu', identity: false },
  { name: 'kullanici', pk: 'kullaniciid', identity: false },
  { name: 'akademisyen', pk: 'sicilno', identity: false },
  { name: 'ogrenci', pk: 'ogrencino', identity: false },
  { name: 'ders', pk: 'derskodu', identity: false },
  { name: 'ders_programi', pk: 'programid', identity: false },
  { name: 'ders_kayit', pk: 'kayitid', identity: false },
  { name: 'devamsizlik', pk: 'devamsizlikid', identity: false },
  { name: 'sinav_sonuc', pk: 'sonucid', identity: false },
  { name: 'sifre_sifirlama_talebi', pk: 'talepid', identity: true },
];

const esc = (s) => String(s).replace(/'/g, "''");

const fmtPg = (val, dtype) => {
  if (val === null || val === undefined) return 'NULL';
  if (dtype === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (['integer', 'smallint', 'numeric'].includes(dtype)) return String(val);
  return `'${esc(val)}'`;
};

const fmtTsql = (val, dtype) => {
  if (val === null || val === undefined) return 'NULL';
  if (dtype === 'boolean') return val ? '1' : '0';
  if (['integer', 'smallint', 'numeric'].includes(dtype)) return String(val);
  if (dtype === 'date') return `'${String(val).slice(0, 10)}'`;
  if (dtype === 'time without time zone') return `'${String(val).slice(0, 8)}'`;
  if (dtype === 'timestamp without time zone') return `'${String(val).replace(' ', 'T').slice(0, 19)}'`;
  return `N'${esc(val)}'`;
};

const pgParts = [];
const tsqlParts = [];

pgParts.push(`-- ============================================================
-- Rota Teknoloji Universitesi (RTU) - Ogrenci Bilgi Sistemi (OBS)
-- Neon PostgreSQL Tam Kurulum ve Guncel Veri Dosyasi
-- ============================================================

DROP VIEW IF EXISTS vw_ogrencitranskript;
DROP VIEW IF EXISTS vw_haftalikdersprogrami;
DROP VIEW IF EXISTS vw_dersbasariozeti;

DROP TABLE IF EXISTS sifre_sifirlama_talebi CASCADE;
DROP TABLE IF EXISTS sinav_sonuc CASCADE;
DROP TABLE IF EXISTS devamsizlik CASCADE;
DROP TABLE IF EXISTS ders_kayit CASCADE;
DROP TABLE IF EXISTS ders_programi CASCADE;
DROP TABLE IF EXISTS ders CASCADE;
DROP TABLE IF EXISTS ogrenci CASCADE;
DROP TABLE IF EXISTS akademisyen CASCADE;
DROP TABLE IF EXISTS kullanici CASCADE;
DROP TABLE IF EXISTS bolum CASCADE;
DROP TABLE IF EXISTS fakulte CASCADE;

CREATE TABLE fakulte (
  fakultekodu INTEGER PRIMARY KEY,
  fakulteadi VARCHAR(100) NOT NULL,
  binakodu VARCHAR(20)
);

CREATE TABLE bolum (
  bolumkodu INTEGER PRIMARY KEY,
  bolumadi VARCHAR(100) NOT NULL,
  fakultekodu INTEGER NOT NULL REFERENCES fakulte(fakultekodu)
);

CREATE TABLE kullanici (
  kullaniciid INTEGER PRIMARY KEY,
  kullaniciadi VARCHAR(50) NOT NULL UNIQUE,
  sifrehash VARCHAR(256) NOT NULL,
  rol VARCHAR(20) NOT NULL CHECK (rol IN ('Ogrenci', 'Akademisyen', 'Yonetici')),
  aktifmi BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE akademisyen (
  sicilno INTEGER PRIMARY KEY,
  kullaniciid INTEGER NOT NULL UNIQUE REFERENCES kullanici(kullaniciid),
  unvan VARCHAR(30) NOT NULL,
  ad VARCHAR(50) NOT NULL,
  soyad VARCHAR(50) NOT NULL,
  kurumsaleposta VARCHAR(100) NOT NULL UNIQUE,
  brans VARCHAR(100),
  bolumkodu INTEGER NOT NULL REFERENCES bolum(bolumkodu)
);

CREATE TABLE ogrenci (
  ogrencino INTEGER PRIMARY KEY,
  kullaniciid INTEGER NOT NULL UNIQUE REFERENCES kullanici(kullaniciid),
  ad VARCHAR(50) NOT NULL,
  soyad VARCHAR(50) NOT NULL,
  dogumtarihi DATE,
  kayittarihi DATE NOT NULL DEFAULT CURRENT_DATE,
  sinif SMALLINT NOT NULL CHECK (sinif BETWEEN 1 AND 4),
  agno NUMERIC(3,2) NOT NULL DEFAULT 0.00 CHECK (agno BETWEEN 0.00 AND 4.00),
  bolumkodu INTEGER NOT NULL REFERENCES bolum(bolumkodu),
  danismanid INTEGER REFERENCES akademisyen(sicilno)
);

CREATE TABLE ders (
  derskodu VARCHAR(10) PRIMARY KEY,
  dersadi VARCHAR(100) NOT NULL,
  kredi SMALLINT NOT NULL CHECK (kredi > 0),
  akts SMALLINT NOT NULL CHECK (akts > 0),
  zorunlumu BOOLEAN NOT NULL DEFAULT TRUE,
  bolumkodu INTEGER NOT NULL REFERENCES bolum(bolumkodu)
);

CREATE TABLE ders_programi (
  programid INTEGER PRIMARY KEY,
  derskodu VARCHAR(10) NOT NULL REFERENCES ders(derskodu),
  sicilno INTEGER NOT NULL REFERENCES akademisyen(sicilno),
  akademikyil VARCHAR(9) NOT NULL,
  donem VARCHAR(10) NOT NULL CHECK (donem IN ('Güz', 'Bahar', 'Yaz')),
  gun VARCHAR(15) NOT NULL CHECK (gun IN ('Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma')),
  baslangicsaati TIME NOT NULL,
  bitissaati TIME NOT NULL,
  derslikkodu VARCHAR(25) NOT NULL,
  CONSTRAINT ck_dersprogrami_saat CHECK (bitissaati > baslangicsaati)
);

CREATE TABLE ders_kayit (
  kayitid INTEGER PRIMARY KEY,
  ogrencino INTEGER NOT NULL REFERENCES ogrenci(ogrencino),
  derskodu VARCHAR(10) NOT NULL REFERENCES ders(derskodu),
  kayittarihi TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  danismanonayi BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT uq_ogrenci_ders UNIQUE (ogrencino, derskodu)
);

CREATE TABLE devamsizlik (
  devamsizlikid INTEGER PRIMARY KEY,
  kayitid INTEGER NOT NULL REFERENCES ders_kayit(kayitid) ON DELETE CASCADE,
  tarih DATE NOT NULL,
  saatsayisi SMALLINT NOT NULL CHECK (saatsayisi > 0),
  raporlumu BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE sinav_sonuc (
  sonucid INTEGER PRIMARY KEY,
  kayitid INTEGER NOT NULL UNIQUE REFERENCES ders_kayit(kayitid) ON DELETE CASCADE,
  vizenotu NUMERIC(5,2) CHECK (vizenotu BETWEEN 0 AND 100),
  finalnotu NUMERIC(5,2) CHECK (finalnotu BETWEEN 0 AND 100),
  butnotu NUMERIC(5,2) CHECK (butnotu BETWEEN 0 AND 100),
  ortalama NUMERIC(5,2) CHECK (ortalama BETWEEN 0 AND 100),
  harfnotu VARCHAR(2) CHECK (harfnotu IN ('AA','BA','BB','CB','CC','DC','DD','FD','FF','DZ')),
  durum VARCHAR(10) CHECK (durum IN ('Geçti', 'Kaldı')),
  sonuclandirildi BOOLEAN NOT NULL DEFAULT FALSE,
  sonuclandirmatarihi TIMESTAMP
);

CREATE TABLE sifre_sifirlama_talebi (
  talepid SERIAL PRIMARY KEY,
  kullaniciid INTEGER NOT NULL REFERENCES kullanici(kullaniciid) ON DELETE CASCADE,
  durum VARCHAR(20) NOT NULL DEFAULT 'Bekliyor' CHECK (durum IN ('Bekliyor', 'Onaylandi', 'Tamamlandi', 'Reddedildi')),
  aciklama TEXT,
  talep_tarihi TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  islem_tarihi TIMESTAMP,
  islem_yapan_id INTEGER REFERENCES kullanici(kullaniciid),
  takip_kodu VARCHAR(16),
  tamamlanma_tarihi TIMESTAMP
);
`);

tsqlParts.push(`-- ============================================================
-- Rota Teknoloji Universitesi (RTU) - Ogrenci Bilgi Sistemi (OBS)
-- SQL Server Management Studio (SSMS / T-SQL) Tam Kurulum Dosyasi
-- ============================================================

IF DB_ID(N'RTU_OBS') IS NULL
BEGIN
    CREATE DATABASE RTU_OBS;
END
GO

USE RTU_OBS;
GO

DROP VIEW IF EXISTS dbo.vw_ogrencitranskript;
DROP VIEW IF EXISTS dbo.vw_haftalikdersprogrami;
DROP VIEW IF EXISTS dbo.vw_dersbasariozeti;
GO

DROP TABLE IF EXISTS dbo.sifre_sifirlama_talebi;
DROP TABLE IF EXISTS dbo.sinav_sonuc;
DROP TABLE IF EXISTS dbo.devamsizlik;
DROP TABLE IF EXISTS dbo.ders_kayit;
DROP TABLE IF EXISTS dbo.ders_programi;
DROP TABLE IF EXISTS dbo.ders;
DROP TABLE IF EXISTS dbo.ogrenci;
DROP TABLE IF EXISTS dbo.akademisyen;
DROP TABLE IF EXISTS dbo.kullanici;
DROP TABLE IF EXISTS dbo.bolum;
DROP TABLE IF EXISTS dbo.fakulte;
GO

CREATE TABLE dbo.fakulte (
    fakultekodu INT PRIMARY KEY,
    fakulteadi NVARCHAR(100) NOT NULL,
    binakodu NVARCHAR(20) NULL
);

CREATE TABLE dbo.bolum (
    bolumkodu INT PRIMARY KEY,
    bolumadi NVARCHAR(100) NOT NULL,
    fakultekodu INT NOT NULL REFERENCES dbo.fakulte(fakultekodu)
);

CREATE TABLE dbo.kullanici (
    kullaniciid INT PRIMARY KEY,
    kullaniciadi NVARCHAR(50) NOT NULL UNIQUE,
    sifrehash NVARCHAR(256) NOT NULL,
    rol NVARCHAR(20) NOT NULL CHECK (rol IN (N'Ogrenci', N'Akademisyen', N'Yonetici')),
    aktifmi BIT NOT NULL DEFAULT 1
);

CREATE TABLE dbo.akademisyen (
    sicilno INT PRIMARY KEY,
    kullaniciid INT NOT NULL UNIQUE REFERENCES dbo.kullanici(kullaniciid),
    unvan NVARCHAR(30) NOT NULL,
    ad NVARCHAR(50) NOT NULL,
    soyad NVARCHAR(50) NOT NULL,
    kurumsaleposta NVARCHAR(100) NOT NULL UNIQUE,
    brans NVARCHAR(100) NULL,
    bolumkodu INT NOT NULL REFERENCES dbo.bolum(bolumkodu)
);

CREATE TABLE dbo.ogrenci (
    ogrencino INT PRIMARY KEY,
    kullaniciid INT NOT NULL UNIQUE REFERENCES dbo.kullanici(kullaniciid),
    ad NVARCHAR(50) NOT NULL,
    soyad NVARCHAR(50) NOT NULL,
    dogumtarihi DATE NULL,
    kayittarihi DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE),
    sinif SMALLINT NOT NULL CHECK (sinif BETWEEN 1 AND 4),
    agno DECIMAL(3,2) NOT NULL DEFAULT 0.00 CHECK (agno BETWEEN 0.00 AND 4.00),
    bolumkodu INT NOT NULL REFERENCES dbo.bolum(bolumkodu),
    danismanid INT NULL REFERENCES dbo.akademisyen(sicilno)
);

CREATE TABLE dbo.ders (
    derskodu NVARCHAR(10) PRIMARY KEY,
    dersadi NVARCHAR(100) NOT NULL,
    kredi SMALLINT NOT NULL CHECK (kredi > 0),
    akts SMALLINT NOT NULL CHECK (akts > 0),
    zorunlumu BIT NOT NULL DEFAULT 1,
    bolumkodu INT NOT NULL REFERENCES dbo.bolum(bolumkodu)
);

CREATE TABLE dbo.ders_programi (
    programid INT PRIMARY KEY,
    derskodu NVARCHAR(10) NOT NULL REFERENCES dbo.ders(derskodu),
    sicilno INT NOT NULL REFERENCES dbo.akademisyen(sicilno),
    akademikyil NVARCHAR(9) NOT NULL,
    donem NVARCHAR(10) NOT NULL CHECK (donem IN (N'Güz', N'Bahar', N'Yaz')),
    gun NVARCHAR(15) NOT NULL CHECK (gun IN (N'Pazartesi', N'Salı', N'Çarşamba', N'Perşembe', N'Cuma')),
    baslangicsaati TIME(0) NOT NULL,
    bitissaati TIME(0) NOT NULL,
    derslikkodu NVARCHAR(25) NOT NULL,
    CONSTRAINT ck_dersprogrami_saat CHECK (bitissaati > baslangicsaati)
);

CREATE TABLE dbo.ders_kayit (
    kayitid INT PRIMARY KEY,
    ogrencino INT NOT NULL REFERENCES dbo.ogrenci(ogrencino),
    derskodu NVARCHAR(10) NOT NULL REFERENCES dbo.ders(derskodu),
    kayittarihi DATETIME2(0) NOT NULL DEFAULT SYSDATETIME(),
    danismanonayi BIT NOT NULL DEFAULT 0,
    CONSTRAINT uq_ogrenci_ders UNIQUE (ogrencino, derskodu)
);

CREATE TABLE dbo.devamsizlik (
    devamsizlikid INT PRIMARY KEY,
    kayitid INT NOT NULL REFERENCES dbo.ders_kayit(kayitid) ON DELETE CASCADE,
    tarih DATE NOT NULL,
    saatsayisi SMALLINT NOT NULL CHECK (saatsayisi > 0),
    raporlumu BIT NOT NULL DEFAULT 0
);

CREATE TABLE dbo.sinav_sonuc (
    sonucid INT PRIMARY KEY,
    kayitid INT NOT NULL UNIQUE REFERENCES dbo.ders_kayit(kayitid) ON DELETE CASCADE,
    vizenotu DECIMAL(5,2) NULL CHECK (vizenotu BETWEEN 0 AND 100),
    finalnotu DECIMAL(5,2) NULL CHECK (finalnotu BETWEEN 0 AND 100),
    butnotu DECIMAL(5,2) NULL CHECK (butnotu BETWEEN 0 AND 100),
    ortalama DECIMAL(5,2) NULL CHECK (ortalama BETWEEN 0 AND 100),
    harfnotu NVARCHAR(2) NULL CHECK (harfnotu IN (N'AA',N'BA',N'BB',N'CB',N'CC',N'DC',N'DD',N'FD',N'FF',N'DZ')),
    durum NVARCHAR(10) NULL CHECK (durum IN (N'Geçti', N'Kaldı')),
    sonuclandirildi BIT NOT NULL DEFAULT 0,
    sonuclandirmatarihi DATETIME2(0) NULL
);

CREATE TABLE dbo.sifre_sifirlama_talebi (
    talepid INT IDENTITY(1,1) PRIMARY KEY,
    kullaniciid INT NOT NULL REFERENCES dbo.kullanici(kullaniciid),
    durum NVARCHAR(20) NOT NULL DEFAULT N'Bekliyor' CHECK (durum IN (N'Bekliyor', N'Onaylandi', N'Tamamlandi', N'Reddedildi')),
    aciklama NVARCHAR(MAX) NULL,
    talep_tarihi DATETIME2(0) NOT NULL DEFAULT SYSDATETIME(),
    islem_tarihi DATETIME2(0) NULL,
    islem_yapan_id INT NULL REFERENCES dbo.kullanici(kullaniciid),
    takip_kodu NVARCHAR(16) NULL,
    tamamlanma_tarihi DATETIME2(0) NULL
);
GO
`);

let totalRows = 0;

for (const tbl of tableOrder) {
  const colsRes = await client.query(`
    SELECT column_name, data_type
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = $1
    ORDER BY ordinal_position
  `, [tbl.name]);

  const cols = colsRes.rows;
  const colNames = cols.map((c) => c.column_name).join(', ');
  const rowsRes = await client.query(`SELECT ${colNames} FROM "${tbl.name}" ORDER BY "${tbl.pk}"`);

  totalRows += rowsRes.rows.length;
  pgParts.push(`\n-- ${tbl.name} (${rowsRes.rows.length} satir)`);
  tsqlParts.push(`\n-- ${tbl.name} (${rowsRes.rows.length} satir)`);

  if (tbl.identity && rowsRes.rows.length > 0) {
    tsqlParts.push(`SET IDENTITY_INSERT dbo.${tbl.name} ON;`);
  }

  for (const row of rowsRes.rows) {
    const pgVals = cols.map((c) => fmtPg(row[c.column_name], c.data_type)).join(', ');
    const tsqlVals = cols.map((c) => fmtTsql(row[c.column_name], c.data_type)).join(', ');
    pgParts.push(`INSERT INTO ${tbl.name} (${colNames}) VALUES (${pgVals});`);
    tsqlParts.push(`INSERT INTO dbo.${tbl.name} (${colNames}) VALUES (${tsqlVals});`);
  }

  if (tbl.identity && rowsRes.rows.length > 0) {
    tsqlParts.push(`SET IDENTITY_INSERT dbo.${tbl.name} OFF;`);
  }
  tsqlParts.push('GO');
}

pgParts.push(`
SELECT setval(
  pg_get_serial_sequence('sifre_sifirlama_talebi', 'talepid'),
  COALESCE((SELECT MAX(talepid) FROM sifre_sifirlama_talebi), 1),
  TRUE
);

CREATE OR REPLACE VIEW vw_dersbasariozeti AS
SELECT d.derskodu, d.dersadi, d.kredi, d.akts,
       COUNT(dk.kayitid) AS kayitliogrenci,
       ROUND(AVG(s.ortalama), 2) AS sinifortalamasi,
       SUM(CASE WHEN s.durum = 'Geçti' THEN 1 ELSE 0 END) AS gecensayisi,
       SUM(CASE WHEN s.durum = 'Kaldı' THEN 1 ELSE 0 END) AS kalansayisi
FROM ders d
LEFT JOIN ders_kayit dk ON d.derskodu = dk.derskodu
LEFT JOIN sinav_sonuc s ON dk.kayitid = s.kayitid
GROUP BY d.derskodu, d.dersadi, d.kredi, d.akts;

CREATE OR REPLACE VIEW vw_haftalikdersprogrami AS
SELECT dp.programid, dp.akademikyil, dp.donem, dp.gun,
       dp.baslangicsaati, dp.bitissaati, d.derskodu, d.dersadi,
       a.sicilno,
       a.unvan || ' ' || a.ad || ' ' || a.soyad AS ogretimelemani,
       dp.derslikkodu
FROM ders_programi dp
JOIN ders d ON dp.derskodu = d.derskodu
JOIN akademisyen a ON dp.sicilno = a.sicilno;

CREATE OR REPLACE VIEW vw_ogrencitranskript AS
SELECT o.ogrencino,
       o.ad || ' ' || o.soyad AS adsoyad,
       b.bolumadi, o.agno, dk.kayitid, dk.danismanonayi,
       d.derskodu, d.dersadi, d.kredi, d.akts,
       s.vizenotu, s.finalnotu, s.butnotu, s.ortalama,
       s.harfnotu, s.durum,
       COALESCE(s.sonuclandirildi, FALSE) AS sonuclandirildi,
       s.sonuclandirmatarihi
FROM ogrenci o
JOIN bolum b ON o.bolumkodu = b.bolumkodu
JOIN ders_kayit dk ON o.ogrencino = dk.ogrencino
JOIN ders d ON dk.derskodu = d.derskodu
LEFT JOIN sinav_sonuc s ON dk.kayitid = s.kayitid;

CREATE OR REPLACE FUNCTION fn_otomatik_not_hesapla()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_eff NUMERIC(5,2);
  v_ort NUMERIC(5,2);
BEGIN
  v_eff := COALESCE(NEW.butnotu, NEW.finalnotu);
  IF NEW.vizenotu IS NULL AND v_eff IS NULL THEN
    NEW.ortalama := NULL;
  ELSE
    v_ort := ROUND((COALESCE(NEW.vizenotu, 0) * 0.40) + (COALESCE(v_eff, 0) * 0.60), 2);
    NEW.ortalama := v_ort;
  END IF;

  IF COALESCE(NEW.sonuclandirildi, FALSE) = FALSE THEN
    NEW.harfnotu := NULL;
    NEW.durum := NULL;
    NEW.sonuclandirmatarihi := NULL;
    RETURN NEW;
  END IF;

  NEW.sonuclandirmatarihi := COALESCE(NEW.sonuclandirmatarihi, CURRENT_TIMESTAMP);

  IF v_eff IS NULL THEN
    NEW.harfnotu := NULL; NEW.durum := NULL;
  ELSIF v_eff < 40 THEN
    NEW.harfnotu := 'FF'; NEW.durum := 'Kaldı';
  ELSIF NEW.ortalama >= 80 THEN
    NEW.harfnotu := 'AA'; NEW.durum := 'Geçti';
  ELSIF NEW.ortalama >= 74 THEN
    NEW.harfnotu := 'BA'; NEW.durum := 'Geçti';
  ELSIF NEW.ortalama >= 66 THEN
    NEW.harfnotu := 'BB'; NEW.durum := 'Geçti';
  ELSIF NEW.ortalama >= 60 THEN
    NEW.harfnotu := 'CB'; NEW.durum := 'Geçti';
  ELSIF NEW.ortalama >= 54 THEN
    NEW.harfnotu := 'CC'; NEW.durum := 'Geçti';
  ELSIF NEW.ortalama >= 48 THEN
    NEW.harfnotu := 'DC'; NEW.durum := 'Geçti';
  ELSIF NEW.ortalama >= 44 THEN
    NEW.harfnotu := 'DD'; NEW.durum := 'Geçti';
  ELSE
    NEW.harfnotu := 'FF'; NEW.durum := 'Kaldı';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION fn_otomatik_agno_guncelle()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_ogrenci_no INT;
  v_yeni_agno NUMERIC(3,2);
BEGIN
  SELECT dk.ogrencino INTO v_ogrenci_no
  FROM ders_kayit dk
  WHERE dk.kayitid = COALESCE(NEW.kayitid, OLD.kayitid);

  IF v_ogrenci_no IS NOT NULL THEN
    SELECT COALESCE(ROUND(
      SUM(d.akts * CASE s.harfnotu
        WHEN 'AA' THEN 4.00 WHEN 'BA' THEN 3.50 WHEN 'BB' THEN 3.00
        WHEN 'CB' THEN 2.50 WHEN 'CC' THEN 2.00 WHEN 'DC' THEN 1.50
        WHEN 'DD' THEN 1.00 WHEN 'FD' THEN 0.50 ELSE 0.00
      END) / NULLIF(SUM(d.akts::NUMERIC), 0), 2
    ), 0.00) INTO v_yeni_agno
    FROM ders_kayit dk
    INNER JOIN ders d ON dk.derskodu = d.derskodu
    INNER JOIN sinav_sonuc s ON dk.kayitid = s.kayitid
    WHERE dk.ogrencino = v_ogrenci_no
      AND s.sonuclandirildi = TRUE
      AND s.harfnotu IS NOT NULL;

    UPDATE ogrenci SET agno = COALESCE(v_yeni_agno, 0.00)
    WHERE ogrencino = v_ogrenci_no;
  END IF;

  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_otomatik_not_hesapla
BEFORE INSERT OR UPDATE ON sinav_sonuc
FOR EACH ROW EXECUTE FUNCTION fn_otomatik_not_hesapla();

CREATE TRIGGER trg_otomatik_agno_guncelle
AFTER INSERT OR UPDATE OR DELETE ON sinav_sonuc
FOR EACH ROW EXECUTE FUNCTION fn_otomatik_agno_guncelle();
`);

tsqlParts.push(`
-- ============================================================
-- VIEW TANIMLARI
-- ============================================================
CREATE VIEW dbo.vw_dersbasariozeti AS
SELECT d.derskodu, d.dersadi, d.kredi, d.akts,
       COUNT(dk.kayitid) AS kayitliogrenci,
       CAST(ROUND(AVG(CAST(s.ortalama AS DECIMAL(10,2))), 2) AS DECIMAL(5,2)) AS sinifortalamasi,
       SUM(CASE WHEN s.durum = N'Geçti' THEN 1 ELSE 0 END) AS gecensayisi,
       SUM(CASE WHEN s.durum = N'Kaldı' THEN 1 ELSE 0 END) AS kalansayisi
FROM dbo.ders d
LEFT JOIN dbo.ders_kayit dk ON d.derskodu = dk.derskodu
LEFT JOIN dbo.sinav_sonuc s ON dk.kayitid = s.kayitid
GROUP BY d.derskodu, d.dersadi, d.kredi, d.akts;
GO

CREATE VIEW dbo.vw_haftalikdersprogrami AS
SELECT dp.programid, dp.akademikyil, dp.donem, dp.gun,
       dp.baslangicsaati, dp.bitissaati, d.derskodu, d.dersadi,
       a.sicilno,
       CONCAT(a.unvan, N' ', a.ad, N' ', a.soyad) AS ogretimelemani,
       dp.derslikkodu
FROM dbo.ders_programi dp
JOIN dbo.ders d ON dp.derskodu = d.derskodu
JOIN dbo.akademisyen a ON dp.sicilno = a.sicilno;
GO

CREATE VIEW dbo.vw_ogrencitranskript AS
SELECT o.ogrencino,
       CONCAT(o.ad, N' ', o.soyad) AS adsoyad,
       b.bolumadi, o.agno, dk.kayitid, dk.danismanonayi,
       d.derskodu, d.dersadi, d.kredi, d.akts,
       s.vizenotu, s.finalnotu, s.butnotu, s.ortalama,
       s.harfnotu, s.durum,
       COALESCE(s.sonuclandirildi, CAST(0 AS BIT)) AS sonuclandirildi,
       s.sonuclandirmatarihi
FROM dbo.ogrenci o
JOIN dbo.bolum b ON o.bolumkodu = b.bolumkodu
JOIN dbo.ders_kayit dk ON o.ogrencino = dk.ogrencino
JOIN dbo.ders d ON dk.derskodu = d.derskodu
LEFT JOIN dbo.sinav_sonuc s ON dk.kayitid = s.kayitid;
GO

-- ============================================================
-- TRIGGER TANIMLARI (T-SQL)
-- ============================================================
CREATE TRIGGER dbo.trg_otomatik_not_hesapla
ON dbo.sinav_sonuc
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF TRIGGER_NESTLEVEL(OBJECT_ID(N'dbo.trg_otomatik_not_hesapla')) > 1 RETURN;

    UPDATE s
    SET
        ortalama = calc.yeni_ort,
        harfnotu = CASE
            WHEN s.sonuclandirildi = 0 THEN NULL
            WHEN calc.v_eff IS NULL THEN NULL
            WHEN calc.v_eff < 40 THEN N'FF'
            WHEN calc.yeni_ort >= 80 THEN N'AA'
            WHEN calc.yeni_ort >= 74 THEN N'BA'
            WHEN calc.yeni_ort >= 66 THEN N'BB'
            WHEN calc.yeni_ort >= 60 THEN N'CB'
            WHEN calc.yeni_ort >= 54 THEN N'CC'
            WHEN calc.yeni_ort >= 48 THEN N'DC'
            WHEN calc.yeni_ort >= 44 THEN N'DD'
            ELSE N'FF'
        END,
        durum = CASE
            WHEN s.sonuclandirildi = 0 THEN NULL
            WHEN calc.v_eff IS NULL THEN NULL
            WHEN calc.v_eff < 40 THEN N'Kaldı'
            WHEN calc.yeni_ort >= 44 THEN N'Geçti'
            ELSE N'Kaldı'
        END,
        sonuclandirmatarihi = CASE
            WHEN s.sonuclandirildi = 0 THEN NULL
            ELSE COALESCE(s.sonuclandirmatarihi, SYSDATETIME())
        END
    FROM dbo.sinav_sonuc s
    INNER JOIN inserted i ON s.sonucid = i.sonucid
    CROSS APPLY (
        SELECT
            COALESCE(s.butnotu, s.finalnotu) AS v_eff,
            CASE
                WHEN s.vizenotu IS NULL AND COALESCE(s.butnotu, s.finalnotu) IS NULL THEN NULL
                ELSE CAST(ROUND((COALESCE(s.vizenotu, 0) * 0.40) + (COALESCE(s.butnotu, s.finalnotu, 0) * 0.60), 2) AS DECIMAL(5,2))
            END AS yeni_ort
    ) AS calc;
END;
GO

CREATE TRIGGER dbo.trg_otomatik_agno_guncelle
ON dbo.sinav_sonuc
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    ;WITH etkilenen AS (
        SELECT DISTINCT dk.ogrencino
        FROM dbo.ders_kayit dk
        WHERE dk.kayitid IN (
            SELECT kayitid FROM inserted
            UNION
            SELECT kayitid FROM deleted
        )
    )
    UPDATE o
    SET agno = COALESCE((
        SELECT CAST(ROUND(
            SUM(d.akts * CASE s.harfnotu
                WHEN N'AA' THEN 4.00 WHEN N'BA' THEN 3.50 WHEN N'BB' THEN 3.00
                WHEN N'CB' THEN 2.50 WHEN N'CC' THEN 2.00 WHEN N'DC' THEN 1.50
                WHEN N'DD' THEN 1.00 WHEN N'FD' THEN 0.50 ELSE 0.00
            END) / NULLIF(CAST(SUM(d.akts) AS DECIMAL(10,2)), 0), 2
        ) AS DECIMAL(3,2))
        FROM dbo.ders_kayit dk
        INNER JOIN dbo.ders d ON dk.derskodu = d.derskodu
        INNER JOIN dbo.sinav_sonuc s ON dk.kayitid = s.kayitid
        WHERE dk.ogrencino = o.ogrencino
          AND s.sonuclandirildi = 1
          AND s.harfnotu IS NOT NULL
    ), 0.00)
    FROM dbo.ogrenci o
    INNER JOIN etkilenen e ON o.ogrencino = e.ogrencino;
END;
GO

EXEC sp_settriggerorder @triggername = N'dbo.trg_otomatik_not_hesapla', @order = N'First', @stmttype = N'INSERT';
EXEC sp_settriggerorder @triggername = N'dbo.trg_otomatik_not_hesapla', @order = N'First', @stmttype = N'UPDATE';
EXEC sp_settriggerorder @triggername = N'dbo.trg_otomatik_agno_guncelle', @order = N'Last', @stmttype = N'INSERT';
EXEC sp_settriggerorder @triggername = N'dbo.trg_otomatik_agno_guncelle', @order = N'Last', @stmttype = N'UPDATE';
GO

-- Kurulum ozet kontrolu
SELECT N'fakulte' AS tablo, COUNT(*) AS kayit FROM dbo.fakulte
UNION ALL SELECT N'bolum', COUNT(*) FROM dbo.bolum
UNION ALL SELECT N'kullanici', COUNT(*) FROM dbo.kullanici
UNION ALL SELECT N'akademisyen', COUNT(*) FROM dbo.akademisyen
UNION ALL SELECT N'ogrenci', COUNT(*) FROM dbo.ogrenci
UNION ALL SELECT N'ders', COUNT(*) FROM dbo.ders
UNION ALL SELECT N'ders_programi', COUNT(*) FROM dbo.ders_programi
UNION ALL SELECT N'ders_kayit', COUNT(*) FROM dbo.ders_kayit
UNION ALL SELECT N'devamsizlik', COUNT(*) FROM dbo.devamsizlik
UNION ALL SELECT N'sinav_sonuc', COUNT(*) FROM dbo.sinav_sonuc
UNION ALL SELECT N'sifre_sifirlama_talebi', COUNT(*) FROM dbo.sifre_sifirlama_talebi;
GO
`);

fs.writeFileSync('neon_setup.sql', pgParts.join('\n') + '\n', 'utf8');
fs.writeFileSync('ssms_setup.sql', '\uFEFF' + tsqlParts.join('\n') + '\n', 'utf8');

await client.end();
console.log(`BASARILI! Toplam ${totalRows} satir neon_setup.sql ve ssms_setup.sql dosyalarina yazildi.`);
