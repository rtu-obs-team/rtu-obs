"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  KeyRound,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { siteConfig } from "@/lib/config";
import type { Rol, SifreTalebiDurum } from "@/lib/types";

type PortalOption = {
  rol: Rol;
  title: string;
  subtitle: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  icon: typeof GraduationCap;
};

type StepMode = "login" | "change-password" | "forgot-password";
type ForgotTab = "create" | "lookup";

const PORTAL_OPTIONS: PortalOption[] = [
  {
    rol: "Ogrenci",
    title: "Öğrenci Girişi",
    subtitle: "Ders kayıt, transkript (PDF), haftalık program ve devamsızlık",
    usernameLabel: "Öğrenci Numarası / Kullanıcı Adı",
    usernamePlaceholder: "Öğrenci numaranızı girin",
    icon: GraduationCap,
  },
  {
    rol: "Akademisyen",
    title: "Akademisyen Girişi",
    subtitle: "Not girişi, devamsızlık takibi ve danışman ders kayıt onayı",
    usernameLabel: "Kurumsal Kullanıcı Adı",
    usernamePlaceholder: "Kullanıcı adınızı girin",
    icon: BookOpenCheck,
  },
  {
    rol: "Yonetici",
    title: "Yönetici / Öğrenci İşleri Girişi",
    subtitle: "Fakülte, bölüm, ders, öğrenci ve kullanıcı erişim yönetimi",
    usernameLabel: "Yönetici Kullanıcı Adı",
    usernamePlaceholder: "Yönetici kullanıcı adınızı girin",
    icon: ShieldCheck,
  },
];

