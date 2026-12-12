"use client";

import { useEffect, useState } from "react";
import { BookPlus, Info, Lock, Plus, Trash2 } from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { formatDateTimeTR } from "@/lib/format";
import type { DersKaydi, EklenebilirDers } from "@/lib/types";

export default function OgrenciDersKayitPage() {
  const [kayitli, setKayitli] = useState<DersKaydi[]>([]);
  const [eklenebilir, setEklenebilir] = useState<EklenebilirDers[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    async function run() {
      try {
        const res = await fetch("/api/ogrenci/ders-kayit");
        const data = (await res.json()) as {
          kayitli?: DersKaydi[];
          eklenebilir?: EklenebilirDers[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setToast({ type: "error", text: data.error ?? "Ders kayıtları alınamadı." });
          return;
        }
        setKayitli(data.kayitli ?? []);
        setEklenebilir(data.eklenebilir ?? []);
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

  async function handleAdd(dersKodu: string) {
    setBusyKey(`add:${dersKodu}`);
    setToast(null);
    try {
      const res = await fetch("/api/ogrenci/ders-kayit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dersKodu }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setToast({ type: "error", text: data.error ?? "Ders eklenemedi." });
        return;
      }
      setToast({
        type: "success",
        text: data.message ?? `${dersKodu} dersi eklendi.`,
      });
      setRefreshTick((t) => t + 1);
    } catch {
      setToast({ type: "error", text: "İstek sırasında hata oluştu." });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDrop(kayitId: number, dersKodu: string) {
    setBusyKey(`drop:${kayitId}`);
    setToast(null);
    try {
      const res = await fetch(`/api/ogrenci/ders-kayit?kayitId=${kayitId}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setToast({ type: "error", text: data.error ?? "Ders bırakılamadı." });
        return;
      }
      setToast({
        type: "success",
        text: data.message ?? `${dersKodu} dersi bırakıldı.`,
      });
      setRefreshTick((t) => t + 1);
    } catch {
      setToast({ type: "error", text: "İstek sırasında hata oluştu." });
    } finally {
      setBusyKey(null);
    }
  }

  if (loading) return <LoadingState label="Ders kayıt bilgileriniz yükleniyor..." />;

  const toplamAkts = kayitli.reduce((s, d) => s + d.akts, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
            Ders Kayıt ve Danışman Onayı
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Kayıtlı derslerinizin danışman onay durumunu görüntüleyin, yeni ders ekleyin veya not girilmemiş dersi bırakın.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs dark:border-[#1E3250] dark:bg-[#0F1D33] dark:text-slate-200">
          Kayıtlı Yük:{" "}
          <span className="font-bold text-[#0B1F3A] tabular-nums dark:text-white">
            {kayitli.length} Ders · {toplamAkts} AKTS
          </span>
        </div>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {/* Kayıtlı Dersler */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
        <div className="border-b border-slate-100 px-5 py-4 dark:border-[#1E3250]">
          <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
            Kayıtlı Derslerim
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
              <tr>
                <th className="px-5 py-3">Ders</th>
                <th className="px-3 py-3 text-center">Tür</th>
                <th className="px-3 py-3 text-center">Kredi / AKTS</th>
                <th className="px-4 py-3">Kayıt Tarihi</th>
                <th className="px-3 py-3 text-center">Danışman Onayı</th>
                <th className="px-5 py-3 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
              {kayitli.map((d) => {
                const dropping = busyKey === `drop:${d.kayitid}`;
                return (
                  <tr
                    key={d.kayitid}
                    className="hover:bg-slate-50/80 dark:hover:bg-[#13294B]/40"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                        {d.derskodu}
                      </p>
                      <p className="font-medium text-slate-900 dark:text-white">
                        {d.dersadi}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <StatusBadge kind={d.zorunlumu ? "zorunlu" : "secmeli"} />
                    </td>
                    <td className="px-3 py-3.5 text-center text-slate-700 tabular-nums dark:text-slate-300">
                      {d.kredi} / {d.akts}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {formatDateTimeTR(d.kayittarihi)}
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <StatusBadge kind={d.danismanonayi ? "onayli" : "bekliyor"} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {d.notgirildi ? (
                        <span
                          title="Not girilmiş dersler bırakılamaz"
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Not Girildi
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busyKey !== null}
                          onClick={() => handleDrop(d.kayitid, d.derskodu)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#C8102E]/30 bg-[#C8102E]/8 px-3 py-1.5 text-xs font-semibold text-[#C8102E] transition hover:bg-[#C8102E]/15 disabled:opacity-60 dark:border-rose-400/35 dark:bg-[#C8102E]/20 dark:text-rose-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {dropping ? "Bırakılıyor..." : "Dersi Bırak"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Yeni Ders Ekleme */}
      <div className="rounded-xl border border-slate-200 border-t-[3px] border-t-[#0B1F3A] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:border-t-sky-400 dark:bg-[#0F1D33]">
        <div className="flex items-center gap-2">
          <BookPlus className="h-4 w-4 text-[#C8102E]" />
          <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
            Eklenebilir Dersler ({eklenebilir.length})
          </h2>
        </div>

        {eklenebilir.length === 0 ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F3F5F8] px-4 py-3 text-xs text-slate-600 dark:border-[#1E3250] dark:bg-[#081529] dark:text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0B1F3A] dark:text-sky-400" />
            <p>
              Sistemde tanımlı tüm derslere kayıtlısınız. Yönetici panelinden yeni bir ders eklendiğinde burada görünecek ve danışman onayına gönderilebilecek.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {eklenebilir.map((d) => {
              const adding = busyKey === `add:${d.derskodu}`;
              return (
                <div
                  key={d.derskodu}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-[#1E3250] dark:bg-[#081529]/50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                        {d.derskodu}
                      </span>
                      <StatusBadge kind={d.zorunlumu ? "zorunlu" : "secmeli"} />
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {d.dersadi}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {d.bolumadi} · {d.kredi} Kredi / {d.akts} AKTS
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => handleAdd(d.derskodu)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#13294B] disabled:opacity-60 dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {adding ? "Ekleniyor..." : "Dersi Ekle"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
