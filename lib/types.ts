/**
 * Veritabanı satır tipleri.
 *
 * ÖNEMLİ: PostgreSQL tırnaksız tanımlanmış sütun adlarını küçük harfe çevirir.
 * `neon_setup.sql` içindeki `ogrenciNo`, `dersKodu`, `vizeNotu`, `harfNotu`
 * gibi sütunlar sorgu sonuçlarında `ogrencino`, `derskodu`, `vizenotu`,
 * `harfnotu` olarak döner. Aşağıdaki tipler bu küçük harfli adları kullanır.
 */

export type Rol = "Ogrenci" | "Akademisyen" | "Yonetici";

export type HarfNotu = "AA" | "BA" | "BB" | "CB" | "CC" | "DC" | "DD" | "FD" | "FF" | "DZ";
export type Durum = "Geçti" | "Kaldı";

// ---------------------------------------------------------------- Ortak

export type ApiErrorBody = { error: string };

// ---------------------------------------------------------------- Öğrenci

export type OgrenciProfil = {
  ogrencino: number;
  ad: string;
  soyad: string;
  sinif: number;
  agno: number;
  kayittarihi: string;
  dogumtarihi: string | null;
  bolumadi: string;
  fakulteadi: string;
  kullaniciadi?: string;
  aktifmi?: boolean;
};

export type OgrenciIstatistik = {
  toplamders: number;
  toplamakts: number;
  kazanilanakts: number;
  gecilen: number;
  kalan: number;
  bekleyen: number;
};

export type DanismanBilgi = {
  sicilno: number;
  adsoyad: string;
  kurumsaleposta: string;
  bolumadi: string;
  brans: string | null;
};

export type OgrenciOzet = {
  profil: OgrenciProfil;
  istatistik: OgrenciIstatistik;
  devamsizlik: { toplam: number; raporlu: number; raporsuz: number };
  onayBekleyen: number;
  onayliDers: number;
  danisman: DanismanBilgi | null;
  enYuksekDers: {
    derskodu: string;
    dersadi: string;
    ortalama: number;
    harfnotu: HarfNotu | null;
  } | null;
};

/** vw_ogrencitranskript görünümü satırı */
export type TranskriptSatiri = {
  ogrencino: number;
  adsoyad: string;
  bolumadi: string;
  agno: number;
  kayitid: number;
  danismanonayi: boolean;
  derskodu: string;
  dersadi: string;
  kredi: number;
  akts: number;
  vizenotu: number | null;
  finalnotu: number | null;
  butnotu: number | null;
  ortalama: number | null;
  harfnotu: HarfNotu | null;
  durum: Durum | null;
  sonuclandirildi: boolean;
  sonuclandirmatarihi?: string | null;
};

/** vw_haftalikdersprogrami görünümü satırı (saatler HH:MI metni) */
export type ProgramSatiri = {
  programid: number;
  akademikyil: string;
  donem: string;
  gun: string;
  baslangic: string;
  bitis: string;
  derskodu: string;
  dersadi: string;
  sicilno: number;
  ogretimelemani: string;
  derslikkodu: string;
  dersturu: "Teorik" | "Lab";
};

export type DevamsizlikKaydi = {
  devamsizlikid: number;
  tarih: string;
  saatsayisi: number;
  raporlumu: boolean;
  derskodu: string;
  dersadi: string;
};

export type DevamsizlikDersOzeti = {
  derskodu: string;
  dersadi: string;
  toplamsaat: number;
  raporlusaat: number;
  kayitsayisi: number;
};

export type DersKaydi = {
  kayitid: number;
  derskodu: string;
  dersadi: string;
  kredi: number;
  akts: number;
  zorunlumu: boolean;
  danismanonayi: boolean;
  kayittarihi: string;
  notgirildi: boolean;
};

export type EklenebilirDers = {
  derskodu: string;
  dersadi: string;
  kredi: number;
  akts: number;
  zorunlumu: boolean;
  bolumadi: string;
};

// ---------------------------------------------------------------- Akademisyen

export type AkademisyenProfil = {
  sicilno: number;
  unvan: string;
  ad: string;
  soyad: string;
  kurumsaleposta: string;
  brans: string | null;
  bolumkodu: number;
  bolumadi: string;
};

export type AkademisyenDersi = {
  derskodu: string;
  dersadi: string;
  kredi: number;
  akts: number;
  zorunlumu: boolean;
  oturumsayisi: number;
  ogrencisayisi: number;
  derslikler: string;
};

export type DersOgrencisi = {
  kayitid: number;
  ogrencino: number;
  ad: string;
  soyad: string;
  sinif: number;
  agno: number;
  bolumadi: string;
  danismanonayi: boolean;
  vizenotu: number | null;
  finalnotu: number | null;
  butnotu: number | null;
  ortalama: number | null;
  harfnotu: HarfNotu | null;
  durum: Durum | null;
  sonuclandirildi: boolean;
  sonuclandirmatarihi?: string | null;
  devamsizliksaat: number;
};