function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  show,
  onToggleShow,
  autoComplete = "off",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  show: boolean;
  onToggleShow: () => void;
  autoComplete?: string;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300"
      >
        {label}
      </label>
      <div className="relative mt-1.5">
        <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          name={id}
          type={show ? "text" : "password"}
          required
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-11 pl-10 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label={show ? "Şifreyi gizle" : "Şifreyi göster"}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export function LoginClient({ initialError }: { initialError: string | null }) {
  const router = useRouter();
  const [selectedPortal, setSelectedPortal] = useState<PortalOption | null>(null);
  const [stepMode, setStepMode] = useState<StepMode>("login");
  const [forgotTab, setForgotTab] = useState<ForgotTab>("create");

  const [kullaniciAdi, setKullaniciAdi] = useState("");
  const [sifre, setSifre] = useState("");
  const [showPass, setShowPass] = useState(false);

  // Şifre Değiştir
  const [mevcutSifre, setMevcutSifre] = useState("");
  const [yeniSifre, setYeniSifre] = useState("");
  const [yeniSifreTekrar, setYeniSifreTekrar] = useState("");
  const [showMevcut, setShowMevcut] = useState(false);
  const [showYeni, setShowYeni] = useState(false);
  const [showYeniTekrar, setShowYeniTekrar] = useState(false);

  // Şifremi Unuttum — Yeni Talep
  const [talepAd, setTalepAd] = useState("");
  const [talepSoyad, setTalepSoyad] = useState("");
  const [talepAciklama, setTalepAciklama] = useState("");
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Şifremi Unuttum — Talep Sorgula / Şifre Belirle
  const [takipKodu, setTakipKodu] = useState("");
  const [lookupResult, setLookupResult] = useState<{
    durum: SifreTalebiDurum;
    mesaj: string;
  } | null>(null);
  const [resetNewPass, setResetNewPass] = useState("");
  const [resetNewPassAgain, setResetNewPassAgain] = useState("");
  const [showResetPass, setShowResetPass] = useState(false);
  const [showResetPassAgain, setShowResetPassAgain] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [success, setSuccess] = useState<string | null>(null);

  function handleSelectPortal(option: PortalOption) {
    setSelectedPortal(option);
    setStepMode("login");
    setForgotTab("create");
    setError(null);
    setSuccess(null);
    setKullaniciAdi("");
    setSifre("");
    setShowPass(false);
    setCreatedCode(null);
    setLookupResult(null);
  }

  function handleBackToPortalList() {
    setSelectedPortal(null);
    setStepMode("login");
    setError(null);
    setSuccess(null);
    setKullaniciAdi("");
    setSifre("");
    setCreatedCode(null);
    setLookupResult(null);
  }

  function handleOpenPasswordForm() {
    setStepMode("change-password");
    setError(null);
    setSuccess(null);
    setMevcutSifre("");
    setYeniSifre("");
    setYeniSifreTekrar("");
    setShowMevcut(false);
    setShowYeni(false);
    setShowYeniTekrar(false);
  }

  function handleOpenForgotForm() {
    setStepMode("forgot-password");
    setForgotTab("create");
    setError(null);
    setSuccess(null);
    setTalepAd("");
    setTalepSoyad("");
    setTalepAciklama("");
    setCreatedCode(null);
    setCopiedCode(false);
    setLookupResult(null);
    setResetNewPass("");
    setResetNewPassAgain("");
  }

  function handleBackToLoginForm() {
    setStepMode("login");
    setError(null);
    setMevcutSifre("");
    setYeniSifre("");
    setYeniSifreTekrar("");
    setCreatedCode(null);
    setLookupResult(null);
    setResetNewPass("");
    setResetNewPassAgain("");
  }

  async function handleCopyTrackingCode() {
    if (!createdCode) return;
    try {
      await navigator.clipboard.writeText(createdCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  }

  function handleGoToLookupWithCode() {
    if (createdCode) {
      setTakipKodu(createdCode);
    }
    setForgotTab("lookup");
    setError(null);
    setSuccess(null);
    setLookupResult(null);
    setResetNewPass("");
    setResetNewPassAgain("");
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedPortal) return;

    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kullaniciAdi,
          sifre,
          beklenenRol: selectedPortal.rol,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        redirectTo?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Giriş yapılamadı. Lütfen bilgilerinizi kontrol edin.");
        return;
      }

      router.push(data.redirectTo ?? "/");
      router.refresh();
    } catch {
      setError("Sunucuya bağlanılamadı. Lütfen bağlantınızı kontrol edin.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedPortal) return;

    setError(null);
    setSuccess(null);

    if (yeniSifre.length < 6) {
      setError("Yeni şifreniz en az 6 karakter olmalıdır.");
      return;
    }
    if (yeniSifre !== yeniSifreTekrar) {
      setError("Yeni şifre ve tekrar alanı birbiriyle eşleşmiyor.");
      return;
    }
    if (yeniSifre === mevcutSifre) {
      setError("Yeni şifreniz mevcut şifrenizle aynı olamaz.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/sifre-degistir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kullaniciAdi,
          mevcutSifre,
          yeniSifre,
          yeniSifreTekrar,
          beklenenRol: selectedPortal.rol,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Şifre güncellenemedi.");
        return;
      }

      setStepMode("login");
      setSifre("");
      setMevcutSifre("");
      setYeniSifre("");
      setYeniSifreTekrar("");
      setSuccess(
        data.message ??
          "Şifreniz başarıyla güncellendi. Yeni şifrenizle giriş yapabilirsiniz."
      );
    } catch {
      setError("Sunucuya bağlanılamadı. Lütfen bağlantınızı kontrol edin.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedPortal) return;

    setError(null);
    setSuccess(null);
    setCreatedCode(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/sifre-unuttum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kullaniciAdi,
          ad: talepAd,
          soyad: talepSoyad,
          beklenenRol: selectedPortal.rol,
          aciklama: talepAciklama,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        takipKodu?: string;
      };

      if (!res.ok || !data.takipKodu) {
        setError(data.error ?? "Talep gönderilemedi. Bilgilerinizi kontrol edin.");
        return;
      }

      setTalepAd("");
      setTalepSoyad("");
      setTalepAciklama("");
      setCreatedCode(data.takipKodu);
      setCopiedCode(false);
    } catch {
      setError("Sunucuya bağlanılamadı. Lütfen bağlantınızı kontrol edin.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLookupSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedPortal) return;

    setError(null);
    setSuccess(null);
    setLookupResult(null);
    setResetNewPass("");
    setResetNewPassAgain("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/sifre-talep-sorgula", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kullaniciAdi,
          takipKodu,
          beklenenRol: selectedPortal.rol,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        durum?: SifreTalebiDurum;
        mesaj?: string;
      };

      if (!res.ok || !data.durum) {
        setError(data.error ?? "Talep durumu sorgulanamadı.");
        return;
      }

      setLookupResult({
        durum: data.durum,
        mesaj: data.mesaj ?? "",
      });
    } catch {
      setError("Sunucuya bağlanılamadı. Lütfen bağlantınızı kontrol edin.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCompleteResetSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedPortal) return;

    setError(null);
    setSuccess(null);

    if (resetNewPass.length < 6) {
      setError("Yeni şifreniz en az 6 karakter olmalıdır.");
      return;
    }
    if (resetNewPass !== resetNewPassAgain) {
      setError("Yeni şifre ve tekrar alanı birbiriyle eşleşmiyor.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/sifre-talep-tamamla", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kullaniciAdi,
          takipKodu,
          beklenenRol: selectedPortal.rol,
          yeniSifre: resetNewPass,
          yeniSifreTekrar: resetNewPassAgain,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "Yeni şifre kaydedilemedi.");
        return;
      }

      setStepMode("login");
      setSifre("");
      setLookupResult(null);
      setTakipKodu("");
      setResetNewPass("");
      setResetNewPassAgain("");
      setSuccess(
        data.message ??
          "Yeni şifreniz belirlendi. Yeni şifrenizle giriş yapabilirsiniz."
      );
    } catch {
      setError("Sunucuya bağlanılamadı. Lütfen bağlantınızı kontrol edin.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#F3F5F8] px-4 py-14 dark:bg-[#081221]">
      {/* Sağ üst tema değiştirici */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <ThemeToggle variant="floating" />
      </div>

      <div className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5 dark:border-[#1E3250] dark:bg-[#0F1D33] dark:shadow-black/30">
        {/* En üstte ince Pusula Kırmızısı vurgu şeridi */}
        <div className="h-1.5 w-full bg-[#C8102E]" />

        <div className="px-7 py-8 sm:px-9 sm:py-9">
          {/* 1) Ortalanmış Dairesel RTÜ Pusula Amblemi */}
          <div className="flex justify-center">
            <Logo variant="dark" size="lg" />
          </div>

          {/* 2) Üniversite Başlığı */}
          <h1 className="mt-4 text-center text-xl font-extrabold tracking-tight text-[#0B1F3A] sm:text-2xl dark:text-white">
            {siteConfig.universityName}
          </h1>

          {/* 3) İki yanında ince çizgi bulunan Öğrenci Bilgi Sistemi ayırıcısı */}
          <div className="mt-3 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200 dark:bg-[#1E3250]" />
            <span className="text-xs font-bold tracking-widest text-[#C8102E] uppercase">
              {siteConfig.systemName}
            </span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-[#1E3250]" />
          </div>

          {/* 4) Alt Başlık */}
          <p className="mt-1.5 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
            Önlisans / Lisans / Enstitü
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#C8102E]/25 bg-[#C8102E]/6 px-3.5 py-3 text-xs font-medium text-[#A60D26] dark:border-[#C8102E]/40 dark:bg-[#C8102E]/15 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E] dark:text-rose-300" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
              <span>{success}</span>
            </div>
          )}

          {/* 5) Adım 1: Rol Seçim Listesi */}
          {!selectedPortal ? (
            <div className="mt-6 space-y-2.5">
              <p className="mb-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                Devam etmek için giriş portalını seçiniz
              </p>

              {PORTAL_OPTIONS.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.rol}
                    type="button"
                    onClick={() => handleSelectPortal(option)}
                    className="group flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-left transition hover:border-[#0B1F3A] hover:bg-[#0B1F3A]/[0.02] hover:shadow-xs dark:border-[#1E3250] dark:bg-[#13294B]/40 dark:hover:border-sky-400/50 dark:hover:bg-[#13294B]/80"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-[#F3F5F8] text-[#0B1F3A] transition group-hover:border-[#0B1F3A]/20 group-hover:bg-[#0B1F3A] group-hover:text-white dark:border-[#1E3250] dark:bg-[#081529] dark:text-slate-200 dark:group-hover:bg-[#C8102E] dark:group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                          {option.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {option.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#C8102E]" />
                  </button>
                );
              })}
            </div>
          ) : stepMode === "login" ? (
            /* 6) Adım 2A: Seçilen Role Özel Giriş Formu */
            <div className="mt-6">
              <button
                type="button"
                onClick={handleBackToPortalList}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Giriş Seçimine Dön
              </button>

              <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F3F5F8] px-3.5 py-2.5 dark:border-[#1E3250] dark:bg-[#081529]">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-white dark:bg-[#C8102E]">
                  <selectedPortal.icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0B1F3A] dark:text-white">
                    {selectedPortal.title}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {siteConfig.academicYear} {siteConfig.term} Dönemi
                  </p>
                </div>
              </div>

              <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="kullaniciAdi"
                    className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                  >
                    {selectedPortal.usernameLabel}
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="kullaniciAdi"
                      name="kullaniciAdi"
                      type="text"
                      required
                      autoFocus
                      autoComplete="username"
                      value={kullaniciAdi}
                      onChange={(e) => setKullaniciAdi(e.target.value)}
                      placeholder={selectedPortal.usernamePlaceholder}
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
                    />
                  </div>
                </div>

                <PasswordField
                  id="sifre"
                  label="Şifre"
                  value={sifre}
                  onChange={setSifre}
                  placeholder="Şifrenizi girin"
                  show={showPass}
                  onToggleShow={() => setShowPass((v) => !v)}
                  autoComplete="current-password"
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#13294B] disabled:cursor-not-allowed disabled:opacity-65 dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
                >
                  <span>{loading ? "Oturum Açılıyor..." : "Giriş Yap"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleOpenPasswordForm}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-[#0B1F3A] transition hover:border-[#0B1F3A]/30 hover:bg-slate-100 dark:border-[#243B5E] dark:bg-[#081529] dark:text-slate-200 dark:hover:border-sky-400/40 dark:hover:bg-[#13294B]"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#0B1F3A] dark:text-sky-300" />
                    <span>Şifre Değiştir</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenForgotForm}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-[#0B1F3A] transition hover:border-[#C8102E]/35 hover:bg-[#C8102E]/[0.04] dark:border-[#243B5E] dark:bg-[#081529] dark:text-slate-200 dark:hover:border-rose-400/40 dark:hover:bg-[#13294B]"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-[#C8102E] dark:text-rose-300" />
                    <span>Şifremi Unuttum</span>
                  </button>
                </div>
              </form>
            </div>
          ) : stepMode === "change-password" ? (
            /* 7) Adım 2B: Şifre Değiştirme Formu */
            <div className="mt-6">
              <button
                type="button"
                onClick={handleBackToLoginForm}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Giriş Formuna Dön
              </button>

              <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#0B1F3A]/20 bg-[#F3F5F8] px-3.5 py-2.5 dark:border-[#1E3250] dark:bg-[#081529]">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-white dark:bg-[#C8102E]">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0B1F3A] dark:text-white">
                    {selectedPortal.title} — Şifre Değiştir
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    Mevcut şifrenizi doğrulayarak yeni şifre belirleyin
                  </p>
                </div>
              </div>

              <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label
                    htmlFor="pwd-kullaniciAdi"
                    className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                  >
                    {selectedPortal.usernameLabel}
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="pwd-kullaniciAdi"
                      name="kullaniciAdi"
                      type="text"
                      required
                      autoFocus={!kullaniciAdi}
                      autoComplete="username"
                      value={kullaniciAdi}
                      onChange={(e) => setKullaniciAdi(e.target.value)}
                      placeholder={selectedPortal.usernamePlaceholder}
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
                    />
                  </div>
                </div>

                <PasswordField
                  id="pwd-mevcut"
                  label="Mevcut Şifre"
                  value={mevcutSifre}
                  onChange={setMevcutSifre}
                  placeholder="Mevcut şifrenizi girin"
                  show={showMevcut}
                  onToggleShow={() => setShowMevcut((v) => !v)}
                  autoComplete="current-password"
                />

                <PasswordField
                  id="pwd-yeni"
                  label="Yeni Şifre (En az 6 karakter)"
                  value={yeniSifre}
                  onChange={setYeniSifre}
                  placeholder="En az 6 karakter"
                  show={showYeni}
                  onToggleShow={() => setShowYeni((v) => !v)}
                  autoComplete="new-password"
                />

                <PasswordField
                  id="pwd-yeni-tekrar"
                  label="Yeni Şifre (Tekrar)"
                  value={yeniSifreTekrar}
                  onChange={setYeniSifreTekrar}
                  placeholder="Yeni şifrenizi tekrar girin"
                  show={showYeniTekrar}
                  onToggleShow={() => setShowYeniTekrar((v) => !v)}
                  autoComplete="new-password"
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#13294B] disabled:cursor-not-allowed disabled:opacity-65 dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>{loading ? "Güncelleniyor..." : "Şifreyi Güncelle"}</span>
                </button>
              </form>
            </div>
          ) : (
            /* 8) Adım 2C: Şifremi Unuttum (Sekmeli Takip Kodu Akışı veya Yönetici Güvenlik Uyarısı) */
            <div className="mt-6">
              <button
                type="button"
                onClick={handleBackToLoginForm}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Giriş Formuna Dön
              </button>

              {selectedPortal.rol === "Yonetici" ? (
                <div className="mt-4 rounded-xl border border-[#C8102E]/30 bg-[#C8102E]/6 p-5 dark:border-rose-400/35 dark:bg-[#C8102E]/15">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#C8102E] dark:text-rose-300" />
                    <div>
                      <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                        Güvenlik Politikası Uyarısı
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-rose-100">
                        Yönetici hesapları güvenlik gereği çevrimiçi sıfırlanamaz. Lütfen Bilgi İşlem Daire Başkanlığı ile iletişime geçiniz.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* İki temiz sekme */}
                  <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-[#F3F5F8] p-1 dark:border-[#1E3250] dark:bg-[#081529]">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotTab("create");
                        setError(null);
                      }}
                      className={`rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                        forgotTab === "create"
                          ? "bg-[#0B1F3A] text-white shadow-2xs dark:bg-[#C8102E]"
                          : "text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white"
                      }`}
                    >
                      Yeni Talep Oluştur
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotTab("lookup");
                        setError(null);
                      }}
                      className={`rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                        forgotTab === "lookup"
                          ? "bg-[#0B1F3A] text-white shadow-2xs dark:bg-[#C8102E]"
                          : "text-slate-600 hover:text-[#0B1F3A] dark:text-slate-300 dark:hover:text-white"
                      }`}
                    >
                      Talep Sorgula / Şifre Belirle
                    </button>
                  </div>

                  {forgotTab === "create" ? (
                    createdCode ? (
                      <div className="mt-4 space-y-3.5 rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-400/35 dark:bg-emerald-500/15">
                        <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase dark:text-emerald-200">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>Şifre Sıfırlama Talebi Alındı</span>
                        </div>

                        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-3 dark:border-emerald-400/25 dark:bg-[#081529]">
                          <div>
                            <p className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
                              Takip Kodunuz
                            </p>
                            <p className="font-mono text-lg font-extrabold tracking-wider text-[#0B1F3A] dark:text-white">
                              {createdCode}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleCopyTrackingCode}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] transition hover:bg-slate-100 dark:border-[#243B5E] dark:bg-[#0F1D33] dark:text-sky-200"
                          >
                            {copiedCode ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
                                <span>Kopyalandı</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Kodu Kopyala</span>
                              </>
                            )}
                          </button>
                        </div>

                        <p className="text-xs leading-relaxed text-emerald-900 dark:text-emerald-100">
                          Bu kodu saklayın; yönetici onayından sonra{" "}
                          <strong>&ldquo;Talep Sorgula / Şifre Belirle&rdquo;</strong>{" "}
                          sekmesinden kendi şifrenizi oluşturabilirsiniz.
                        </p>

                        <button
                          type="button"
                          onClick={handleGoToLookupWithCode}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#13294B] dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
                        >
                          <span>Talep Sorgula / Şifre Belirle Sekmesine Geç</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleForgotSubmit} className="mt-4 space-y-3.5">
                        <div>
                          <label
                            htmlFor="forgot-kullaniciAdi"
                            className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                          >
                            {selectedPortal.usernameLabel}
                          </label>
                          <div className="relative mt-1.5">
                            <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                              id="forgot-kullaniciAdi"
                              type="text"
                              required
                              autoFocus={!kullaniciAdi}
                              value={kullaniciAdi}
                              onChange={(e) => setKullaniciAdi(e.target.value)}
                              placeholder={selectedPortal.usernamePlaceholder}
                              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="forgot-ad"
                              className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                            >
                              Ad
                            </label>
                            <input
                              id="forgot-ad"
                              type="text"
                              required
                              value={talepAd}
                              onChange={(e) => setTalepAd(e.target.value)}
                              placeholder="Adınız"
                              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="forgot-soyad"
                              className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                            >
                              Soyad
                            </label>
                            <input
                              id="forgot-soyad"
                              type="text"
                              required
                              value={talepSoyad}
                              onChange={(e) => setTalepSoyad(e.target.value)}
                              placeholder="Soyadınız"
                              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="forgot-aciklama"
                            className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                          >
                            Kısa Not / Açıklama (İsteğe Bağlı)
                          </label>
                          <textarea
                            id="forgot-aciklama"
                            rows={2}
                            maxLength={500}
                            value={talepAciklama}
                            onChange={(e) => setTalepAciklama(e.target.value)}
                            placeholder="Örn: Şifremi unuttum, sıfırlanmasını talep ediyorum."
                            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C8102E] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A60D26] disabled:cursor-not-allowed disabled:opacity-65"
                        >
                          <KeyRound className="h-4 w-4" />
                          <span>
                            {loading ? "Gönderiliyor..." : "Sıfırlama Talebi Gönder"}
                          </span>
                        </button>
                      </form>
                    )
                  ) : (
                    /* Talep Sorgula / Şifre Belirle */
                    <div className="mt-4 space-y-4">
                      <form onSubmit={handleLookupSubmit} className="space-y-3">
                        <div>
                          <label
                            htmlFor="lookup-kullaniciAdi"
                            className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                          >
                            {selectedPortal.usernameLabel}
                          </label>
                          <div className="relative mt-1.5">
                            <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                              id="lookup-kullaniciAdi"
                              type="text"
                              required
                              value={kullaniciAdi}
                              onChange={(e) => setKullaniciAdi(e.target.value)}
                              placeholder={selectedPortal.usernamePlaceholder}
                              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="lookup-takipKodu"
                            className="block text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300"
                          >
                            Takip Kodu
                          </label>
                          <div className="relative mt-1.5">
                            <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                              id="lookup-takipKodu"
                              type="text"
                              required
                              value={takipKodu}
                              onChange={(e) =>
                                setTakipKodu(e.target.value.toUpperCase())
                              }
                              placeholder="Örn: RTU-842917"
                              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 font-mono text-sm uppercase text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#13294B] disabled:opacity-65 dark:bg-[#13294B] dark:hover:bg-[#1D3B66]"
                        >
                          <Search className="h-3.5 w-3.5" />
                          <span>{loading ? "Sorgulanıyor..." : "Durumu Sorgula"}</span>
                        </button>
                      </form>

                      {lookupResult && (
                        <div className="space-y-4">
                          <div
                            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs font-semibold ${
                              lookupResult.durum === "Onaylandi"
                                ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200"
                                : lookupResult.durum === "Bekliyor"
                                  ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200"
                                  : lookupResult.durum === "Reddedildi"
                                    ? "border-[#C8102E]/30 bg-[#C8102E]/10 text-[#C8102E] dark:border-rose-400/35 dark:text-rose-200"
                                    : "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                            }`}
                          >
                            {lookupResult.durum === "Onaylandi" ? (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                            ) : lookupResult.durum === "Bekliyor" ? (
                              <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                            ) : (
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            )}
                            <span>{lookupResult.mesaj}</span>
                          </div>

                          {lookupResult.durum === "Onaylandi" && (
                            <form
                              onSubmit={handleCompleteResetSubmit}
                              className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#1E3250] dark:bg-[#081529]/70"
                            >
                              <PasswordField
                                id="complete-yeni"
                                label="Yeni Şifre (En az 6 karakter)"
                                value={resetNewPass}
                                onChange={setResetNewPass}
                                placeholder="En az 6 karakter"
                                show={showResetPass}
                                onToggleShow={() => setShowResetPass((v) => !v)}
                                autoComplete="new-password"
                              />
                              <PasswordField
                                id="complete-yeni-tekrar"
                                label="Yeni Şifre (Tekrar)"
                                value={resetNewPassAgain}
                                onChange={setResetNewPassAgain}
                                placeholder="Yeni şifrenizi tekrar girin"
                                show={showResetPassAgain}
                                onToggleShow={() => setShowResetPassAgain((v) => !v)}
                                autoComplete="new-password"
                              />
                              <button
                                type="submit"
                                disabled={loading}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C8102E] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#A60D26] disabled:opacity-65"
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                <span>
                                  {loading ? "Kaydediliyor..." : "Yeni Şifremi Kaydet"}
                                </span>
                              </button>
                            </form>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 bg-slate-50/80 px-7 py-3 text-center text-[11px] text-slate-500 dark:border-[#1E3250] dark:bg-[#081529]/70 dark:text-slate-400">
          {siteConfig.universityName} · {siteConfig.shortName}
        </div>
      </div>
    </div>
  );
}
