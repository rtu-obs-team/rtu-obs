"use client";

import { useEffect, useState } from "react";
import { ClipboardEdit, Info } from "lucide-react";
import { DurumBadge, GradeBadge, StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { formatNumber } from "@/lib/format";
import type { TranskriptSatiri } from "@/lib/types";

export default function OgrenciNotlarPage() {
  const [rows, setRows] = useState<TranskriptSatiri[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/ogrenci/transkript");
        const data = (await res.json()) as {
          rows?: TranskriptSatiri[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setToast({ type: "error", text: data.error ?? "Not listesi alınamadı." });
          return;
        }
        setRows(data.rows ?? []);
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

  if (loading) return <LoadingState label="Not listesi yükleniyor..." />;

  const sonuclananSayisi = rows.filter((r) => r.sonuclandirildi).length;
  const gecilenSayisi = rows.filter(
    (r) => r.sonuclandirildi && r.durum === "Geçti"
  ).length;
  const kalanSayisi = rows.filter(
    (r) => r.sonuclandirildi && r.durum === "Kaldı"
  ).length;
  const bekleyenSayisi = rows.length - sonuclananSayisi;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
            Not Listesi
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-700 dark:bg-[#13294B] dark:text-slate-200">
              vw_ogrencitranskript
            </code>{" "}
            görünümünden dönem içi sınav sonuçlarınız ve ders durumlarınız.
          </p>
        </div>

        {rows.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              Geçilen: {gecilenSayisi}
            </span>
            <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[#C8102E] dark:border-rose-400/35 dark:bg-[#C8102E]/20 dark:text-rose-200">
              Kalan: {kalanSayisi}
            </span>
            {bekleyenSayisi > 0 && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200">
                Sonuçlandırılmadı: {bekleyenSayisi}
              </span>
            )}
          </div>
        )}
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {rows.length === 0 ? (
        <EmptyState
          icon={ClipboardEdit}
          title="Kayıtlı ders bulunamadı"
          description="Henüz ders kaydınız bulunmamaktadır. Ders Kayıt menüsünden ders ekleyebilirsiniz."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 border-t-[3px] border-t-[#0B1F3A] bg-white shadow-xs dark:border-[#1E3250] dark:border-t-sky-400 dark:bg-[#0F1D33]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:border-[#1E3250] dark:bg-[#13294B]">
                <tr>
                  <th className="px-4 py-3.5">Ders Kodu</th>
                  <th className="px-4 py-3.5">Ders Adı</th>
                  <th className="px-3 py-3.5 text-center">Onay</th>
                  <th className="px-3 py-3.5 text-right">Vize (%40)</th>
                  <th className="px-3 py-3.5 text-right">Final (%60)</th>
                  <th className="px-3 py-3.5 text-right">Bütünleme</th>
                  <th className="px-3 py-3.5 text-right">Ortalama</th>
                  <th className="px-3 py-3.5 text-center">Harf Notu</th>
                  <th className="px-4 py-3.5 text-right">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
                {rows.map((r) => (
                  <tr
                    key={r.kayitid}
                    className="hover:bg-slate-50/80 dark:hover:bg-[#13294B]/40"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                      {r.derskodu}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                      {r.dersadi}
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <StatusBadge kind={r.danismanonayi ? "onayli" : "bekliyor"} />
                    </td>
                    <td className="px-3 py-3.5 text-right text-slate-700 tabular-nums dark:text-slate-300">
                      {formatNumber(r.vizenotu, 2)}
                    </td>
                    <td className="px-3 py-3.5 text-right text-slate-700 tabular-nums dark:text-slate-300">
                      {formatNumber(r.finalnotu, 2)}
                    </td>
                    <td className="px-3 py-3.5 text-right text-slate-700 tabular-nums dark:text-slate-300">
                      {formatNumber(r.butnotu, 2)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-bold text-[#0B1F3A] tabular-nums dark:text-white">
                      {formatNumber(r.ortalama, 2)}
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      {r.sonuclandirildi ? (
                        <GradeBadge harf={r.harfnotu} />
                      ) : (
                        <span className="font-mono text-xs font-bold text-slate-400">
                          -
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <DurumBadge
                        durum={r.durum}
                        sonuclandirildi={r.sonuclandirildi}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-slate-200 bg-[#F3F5F8] text-xs font-bold text-slate-700 dark:border-[#1E3250] dark:bg-[#081529] dark:text-slate-200">
                <tr>
                  <td colSpan={3} className="px-4 py-3.5">
                    Toplam {rows.length} Ders
                  </td>
                  <td colSpan={6} className="px-4 py-3.5 text-right tabular-nums">
                    Sonuçlandırılan: {sonuclananSayisi} · Geçilen: {gecilenSayisi} ·
                    Kalan: {kalanSayisi}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 border-l-4 border-l-[#0B1F3A] bg-white px-4 py-3 text-xs text-slate-700 dark:border-[#1E3250] dark:border-l-sky-400 dark:bg-[#0F1D33] dark:text-slate-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0B1F3A] dark:text-sky-400" />
        <p>
          Sınav ortalaması Vize (%40) + Geçerli Sınav (varsa Bütünleme, yoksa
          Final) (%60) ağırlıklarıyla hesaplanır. Resmi not dökümü belgesi ve
          PDF çıktısı için <strong>Transkript Bilgisi</strong> ekranını
          kullanabilirsiniz.
        </p>
      </div>
    </div>
  );
}
