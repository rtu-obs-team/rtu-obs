"use client";

import { useEffect, useState } from "react";
import { CalendarX, CheckCircle2 } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { formatDateTR } from "@/lib/format";
import type { DevamsizlikDersOzeti, DevamsizlikKaydi } from "@/lib/types";

export default function OgrenciDevamsizlikPage() {
  const [kayitlar, setKayitlar] = useState<DevamsizlikKaydi[]>([]);
  const [ozet, setOzet] = useState<DevamsizlikDersOzeti[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/ogrenci/devamsizlik");
        const data = (await res.json()) as {
          kayitlar?: DevamsizlikKaydi[];
          ozet?: DevamsizlikDersOzeti[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setToast({
            type: "error",
            text: data.error ?? "Devamsızlık kayıtları alınamadı.",
          });
          return;
        }
        setKayitlar(data.kayitlar ?? []);
        setOzet(data.ozet ?? []);
      } catch {
        if (active) {
          setToast({ type: "error", text: "Veritabanına bağlanılamadı." });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingState label="Devamsızlık durumu yükleniyor..." />;

  const toplamSaat = ozet.reduce((s, x) => s + x.toplamsaat, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
            Devamsızlık Durumu
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ders bazlı toplam devamsızlık saatleriniz ve tarih sıralı katılım kayıtlarınız.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs dark:border-[#1E3250] dark:bg-[#0F1D33] dark:text-slate-200">
          Toplam Devamsızlık:{" "}
          <span className="font-extrabold text-[#0B1F3A] tabular-nums dark:text-white">
            {toplamSaat} Saat
          </span>
        </div>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {/* Ders Bazlı Özet */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ozet.map((item) => (
          <div
            key={item.derskodu}
            className="rounded-xl border border-slate-200 border-t-[3px] border-t-[#0B1F3A] bg-white p-4 shadow-xs dark:border-[#1E3250] dark:border-t-sky-400 dark:bg-[#0F1D33]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                {item.derskodu}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                  item.toplamsaat >= 4
                    ? "bg-[#C8102E]/10 text-[#C8102E] dark:bg-[#C8102E]/20 dark:text-rose-200"
                    : item.toplamsaat > 0
                      ? "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                      : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                }`}
              >
                {item.toplamsaat} saat
              </span>
            </div>
            <p className="mt-1.5 truncate text-xs font-semibold text-slate-800 dark:text-white">
              {item.dersadi}
            </p>
            <p className="mt-2 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              İşlenen kayıt: {item.kayitsayisi} adet
            </p>
          </div>
        ))}
      </div>

      {/* Detaylı Liste */}
      {kayitlar.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Devamsızlık kaydınız bulunmuyor"
          description="Tüm derslere tam katılım sağladınız. Yeni bir devamsızlık işlendiğinde burada listelenir."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 dark:border-[#1E3250]">
            <CalendarX className="h-4 w-4 text-[#C8102E]" />
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
              Devamsızlık Kayıt Geçmişi ({kayitlar.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
                <tr>
                  <th className="px-5 py-3">Tarih</th>
                  <th className="px-4 py-3">Ders Kodu</th>
                  <th className="px-4 py-3">Ders Adı</th>
                  <th className="px-5 py-3 text-right">Devamsızlık Saati</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
                {kayitlar.map((k) => (
                  <tr
                    key={k.devamsizlikid}
                    className="hover:bg-slate-50/80 dark:hover:bg-[#13294B]/40"
                  >
                    <td className="px-5 py-3 font-medium text-slate-900 tabular-nums dark:text-white">
                      {formatDateTR(k.tarih)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                      {k.derskodu}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {k.dersadi}
                    </td>
                    <td className="px-5 py-3 text-right font-bold text-[#0B1F3A] tabular-nums dark:text-white">
                      {k.saatsayisi} saat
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
