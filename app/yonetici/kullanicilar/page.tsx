"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Power,
  Search,
  ShieldAlert,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { RoleBadge, StatusBadge } from "@/components/ui/Badge";
import {
  BolumAccordionCard,
  BolumTabsBar,
  buildBolumTabs,
  groupByBolum,
  type BolumTabKey,
} from "@/components/ui/BolumGruplama";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import type {
  KullaniciSatiri,
  Rol,
  SifreSifirlamaTalebi,
} from "@/lib/types";

function defaultSuggestedPassword(rol: Rol): string {
  if (rol === "Ogrenci") return "123456";
  if (rol === "Akademisyen") return "hoca123";
  return "admin123";
}

function ResetPasswordModal({
  target,
  onClose,
  onSuccessToast,
}: {
  target: KullaniciSatiri;
  onClose: () => void;
  onSuccessToast: (msg: string) => void;
}) {
  const suggested = defaultSuggestedPassword(target.rol);
  const [yeniSifre, setYeniSifre] = useState(suggested);
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    kullaniciadi: string;
    yeniSifre: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = yeniSifre.trim();
    if (trimmed.length < 6) {
      setError("Yeni şifre en az 6 karakter olmalıdır.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/yonetici/kullanicilar/sifre-sifirla", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kullaniciId: target.kullaniciid,
          yeniSifre: trimmed,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        kullaniciadi?: string;
        yeniSifre?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Şifre sıfırlanamadı.");
        return;
      }

      const info = {
        kullaniciadi: data.kullaniciadi ?? target.kullaniciadi,
        yeniSifre: data.yeniSifre ?? trimmed,
      };
      setResult(info);
      onSuccessToast(
        data.message ?? `${info.kullaniciadi} hesabının şifresi sıfırlandı.`
      );
    } catch {
      setError("Sunucuya bağlanılamadı.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    const text = `Kullanıcı Adı: ${result.kullaniciadi}\nYeni Şifre: ${result.yeniSifre}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-password-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 border-t-[3px] border-t-[#C8102E] bg-white shadow-2xl dark:border-[#1E3250] dark:border-t-[#C8102E] dark:bg-[#0F1D33]">
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#0B1F3A] px-5 py-4 text-white dark:border-[#1E3250]">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-[#C8102E]" />
            <h2 id="reset-password-title" className="text-sm font-bold">
              Kullanıcı Şifresi Sıfırla
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Pencereyi kapat"
            className="rounded-lg p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-[#1E3250] dark:bg-[#081529]">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#0B1F3A] dark:text-white">
                {target.adsoyad}
              </p>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {target.kullaniciadi} · {target.bolumadi}
              </p>
            </div>
            <RoleBadge rol={target.rol} />
          </div>

          {error && (
            <div className="rounded-xl border border-[#C8102E]/30 bg-[#C8102E]/10 px-3.5 py-2.5 text-xs font-semibold text-[#C8102E] dark:border-rose-400/35 dark:text-rose-200">
              {error}
            </div>
          )}

          {result ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-400/30 dark:bg-emerald-500/15">
                <p className="text-xs font-bold text-emerald-800 uppercase dark:text-emerald-200">
                  Yeni Giriş Bilgileri Hazır
                </p>
                <div className="mt-2.5 space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">
                      Kullanıcı Adı:
                    </span>
                    <span className="font-mono font-bold text-[#0B1F3A] dark:text-white">
                      {result.kullaniciadi}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-300">
                      Yeni Şifre:
                    </span>
                    <span className="font-mono font-bold text-[#0B1F3A] dark:text-white">
                      {result.yeniSifre}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1F3A]/20 bg-[#0B1F3A]/8 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] transition hover:bg-[#0B1F3A]/15 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-200"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />
                      <span>Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Kopyala</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#13294B] dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
                >
                  Tamam
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="reset-new-password"
                    className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300"
                  >
                    Yeni Şifre (En az 6 karakter)
                  </label>
                  <button
                    type="button"
                    onClick={() => setYeniSifre(suggested)}
                    className="text-[11px] font-semibold text-[#C8102E] hover:underline dark:text-sky-300"
                  >
                    Varsayılanı Öner ({suggested})
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <input
                    id="reset-new-password"
                    type={visible ? "text" : "password"}
                    required
                    minLength={6}
                    value={yeniSifre}
                    onChange={(e) => setYeniSifre(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 font-mono text-sm text-slate-900 outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    aria-label={visible ? "Şifreyi gizle" : "Şifreyi göster"}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {visible ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-[#243B5E] dark:text-slate-300 dark:hover:bg-[#13294B]"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#13294B] disabled:opacity-60 dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {submitting ? "Sıfırlanıyor..." : "Şifreyi Sıfırla"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function YoneticiKullanicilarPage() {
  const router = useRouter();
  const [rows, setRows] = useState<KullaniciSatiri[]>([]);
  const [talepler, setTalepler] = useState<SifreSifirlamaTalebi[]>([]);
  const [processingTalepId, setProcessingTalepId] = useState<number | null>(null);

  const [currentUid, setCurrentUid] = useState<number | null>(null);
  const [roleFilter, setRoleFilter] = useState<"ALL" | Rol>("ALL");
  const [bolumTab, setBolumTab] = useState<BolumTabKey>("grouped");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [resetTarget, setResetTarget] = useState<KullaniciSatiri | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    async function run() {
      try {
        const [uRes, tRes] = await Promise.all([
          fetch("/api/yonetici/kullanicilar"),
          fetch("/api/yonetici/sifre-talepleri"),
        ]);
        const [uData, tData] = (await Promise.all([
          uRes.json(),
          tRes.json(),
        ])) as [
          { rows?: KullaniciSatiri[]; currentUid?: number; error?: string },
          { rows?: SifreSifirlamaTalebi[]; error?: string },
        ];
        if (!active) return;
        if (!uRes.ok) {
          setToast({ type: "error", text: uData.error ?? "Kullanıcılar alınamadı." });
          return;
        }
        setRows(uData.rows ?? []);
        setCurrentUid(uData.currentUid ?? null);
        if (tRes.ok) {
          setTalepler(tData.rows ?? []);
        }
      } catch {
        if (active) {
          setToast({ type: "error", text: "Veritabanına bağlanılamadı." });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void run();
    return () => {
      active = false;
    };
  }, []);

  async function refreshTalepler() {
    const tRes = await fetch("/api/yonetici/sifre-talepleri");
    if (tRes.ok) {
      const tData = (await tRes.json()) as { rows?: SifreSifirlamaTalebi[] };
      setTalepler(tData.rows ?? []);
    }
    router.refresh();
  }

  async function handleTalepAction(
    talep: SifreSifirlamaTalebi,
    islem: "onayla" | "reddet"
  ) {
    setProcessingTalepId(talep.talepid);
    setToast(null);

    try {
      const res = await fetch("/api/yonetici/sifre-talepleri", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          talepId: talep.talepid,
          islem,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setToast({ type: "error", text: data.error ?? "Talep işlenemedi." });
        return;
      }

      setToast({
        type: "success",
        text: data.message ?? "Talep güncellendi.",
      });
      await refreshTalepler();
    } catch {
      setToast({ type: "error", text: "Sunucuya bağlanılamadı." });
    } finally {
      setProcessingTalepId(null);
    }
  }

  async function handleToggle(user: KullaniciSatiri) {
    setTogglingId(user.kullaniciid);
    setToast(null);
    try {
      const res = await fetch("/api/yonetici/kullanicilar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kullaniciId: user.kullaniciid }),
      });
      const data = (await res.json()) as {
        message?: string;
        error?: string;
        user?: { kullaniciid: number; aktifmi: boolean };
      };
      if (!res.ok) {
        setToast({ type: "error", text: data.error ?? "Durum güncellenemedi." });
        return;
      }
      setToast({
        type: "success",
        text: data.message ?? "Kullanıcı durumu güncellendi.",
      });
      if (data.user) {
        setRows((prev) =>
          prev.map((r) =>
            r.kullaniciid === data.user!.kullaniciid
              ? { ...r, aktifmi: data.user!.aktifmi }
              : r
          )
        );
      }
    } catch {
      setToast({ type: "error", text: "Sunucuya bağlanılamadı." });
    } finally {
      setTogglingId(null);
    }
  }

  if (loading) return <LoadingState label="Kullanıcı hesapları yükleniyor..." />;

  const q = search.trim().toLowerCase();
  const filteredBeforeDept = rows.filter((r) => {
    if (roleFilter !== "ALL" && r.rol !== roleFilter) return false;
    if (!q) return true;
    return (
      r.kullaniciadi.toLowerCase().includes(q) ||
      r.adsoyad.toLowerCase().includes(q) ||
      (r.referansno ?? "").includes(q)
    );
  });

  const bolumTabs = buildBolumTabs(rows, filteredBeforeDept);
  const filtered =
    bolumTab === "grouped"
      ? filteredBeforeDept
      : filteredBeforeDept.filter((r) => r.bolumadi === bolumTab);
  const groups = groupByBolum(filtered);

  const aktifCount = rows.filter((r) => r.aktifmi).length;
  const pasifCount = rows.length - aktifCount;

  function renderTable(list: KullaniciSatiri[]) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
            <tr>
              <th className="px-5 py-3">ID</th>
              <th className="px-4 py-3">Kullanıcı Adı</th>
              <th className="px-4 py-3">Ad Soyad / Profil</th>
              <th className="px-3 py-3 text-center">Rol</th>
              <th className="px-3 py-3 text-center">Durum</th>
              <th className="px-5 py-3 text-right">Erişim Kontrolü</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
            {list.map((u) => {
              const isSelf = u.kullaniciid === currentUid;
              const isBusy = togglingId === u.kullaniciid;

              return (
                <tr
                  key={u.kullaniciid}
                  className={
                    !u.aktifmi
                      ? "bg-[#C8102E]/[0.04] dark:bg-[#C8102E]/10"
                      : "hover:bg-slate-50/80 dark:hover:bg-[#13294B]/40"
                  }
                >
                  <td className="px-5 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                    #{u.kullaniciid}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                    {u.kullaniciadi}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {u.adsoyad}
                    </p>
                    {u.referansno && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No: {u.referansno}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <RoleBadge rol={u.rol} />
                  </td>
                  <td className="px-3 py-3 text-center">
                    <StatusBadge kind={u.aktifmi ? "aktif" : "pasif"} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    {isSelf ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Mevcut Oturum
                      </span>
                    ) : (
                      <div className="inline-flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setResetTarget(u)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1F3A]/25 bg-[#0B1F3A]/8 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] transition hover:bg-[#0B1F3A]/15 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-200 dark:hover:bg-sky-400/25"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Şifre Sıfırla
                        </button>
                        <button
                          type="button"
                          disabled={togglingId !== null}
                          onClick={() => handleToggle(u)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                            u.aktifmi
                              ? "border border-[#C8102E]/30 bg-[#C8102E]/8 text-[#C8102E] hover:bg-[#C8102E]/15 dark:border-rose-400/35 dark:bg-[#C8102E]/20 dark:text-rose-200"
                              : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {isBusy
                            ? "Güncelleniyor..."
                            : u.aktifmi
                              ? "Pasif Yap"
                              : "Aktif Yap"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
            Kullanıcı &amp; Erişim Yönetimi
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            <code className="font-mono text-xs">kullanici</code> tablosundaki tüm hesapları bölümlere göre yönetin. Pasif yapılan hesaplar{" "}
            <code className="font-mono text-xs">/login</code> ekranından giriş yapamaz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30">
            {aktifCount} Aktif
          </span>
          <span className="rounded-full bg-rose-50 px-3 py-1 text-rose-700 ring-1 ring-rose-200 dark:bg-[#C8102E]/20 dark:text-rose-200 dark:ring-rose-400/35">
            {pasifCount} Pasif
          </span>
          <Link
            href="/yonetici/akademik?tab=ogrenci"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8102E] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#A60D26]"
          >
            <Plus className="h-3.5 w-3.5" />
            Yeni Öğrenci Ekle
          </Link>
        </div>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {/* Şifre Sıfırlama Talepleri */}
      {(() => {
        const bekleyenSayisi = talepler.filter((t) => t.durum === "Bekliyor").length;
        return (
          <div className="overflow-hidden rounded-xl border border-slate-200 border-t-[3px] border-t-[#C8102E] bg-white shadow-xs dark:border-[#1E3250] dark:border-t-[#C8102E] dark:bg-[#0F1D33]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-[#1E3250]">
              <div className="flex items-center gap-2.5">
                <BellRing className="h-4 w-4 text-[#C8102E]" />
                <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                  Şifre Sıfırlama Talepleri
                </h2>
                {bekleyenSayisi > 0 ? (
                  <span className="rounded-full bg-[#C8102E] px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">
                    {bekleyenSayisi} Bekleyen
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-[#081529] dark:text-slate-300">
                    Bekleyen Talep Yok
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Toplam {talepler.length} talep kaydı
              </span>
            </div>

            {talepler.length === 0 ? (
              <p className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                Henüz bir şifre sıfırlama talebi oluşturulmamış.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
                    <tr>
                      <th className="px-5 py-3">Kullanıcı</th>
                      <th className="px-4 py-3">Bölüm / Rol</th>
                      <th className="px-4 py-3">Takip Kodu</th>
                      <th className="px-4 py-3">Durum</th>
                      <th className="px-4 py-3">Talep Tarihi &amp; Açıklama</th>
                      <th className="px-5 py-3 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
                    {talepler.map((t) => {
                      const busy = processingTalepId === t.talepid;
                      const badgeCls =
                        t.durum === "Bekliyor"
                          ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200"
                          : t.durum === "Onaylandi"
                            ? "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/35 dark:bg-sky-500/15 dark:text-sky-200"
                            : t.durum === "Tamamlandi"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200"
                              : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/35 dark:bg-[#C8102E]/20 dark:text-rose-200";
                      const badgeLabel =
                        t.durum === "Bekliyor"
                          ? "Bekliyor"
                          : t.durum === "Onaylandi"
                            ? "Onaylandı (Şifre Bekleniyor)"
                            : t.durum === "Tamamlandi"
                              ? "Tamamlandı"
                              : "Reddedildi";

                      return (
                        <tr
                          key={t.talepid}
                          className={
                            t.durum === "Bekliyor"
                              ? "bg-amber-50/35 hover:bg-amber-50/70 dark:bg-amber-500/5 dark:hover:bg-[#13294B]/40"
                              : "hover:bg-slate-50/80 dark:hover:bg-[#13294B]/40"
                          }
                        >
                          <td className="px-5 py-3">
                            <p className="font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                              {t.kullaniciadi}
                            </p>
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {t.adsoyad}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                              {t.bolumadi}
                            </p>
                            <div className="mt-1">
                              <RoleBadge rol={t.rol} />
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-200">
                            {t.takip_kodu ?? "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeCls}`}
                            >
                              {badgeLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-medium text-slate-600 tabular-nums dark:text-slate-300">
                              {new Date(t.talep_tarihi).toLocaleString("tr-TR")}
                            </p>
                            <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                              {t.aciklama || "Açıklama belirtilmedi."}
                            </p>
                          </td>
                          <td className="px-5 py-3 text-right">
                            {t.durum === "Bekliyor" ? (
                              <div className="inline-flex flex-wrap items-center justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={processingTalepId !== null}
                                  onClick={() => handleTalepAction(t, "onayla")}
                                  className="inline-flex items-center gap-1 rounded-xl bg-[#0B1F3A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#13294B] disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {busy ? "İşleniyor..." : "Onayla (Şifre İzni Ver)"}
                                </button>
                                <button
                                  type="button"
                                  disabled={processingTalepId !== null}
                                  onClick={() => handleTalepAction(t, "reddet")}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[#C8102E]/30 bg-[#C8102E]/8 px-3 py-1.5 text-xs font-semibold text-[#C8102E] transition hover:bg-[#C8102E]/15 disabled:opacity-60 dark:border-rose-400/35 dark:bg-[#C8102E]/20 dark:text-rose-200"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Reddet
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                                {t.tamamlanma_tarihi
                                  ? `Tamamlandı: ${new Date(t.tamamlanma_tarihi).toLocaleDateString("tr-TR")}`
                                  : t.islem_tarihi
                                    ? `İşlem: ${new Date(t.islem_tarihi).toLocaleDateString("tr-TR")}`
                                    : "—"}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {/* Filtre Barı */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Kullanıcı adı, ad soyad veya numara ara..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3.5 pl-10 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "ALL", label: "Tümü" },
                { key: "Ogrenci", label: "Öğrenci" },
                { key: "Akademisyen", label: "Akademisyen" },
                { key: "Yonetici", label: "Yönetici" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setRoleFilter(f.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  roleFilter === f.key
                    ? "bg-[#0B1F3A] text-white dark:bg-[#C8102E]"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#081529] dark:text-slate-300 dark:hover:bg-[#13294B]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <BolumTabsBar
          tabs={bolumTabs}
          totalCount={filteredBeforeDept.length}
          value={bolumTab}
          onChange={setBolumTab}
        />
      </div>

      {/* Gruplu / Tekli Bölüm Tabloları */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-[#1E3250] dark:bg-[#0F1D33] dark:text-slate-400">
          Seçili kriterlere uygun kullanıcı hesabı bulunamadı.
        </div>
      ) : bolumTab === "grouped" ? (
        <div className="space-y-4">
          {groups.map((g) => (
            <BolumAccordionCard
              key={g.bolumadi}
              bolumadi={g.bolumadi}
              fakulteadi={g.fakulteadi}
              count={g.items.length}
              unitLabel="Hesap"
            >
              {renderTable(g.items)}
            </BolumAccordionCard>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5 dark:border-[#1E3250]">
            <Users className="h-4 w-4 text-[#0B1F3A] dark:text-sky-400" />
            <span className="text-sm font-bold text-[#0B1F3A] dark:text-white">
              {bolumTab} — Listelenen Hesaplar ({filtered.length})
            </span>
          </div>
          {renderTable(filtered)}
        </div>
      )}

      {resetTarget && (
        <ResetPasswordModal
          target={resetTarget}
          onClose={() => setResetTarget(null)}
          onSuccessToast={(msg) => setToast({ type: "success", text: msg })}
        />
      )}
    </div>
  );
}
