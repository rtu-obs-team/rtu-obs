-- ============================================================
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


-- fakulte (2 satir)
INSERT INTO dbo.fakulte (fakultekodu, fakulteadi, binakodu) VALUES (1, N'Teknoloji Fakültesi', N'TEK-B');
INSERT INTO dbo.fakulte (fakultekodu, fakulteadi, binakodu) VALUES (2, N'Fen Fakültesi', N'FEN-A');
GO

-- bolum (3 satir)
INSERT INTO dbo.bolum (bolumkodu, bolumadi, fakultekodu) VALUES (1, N'Adli Bilişim Mühendisliği', 1);
INSERT INTO dbo.bolum (bolumkodu, bolumadi, fakultekodu) VALUES (2, N'Yazılım Mühendisliği', 1);
INSERT INTO dbo.bolum (bolumkodu, bolumadi, fakultekodu) VALUES (3, N'Matematik', 2);
GO

-- kullanici (128 satir)
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (1, N'admin', N'240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', N'Yonetici', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (2, N'sdogan', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (3, N'turkertuncer', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (4, N'fatih.ertam', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (5, N'erhanakbal', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (6, N'orhanyaman', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (7, N'mkaya', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (8, N'ifkilincer', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (9, N'f.gunes', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (10, N'meris', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (11, N'kubra.yildirim', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (12, N'tkeles', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (13, N'b.gul', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (14, N'mvgun', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (15, N'isercek', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (16, N'ngavcilar', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (17, N'mkkarakutuk', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (18, N'mat.hoca', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (19, N'ortak.hoca', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (20, N'230541001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (21, N'230541002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (22, N'230541003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (23, N'230541004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (24, N'230541005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (25, N'230541006', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (26, N'230541007', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (27, N'230541008', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (28, N'230541009', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (29, N'240541001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (30, N'240541002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (31, N'240541003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (32, N'240541004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (33, N'240541005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (34, N'240541006', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (35, N'240541007', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (36, N'240541008', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (37, N'240541009', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (38, N'220541001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (39, N'220541002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (40, N'220541003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (41, N'220541004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (42, N'220541005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (43, N'220541006', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (44, N'220541007', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (45, N'220541008', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (46, N'220541009', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (47, N'210541001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (48, N'210541002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (49, N'210541003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (50, N'210541004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (51, N'210541005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (52, N'210541006', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (53, N'210541007', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (54, N'210541008', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (55, N'210541009', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (83, N'240141001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (84, N'240141002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (85, N'240141003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (86, N'240141004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (87, N'240141005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (88, N'230141001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (89, N'230141002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (90, N'230141003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (91, N'230141004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (92, N'230141005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (93, N'220141001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (94, N'220141002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (95, N'220141003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (96, N'220141004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (97, N'220141005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (98, N'210141001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (99, N'210141002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (100, N'210141003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (101, N'210141004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (102, N'210141005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (103, N'240241001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (104, N'240241002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (105, N'240241003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (106, N'240241004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (107, N'240241005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (108, N'230241001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (109, N'230241002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (110, N'230241003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (111, N'230241004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (112, N'230241005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (113, N'220241001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (114, N'220241002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (115, N'220241003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (116, N'220241004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (117, N'220241005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (118, N'210241001', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (119, N'210241002', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (120, N'210241003', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (121, N'210241004', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (122, N'210241005', N'8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92', N'Ogrenci', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (229, N'meaydin', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (230, N'hkemaloglu', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (231, N'zkyuzbasi', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (232, N'vasil', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (233, N'myyilmaz', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (234, N'eyilmaz', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (235, N'cbektas', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (236, N'haltinok', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (237, N'sakpinar', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (238, N'ayokus', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (239, N'kfirildak', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (240, N'minc', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (241, N'gasuroglu', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (242, N'ecavlakaslan', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (243, N'aoogrenmis', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (244, N'tgulsen', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (245, N'hoztekin', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (246, N'mbektas', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (247, N'mtuz', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (248, N'atbugatekin', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (249, N'myeneroglu', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (250, N'okaraduman', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (251, N'mtalo', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (252, N'sakyol', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (253, N'egundogan', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (254, N'fatihdemir', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (255, N'ysantur', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (256, N'irfankilic', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (257, N'mturk', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (258, N'satuncer', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (259, N'y.aydin', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (260, N'balatas', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
INSERT INTO dbo.kullanici (kullaniciid, kullaniciadi, sifrehash, rol, aktifmi) VALUES (261, N'fatihozyurt', N'2450c0aa6f48ab70bbf6af80d4dc04eac47934d66fab74415236a331baa5127e', N'Akademisyen', 1);
GO

-- akademisyen (51 satir)
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1001, 2, N'Prof. Dr.', N'Şengül', N'Doğan', N'sdogan@rota.edu.tr', N'Adli Bilişim ve Yapay Zeka', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1002, 3, N'Prof. Dr.', N'Türker', N'Tuncer', N'turkertuncer@rota.edu.tr', N'Kriptografi ve Makine Öğrenmesi', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1003, 4, N'Prof. Dr.', N'Fatih', N'Ertam', N'fatih.ertam@rota.edu.tr', N'Bilişim Suçları ve Önleyici Tedbirler', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1004, 5, N'Doç. Dr.', N'Erhan', N'Akbal', N'erhanakbal@rota.edu.tr', N'Adli Bilişim Donanımları', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1005, 6, N'Doç. Dr.', N'Orhan', N'Yaman', N'orhanyaman@rota.edu.tr', N'Veri Tabanı Yönetim Sistemleri', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1006, 7, N'Doç. Dr.', N'Mustafa', N'Kaya', N'mkaya@rota.edu.tr', N'Veri Yapıları ve Algoritmalar', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1007, 8, N'Doç. Dr.', N'İlhan Fırat', N'Kılınçer', N'ifkilincer@rota.edu.tr', N'Bilgisayar Ağları ve Güvenliği', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1008, 9, N'Dr. Arş. Gör.', N'Fatma Güneş', N'Eriş', N'f.gunes@rota.edu.tr', N'Adli Bilişim Sistemleri', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1009, 10, N'Dr. Arş. Gör.', N'Mustafa', N'Eriş', N'meris@rota.edu.tr', N'Siber Güvenlik ve Delil Analizi', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1010, 11, N'Arş. Gör.', N'Kübra', N'Yıldırım', N'kubra.yildirim@rota.edu.tr', N'Adli Bilişim ve Veri Analizi', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1011, 12, N'Arş. Gör.', N'Tuğçe', N'Keleş', N'tkeles@rota.edu.tr', N'Siber Güvenlik', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1012, 13, N'Arş. Gör.', N'Batuhan', N'Gül', N'b.gul@rota.edu.tr', N'Bilişim Suçları Lab', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1013, 14, N'Arş. Gör.', N'Mehmet Veysel', N'Gün', N'mvgun@rota.edu.tr', N'Veri Tabanı Yönetim Sistemleri Lab', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1014, 15, N'Arş. Gör.', N'İlknur', N'Serçek', N'isercek@rota.edu.tr', N'Bilgisayar Ağları Lab', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1015, 16, N'Arş. Gör.', N'Nazife Gizem', N'Avcılar', N'ngavcilar@rota.edu.tr', N'Adli Bilişim ve Yazılım', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1016, 17, N'Arş. Gör.', N'Murat Kaan', N'Karakütük', N'mkkarakutuk@rota.edu.tr', N'Veri Yapıları Lab', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1017, 18, N'Dr. Öğr. Üyesi', N'Kemal', N'Aydın', N'kaydin@rota.edu.tr', N'Diferansiyel Denklemler', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (1018, 19, N'Öğr. Gör.', N'Ayşe', N'Karaca', N'akaraca@rota.edu.tr', N'Ortak ve Seçmeli Dersler', 1);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2001, 229, N'Prof. Dr.', N'Muhittin Evren', N'Aydın', N'meaydin@rota.edu.tr', N'Geometri', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2002, 230, N'Prof. Dr.', N'Hülya', N'Kemaloğlu', N'hkemaloglu@rota.edu.tr', N'Analiz ve Fonksiyonlar Teorisi', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2003, 231, N'Doç. Dr.', N'Zühal', N'Küçükarslan Yüzbaşı', N'zkyuzbasi@rota.edu.tr', N'Diferansiyel Geometri', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2004, 232, N'Doç. Dr.', N'Veli', N'Asıl', N'vasil@rota.edu.tr', N'Lineer Cebir', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2005, 233, N'Prof. Dr.', N'Mehmet Yıldırım', N'Yılmaz', N'myyilmaz@rota.edu.tr', N'Cebir ve Sayılar Teorisi', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2006, 234, N'Prof. Dr.', N'Emrah', N'Yılmaz', N'eyilmaz@rota.edu.tr', N'Fonksiyonel Analiz', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2007, 235, N'Prof. Dr.', N'Çiğdem', N'Bektaş', N'cbektas@rota.edu.tr', N'Topoloji', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2008, 236, N'Prof. Dr.', N'Hıfsı', N'Altınok', N'haltinok@rota.edu.tr', N'Analiz ve Fonksiyonlar Teorisi', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2009, 237, N'Dr. Öğr. Üyesi', N'Serkan', N'Akpınar', N'sakpinar@rota.edu.tr', N'Genel Fizik ve Mekanik', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2010, 238, N'Doç. Dr.', N'Asıf', N'Yokuş', N'ayokus@rota.edu.tr', N'Adi Diferansiyel Denklemler', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2011, 239, N'Öğr. Gör.', N'Kenan', N'Fırıldak', N'kfirildak@rota.edu.tr', N'Bilgisayar Bilimleri', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2012, 240, N'Prof. Dr.', N'Mustafa', N'İnç', N'minc@rota.edu.tr', N'Kısmi Diferansiyel Denklemler', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2013, 241, N'Dr. Öğr. Üyesi', N'Gökhan', N'Aşuroğlu', N'gasuroglu@rota.edu.tr', N'Cebir ve Sayılar Teorisi', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2014, 242, N'Dr. Öğr. Üyesi', N'Esra', N'Çavlak Aslan', N'ecavlakaslan@rota.edu.tr', N'Nümerik Analiz', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2015, 243, N'Prof. Dr.', N'Ahmet', N'Öğrenmiş', N'aoogrenmis@rota.edu.tr', N'Diferansiyel Geometri', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2016, 244, N'Prof. Dr.', N'Tuba', N'Gülşen', N'tgulsen@rota.edu.tr', N'Kompleks Fonksiyonlar Teorisi', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2017, 245, N'Prof. Dr.', N'Handan', N'Öztekin', N'hoztekin@rota.edu.tr', N'Diferansiyel Geometri', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2018, 246, N'Prof. Dr.', N'Mahmut', N'Bektaş', N'mbektas@rota.edu.tr', N'Uygulamalı Matematik', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2019, 247, N'Doç. Dr.', N'Müjgan', N'Tüz', N'mtuz@rota.edu.tr', N'Uygulamalı Matematik', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2020, 248, N'Dr. Öğr. Üyesi', N'Ayşe Tuğba', N'Buğatekin', N'atbugatekin@rota.edu.tr', N'Olasılık ve İstatistik', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (2021, 249, N'Dr. Öğr. Üyesi', N'Murat', N'Yeneroğlu', N'myeneroglu@rota.edu.tr', N'Bilimsel Araştırma Teknikleri', 3);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3001, 250, N'Dr. Öğr. Üyesi', N'Onur', N'Karaduman', N'okaraduman@rota.edu.tr', N'Algoritmalar ve Programlama', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3002, 251, N'Doç. Dr.', N'Muhammed', N'Talo', N'mtalo@rota.edu.tr', N'Sayısal Görüntü İşleme', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3003, 252, N'Doç. Dr.', N'Sinem', N'Akyol', N'sakyol@rota.edu.tr', N'Nesne Yönelimli Sistemler', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3004, 253, N'Dr. Öğr. Üyesi', N'Esra', N'Gündoğan', N'egundogan@rota.edu.tr', N'Yazılım Geçerleme ve Sınama', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3005, 254, N'Doç. Dr.', N'Fatih', N'Demir', N'fatihdemir@rota.edu.tr', N'Yazılım Gereksinimi ve Proje Yönetimi', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3006, 255, N'Doç. Dr.', N'Yunus', N'Santur', N'ysantur@rota.edu.tr', N'Yazılım Ekonomisi ve Yapay Zeka', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3007, 256, N'Dr. Öğr. Üyesi', N'İrfan', N'Kılıç', N'irfankilic@rota.edu.tr', N'Yazılım Mimarisi ve Ağlar', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3008, 257, N'Doç. Dr.', N'Mustafa', N'Türk', N'mturk@rota.edu.tr', N'Mantık Devreleri', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3009, 258, N'Doç. Dr.', N'Seda Arslan', N'Tuncer', N'satuncer@rota.edu.tr', N'Sayısal Yöntemler', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3010, 259, N'Dr. Öğr. Üyesi', N'Yavuz', N'Aydın', N'y.aydin@rota.edu.tr', N'Mobil Yazılım Geliştirme', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3011, 260, N'Prof. Dr.', N'Bilal', N'Alataş', N'balatas@rota.edu.tr', N'Programlama Dilleri ve Optimizasyon', 2);
INSERT INTO dbo.akademisyen (sicilno, kullaniciid, unvan, ad, soyad, kurumsaleposta, brans, bolumkodu) VALUES (3012, 261, N'Prof. Dr.', N'Fatih', N'Özyurt', N'fatihozyurt@rota.edu.tr', N'Yapay Sinir Ağları', 2);
GO

-- ogrenci (76 satir)
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210141001, 98, N'Damla', N'Özkan', '2003-03-19', '2022-09-12', 4, 2.07, 3, 2006);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210141002, 99, N'Emre Can', N'Koçak', '2003-07-09', '2022-09-12', 4, 1.68, 3, 2006);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210141003, 100, N'Esma Nur', N'Bilgin', '2003-05-22', '2022-09-12', 4, 1.60, 3, 2006);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210141004, 101, N'Dorukhan', N'Tunç', '2003-11-04', '2022-09-12', 4, 2.32, 3, 2006);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210141005, 102, N'Merve Su', N'Altuntaş', '2003-01-16', '2022-09-12', 4, 2.77, 3, 2006);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210241001, 118, N'Onur Deniz', N'Kurtuluş', '2003-04-14', '2022-09-12', 4, 1.78, 2, 3012);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210241002, 119, N'Çağla Nur', N'Erdem', '2003-08-21', '2022-09-12', 4, 1.80, 2, 3012);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210241003, 120, N'Batıkan Efe', N'Soylu', '2003-02-07', '2022-09-12', 4, 1.97, 2, 3012);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210241004, 121, N'Kardelen Su', N'Özbek', '2003-06-12', '2022-09-12', 4, 2.53, 2, 3012);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210241005, 122, N'Serkan Emre', N'Akgün', '2003-11-28', '2022-09-12', 4, 2.25, 2, 3012);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210541001, 47, N'Alperen', N'Başaran', '2003-03-09', '2022-09-12', 4, 1.45, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210541002, 48, N'Beyza Nur', N'Kaplan', '2003-09-14', '2022-09-12', 4, 2.15, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210541003, 49, N'Berat Caner', N'Uçar', '2003-01-23', '2022-09-12', 4, 2.45, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210541004, 50, N'Yağmur', N'Sarı', '2003-06-16', '2022-09-12', 4, 1.35, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210541005, 51, N'Emir Kaan', N'Bulut', '2003-04-29', '2022-09-12', 4, 2.75, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210541006, 52, N'Selin', N'Çakır', '2003-10-11', '2022-09-12', 4, 3.35, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210541007, 53, N'Umut Eren', N'Yücel', '2003-02-04', '2022-09-12', 4, 2.80, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210541008, 54, N'Nisa Nur', N'Şen', '2003-08-18', '2022-09-12', 4, 1.90, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (210541009, 55, N'Enes Malik', N'Erdoğan', '2003-12-05', '2022-09-12', 4, 2.40, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220141001, 93, N'Görkem', N'Taş', '2004-04-05', '2023-09-18', 3, 1.82, 3, 2016);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220141002, 94, N'Sıla Nur', N'Aktaş', '2004-08-17', '2023-09-18', 3, 1.97, 3, 2016);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220141003, 95, N'Ömer Faruk', N'Sezer', '2004-02-28', '2023-09-18', 3, 1.77, 3, 2016);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220141004, 96, N'Pınar Ece', N'Yalın', '2004-09-13', '2023-09-18', 3, 2.17, 3, 2016);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220141005, 97, N'Hakan Mert', N'Keskin', '2004-12-01', '2023-09-18', 3, 2.28, 3, 2016);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220241001, 113, N'Tuğçe', N'Yavuz', '2004-03-11', '2023-09-18', 3, 1.77, 2, 3007);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220241002, 114, N'Caner Ulaş', N'Eroğlu', '2004-07-19', '2023-09-18', 3, 1.58, 2, 3007);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220241003, 115, N'Dilara Su', N'Turan', '2004-01-25', '2023-09-18', 3, 1.92, 2, 3007);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220241004, 116, N'Barış Alp', N'Çakmak', '2004-08-06', '2023-09-18', 3, 2.63, 2, 3007);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220241005, 117, N'Neslihan Nur', N'Işık', '2004-10-30', '2023-09-18', 3, 2.58, 2, 3007);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220541001, 38, N'Burak', N'Yılmazer', '2004-02-18', '2023-09-18', 3, 2.30, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220541002, 39, N'Ece Su', N'Korkmaz', '2004-06-25', '2023-09-18', 3, 2.08, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220541003, 40, N'Yunus Emre', N'Güler', '2004-04-12', '2023-09-18', 3, 2.78, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220541004, 41, N'Melisa', N'Aksoy', '2004-10-03', '2023-09-18', 3, 1.67, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220541005, 42, N'Arda', N'Kılıç', '2004-01-15', '2023-09-18', 3, 2.22, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220541006, 43, N'Ceren', N'Çetin', '2004-08-28', '2023-09-18', 3, 2.37, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220541007, 44, N'Mertcan', N'Öztürk', '2004-05-19', '2023-09-18', 3, 3.27, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220541008, 45, N'İlayda', N'Kurt', '2004-11-21', '2023-09-18', 3, 1.82, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (220541009, 46, N'Kaan', N'Tekin', '2004-07-07', '2023-09-18', 3, 3.27, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230141001, 88, N'Berkay', N'Doğan', '2005-03-08', '2024-09-16', 2, 1.40, 3, 2007);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230141002, 89, N'Nazlıcan', N'Kaya', '2005-07-24', '2024-09-16', 2, 1.42, 3, 2007);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230141003, 90, N'Tarık Emre', N'Vural', '2005-01-30', '2024-09-16', 2, 2.12, 3, 2007);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230141004, 91, N'Gizem Su', N'Bayram', '2005-05-12', '2024-09-16', 2, 2.60, 3, 2007);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230141005, 92, N'Semih Can', N'Özer', '2005-10-21', '2024-09-16', 2, 2.22, 3, 2007);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230241001, 108, N'Azra Nur', N'Çoban', '2005-02-14', '2024-09-16', 2, 1.92, 2, 3003);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230241002, 109, N'Eren Kaan', N'Acar', '2005-06-29', '2024-09-16', 2, 1.77, 2, 3003);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230241003, 110, N'Rüya Nur', N'Şener', '2005-04-08', '2024-09-16', 2, 1.70, 2, 3003);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230241004, 111, N'Kutay Berk', N'Sönmez', '2005-09-17', '2024-09-16', 2, 2.10, 2, 3003);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230241005, 112, N'Miray Su', N'Karakuş', '2005-11-26', '2024-09-16', 2, 2.62, 2, 3003);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230541001, 20, N'İrem', N'Erkan', '2006-04-25', '2024-09-16', 2, 2.53, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230541002, 21, N'Irmak', N'Dalgınlı', '2005-11-12', '2024-09-16', 2, 1.80, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230541003, 22, N'Kevser', N'Eyüpoğlu', '2005-08-19', '2024-09-16', 2, 1.80, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230541004, 23, N'Enes', N'Bozkuş', '2005-03-04', '2024-09-16', 2, 2.27, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230541005, 24, N'Talha', N'Çelik', '2005-06-14', '2024-09-16', 2, 1.95, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230541006, 25, N'Melih Tuğrul', N'Albayrak', '2005-09-22', '2024-09-16', 2, 2.25, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230541007, 26, N'Miraç', N'Pamuk', '2006-01-10', '2024-09-16', 2, 1.72, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230541008, 27, N'Oğuzhan', N'Şahin', '2005-07-30', '2024-09-16', 2, 1.95, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (230541009, 28, N'Ahmet', N'Aran', '2005-12-05', '2024-09-16', 2, 1.55, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240141001, 83, N'Beril', N'Şahin', '2006-02-11', '2026-09-14', 1, 1.88, 3, 2001);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240141002, 84, N'Mustafa Efe', N'Çınar', '2006-06-19', '2026-09-14', 1, 1.60, 3, 2001);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240141003, 85, N'Hilal Sena', N'Korkut', '2006-04-27', '2026-09-14', 1, 1.90, 3, 2001);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240141004, 86, N'Yiğit Alp', N'Duman', '2006-09-03', '2026-09-14', 1, 2.47, 3, 2001);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240141005, 87, N'Buse Nur', N'Karaman', '2006-11-15', '2026-09-14', 1, 2.58, 3, 2001);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240241001, 103, N'Efe Can', N'Yalçın', '2006-03-21', '2026-09-14', 1, 1.60, 2, 3011);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240241002, 104, N'Zeynep Sıla', N'Gündüz', '2006-07-04', '2026-09-14', 1, 1.72, 2, 3011);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240241003, 105, N'Poyraz Eymen', N'Karataş', '2006-05-18', '2026-09-14', 1, 1.87, 2, 3011);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240241004, 106, N'Aslıhan Ece', N'Tekelioğlu', '2006-10-09', '2026-09-14', 1, 2.35, 2, 3011);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240241005, 107, N'Deniz Aras', N'Yüksel', '2006-12-23', '2026-09-14', 1, 2.07, 2, 3011);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240541001, 29, N'Zeynep', N'Karaca', '2006-03-14', '2026-09-14', 1, 1.48, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240541002, 30, N'Emirhan', N'Yıldız', '2006-07-22', '2026-09-14', 1, 1.92, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240541003, 31, N'Elif Nur', N'Demirtaş', '2006-05-09', '2026-09-14', 1, 2.37, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240541004, 32, N'Furkan', N'Arslan', '2006-11-02', '2026-09-14', 1, 2.75, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240541005, 33, N'Sude Naz', N'Polat', '2006-01-27', '2026-09-14', 1, 2.63, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240541006, 34, N'Kerem Can', N'Şimşek', '2006-08-19', '2026-09-14', 1, 3.00, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240541007, 35, N'Ayşe Gül', N'Koç', '2006-04-06', '2026-09-14', 1, 1.67, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240541008, 36, N'Batuhan', N'Özdemir', '2006-09-30', '2026-09-14', 1, 2.17, 1, 1005);
INSERT INTO dbo.ogrenci (ogrencino, kullaniciid, ad, soyad, dogumtarihi, kayittarihi, sinif, agno, bolumkodu, danismanid) VALUES (240541009, 37, N'Defne', N'Aydın', '2006-12-11', '2026-09-14', 1, 2.17, 1, 1005);
GO

-- ders (78 satir)
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM1101', N'Algoritma ve Programlama-I', 4, 5, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM1103', N'Adli Bilişim Mühendisliğinin Temelleri', 4, 5, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM1105', N'Temel Hukuk', 2, 2, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM2101', N'Bilgisayar Ağları', 4, 5, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM2103', N'Bilişim Suçları ve Önleyici Tedbirler', 3, 4, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM2105', N'Veri Yapıları', 4, 6, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM2107', N'Veri Tabanı Yönetim Sistemleri', 4, 5, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM3101', N'Elektronik Deliller', 3, 4, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM3103', N'Mobil Adli Bilişim', 3, 4, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM3105', N'Bilişim Suçu İnceleme Donanımları', 3, 4, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM3107', N'Sistem Güvenliği', 3, 3, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM3109', N'İşletim Sistemleri', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM3111', N'Veri Bilimi', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM3115', N'Kablosuz Ağ Güvenliği', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM3119', N'Sosyal Medya Analizi', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM3123', N'IoT Güvenliği', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM3125', N'Ağ Programlama', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4101', N'İş Yeri Eğitimi', 4, 5, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4109', N'Bitirme Projesi', 3, 3, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4111', N'Delil Analizi', 3, 3, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4113', N'Kriptoloji', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4117', N'Zaafiyet Analizi', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4119', N'Zararlı Yazılım Analizi', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4121', N'Etik Hacker ve Uygulamaları', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4123', N'Siber Suç Takibi', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4125', N'Prompt Mühendisliği', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4127', N'Siber Güvenlikte Yapay Zeka Uygulamaları', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4145', N'Yapay Zeka', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'ABM4147', N'Bilişim Etiği', 4, 6, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'AİT209', N'Atatürk İlkeleri ve İnkılap Tarihi-I', 2, 2, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'FİZ1105', N'Fizik Laboratuvarı-I', 2, 2, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'FİZ1111', N'Fizik-I', 4, 6, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT1101', N'Analiz-I', 5, 7, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT1103', N'Soyut Matematik', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT1105', N'Lineer Cebir-I', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT1107', N'Analitik Geometri-I', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT1109', N'Matematiksel Programlamaya Giriş', 3, 5, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT1161', N'Matematik-I', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT2101', N'Analiz-III', 5, 7, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT2103', N'Adi Diferansiyel Denklemler', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT2105', N'Soyut Cebir-I', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT2107', N'Sayısal Analiz-I', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT2109', N'Olasılık Kuramı', 3, 5, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT2171', N'Diferansiyel Denklemler', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT3101', N'Reel Analiz-I', 5, 7, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT3103', N'Kompleks Analiz-I', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT3105', N'Genel Topoloji', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT3107', N'Kısmi Diferansiyel Denklemler', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT3109', N'Uygulamalı İstatistik', 3, 5, 0, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT4101', N'Fonksiyonel Analiz', 5, 7, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT4103', N'Diferansiyel Geometri', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT4105', N'Matematiksel Modelleme', 4, 6, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT4107', N'Optimizasyon Yöntemleri', 4, 6, 0, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'MAT4109', N'Matematik Bitirme Çalışması', 3, 5, 1, 3);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'SSD2950', N'İş Sağlığı ve Güvenliği', 2, 2, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'SSD3101', N'Sosyal Seçmeli Ders-III', 3, 3, 0, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'TRD109', N'Türk Dili-I', 2, 2, 1, 1);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ1101', N'Algoritma ve Programlama-I', 5, 7, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ1103', N'Ayrık Matematik', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ1105', N'Bilgisayar Sistemleri ve Mimarisi', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ1107', N'Yazılım Mühendisliğine Giriş', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ1109', N'Web Teknolojilerine Giriş', 3, 5, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ2101', N'Nesne Yönelimli Programlama', 5, 7, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ2103', N'Veri Yapıları ve Algoritmalar', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ2105', N'Veritabanı Sistemleri', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ2107', N'Yazılım Gereksinim Mühendisliği', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ2109', N'Bilgisayar Organizasyonu', 3, 5, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ3101', N'Yazılım Mimarisi ve Tasarımı', 5, 7, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ3103', N'İşletim Sistemleri', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ3105', N'Biçimsel Diller ve Otomata', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ3107', N'Web Uygulama Geliştirme', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ3109', N'Mobil Uygulama Geliştirme', 3, 5, 0, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ4101', N'Dağıtık Sistemler', 5, 7, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ4103', N'Bulut Bilişim Mimarileri', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ4105', N'Makine Öğrenmesi', 4, 6, 0, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ4107', N'Yazılım Proje Yönetimi', 4, 6, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YAZ4109', N'Yazılım Mühendisliği Tasarım Projesi', 3, 5, 1, 2);
INSERT INTO dbo.ders (derskodu, dersadi, kredi, akts, zorunlumu, bolumkodu) VALUES (N'YDİ107', N'İngilizce-I', 2, 2, 1, 1);
GO

-- ders_programi (172 satir)
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (1, N'ABM2101', 1007, N'2026-2027', N'Güz', N'Pazartesi', '10:15:00', '12:00:00', N'B102 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (2, N'ABM2107', 1005, N'2026-2027', N'Güz', N'Pazartesi', '10:15:00', '12:00:00', N'B108 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (3, N'ABM2101', 1007, N'2026-2027', N'Güz', N'Pazartesi', '13:15:00', '16:00:00', N'B102 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (4, N'ABM2105', 1006, N'2026-2027', N'Güz', N'Pazartesi', '13:15:00', '16:00:00', N'B108 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (5, N'ABM2105', 1006, N'2026-2027', N'Güz', N'Salı', '09:15:00', '12:00:00', N'B108 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (6, N'ABM2107', 1005, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'B102 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (7, N'ABM2103', 1012, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'Delil Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (8, N'ABM2107', 1013, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'Siber Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (9, N'ABM2103', 1012, N'2026-2027', N'Güz', N'Salı', '15:15:00', '17:00:00', N'Delil Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (10, N'ABM2107', 1013, N'2026-2027', N'Güz', N'Salı', '15:15:00', '17:00:00', N'Siber Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (11, N'MAT2171', 1017, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'B102 (Ortak)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (12, N'SSD2950', 1018, N'2026-2027', N'Güz', N'Çarşamba', '15:15:00', '17:00:00', N'B109 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (13, N'MAT2171', 1017, N'2026-2027', N'Güz', N'Perşembe', '08:15:00', '10:00:00', N'B102 (Ortak)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (14, N'ABM2101', 1014, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'Delil Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (15, N'AİT209', 1018, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'Uzaktan Eğitim (UE)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (16, N'ABM2101', 1014, N'2026-2027', N'Güz', N'Perşembe', '15:15:00', '17:00:00', N'Delil Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (17, N'ABM2103', 1003, N'2026-2027', N'Güz', N'Cuma', '10:00:00', '12:00:00', N'B108 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (18, N'ABM2105', 1016, N'2026-2027', N'Güz', N'Cuma', '10:00:00', '12:00:00', N'Delil Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (19, N'ABM2103', 1003, N'2026-2027', N'Güz', N'Cuma', '13:15:00', '15:00:00', N'B108 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (20, N'ABM2105', 1016, N'2026-2027', N'Güz', N'Cuma', '13:15:00', '15:00:00', N'Delil Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (152, N'ABM1103', 1001, N'2026-2027', N'Güz', N'Pazartesi', '08:30:00', '10:15:00', N'B101 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (153, N'ABM3101', 1004, N'2026-2027', N'Güz', N'Pazartesi', '08:30:00', '10:15:00', N'B104 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (154, N'ABM4113', 1002, N'2026-2027', N'Güz', N'Pazartesi', '08:30:00', '10:15:00', N'B105 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (155, N'MAT1161', 1017, N'2026-2027', N'Güz', N'Pazartesi', '08:30:00', '10:15:00', N'B103 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (156, N'ABM1101', 1016, N'2026-2027', N'Güz', N'Pazartesi', '08:30:00', '10:15:00', N'Yazılım Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (157, N'ABM3103', 1008, N'2026-2027', N'Güz', N'Pazartesi', '10:15:00', '12:00:00', N'B106 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (158, N'ABM3107', 1009, N'2026-2027', N'Güz', N'Pazartesi', '10:15:00', '12:00:00', N'B107 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (159, N'ABM4101', 1003, N'2026-2027', N'Güz', N'Pazartesi', '10:15:00', '12:00:00', N'B104 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (160, N'ABM1103', 1010, N'2026-2027', N'Güz', N'Pazartesi', '10:15:00', '12:00:00', N'Adli Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (161, N'ABM3107', 1011, N'2026-2027', N'Güz', N'Pazartesi', '10:15:00', '12:00:00', N'Siber Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (162, N'TRD109', 1018, N'2026-2027', N'Güz', N'Pazartesi', '15:15:00', '17:00:00', N'Uzaktan Eğitim (UE)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (163, N'MAT1161', 1017, N'2026-2027', N'Güz', N'Salı', '08:30:00', '10:15:00', N'B101 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (164, N'ABM4111', 1008, N'2026-2027', N'Güz', N'Salı', '08:30:00', '10:15:00', N'B104 (Ortak)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (165, N'ABM4117', 1009, N'2026-2027', N'Güz', N'Salı', '08:30:00', '10:15:00', N'B105 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (166, N'ABM3101', 1004, N'2026-2027', N'Güz', N'Salı', '08:30:00', '10:15:00', N'B106 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (167, N'ABM1103', 1001, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'B101 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (168, N'ABM3111', 1002, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'B105 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (169, N'ABM3115', 1007, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'B106 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (170, N'ABM4119', 1009, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'B107 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (171, N'ABM1105', 1018, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'B104 (Ortak)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (172, N'ABM3101', 1015, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'Adli Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (173, N'ABM1103', 1010, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'Adli Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (174, N'ABM3107', 1011, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'Yazılım Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (175, N'ABM3103', 1015, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'B101 Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (176, N'ABM3111', 1010, N'2026-2027', N'Güz', N'Salı', '15:15:00', '17:00:00', N'Yazılım Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (177, N'ABM4117', 1011, N'2026-2027', N'Güz', N'Salı', '15:15:00', '17:00:00', N'Adli Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (178, N'ABM3115', 1014, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'Siber Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (179, N'ABM1101', 1016, N'2026-2027', N'Güz', N'Salı', '15:15:00', '17:00:00', N'B103 Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (180, N'ABM3105', 1004, N'2026-2027', N'Güz', N'Çarşamba', '08:30:00', '10:15:00', N'B106 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (181, N'ABM3103', 1008, N'2026-2027', N'Güz', N'Çarşamba', '08:30:00', '10:15:00', N'B107 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (182, N'ABM3107', 1009, N'2026-2027', N'Güz', N'Çarşamba', '08:30:00', '10:15:00', N'B104 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (183, N'ABM4123', 1003, N'2026-2027', N'Güz', N'Çarşamba', '08:30:00', '10:15:00', N'B105 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (184, N'ABM3105', 1015, N'2026-2027', N'Güz', N'Çarşamba', '08:30:00', '10:15:00', N'Delil Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (185, N'ABM1101', 1006, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'B101 (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (186, N'ABM3109', 1005, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'B104 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (187, N'ABM3123', 1007, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'B105 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (188, N'ABM3105', 1015, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'Delil Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (189, N'ABM4119', 1011, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'Adli Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (190, N'ABM3109', 1013, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'Siber Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (191, N'ABM4109', 1001, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'B104 (Ortak)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (192, N'ABM4109', 1002, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'B105 (Ortak)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (193, N'ABM4111', 1012, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'Delil Lab (Şb.1)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (194, N'ABM3119', 1010, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'Yazılım Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (195, N'ABM3125', 1014, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'Siber Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (196, N'ABM1101', 1016, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'Adli Lab (Ek)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (197, N'ABM3105', 1004, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'B106 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (198, N'ABM4147', 1004, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'B107 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (199, N'ABM1101', 1006, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'B101 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (200, N'ABM3125', 1007, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'B105 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (201, N'ABM4121', 1009, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'B107 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (202, N'ABM4145', 1010, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'Adli Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (203, N'ABM4121', 1011, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'Siber Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (204, N'ABM4127', 1013, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'Yazılım Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (205, N'ABM4113', 1015, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'Delil Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (206, N'ABM4145', 1001, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'B105 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (207, N'ABM4127', 1002, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'B106 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (208, N'ABM4101', 1003, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'B104 (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (209, N'ABM4125', 1005, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'B103 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (210, N'ABM3119', 1008, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'B108 (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (211, N'ABM4123', 1012, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'Siber Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (212, N'ABM4147', 1015, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'Adli Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (213, N'YDİ107', 1018, N'2026-2027', N'Güz', N'Perşembe', '15:15:00', '17:00:00', N'Uzaktan Eğitim (UE)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (214, N'ABM4111', 1012, N'2026-2027', N'Güz', N'Cuma', '10:00:00', '12:00:00', N'Adli Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (215, N'ABM4125', 1013, N'2026-2027', N'Güz', N'Cuma', '10:00:00', '12:00:00', N'Yazılım Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (216, N'ABM3123', 1014, N'2026-2027', N'Güz', N'Cuma', '10:00:00', '12:00:00', N'Siber Lab (Seçmeli)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (217, N'ABM3101', 1015, N'2026-2027', N'Güz', N'Cuma', '10:00:00', '12:00:00', N'B101 Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (218, N'ABM3103', 1015, N'2026-2027', N'Güz', N'Cuma', '13:15:00', '15:00:00', N'Adli Lab (Şb.2)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (219, N'FİZ1111', 1017, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'B102 (Ortak)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (220, N'FİZ1105', 1016, N'2026-2027', N'Güz', N'Pazartesi', '15:15:00', '17:00:00', N'Fizik Lab (Ortak)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (221, N'SSD3101', 1018, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'Uzaktan Eğitim (UE)');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (332, N'MAT1109', 2001, N'2026-2027', N'Güz', N'Pazartesi', '09:15:00', '11:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (333, N'MAT1101', 2002, N'2026-2027', N'Güz', N'Pazartesi', '13:15:00', '15:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (334, N'MAT1107', 2003, N'2026-2027', N'Güz', N'Pazartesi', '15:15:00', '17:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (335, N'MAT1101', 2002, N'2026-2027', N'Güz', N'Salı', '08:15:00', '10:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (336, N'MAT1107', 2003, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (337, N'MAT1105', 2004, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (338, N'MAT1101', 2002, N'2026-2027', N'Güz', N'Çarşamba', '08:15:00', '10:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (339, N'MAT1103', 2005, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (340, N'MAT1105', 2004, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (341, N'MAT1105', 2004, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (342, N'MAT1103', 2005, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (343, N'MAT1109', 2006, N'2026-2027', N'Güz', N'Cuma', '08:15:00', '10:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (344, N'MAT2105', 2007, N'2026-2027', N'Güz', N'Pazartesi', '09:15:00', '11:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (345, N'MAT2101', 2008, N'2026-2027', N'Güz', N'Pazartesi', '13:15:00', '15:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (346, N'MAT2107', 2009, N'2026-2027', N'Güz', N'Salı', '08:15:00', '10:00:00', N'Fiz.Lab');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (347, N'MAT2109', 2006, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (348, N'MAT2101', 2008, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (349, N'MAT2105', 2007, N'2026-2027', N'Güz', N'Çarşamba', '08:15:00', '10:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (350, N'MAT2103', 2010, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (351, N'MAT2107', 2009, N'2026-2027', N'Güz', N'Perşembe', '08:15:00', '10:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (352, N'MAT2103', 2010, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (353, N'MAT2101', 2008, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (354, N'MAT2109', 2011, N'2026-2027', N'Güz', N'Cuma', '08:15:00', '12:00:00', N'K.S.');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (355, N'MAT3107', 2012, N'2026-2027', N'Güz', N'Pazartesi', '09:15:00', '11:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (356, N'MAT3105', 2013, N'2026-2027', N'Güz', N'Pazartesi', '13:15:00', '15:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (357, N'MAT3109', 2014, N'2026-2027', N'Güz', N'Pazartesi', '15:15:00', '17:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (358, N'MAT3109', 2014, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'Enf. Lb.');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (359, N'MAT3101', 2015, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (360, N'MAT3103', 2016, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (361, N'MAT3101', 2015, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'A7');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (362, N'MAT3103', 2016, N'2026-2027', N'Güz', N'Perşembe', '08:15:00', '10:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (363, N'MAT3107', 2012, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (364, N'MAT3109', 2011, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'Enf. Lb.');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (365, N'MAT3105', 2013, N'2026-2027', N'Güz', N'Cuma', '13:15:00', '17:00:00', N'K.S.');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (366, N'MAT4103', 2017, N'2026-2027', N'Güz', N'Pazartesi', '13:15:00', '15:00:00', N'K.S.');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (367, N'MAT4105', 2002, N'2026-2027', N'Güz', N'Pazartesi', '15:15:00', '17:00:00', N'A8');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (368, N'MAT4105', 2018, N'2026-2027', N'Güz', N'Salı', '08:15:00', '10:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (369, N'MAT4107', 2018, N'2026-2027', N'Güz', N'Salı', '10:15:00', '12:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (370, N'MAT4101', 2006, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'K.S.');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (371, N'MAT4101', 2006, N'2026-2027', N'Güz', N'Çarşamba', '08:15:00', '10:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (372, N'MAT4107', 2019, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '12:00:00', N'K.S.');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (373, N'MAT4109', 2020, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'K.S.');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (374, N'MAT4109', 2021, N'2026-2027', N'Güz', N'Perşembe', '08:15:00', '10:00:00', N'K.S.');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (375, N'MAT4103', 2017, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '15:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (376, N'MAT4107', 2019, N'2026-2027', N'Güz', N'Perşembe', '15:15:00', '17:00:00', N'A9');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (377, N'YAZ1103', 1017, N'2026-2027', N'Güz', N'Pazartesi', '10:30:00', '12:15:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (378, N'YAZ1105', 2009, N'2026-2027', N'Güz', N'Pazartesi', '12:15:00', '14:00:00', N'Amfi-4');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (379, N'YAZ1103', 1017, N'2026-2027', N'Güz', N'Salı', '10:30:00', '12:15:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (380, N'YAZ1109', 3001, N'2026-2027', N'Güz', N'Salı', '12:15:00', '14:00:00', N'PC-Lab');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (381, N'YAZ1105', 2009, N'2026-2027', N'Güz', N'Salı', '15:15:00', '17:00:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (382, N'YAZ1105', 2009, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'Fizik Lab');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (383, N'YAZ1107', 3002, N'2026-2027', N'Güz', N'Perşembe', '08:15:00', '10:00:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (384, N'YAZ1101', 3001, N'2026-2027', N'Güz', N'Perşembe', '12:15:00', '15:00:00', N'Amfi-4');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (385, N'YAZ1101', 3001, N'2026-2027', N'Güz', N'Perşembe', '16:15:00', '18:00:00', N'PC-Lab');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (386, N'YAZ2101', 3003, N'2026-2027', N'Güz', N'Pazartesi', '12:15:00', '15:00:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (387, N'YAZ2103', 3003, N'2026-2027', N'Güz', N'Salı', '09:15:00', '12:00:00', N'Amfi-2');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (388, N'YAZ2101', 3003, N'2026-2027', N'Güz', N'Salı', '13:15:00', '15:00:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (389, N'YAZ2109', 1017, N'2026-2027', N'Güz', N'Çarşamba', '08:15:00', '10:00:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (390, N'YAZ2103', 3004, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '13:00:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (391, N'YAZ2105', 1018, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '15:00:00', N'Amfi-2');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (392, N'YAZ2109', 1017, N'2026-2027', N'Güz', N'Perşembe', '10:15:00', '12:00:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (393, N'YAZ2107', 3005, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '16:00:00', N'Amfi-2');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (394, N'YAZ2105', 3006, N'2026-2027', N'Güz', N'Cuma', '10:15:00', '12:00:00', N'Amfi-2');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (395, N'YAZ3101', 3007, N'2026-2027', N'Güz', N'Pazartesi', '09:15:00', '12:00:00', N'Amfi-2');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (396, N'YAZ3105', 3008, N'2026-2027', N'Güz', N'Pazartesi', '13:15:00', '16:00:00', N'Amfi-2');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (397, N'YAZ3103', 3007, N'2026-2027', N'Güz', N'Salı', '09:15:00', '12:00:00', N'Amfi-4');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (398, N'YAZ3105', 3009, N'2026-2027', N'Güz', N'Çarşamba', '13:15:00', '16:00:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (399, N'YAZ3101', 3007, N'2026-2027', N'Güz', N'Çarşamba', '16:15:00', '18:00:00', N'PC-Lab');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (400, N'YAZ3109', 3010, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '16:00:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (401, N'YAZ3109', 3010, N'2026-2027', N'Güz', N'Perşembe', '16:15:00', '18:00:00', N'PC-Lab 2');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (402, N'YAZ3107', 3011, N'2026-2027', N'Güz', N'Cuma', '09:15:00', '12:00:00', N'Amfi-1');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (403, N'YAZ3107', 3004, N'2026-2027', N'Güz', N'Cuma', '16:15:00', '18:00:00', N'PC-Lab');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (404, N'YAZ4101', 3007, N'2026-2027', N'Güz', N'Pazartesi', '13:15:00', '16:00:00', N'Amfi-3');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (405, N'YAZ4105', 3012, N'2026-2027', N'Güz', N'Salı', '09:15:00', '12:00:00', N'Amfi-3');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (406, N'YAZ4103', 3004, N'2026-2027', N'Güz', N'Salı', '13:15:00', '16:00:00', N'Amfi-2');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (407, N'YAZ4103', 3004, N'2026-2027', N'Güz', N'Salı', '16:15:00', '18:00:00', N'PC-Lab');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (408, N'YAZ4101', 3004, N'2026-2027', N'Güz', N'Çarşamba', '08:15:00', '10:00:00', N'PC-Lab');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (409, N'YAZ4107', 3005, N'2026-2027', N'Güz', N'Çarşamba', '10:15:00', '13:00:00', N'Amfi-2');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (410, N'YAZ4107', 3010, N'2026-2027', N'Güz', N'Perşembe', '09:15:00', '12:00:00', N'Amfi-2');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (411, N'YAZ4105', 3002, N'2026-2027', N'Güz', N'Perşembe', '13:15:00', '16:00:00', N'Amfi-3');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (412, N'YAZ4109', 3012, N'2026-2027', N'Güz', N'Cuma', '08:15:00', '12:00:00', N'PC-Lab');
INSERT INTO dbo.ders_programi (programid, derskodu, sicilno, akademikyil, donem, gun, baslangicsaati, bitissaati, derslikkodu) VALUES (413, N'YAZ4109', 3009, N'2026-2027', N'Güz', N'Cuma', '14:15:00', '16:00:00', N'Amfi-3');
GO

-- ders_kayit (452 satir)
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (1, 230541001, N'ABM2101', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (2, 230541001, N'ABM2103', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (3, 230541001, N'ABM2105', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (4, 230541001, N'ABM2107', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (5, 230541001, N'AİT209', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (6, 230541001, N'MAT2171', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (7, 230541001, N'SSD2950', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (8, 230541002, N'ABM2101', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (9, 230541002, N'ABM2103', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (10, 230541002, N'ABM2105', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (11, 230541002, N'ABM2107', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (12, 230541002, N'AİT209', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (13, 230541002, N'MAT2171', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (14, 230541002, N'SSD2950', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (15, 230541003, N'ABM2101', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (16, 230541003, N'ABM2103', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (17, 230541003, N'ABM2105', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (18, 230541003, N'ABM2107', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (19, 230541003, N'AİT209', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (20, 230541003, N'MAT2171', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (21, 230541003, N'SSD2950', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (22, 230541004, N'ABM2101', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (23, 230541004, N'ABM2103', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (24, 230541004, N'ABM2105', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (25, 230541004, N'ABM2107', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (26, 230541004, N'AİT209', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (27, 230541004, N'MAT2171', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (28, 230541004, N'SSD2950', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (29, 230541005, N'ABM2101', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (30, 230541005, N'ABM2103', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (31, 230541005, N'ABM2105', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (32, 230541005, N'ABM2107', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (33, 230541005, N'AİT209', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (34, 230541005, N'MAT2171', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (35, 230541005, N'SSD2950', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (36, 230541006, N'ABM2101', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (37, 230541006, N'ABM2103', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (38, 230541006, N'ABM2105', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (39, 230541006, N'ABM2107', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (40, 230541006, N'AİT209', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (41, 230541006, N'MAT2171', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (42, 230541006, N'SSD2950', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (43, 230541007, N'ABM2101', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (44, 230541007, N'ABM2103', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (45, 230541007, N'ABM2105', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (46, 230541007, N'ABM2107', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (47, 230541007, N'AİT209', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (48, 230541007, N'MAT2171', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (49, 230541007, N'SSD2950', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (50, 230541008, N'ABM2101', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (51, 230541008, N'ABM2103', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (52, 230541008, N'ABM2105', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (53, 230541008, N'ABM2107', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (54, 230541008, N'AİT209', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (55, 230541008, N'MAT2171', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (56, 230541008, N'SSD2950', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (57, 230541009, N'ABM2101', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (58, 230541009, N'ABM2103', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (59, 230541009, N'ABM2105', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (60, 230541009, N'ABM2107', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (61, 230541009, N'AİT209', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (62, 230541009, N'MAT2171', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (63, 230541009, N'SSD2950', '2026-12-12T09:13:42', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (64, 240541001, N'ABM1101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (65, 240541001, N'ABM1103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (66, 240541001, N'ABM1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (67, 240541001, N'MAT1161', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (68, 240541001, N'TRD109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (69, 240541001, N'YDİ107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (70, 240541001, N'FİZ1111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (71, 240541001, N'FİZ1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (72, 240541002, N'ABM1101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (73, 240541002, N'ABM1103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (74, 240541002, N'ABM1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (75, 240541002, N'MAT1161', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (76, 240541002, N'TRD109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (77, 240541002, N'YDİ107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (78, 240541002, N'FİZ1111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (79, 240541002, N'FİZ1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (80, 240541003, N'ABM1101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (81, 240541003, N'ABM1103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (82, 240541003, N'ABM1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (83, 240541003, N'MAT1161', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (84, 240541003, N'TRD109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (85, 240541003, N'YDİ107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (86, 240541003, N'FİZ1111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (87, 240541003, N'FİZ1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (88, 240541004, N'ABM1101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (89, 240541004, N'ABM1103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (90, 240541004, N'ABM1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (91, 240541004, N'MAT1161', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (92, 240541004, N'TRD109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (93, 240541004, N'YDİ107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (94, 240541004, N'FİZ1111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (95, 240541004, N'FİZ1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (96, 240541005, N'ABM1101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (97, 240541005, N'ABM1103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (98, 240541005, N'ABM1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (99, 240541005, N'MAT1161', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (100, 240541005, N'TRD109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (101, 240541005, N'YDİ107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (102, 240541005, N'FİZ1111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (103, 240541005, N'FİZ1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (104, 240541006, N'ABM1101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (105, 240541006, N'ABM1103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (106, 240541006, N'ABM1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (107, 240541006, N'MAT1161', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (108, 240541006, N'TRD109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (109, 240541006, N'YDİ107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (110, 240541006, N'FİZ1111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (111, 240541006, N'FİZ1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (112, 240541007, N'ABM1101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (113, 240541007, N'ABM1103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (114, 240541007, N'ABM1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (115, 240541007, N'MAT1161', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (116, 240541007, N'TRD109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (117, 240541007, N'YDİ107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (118, 240541007, N'FİZ1111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (119, 240541007, N'FİZ1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (120, 240541008, N'ABM1101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (121, 240541008, N'ABM1103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (122, 240541008, N'ABM1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (123, 240541008, N'MAT1161', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (124, 240541008, N'TRD109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (125, 240541008, N'YDİ107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (126, 240541008, N'FİZ1111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (127, 240541008, N'FİZ1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (128, 240541009, N'ABM1101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (129, 240541009, N'ABM1103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (130, 240541009, N'ABM1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (131, 240541009, N'MAT1161', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (132, 240541009, N'TRD109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (133, 240541009, N'YDİ107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (134, 240541009, N'FİZ1111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (135, 240541009, N'FİZ1105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (136, 220541001, N'ABM3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (137, 220541001, N'ABM3103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (138, 220541001, N'ABM3105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (139, 220541001, N'ABM3107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (140, 220541001, N'SSD3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (141, 220541001, N'ABM3109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (142, 220541001, N'ABM3111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (143, 220541002, N'ABM3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (144, 220541002, N'ABM3103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (145, 220541002, N'ABM3105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (146, 220541002, N'ABM3107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (147, 220541002, N'SSD3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (148, 220541002, N'ABM3111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (149, 220541002, N'ABM3115', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (150, 220541003, N'ABM3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (151, 220541003, N'ABM3103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (152, 220541003, N'ABM3105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (153, 220541003, N'ABM3107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (154, 220541003, N'SSD3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (155, 220541003, N'ABM3115', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (156, 220541003, N'ABM3119', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (157, 220541004, N'ABM3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (158, 220541004, N'ABM3103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (159, 220541004, N'ABM3105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (160, 220541004, N'ABM3107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (161, 220541004, N'SSD3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (162, 220541004, N'ABM3119', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (163, 220541004, N'ABM3123', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (164, 220541005, N'ABM3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (165, 220541005, N'ABM3103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (166, 220541005, N'ABM3105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (167, 220541005, N'ABM3107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (168, 220541005, N'SSD3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (169, 220541005, N'ABM3123', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (170, 220541005, N'ABM3125', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (171, 220541006, N'ABM3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (172, 220541006, N'ABM3103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (173, 220541006, N'ABM3105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (174, 220541006, N'ABM3107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (175, 220541006, N'SSD3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (176, 220541006, N'ABM3125', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (177, 220541006, N'ABM3109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (178, 220541007, N'ABM3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (179, 220541007, N'ABM3103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (180, 220541007, N'ABM3105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (181, 220541007, N'ABM3107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (182, 220541007, N'SSD3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (183, 220541007, N'ABM3109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (184, 220541007, N'ABM3115', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (185, 220541008, N'ABM3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (186, 220541008, N'ABM3103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (187, 220541008, N'ABM3105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (188, 220541008, N'ABM3107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (189, 220541008, N'SSD3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (190, 220541008, N'ABM3111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (191, 220541008, N'ABM3123', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (192, 220541009, N'ABM3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (193, 220541009, N'ABM3103', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (194, 220541009, N'ABM3105', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (195, 220541009, N'ABM3107', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (196, 220541009, N'SSD3101', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (197, 220541009, N'ABM3119', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (198, 220541009, N'ABM3125', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (199, 210541001, N'ABM4109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (200, 210541001, N'ABM4111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (201, 210541001, N'ABM4113', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (202, 210541001, N'ABM4117', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (203, 210541001, N'ABM4121', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (204, 210541001, N'ABM4127', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (205, 210541002, N'ABM4109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (206, 210541002, N'ABM4111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (207, 210541002, N'ABM4117', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (208, 210541002, N'ABM4119', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (209, 210541002, N'ABM4123', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (210, 210541002, N'ABM4145', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (211, 210541003, N'ABM4109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (212, 210541003, N'ABM4111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (213, 210541003, N'ABM4119', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (214, 210541003, N'ABM4121', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (215, 210541003, N'ABM4125', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (216, 210541003, N'ABM4147', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (217, 210541004, N'ABM4109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (218, 210541004, N'ABM4111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (219, 210541004, N'ABM4121', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (220, 210541004, N'ABM4123', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (221, 210541004, N'ABM4127', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (222, 210541004, N'ABM4113', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (223, 210541005, N'ABM4109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (224, 210541005, N'ABM4111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (225, 210541005, N'ABM4123', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (226, 210541005, N'ABM4125', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (227, 210541005, N'ABM4145', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (228, 210541005, N'ABM4117', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (229, 210541006, N'ABM4109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (230, 210541006, N'ABM4111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (231, 210541006, N'ABM4125', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (232, 210541006, N'ABM4127', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (233, 210541006, N'ABM4147', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (234, 210541006, N'ABM4119', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (235, 210541007, N'ABM4109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (236, 210541007, N'ABM4111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (237, 210541007, N'ABM4127', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (238, 210541007, N'ABM4145', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (239, 210541007, N'ABM4113', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (240, 210541007, N'ABM4121', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (241, 210541008, N'ABM4109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (242, 210541008, N'ABM4111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (243, 210541008, N'ABM4145', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (244, 210541008, N'ABM4147', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (245, 210541008, N'ABM4117', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (246, 210541008, N'ABM4123', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (247, 210541009, N'ABM4109', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (248, 210541009, N'ABM4111', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (249, 210541009, N'ABM4147', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (250, 210541009, N'ABM4113', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (251, 210541009, N'ABM4119', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (252, 210541009, N'ABM4125', '2026-12-12T14:17:20', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (442, 240141001, N'MAT1101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (443, 240141001, N'MAT1103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (444, 240141001, N'MAT1105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (445, 240141001, N'MAT1107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (446, 240141001, N'MAT1109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (447, 240141002, N'MAT1101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (448, 240141002, N'MAT1103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (449, 240141002, N'MAT1105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (450, 240141002, N'MAT1107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (451, 240141002, N'MAT1109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (452, 240141003, N'MAT1101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (453, 240141003, N'MAT1103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (454, 240141003, N'MAT1105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (455, 240141003, N'MAT1107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (456, 240141003, N'MAT1109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (457, 240141004, N'MAT1101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (458, 240141004, N'MAT1103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (459, 240141004, N'MAT1105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (460, 240141004, N'MAT1107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (461, 240141004, N'MAT1109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (462, 240141005, N'MAT1101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (463, 240141005, N'MAT1103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (464, 240141005, N'MAT1105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (465, 240141005, N'MAT1107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (466, 240141005, N'MAT1109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (467, 230141001, N'MAT2101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (468, 230141001, N'MAT2103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (469, 230141001, N'MAT2105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (470, 230141001, N'MAT2107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (471, 230141001, N'MAT2109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (472, 230141002, N'MAT2101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (473, 230141002, N'MAT2103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (474, 230141002, N'MAT2105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (475, 230141002, N'MAT2107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (476, 230141002, N'MAT2109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (477, 230141003, N'MAT2101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (478, 230141003, N'MAT2103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (479, 230141003, N'MAT2105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (480, 230141003, N'MAT2107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (481, 230141003, N'MAT2109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (482, 230141004, N'MAT2101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (483, 230141004, N'MAT2103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (484, 230141004, N'MAT2105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (485, 230141004, N'MAT2107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (486, 230141004, N'MAT2109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (487, 230141005, N'MAT2101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (488, 230141005, N'MAT2103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (489, 230141005, N'MAT2105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (490, 230141005, N'MAT2107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (491, 230141005, N'MAT2109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (492, 220141001, N'MAT3101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (493, 220141001, N'MAT3103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (494, 220141001, N'MAT3105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (495, 220141001, N'MAT3107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (496, 220141001, N'MAT3109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (497, 220141002, N'MAT3101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (498, 220141002, N'MAT3103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (499, 220141002, N'MAT3105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (500, 220141002, N'MAT3107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (501, 220141002, N'MAT3109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (502, 220141003, N'MAT3101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (503, 220141003, N'MAT3103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (504, 220141003, N'MAT3105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (505, 220141003, N'MAT3107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (506, 220141003, N'MAT3109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (507, 220141004, N'MAT3101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (508, 220141004, N'MAT3103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (509, 220141004, N'MAT3105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (510, 220141004, N'MAT3107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (511, 220141004, N'MAT3109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (512, 220141005, N'MAT3101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (513, 220141005, N'MAT3103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (514, 220141005, N'MAT3105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (515, 220141005, N'MAT3107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (516, 220141005, N'MAT3109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (517, 210141001, N'MAT4101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (518, 210141001, N'MAT4103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (519, 210141001, N'MAT4105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (520, 210141001, N'MAT4107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (521, 210141001, N'MAT4109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (522, 210141002, N'MAT4101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (523, 210141002, N'MAT4103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (524, 210141002, N'MAT4105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (525, 210141002, N'MAT4107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (526, 210141002, N'MAT4109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (527, 210141003, N'MAT4101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (528, 210141003, N'MAT4103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (529, 210141003, N'MAT4105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (530, 210141003, N'MAT4107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (531, 210141003, N'MAT4109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (532, 210141004, N'MAT4101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (533, 210141004, N'MAT4103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (534, 210141004, N'MAT4105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (535, 210141004, N'MAT4107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (536, 210141004, N'MAT4109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (537, 210141005, N'MAT4101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (538, 210141005, N'MAT4103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (539, 210141005, N'MAT4105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (540, 210141005, N'MAT4107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (541, 210141005, N'MAT4109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (542, 240241001, N'YAZ1101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (543, 240241001, N'YAZ1103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (544, 240241001, N'YAZ1105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (545, 240241001, N'YAZ1107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (546, 240241001, N'YAZ1109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (547, 240241002, N'YAZ1101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (548, 240241002, N'YAZ1103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (549, 240241002, N'YAZ1105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (550, 240241002, N'YAZ1107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (551, 240241002, N'YAZ1109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (552, 240241003, N'YAZ1101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (553, 240241003, N'YAZ1103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (554, 240241003, N'YAZ1105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (555, 240241003, N'YAZ1107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (556, 240241003, N'YAZ1109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (557, 240241004, N'YAZ1101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (558, 240241004, N'YAZ1103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (559, 240241004, N'YAZ1105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (560, 240241004, N'YAZ1107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (561, 240241004, N'YAZ1109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (562, 240241005, N'YAZ1101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (563, 240241005, N'YAZ1103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (564, 240241005, N'YAZ1105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (565, 240241005, N'YAZ1107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (566, 240241005, N'YAZ1109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (567, 230241001, N'YAZ2101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (568, 230241001, N'YAZ2103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (569, 230241001, N'YAZ2105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (570, 230241001, N'YAZ2107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (571, 230241001, N'YAZ2109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (572, 230241002, N'YAZ2101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (573, 230241002, N'YAZ2103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (574, 230241002, N'YAZ2105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (575, 230241002, N'YAZ2107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (576, 230241002, N'YAZ2109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (577, 230241003, N'YAZ2101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (578, 230241003, N'YAZ2103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (579, 230241003, N'YAZ2105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (580, 230241003, N'YAZ2107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (581, 230241003, N'YAZ2109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (582, 230241004, N'YAZ2101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (583, 230241004, N'YAZ2103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (584, 230241004, N'YAZ2105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (585, 230241004, N'YAZ2107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (586, 230241004, N'YAZ2109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (587, 230241005, N'YAZ2101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (588, 230241005, N'YAZ2103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (589, 230241005, N'YAZ2105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (590, 230241005, N'YAZ2107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (591, 230241005, N'YAZ2109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (592, 220241001, N'YAZ3101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (593, 220241001, N'YAZ3103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (594, 220241001, N'YAZ3105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (595, 220241001, N'YAZ3107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (596, 220241001, N'YAZ3109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (597, 220241002, N'YAZ3101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (598, 220241002, N'YAZ3103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (599, 220241002, N'YAZ3105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (600, 220241002, N'YAZ3107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (601, 220241002, N'YAZ3109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (602, 220241003, N'YAZ3101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (603, 220241003, N'YAZ3103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (604, 220241003, N'YAZ3105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (605, 220241003, N'YAZ3107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (606, 220241003, N'YAZ3109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (607, 220241004, N'YAZ3101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (608, 220241004, N'YAZ3103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (609, 220241004, N'YAZ3105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (610, 220241004, N'YAZ3107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (611, 220241004, N'YAZ3109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (612, 220241005, N'YAZ3101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (613, 220241005, N'YAZ3103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (614, 220241005, N'YAZ3105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (615, 220241005, N'YAZ3107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (616, 220241005, N'YAZ3109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (617, 210241001, N'YAZ4101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (618, 210241001, N'YAZ4103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (619, 210241001, N'YAZ4105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (620, 210241001, N'YAZ4107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (621, 210241001, N'YAZ4109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (622, 210241002, N'YAZ4101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (623, 210241002, N'YAZ4103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (624, 210241002, N'YAZ4105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (625, 210241002, N'YAZ4107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (626, 210241002, N'YAZ4109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (627, 210241003, N'YAZ4101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (628, 210241003, N'YAZ4103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (629, 210241003, N'YAZ4105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (630, 210241003, N'YAZ4107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (631, 210241003, N'YAZ4109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (632, 210241004, N'YAZ4101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (633, 210241004, N'YAZ4103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (634, 210241004, N'YAZ4105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (635, 210241004, N'YAZ4107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (636, 210241004, N'YAZ4109', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (637, 210241005, N'YAZ4101', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (638, 210241005, N'YAZ4103', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (639, 210241005, N'YAZ4105', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (640, 210241005, N'YAZ4107', '2026-12-12T14:46:09', 1);
INSERT INTO dbo.ders_kayit (kayitid, ogrencino, derskodu, kayittarihi, danismanonayi) VALUES (641, 210241005, N'YAZ4109', '2026-12-12T14:46:09', 1);
GO

-- devamsizlik (160 satir)
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (1, 1, '2026-10-19', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (2, 4, '2026-11-02', 2, 1);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (3, 6, '2026-10-14', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (4, 10, '2026-10-20', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (5, 16, '2026-10-23', 2, 1);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (6, 27, '2026-10-28', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (7, 30, '2026-11-06', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (8, 36, '2026-11-09', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (9, 45, '2026-11-13', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (10, 53, '2026-11-16', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (11, 60, '2026-11-23', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (12, 63, '2026-11-27', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (13, 4, '2026-12-12', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (14, 46, '2026-12-12', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (15, 64, '2026-10-12', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (16, 68, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (17, 75, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (18, 82, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (19, 89, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (20, 93, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (21, 96, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (22, 100, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (23, 107, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (24, 114, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (25, 121, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (26, 125, '2026-10-12', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (27, 128, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (28, 132, '2026-10-12', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (29, 136, '2026-10-12', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (30, 140, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (31, 146, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (32, 152, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (33, 158, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (34, 162, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (35, 164, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (36, 168, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (37, 174, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (38, 180, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (39, 186, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (40, 190, '2026-10-12', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (41, 192, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (42, 196, '2026-10-12', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (43, 199, '2026-10-12', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (44, 203, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (45, 208, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (46, 213, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (47, 218, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (48, 222, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (49, 223, '2026-11-25', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (50, 227, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (51, 232, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (52, 237, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (53, 242, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (54, 246, '2026-10-12', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (55, 247, '2026-11-04', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (56, 251, '2026-10-12', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (57, 442, '2026-10-14', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (58, 444, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (59, 446, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (60, 447, '2026-10-28', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (61, 449, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (62, 452, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (63, 454, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (64, 456, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (65, 457, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (66, 459, '2026-10-14', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (67, 462, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (68, 464, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (69, 466, '2026-11-25', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (70, 467, '2026-10-14', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (71, 469, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (72, 471, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (73, 472, '2026-10-28', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (74, 474, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (75, 477, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (76, 479, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (77, 481, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (78, 482, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (79, 484, '2026-10-14', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (80, 487, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (81, 489, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (82, 491, '2026-11-25', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (83, 492, '2026-10-14', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (84, 494, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (85, 496, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (86, 497, '2026-10-28', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (87, 499, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (88, 502, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (89, 504, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (90, 506, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (91, 507, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (92, 509, '2026-10-14', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (93, 512, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (94, 514, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (95, 516, '2026-11-25', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (96, 517, '2026-10-14', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (97, 519, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (98, 521, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (99, 522, '2026-10-28', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (100, 524, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (101, 527, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (102, 529, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (103, 531, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (104, 532, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (105, 534, '2026-10-14', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (106, 537, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (107, 539, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (108, 541, '2026-11-25', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (109, 542, '2026-10-14', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (110, 544, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (111, 546, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (112, 547, '2026-10-28', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (113, 549, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (114, 552, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (115, 554, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (116, 556, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (117, 557, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (118, 559, '2026-10-14', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (119, 562, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (120, 564, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (121, 566, '2026-11-25', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (122, 567, '2026-10-14', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (123, 569, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (124, 571, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (125, 572, '2026-10-28', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (126, 574, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (127, 577, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (128, 579, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (129, 581, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (130, 582, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (131, 584, '2026-10-14', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (132, 587, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (133, 589, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (134, 591, '2026-11-25', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (135, 592, '2026-10-14', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (136, 594, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (137, 596, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (138, 597, '2026-10-28', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (139, 599, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (140, 602, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (141, 604, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (142, 606, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (143, 607, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (144, 609, '2026-10-14', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (145, 612, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (146, 614, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (147, 616, '2026-11-25', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (148, 617, '2026-10-14', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (149, 619, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (150, 621, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (151, 622, '2026-10-28', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (152, 624, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (153, 627, '2026-11-11', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (154, 629, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (155, 631, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (156, 632, '2026-11-25', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (157, 634, '2026-10-14', 4, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (158, 637, '2026-12-03', 3, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (159, 639, '2026-10-28', 2, 0);
INSERT INTO dbo.devamsizlik (devamsizlikid, kayitid, tarih, saatsayisi, raporlumu) VALUES (160, 641, '2026-11-25', 4, 0);
GO

-- sinav_sonuc (452 satir)
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (1, 1, 64.00, 68.00, NULL, 66.40, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (2, 2, 70.00, 77.00, NULL, 74.20, N'BA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (3, 3, 58.00, 62.00, NULL, 60.40, N'CB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (4, 4, 78.00, 82.00, NULL, 80.40, N'AA', N'Geçti', 1, '2026-12-12T16:03:49');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (5, 5, 64.00, 68.00, NULL, 66.40, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (6, 6, 26.00, 30.00, NULL, 28.40, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (7, 7, 65.00, 68.00, NULL, 66.80, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (8, 8, 25.00, 32.00, NULL, 29.20, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (9, 9, 63.00, 61.00, NULL, 61.80, N'CB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (10, 10, 53.00, 58.00, NULL, 56.00, N'CC', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (11, 11, 53.00, 56.00, NULL, 54.80, N'CC', N'Geçti', 1, '2026-12-12T16:03:49');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (12, 12, 64.00, 34.00, 64.00, 64.00, N'CB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (13, 13, 55.00, 57.00, NULL, 56.20, N'CC', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (14, 14, 64.00, 64.00, NULL, 64.00, N'CB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (15, 15, 31.00, 27.00, 31.00, 31.00, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (16, 16, 63.00, 68.00, NULL, 66.00, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (17, 17, 60.00, 63.00, NULL, 61.80, N'CB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (18, 18, 26.00, 26.00, NULL, 26.00, N'FF', N'Kaldı', 1, '2026-12-12T16:03:49');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (19, 19, 69.00, 67.00, NULL, 67.80, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (20, 20, 61.00, 61.00, NULL, 61.00, N'CB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (21, 21, 71.00, 69.00, NULL, 69.80, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (22, 22, 55.00, 60.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (23, 23, 68.00, 71.00, NULL, 69.80, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (24, 24, 65.00, 34.00, 67.00, 66.20, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (25, 25, 32.00, 21.00, 25.00, 27.80, N'FF', N'Kaldı', 1, '2026-12-12T16:03:49');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (26, 26, 69.00, 74.00, NULL, 72.00, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (27, 27, 66.00, 64.00, NULL, 64.80, N'CB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (28, 28, 71.00, 34.00, 76.00, 74.00, N'BA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (29, 29, 62.00, 65.00, NULL, 63.80, N'CB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (30, 30, 74.00, 76.00, NULL, 75.20, N'BA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (31, 31, 29.00, 18.00, 22.00, 24.80, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (32, 32, 26.00, 33.00, NULL, 30.20, N'FF', N'Kaldı', 1, '2026-12-12T16:03:49');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (33, 33, 74.00, 77.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (34, 34, 67.00, 34.00, 72.00, 70.00, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (35, 35, 76.00, 79.00, NULL, 77.80, N'BA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (36, 36, 67.00, 34.00, 69.00, 68.20, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (37, 37, 79.00, 79.00, NULL, 79.00, N'BA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (38, 38, 23.00, 30.00, NULL, 27.20, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (39, 39, 59.00, 64.00, NULL, 62.00, N'CB', N'Geçti', 1, '2026-12-12T16:03:49');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (40, 40, 79.00, 81.00, NULL, 80.20, N'AA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (41, 41, 72.00, 75.00, NULL, 73.80, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (42, 42, 32.00, 32.00, NULL, 32.00, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (43, 43, 72.00, 72.00, NULL, 72.00, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (44, 44, 84.00, 82.00, NULL, 82.80, N'AA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (45, 45, 29.00, 29.00, NULL, 29.00, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (46, 46, 64.00, 67.00, NULL, 65.80, N'CB', N'Geçti', 1, '2026-12-12T16:03:49');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (47, 47, 84.00, 84.00, NULL, 84.00, N'AA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (48, 48, 25.00, 25.00, NULL, 25.00, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (49, 49, 38.00, 31.00, NULL, 33.80, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (50, 50, 78.00, 76.00, NULL, 76.80, N'BA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (51, 51, 30.00, 30.00, NULL, 30.00, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (52, 52, 68.00, 71.00, NULL, 69.80, N'BB', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (53, 53, 69.00, 71.00, NULL, 70.20, N'BB', N'Geçti', 1, '2026-12-12T16:03:49');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (54, 54, 31.00, 31.00, NULL, 31.00, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (55, 55, 31.00, 24.00, NULL, 26.80, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (56, 56, 83.00, 81.00, NULL, 81.80, N'AA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (57, 57, 27.00, 27.00, NULL, 27.00, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (58, 58, 36.00, 29.00, NULL, 31.80, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (59, 59, 73.00, 75.00, NULL, 74.20, N'BA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (60, 60, 75.00, 75.00, NULL, 75.00, N'BA', N'Geçti', 1, '2026-12-12T16:03:49');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (61, 61, 37.00, 30.00, NULL, 32.80, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (62, 62, 25.00, 32.00, NULL, 29.20, N'FF', N'Kaldı', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (63, 63, 82.00, 87.00, NULL, 85.00, N'AA', N'Geçti', 1, '2026-12-12T13:56:42');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (64, 64, 55.00, 34.00, 60.00, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (65, 65, 60.00, 63.00, NULL, 61.80, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (66, 66, 67.00, 69.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (67, 67, 28.00, 28.00, NULL, 28.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (68, 68, 67.00, 34.00, 72.00, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (69, 69, 60.00, 63.00, NULL, 61.80, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (70, 70, 22.00, 29.00, NULL, 26.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (71, 71, 65.00, 63.00, NULL, 63.80, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (72, 72, 62.00, 65.00, NULL, 63.80, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (73, 73, 67.00, 69.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (74, 74, 72.00, 72.00, NULL, 72.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (75, 75, 57.00, 59.00, NULL, 58.20, N'CC', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (76, 76, 34.00, 34.00, 38.00, 36.40, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (77, 77, 66.00, 68.00, NULL, 67.20, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (78, 78, 28.00, 28.00, NULL, 28.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (79, 79, 65.00, 70.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (80, 80, 67.00, 69.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (81, 81, 72.00, 72.00, NULL, 72.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (82, 82, 77.00, 75.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (83, 83, 63.00, 63.00, NULL, 63.00, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (84, 84, 73.00, 75.00, NULL, 74.20, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (85, 85, 71.00, 71.00, NULL, 71.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (86, 86, 34.00, 23.00, 27.00, 29.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (87, 87, 70.00, 73.00, NULL, 71.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (88, 88, 72.00, 72.00, NULL, 72.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (89, 89, 76.00, 74.00, NULL, 74.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (90, 90, 76.00, 81.00, NULL, 79.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (91, 91, 69.00, 67.00, NULL, 67.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (92, 92, 77.00, 77.00, NULL, 77.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (93, 93, 75.00, 73.00, NULL, 73.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (94, 94, 54.00, 54.00, NULL, 54.00, N'CC', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (95, 95, 36.00, 25.00, 29.00, 31.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (96, 96, 77.00, 75.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (97, 97, 75.00, 80.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (98, 98, 34.00, 38.00, NULL, 36.40, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (99, 99, 69.00, 34.00, 74.00, 72.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (100, 100, 81.00, 79.00, NULL, 79.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (101, 101, 75.00, 80.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (102, 102, 61.00, 59.00, NULL, 59.80, N'CC', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (103, 103, 30.00, 37.00, NULL, 34.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (104, 104, 77.00, 82.00, NULL, 80.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (105, 105, 27.00, 34.00, NULL, 31.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (106, 106, 81.00, 83.00, NULL, 82.20, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (107, 107, 74.00, 77.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (108, 108, 80.00, 85.00, NULL, 83.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (109, 109, 80.00, 83.00, NULL, 81.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (110, 110, 63.00, 34.00, 68.00, 66.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (111, 111, 77.00, 75.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (112, 112, 22.00, 29.00, NULL, 26.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (113, 113, 33.00, 33.00, NULL, 33.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (114, 114, 85.00, 85.00, NULL, 85.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (115, 115, 22.00, 22.00, NULL, 22.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (116, 116, 84.00, 87.00, NULL, 85.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (117, 117, 85.00, 87.00, NULL, 86.20, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (118, 118, 68.00, 71.00, NULL, 69.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (119, 119, 77.00, 82.00, NULL, 80.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (120, 120, 28.00, 28.00, NULL, 28.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (121, 121, 82.00, 82.00, NULL, 82.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (122, 122, 89.00, 87.00, NULL, 87.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (123, 123, 28.00, 21.00, NULL, 23.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (124, 124, 88.00, 90.00, NULL, 89.20, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (125, 125, 31.00, 31.00, NULL, 31.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (126, 126, 73.00, 75.00, NULL, 74.20, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (127, 127, 81.00, 84.00, NULL, 82.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (128, 128, 34.00, 23.00, 27.00, 29.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (129, 129, 86.00, 84.00, NULL, 84.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (130, 130, 88.00, 93.00, NULL, 91.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (131, 131, 22.00, 29.00, NULL, 26.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (132, 132, 92.00, 92.00, NULL, 92.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (133, 133, 37.00, 26.00, 30.00, 32.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (134, 134, 78.00, 78.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (135, 135, 85.00, 87.00, NULL, 86.20, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (136, 136, 61.00, 34.00, 63.00, 62.20, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (137, 137, 36.00, 25.00, 29.00, 31.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (138, 138, 61.00, 59.00, NULL, 59.80, N'CC', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (139, 139, 53.00, 58.00, NULL, 56.00, N'CC', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (140, 140, 70.00, 68.00, NULL, 68.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (141, 141, 60.00, 63.00, NULL, 61.80, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (142, 142, 75.00, 77.00, NULL, 76.20, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (143, 143, 67.00, 67.00, NULL, 67.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (144, 144, 30.00, 37.00, NULL, 34.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (145, 145, 62.00, 67.00, NULL, 65.00, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (146, 146, 61.00, 64.00, NULL, 62.80, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (147, 147, 70.00, 34.00, 75.00, 73.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (148, 148, 82.00, 82.00, NULL, 82.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (149, 149, 34.00, 34.00, NULL, 34.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (150, 150, 27.00, 34.00, NULL, 31.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (151, 151, 61.00, 66.00, NULL, 64.00, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (152, 152, 68.00, 71.00, NULL, 69.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (153, 153, 66.00, 68.00, NULL, 67.20, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (154, 154, 74.00, 77.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (155, 155, 75.00, 34.00, 73.00, 73.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (156, 156, 89.00, 87.00, NULL, 87.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (157, 157, 33.00, 33.00, NULL, 33.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (158, 158, 66.00, 69.00, NULL, 67.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (159, 159, 73.00, 75.00, NULL, 74.20, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (160, 160, 72.00, 72.00, NULL, 72.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (161, 161, 37.00, 37.00, NULL, 37.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (162, 162, 34.00, 38.00, NULL, 36.40, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (163, 163, 61.00, 66.00, NULL, 64.00, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (164, 164, 69.00, 72.00, NULL, 70.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (165, 165, 71.00, 73.00, NULL, 72.20, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (166, 166, 78.00, 78.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (167, 167, 31.00, 24.00, NULL, 26.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (168, 168, 79.00, 79.00, NULL, 79.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (169, 169, 70.00, 73.00, NULL, 71.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (170, 170, 30.00, 26.00, 30.00, 30.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (171, 171, 74.00, 76.00, NULL, 75.20, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (172, 172, 76.00, 76.00, NULL, 76.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (173, 173, 83.00, 81.00, NULL, 81.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (174, 174, 25.00, 32.00, NULL, 29.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (175, 175, 83.00, 81.00, NULL, 81.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (176, 176, 62.00, 64.00, NULL, 63.20, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (177, 177, 25.00, 28.00, 32.00, 29.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (178, 178, 79.00, 79.00, NULL, 79.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (179, 179, 81.00, 79.00, NULL, 79.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (180, 180, 83.00, 88.00, NULL, 86.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (181, 181, 31.00, 27.00, 31.00, 31.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (182, 182, 82.00, 87.00, NULL, 85.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (183, 183, 70.00, 70.00, NULL, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (184, 184, 77.00, 82.00, NULL, 80.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (185, 185, 84.00, 82.00, NULL, 82.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (186, 186, 81.00, 86.00, NULL, 84.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (187, 187, 30.00, 26.00, 30.00, 30.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (188, 188, 75.00, 77.00, NULL, 76.20, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (189, 189, 86.00, 89.00, NULL, 87.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (190, 190, 39.00, 32.00, NULL, 34.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (191, 191, 35.00, 28.00, NULL, 30.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (192, 192, 84.00, 89.00, NULL, 87.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (193, 193, 86.00, 89.00, NULL, 87.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (194, 194, 36.00, 29.00, NULL, 31.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (195, 195, 80.00, 80.00, NULL, 80.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (196, 196, 90.00, 92.00, NULL, 91.20, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (197, 197, 90.00, 93.00, NULL, 91.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (198, 198, 71.00, 71.00, NULL, 71.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (199, 199, 36.00, 29.00, NULL, 31.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (200, 200, 62.00, 62.00, NULL, 62.00, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (201, 201, 27.00, 27.00, NULL, 27.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (202, 202, 65.00, 70.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (203, 203, 71.00, 73.00, NULL, 72.20, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (204, 204, 29.00, 29.00, NULL, 29.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (205, 205, 30.00, 37.00, NULL, 34.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (206, 206, 67.00, 65.00, NULL, 65.80, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (207, 207, 74.00, 77.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (208, 208, 24.00, 31.00, NULL, 28.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (209, 209, 70.00, 70.00, NULL, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (210, 210, 71.00, 74.00, NULL, 72.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (211, 211, 64.00, 62.00, NULL, 62.80, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (212, 212, 68.00, 73.00, NULL, 71.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (213, 213, 30.00, 30.00, NULL, 30.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (214, 214, 76.00, 76.00, NULL, 76.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (215, 215, 72.00, 70.00, NULL, 70.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (216, 216, 69.00, 71.00, NULL, 70.20, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (217, 217, 65.00, 70.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (218, 218, 73.00, 76.00, NULL, 74.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (219, 219, 81.00, 79.00, NULL, 79.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (220, 220, 31.00, 34.00, 38.00, 35.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (221, 221, 35.00, 28.00, NULL, 30.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (222, 222, 33.00, 22.00, 26.00, 28.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (223, 223, 70.00, 34.00, 73.00, 71.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (224, 224, 78.00, 80.00, NULL, 79.20, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (225, 225, 72.00, 77.00, NULL, 75.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (226, 226, 74.00, 79.00, NULL, 77.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (227, 227, 77.00, 79.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (228, 228, 30.00, 30.00, NULL, 30.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (229, 229, 75.00, 77.00, NULL, 76.20, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (230, 230, 83.00, 83.00, NULL, 83.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (231, 231, 80.00, 83.00, NULL, 81.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (232, 232, 65.00, 67.00, NULL, 66.20, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (233, 233, 76.00, 76.00, NULL, 76.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (234, 234, 65.00, 65.00, NULL, 65.00, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (235, 235, 80.00, 80.00, NULL, 80.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (236, 236, 87.00, 85.00, NULL, 85.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (237, 237, 74.00, 34.00, 74.00, 74.00, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (238, 238, 83.00, 83.00, NULL, 83.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (239, 239, 62.00, 34.00, 65.00, 63.80, N'CB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (240, 240, 34.00, 34.00, NULL, 34.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (241, 241, 85.00, 83.00, NULL, 83.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (242, 242, 31.00, 31.00, NULL, 31.00, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (243, 243, 38.00, 31.00, NULL, 33.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (244, 244, 81.00, 79.00, NULL, 79.80, N'BA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (245, 245, 36.00, 29.00, NULL, 31.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (246, 246, 79.00, 82.00, NULL, 80.80, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (247, 247, 84.00, 89.00, NULL, 87.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (248, 248, 37.00, 30.00, NULL, 32.80, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (249, 249, 81.00, 86.00, NULL, 84.00, N'AA', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (250, 250, 71.00, 73.00, NULL, 72.20, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (251, 251, 75.00, 73.00, NULL, 73.80, N'BB', N'Geçti', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (252, 252, 29.00, 36.00, NULL, 33.20, N'FF', N'Kaldı', 1, '2026-12-12T14:17:20');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (442, 442, 29.00, 30.00, NULL, 29.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (443, 443, 76.00, 79.00, NULL, 77.80, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (444, 444, 35.00, 22.00, 24.00, 28.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (445, 445, 70.00, 34.00, 70.00, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (446, 446, 72.00, 79.00, NULL, 76.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (447, 447, 38.00, 27.00, NULL, 31.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (448, 448, 74.00, 81.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (449, 449, 55.00, 60.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (450, 450, 32.00, 24.00, NULL, 27.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (451, 451, 69.00, 71.00, NULL, 70.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (452, 452, 66.00, 69.00, NULL, 67.80, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (453, 453, 35.00, 27.00, NULL, 30.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (454, 454, 58.00, 58.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (455, 455, 78.00, 85.00, NULL, 82.20, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (456, 456, 29.00, 24.00, NULL, 26.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (457, 457, 64.00, 71.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (458, 458, 29.00, 24.00, NULL, 26.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (459, 459, 56.00, 59.00, NULL, 57.80, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (460, 460, 75.00, 77.00, NULL, 76.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (461, 461, 82.00, 82.00, NULL, 82.00, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (462, 462, 67.00, 69.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (463, 463, 78.00, 78.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (464, 464, 26.00, 22.00, 24.00, 24.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (465, 465, 67.00, 72.00, NULL, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (466, 466, 74.00, 77.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (467, 467, 35.00, 27.00, NULL, 30.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (468, 468, 58.00, 58.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (469, 469, 26.00, 33.00, NULL, 30.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (470, 470, 61.00, 34.00, 66.00, 64.00, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (471, 471, 68.00, 71.00, NULL, 69.80, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (472, 472, 29.00, 24.00, NULL, 26.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (473, 473, 56.00, 59.00, NULL, 57.80, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (474, 474, 67.00, 69.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (475, 475, 38.00, 33.00, NULL, 35.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (476, 476, 60.00, 67.00, NULL, 64.20, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (477, 477, 78.00, 78.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (478, 478, 26.00, 22.00, 24.00, 24.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (479, 479, 65.00, 70.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (480, 480, 74.00, 77.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (481, 481, 35.00, 22.00, 33.00, 33.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (482, 482, 76.00, 79.00, NULL, 77.80, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (483, 483, 35.00, 22.00, 33.00, 33.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (484, 484, 68.00, 68.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (485, 485, 66.00, 73.00, NULL, 70.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (486, 486, 73.00, 78.00, NULL, 76.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (487, 487, 74.00, 81.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (488, 488, 55.00, 60.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (489, 489, 32.00, 33.00, NULL, 32.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (490, 490, 63.00, 65.00, NULL, 64.20, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (491, 491, 70.00, 70.00, NULL, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (492, 492, 26.00, 22.00, 24.00, 24.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (493, 493, 65.00, 70.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (494, 494, 32.00, 30.00, NULL, 30.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (495, 495, 81.00, 34.00, 83.00, 82.20, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (496, 496, 64.00, 64.00, NULL, 64.00, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (497, 497, 35.00, 22.00, 33.00, 33.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (498, 498, 68.00, 68.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (499, 499, 74.00, 81.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (500, 500, 29.00, 22.00, 30.00, 29.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (501, 501, 80.00, 83.00, NULL, 81.80, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (502, 502, 55.00, 60.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (503, 503, 32.00, 33.00, NULL, 32.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (504, 504, 77.00, 79.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (505, 505, 70.00, 70.00, NULL, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (506, 506, 26.00, 30.00, NULL, 28.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (507, 507, 58.00, 58.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (508, 508, 26.00, 30.00, NULL, 28.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (509, 509, 75.00, 80.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (510, 510, 62.00, 65.00, NULL, 63.80, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (511, 511, 69.00, 71.00, NULL, 70.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (512, 512, 56.00, 59.00, NULL, 57.80, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (513, 513, 67.00, 69.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (514, 514, 38.00, 30.00, NULL, 33.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (515, 515, 78.00, 85.00, NULL, 82.20, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (516, 516, 61.00, 66.00, NULL, 64.00, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (517, 517, 32.00, 33.00, NULL, 32.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (518, 518, 77.00, 79.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (519, 519, 38.00, 22.00, 27.00, 31.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (520, 520, 72.00, 34.00, 79.00, 76.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (521, 521, 79.00, 84.00, NULL, 82.00, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (522, 522, 26.00, 30.00, NULL, 28.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (523, 523, 75.00, 80.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (524, 524, 56.00, 59.00, NULL, 57.80, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (525, 525, 35.00, 27.00, NULL, 30.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (526, 526, 76.00, 76.00, NULL, 76.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (527, 527, 67.00, 69.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (528, 528, 38.00, 30.00, NULL, 33.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (529, 529, 54.00, 61.00, NULL, 58.20, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (530, 530, 61.00, 66.00, NULL, 64.00, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (531, 531, 32.00, 27.00, NULL, 29.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (532, 532, 65.00, 70.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (533, 533, 32.00, 27.00, NULL, 29.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (534, 534, 57.00, 59.00, NULL, 58.20, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (535, 535, 82.00, 82.00, NULL, 82.00, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (536, 536, 60.00, 67.00, NULL, 64.20, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (537, 537, 68.00, 68.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (538, 538, 74.00, 81.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (539, 539, 29.00, 22.00, 27.00, 27.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (540, 540, 74.00, 77.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (541, 541, 81.00, 83.00, NULL, 82.20, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (542, 542, 35.00, 22.00, 27.00, 30.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (543, 543, 68.00, 68.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (544, 544, 26.00, 33.00, NULL, 30.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (545, 545, 61.00, 66.00, NULL, 64.00, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (546, 546, 68.00, 71.00, NULL, 69.80, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (547, 547, 29.00, 22.00, 24.00, 26.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (548, 548, 66.00, 69.00, NULL, 67.80, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (549, 549, 77.00, 79.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (550, 550, 38.00, 22.00, 33.00, 35.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (551, 551, 60.00, 67.00, NULL, 64.20, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (552, 552, 58.00, 58.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (553, 553, 26.00, 24.00, NULL, 24.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (554, 554, 75.00, 80.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (555, 555, 74.00, 34.00, 77.00, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (556, 556, 35.00, 33.00, NULL, 33.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (557, 557, 56.00, 59.00, NULL, 57.80, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (558, 558, 35.00, 33.00, NULL, 33.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (559, 559, 78.00, 78.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (560, 560, 66.00, 73.00, NULL, 70.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (561, 561, 73.00, 78.00, NULL, 76.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (562, 562, 54.00, 61.00, NULL, 58.20, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (563, 563, 65.00, 70.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (564, 564, 32.00, 33.00, NULL, 32.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (565, 565, 63.00, 65.00, NULL, 64.20, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (566, 566, 70.00, 34.00, 70.00, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (567, 567, 26.00, 24.00, NULL, 24.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (568, 568, 75.00, 80.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (569, 569, 32.00, 22.00, 30.00, 30.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (570, 570, 81.00, 83.00, NULL, 82.20, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (571, 571, 64.00, 64.00, NULL, 64.00, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (572, 572, 35.00, 33.00, NULL, 33.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (573, 573, 78.00, 78.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (574, 574, 54.00, 61.00, NULL, 58.20, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (575, 575, 29.00, 30.00, NULL, 29.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (576, 576, 80.00, 83.00, NULL, 81.80, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (577, 577, 65.00, 70.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (578, 578, 32.00, 33.00, NULL, 32.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (579, 579, 57.00, 59.00, NULL, 58.20, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (580, 580, 70.00, 34.00, 70.00, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (581, 581, 26.00, 30.00, NULL, 28.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (582, 582, 68.00, 68.00, NULL, 68.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (583, 583, 26.00, 30.00, NULL, 28.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (584, 584, 55.00, 60.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (585, 585, 62.00, 65.00, NULL, 63.80, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (586, 586, 69.00, 71.00, NULL, 70.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (587, 587, 66.00, 69.00, NULL, 67.80, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (588, 588, 77.00, 79.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (589, 589, 38.00, 22.00, 30.00, 33.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (590, 590, 78.00, 85.00, NULL, 82.20, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (591, 591, 61.00, 34.00, 66.00, 64.00, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (592, 592, 32.00, 33.00, NULL, 32.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (593, 593, 57.00, 59.00, NULL, 58.20, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (594, 594, 38.00, 27.00, NULL, 31.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (595, 595, 72.00, 79.00, NULL, 76.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (596, 596, 79.00, 84.00, NULL, 82.00, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (597, 597, 26.00, 30.00, NULL, 28.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (598, 598, 55.00, 60.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (599, 599, 66.00, 69.00, NULL, 67.80, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (600, 600, 35.00, 27.00, NULL, 30.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (601, 601, 76.00, 76.00, NULL, 76.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (602, 602, 77.00, 79.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (603, 603, 38.00, 22.00, 30.00, 33.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (604, 604, 64.00, 71.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (605, 605, 61.00, 34.00, 66.00, 64.00, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (606, 606, 32.00, 22.00, 27.00, 29.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (607, 607, 75.00, 80.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (608, 608, 32.00, 22.00, 27.00, 29.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (609, 609, 67.00, 69.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (610, 610, 82.00, 82.00, NULL, 82.00, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (611, 611, 60.00, 67.00, NULL, 64.20, N'CB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (612, 612, 78.00, 78.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (613, 613, 54.00, 61.00, NULL, 58.20, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (614, 614, 29.00, 27.00, NULL, 27.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (615, 615, 74.00, 77.00, NULL, 75.80, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (616, 616, 81.00, 34.00, 83.00, 82.20, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (617, 617, 38.00, 22.00, 30.00, 33.20, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (618, 618, 64.00, 71.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (619, 619, 29.00, 24.00, NULL, 26.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (620, 620, 68.00, 71.00, NULL, 69.80, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (621, 621, 75.00, 77.00, NULL, 76.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (622, 622, 32.00, 22.00, 27.00, 29.00, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (623, 623, 67.00, 69.00, NULL, 68.20, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (624, 624, 78.00, 78.00, NULL, 78.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (625, 625, 26.00, 22.00, 24.00, 24.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (626, 626, 67.00, 72.00, NULL, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (627, 627, 54.00, 61.00, NULL, 58.20, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (628, 628, 29.00, 27.00, NULL, 27.80, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (629, 629, 76.00, 79.00, NULL, 77.80, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (630, 630, 81.00, 34.00, 83.00, 82.20, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (631, 631, 38.00, 24.00, NULL, 29.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (632, 632, 57.00, 59.00, NULL, 58.20, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (633, 633, 38.00, 24.00, NULL, 29.60, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (634, 634, 74.00, 81.00, NULL, 78.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (635, 635, 73.00, 78.00, NULL, 76.00, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (636, 636, 80.00, 83.00, NULL, 81.80, N'AA', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (637, 637, 55.00, 60.00, NULL, 58.00, N'CC', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (638, 638, 66.00, 69.00, NULL, 67.80, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (639, 639, 35.00, 24.00, NULL, 28.40, N'FF', N'Kaldı', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (640, 640, 70.00, 70.00, NULL, 70.00, N'BB', N'Geçti', 1, '2026-12-12T14:46:09');
INSERT INTO dbo.sinav_sonuc (sonucid, kayitid, vizenotu, finalnotu, butnotu, ortalama, harfnotu, durum, sonuclandirildi, sonuclandirmatarihi) VALUES (641, 641, 72.00, 34.00, 79.00, 76.20, N'BA', N'Geçti', 1, '2026-12-12T14:46:09');
GO

-- sifre_sifirlama_talebi (1 satir)
SET IDENTITY_INSERT dbo.sifre_sifirlama_talebi ON;
INSERT INTO dbo.sifre_sifirlama_talebi (talepid, kullaniciid, durum, aciklama, talep_tarihi, islem_tarihi, islem_yapan_id, takip_kodu, tamamlanma_tarihi) VALUES (1, 20, N'Tamamlandi', NULL, '2026-12-12T15:31:31', '2026-12-12T15:32:41', 1, N'RTU-893515', '2026-12-12T15:33:45');
SET IDENTITY_INSERT dbo.sifre_sifirlama_talebi OFF;
GO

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

