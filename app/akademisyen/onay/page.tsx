"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CheckSquare, XCircle } from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { formatDateTimeTR } from "@/lib/format";
import type { OnayBekleyenKayit } from "@/lib/types";

export default function AkademisyenOnayPage() {
  const [bolumAdi, setBolumAdi] = useState<string>("");
  const [bekleyenler, setBekleyenler] = useState<OnayBekleyenKayit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [busyAction, setBusyAction] = useState<{
    id: number;
    type: "approve" | "reject";
  } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    async function run() {
      try {
        const res = await fetch("/api/akademisyen/onay");
        const data = (await res.json()) as {
          bolumAdi?: string;
          bekleyenler?: OnayBekleyenKayit[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setToast({ type: "error", text: data.error ?? "Kayıtlar alınamadı." });
          return;
        }
        setBolumAdi(data.bolumAdi ?? "");
        setBekleyenler(data.bekleyenler ?? []);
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
  }, [refreshTick]);

  async function handleApprove(kayitId: number) {
    setBusyAction({ id: kayitId, type: "approve" });
    setToast(null);
    try {
      const res = await fetch("/api/akademisyen/onay", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kayitId }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setToast({ type: "error", text: data.error ?? "Onay işlemi başarısız." });
        return;
      }
      setToast({
        type: "success",
        text: data.message ?? "Ders kaydı onaylandı.",
      });
      setRefreshTick((t) => t + 1);
    } catch {
      setToast({ type: "error", text: "Sunucuya bağlanılamadı." });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleReject(item: OnayBekleyenKayit) {
    const confirmed = window.confirm(
      `${item.ogrencino} (${item.ad} ${item.soyad}) öğrencisinin ${item.derskodu} - ${item.dersadi} ders kaydını reddedip silmek istediğinize emin misiniz?`
    );
    if (!confirmed) return;

    setBusyAction({ id: item.kayitid, type: "reject" });
    setToast(null);
    try {
      const res = await fetch("/api/akademisyen/onay", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kayitId: item.kayitid }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setToast({ type: "error", text: data.error ?? "Reddetme işlemi başarısız." });
        return;
      }
      setBekleyenler((prev) => prev.filter((row) => row.kayitid !== item.kayitid));
      setToast({
        type: "success",
        text: data.message ?? "Ders kaydı reddedildi ve silindi.",
      });
    } catch {
      setToast({ type: "error", text: "Sunucuya bağlanılamadı." });
    } finally {
      setBusyAction(null);
    }
  }

  if (loading) return <LoadingState label="Onay bekleyen kayıtlar kontrol ediliyor..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
            Danışman Ders Kayıt Onayı
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {bolumAdi ? `${bolumAdi} bölümündeki` : "Bölümünüzdeki"} öğrencilerin{" "}
            <code className="font-mono text-xs">danismanonayi = FALSE</code> durumundaki ders kayıtları.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30">
          <CheckSquare className="h-3.5 w-3.5" />
          {bekleyenler.length} bekleyen kayıt
        </span>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {bekleyenler.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Onay bekleyen ders kaydı bulunmuyor"
          description="Bölümünüzdeki tüm ders kayıtları onaylanmış durumda. Öğrenciler Ders Kayıt ekranından yeni bir ders eklediğinde burada tek tıkla onaylayabilirsiniz."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
                <tr>
                  <th className="px-5 py-3">Öğrenci</th>
                  <th className="px-4 py-3">Ders</th>
                  <th className="px-3 py-3 text-center">Tür</th>
                  <th className="px-3 py-3 text-center">Kredi / AKTS</th>
                  <th className="px-4 py-3">Kayıt Zamanı</th>
                  <th className="px-5 py-3 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
                {bekleyenler.map((b) => (
                  <tr key={b.kayitid} className="hover:bg-slate-50/80 dark:hover:bg-[#13294B]/40">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                        {b.ogrencino}
                      </p>
                      <p className="font-medium text-slate-900 dark:text-white">
                        {b.ad} {b.soyad} ({b.sinif}. Sınıf)
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono text-xs font-bold text-[#C8102E] dark:text-rose-300">
                        {b.derskodu}
                      </p>
                      <p className="font-medium text-slate-900 dark:text-white">
                        {b.dersadi}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <StatusBadge kind={b.zorunlumu ? "zorunlu" : "secmeli"} />
                    </td>
                    <td className="px-3 py-3.5 text-center text-slate-700 tabular-nums dark:text-slate-300">
                      {b.kredi} / {b.akts}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {formatDateTimeTR(b.kayittarihi)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => handleApprove(b.kayitid)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {busyAction?.id === b.kayitid && busyAction.type === "approve"
                            ? "Onaylanıyor..."
                            : "Onayla"}
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() => handleReject(b)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8102E] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#A60D26] disabled:opacity-60"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {busyAction?.id === b.kayitid && busyAction.type === "reject"
                            ? "Reddediliyor..."
                            : "Reddet"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
