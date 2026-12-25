# Rota Teknoloji Üniversitesi (RTÜ) — Öğrenci Bilgi Sistemi (ÖBS)

Veri Tabanı Yönetim Sistemleri dersi kapsamında **Next.js**, **Neon PostgreSQL**, **SQL Server (SSMS)** ve **Vercel** kullanılarak geliştirilen web tabanlı Öğrenci Bilgi Sistemi projesi.

## 🌐 Canlı Uygulama & Demo Hesapları

Uygulamayı kurulum yapmadan doğrudan inceleyebilirsiniz: **[rtu-obs.vercel.app](https://rtu-obs.vercel.app)**

| Rol | Kullanıcı Adı | Şifre | Profil & Test Edilebilecek İşlemler |
| :--- | :--- | :--- | :--- |
| **Öğrenci** | `240541009` | `demosifreogr` | **Defne Aydın** (1. Sınıf — Adli Bilişim Müh.): Ders kaydı, not listesi, transkript ve PDF çıktısı |
| **Akademisyen** | `tkarahan` | `demosifrehoca` | **Doç. Dr. Tarık Karahan** (ABM1101, ABM2101, ABM3111): Danışman onayı/reddi, ders programı, not ve devamsızlık girişi |

> **Not:** Canlı demo paylaşımlı bir test veritabanı üzerinde çalışmaktadır. Yukarıdaki hesaplar tanıtım amaçlı kurgusal profillerdir; veri bütünlüğünü korumak amacıyla Yönetici (Admin) paneli erişimi herkese açık tutulmamıştır.

## 📸 Ekran Görüntüleri

### Yönetici Paneli — Genel Bakış ve Başarı Analizi
> *Güvenlik gereği canlı demoda kapalı tutulan Yönetici paneli, `vw_dersbasariozeti` görünümü üzerinden bölüm bazlı başarı oranlarını, harf notu dağılımını ve aktif kullanıcı istatistiklerini sunar.*

![RTÜ ÖBS Yönetici Paneli](docs/screenshots/admin-panel.png)

## ✨ Özellikler

- **Rol Bazlı Portallar:** Öğrenci, Akademisyen ve Yönetici (Öğrenci İşleri) için ayrı yetkilendirilmiş paneller
- **Bölüm ve Akademik Yapı:** Adli Bilişim Mühendisliği, Matematik ve Yazılım Mühendisliği bölümleri için ders programları ve sınıf bazlı danışman atamaları
- **Danışman Onay & Ret Akışı:** Öğrenci ders kayıtlarının danışman tarafından onaylanması veya bağlı kayıtlarla birlikte güvenli şekilde reddedilmesi
- **Not ve Transkript Yönetimi:** Akademisyen not/devamsızlık girişi, dönem sonlandırma ve öğrenci transkript/ders programı PDF çıktıları
- **Güvenli Şifre Sıfırlama:** Yönetici onaylı, tek kullanımlık takip kodu (`RTU-XXXXXX`) ile şifre belirleme akışı

## 🗄️ Veritabanı Mimarisi & Güvenlik

- **Çift Platformlu İlişkisel Şema:** Hem bulut ortamında PostgreSQL (`neon_setup.sql`) hem de yerel geliştirme/diyagram doğrulaması için SQL Server (`ssms_setup.sql`) ile uyumlu 10 tablolu normalize veritabanı tasarımı
- **Otomatik Hesaplama & Görünümler:** Not, harf notu ve AGNO güncellemelerini veritabanı seviyesinde yöneten **Trigger** mekanizması ve transkript sorgularını birleştiren **View** yapıları
- **Veri Bütünlüğü ve Transaction:** `CHECK`, `UNIQUE`, `FOREIGN KEY` (`ON DELETE CASCADE`) kısıtlamaları; danışman onayı ve ders kayıt reddi gibi kritik işlemlerde atomik transaction blokları (`withTransaction`) ve satır kilitleme (`FOR UPDATE`)
- **Uygulama Güvenliği:** Tüm API sorgularında SQL Injection'a karşı parametreli sorgular (`$1, $2`), hashli şifre saklama ve rol/bölüm bazlı yetki kontrolü

## 🛠️ Kullanılan Teknolojiler

- **Frontend & Backend:** Next.js (App Router), TypeScript
- **Veritabanı:** Neon PostgreSQL (Canlı) & Microsoft SQL Server / SSMS (Şema & Diyagram)
- **Yayınlama (Hosting):** Vercel

## 🚀 Yerel Kurulum

1. Depoyu klonlayın ve bağımlılıkları yükleyin:
   ```bash
   git clone [https://github.com/rtu-obs-team/rtu-obs.git](https://github.com/rtu-obs-team/rtu-obs.git)
   cd rtu-obs
   npm install
   ```
2. `.env.example` dosyasını referans alarak `.env.local` dosyasını oluşturun ve PostgreSQL bağlantı adresinizi (`DATABASE_URL`) tanımlayın.
3. Veritabanı şemasını oluşturmak için `neon_setup.sql` (veya SQL Server için `ssms_setup.sql`) dosyasını çalıştırın.
4. Geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```

## 👥 Geliştiriciler

- **İrem Erkan** — [@iremRKN-cyber](https://github.com/iremRKN-cyber)
- **Irmak Dalgınlı** — [@irmakdalginli](https://github.com/irmakdalginli)