export type NotSonucu = {
  kayitid: number;
  ogrencino: number;
  adsoyad: string;
  islem: "INSERT" | "UPDATE";
  once: { ortalama: number | null; harfnotu: HarfNotu | null; durum: Durum | null; agno: number };
  sonra: {
    vizenotu: number | null;
    finalnotu: number | null;
    butnotu: number | null;
    ortalama: number | null;
    harfnotu: HarfNotu | null;
    durum: Durum | null;
    sonuclandirildi: boolean;
    agno: number;
  };
};

export type DersDevamsizlikKaydi = {
  devamsizlikid: number;
  tarih: string;
  saatsayisi: number;
  raporlumu: boolean;
  ogrencino: number;
  ad: string;
  soyad: string;
};

export type OnayBekleyenKayit = {
  kayitid: number;
  kayittarihi: string;
  ogrencino: number;
  ad: string;
  soyad: string;
  sinif: number;
  derskodu: string;
  dersadi: string;
  kredi: number;
  akts: number;
  zorunlumu: boolean;
};

// ---------------------------------------------------------------- Yönetici

/** vw_dersbasariozeti görünümü satırı */
export type DersBasariOzeti = {
  derskodu: string;
  dersadi: string;
  kredi: number;
  akts: number;
  kayitliogrenci: number;
  sinifortalamasi: number | null;
  gecensayisi: number;
  kalansayisi: number;
  bolumid: number | null;
  bolumadi: string;
  fakulteadi: string;
};

export type AgnoSirasi = {
  sira: number;
  ogrencino: number;
  ad: string;
  soyad: string;
  sinif: number;
  agno: number;
  bolumid: number | null;
  bolumadi: string;
  fakulteadi: string;
};

export type GenelSayilar = {
  ogrenci: number;
  akademisyen: number;
  ders: number;
  fakulte: number;
  bolum: number;
  aktifkullanici: number;
  pasifkullanici: number;
  bekleyenonay: number;
};

export type HarfDagilimi = { harfnotu: HarfNotu; adet: number };

export type YoneticiRapor = {
  sayilar: GenelSayilar;
  dersler: DersBasariOzeti[];
  agno: AgnoSirasi[];
  harfler: HarfDagilimi[];
};

export type FakulteSatiri = {
  fakultekodu: number;
  fakulteadi: string;
  binakodu: string | null;
  bolumsayisi: number;
};

export type BolumSatiri = {
  bolumkodu: number;
  bolumadi: string;
  fakultekodu: number;
  fakulteadi: string;
  ogrencisayisi: number;
  akademisyensayisi: number;
  derssayisi: number;
};

export type DersSatiri = {
  derskodu: string;
  dersadi: string;
  kredi: number;
  akts: number;
  zorunlumu: boolean;
  bolumkodu: number;
  bolumid: number | null;
  bolumadi: string;
  fakulteadi: string;
  kayitsayisi: number;
};

export type OgrenciSatiri = {
  ogrencino: number;
  ad: string;
  soyad: string;
  sinif: number;
  agno: number;
  dogumtarihi: string | null;
  kayittarihi: string;
  bolumkodu: number;
  bolumid: number | null;
  bolumadi: string;
  fakulteadi: string;
  kullaniciadi: string;
  aktifmi: boolean;
  derssayisi: number;
};

export type AkademisyenSatiri = {
  sicilno: number;
  unvan: string;
  ad: string;
  soyad: string;
  kurumsaleposta: string;
  brans: string | null;
  kullaniciadi: string;
  aktifmi: boolean;
  bolumid: number | null;
  bolumadi: string;
  fakulteadi: string;
  derssayisi: number;
};

export type KullaniciSatiri = {
  kullaniciid: number;
  kullaniciadi: string;
  rol: Rol;
  aktifmi: boolean;
  adsoyad: string;
  referansno: string | null;
  bolumid: number | null;
  bolumadi: string;
  fakulteadi: string;
};

export type SifreTalebiDurum =
  | "Bekliyor"
  | "Onaylandi"
  | "Tamamlandi"
  | "Reddedildi";

export type SifreSifirlamaTalebi = {
  talepid: number;
  kullaniciid: number;
  kullaniciadi: string;
  adsoyad: string;
  rol: Rol;
  bolumadi: string;
  takip_kodu: string | null;
  durum: SifreTalebiDurum;
  aciklama: string | null;
  talep_tarihi: string;
  islem_tarihi: string | null;
  tamamlanma_tarihi: string | null;
};
