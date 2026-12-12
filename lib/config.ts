/**
 * Kurumsal kimlik ve uygulama ayarları — tek noktadan yönetilir.
 * Üniversite adını, kısa adı veya demo hesaplarını değiştirmek için
 * yalnızca bu dosyayı düzenlemeniz yeterlidir.
 */
export const siteConfig = {
  universityName: "Rota Teknoloji Üniversitesi",
  systemName: "Öğrenci Bilgi Sistemi",
  systemShort: "ÖBS",
  shortName: "RTÜ ÖBS",
  fullTitle: "Rota Teknoloji Üniversitesi — Öğrenci Bilgi Sistemi (ÖBS)",
  description:
    "Rota Teknoloji Üniversitesi Öğrenci Bilgi Sistemi: not, transkript, ders programı, devamsızlık ve ders kayıt işlemleri.",
  slogan: "Geleceğe rota çizen teknoloji üniversitesi",
  academicYear: "2026-2027",
  term: "Güz",
  adminDisplayName: "Öğrenci İşleri",
  /** Yönetici panelinden eklenen yeni öğrencilerin varsayılan şifresi */
  defaultStudentPassword: "123456",
  courseName: "Veritabanı Yönetim Sistemleri — Dönem Projesi",
  authors: "İrem Erkan & Irmak Dalgınlı",
} as const;

export type DemoAccount = {
  role: "Ogrenci" | "Akademisyen" | "Yonetici";
  label: string;
  username: string;
  password: string;
  person: string;
};

/** Sunumda tek tıkla giriş için demo hesapları */
export const demoAccounts: DemoAccount[] = [
  { role: "Ogrenci", label: "Öğrenci", username: "230541001", password: "123456", person: "İrem Erkan" },
  { role: "Akademisyen", label: "Akademisyen (Teorik)", username: "orhanyaman", password: "hoca123", person: "Doç. Dr. Orhan Yaman" },
  { role: "Akademisyen", label: "Akademisyen (Lab)", username: "mvgun", password: "hoca123", person: "Arş. Gör. Mehmet Veysel Gün" },
  { role: "Yonetici", label: "Yönetici", username: "admin", password: "admin123", person: "Öğrenci İşleri" },
];

export const GUNLER = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma"] as const;
export type Gun = (typeof GUNLER)[number];
