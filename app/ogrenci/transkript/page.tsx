"use client";

import { useEffect, useState } from "react";
import { FileDown, FileSpreadsheet, Info } from "lucide-react";
import { DurumBadge, GradeBadge, StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { formatDateTR, formatNumber } from "@/lib/format";
import { downloadTranscriptPdf } from "@/lib/transcript-pdf";
import type { OgrenciProfil, TranskriptSatiri } from "@/lib/types";

export default function OgrenciTranskriptPage() {
  const [profil, setProfil] = useState<OgrenciProfil | null>(null);
  const [rows, setRows] = useState<TranskriptSatiri[]>([]);
  const [loading, setLoading] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/ogrenci/transkript");
        const data = (await res.json()) as {
          profil?: OgrenciProfil | null;
          rows?: TranskriptSatiri[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setToast({ type: "error", text: data.error ?? "Transkript alınamadı." });
          return;
        }
        setProfil(data.profil ?? null);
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

  async function handleDownloadPdf() {
    if (!profil) return;
    setPdfBusy(true);
    setToast(null);
    try {
      await downloadTranscriptPdf(profil, rows);
      setToast({
        type: "success",
        text: `Resmi transkript belgesi (RTU_Transkript_${profil.ogrencino}.pdf) indirildi.`,
      });
    } catch {
      setToast({
        type: "error",
        text: "Transkript PDF belgesi oluşturulurken hata oluştu.",
      });
    } finally {
      setPdfBusy(false);
    }
  }

  if (loading) return <LoadingState label="Transkript bilgisi yükleniyor..." />;

  const header = rows[0];
  const toplamAkts = rows.reduce((sum, r) => sum + r.akts, 0);
  const kazanilanAkts = rows
    .filter((r) => r.durum === "Geçti")
    .reduce((sum, r) => sum + r.akts, 0);
  const toplamKredi = rows.reduce((sum, r) => sum + r.kredi, 0);
  const gecilenSayisi = rows.filter((r) => r.durum === "Geçti").length;
  const kalanSayisi = rows.filter((r) => r.durum === "Kaldı").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
            Transkript Bilgisi
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-700 dark:bg-[#13294B] dark:text-slate-200">
              vw_ogrencitranskript
            </code>{" "}
            görünümünden canlı çekilen resmi dönem not dökümünüz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {header && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2 shadow-2xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
              <div className="text-right">
                <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                  Güncel AGNO
                </p>
                <p className="text-lg font-extrabold text-[#0B1F3A] tabular-nums dark:text-white">
                  {formatNumber(header.agno, 2)}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={pdfBusy || !profil}
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C8102E] px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#A60D26] disabled:opacity-60"
          >
            <FileDown className="h-4 w-4" />
            {pdfBusy ? "PDF Hazırlanıyor..." : "Transkripti PDF İndir"}
          </button>
        </div>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {profil && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 border-t-[3px] border-t-[#0B1F3A] bg-white p-4 text-xs shadow-xs sm:grid-cols-4 dark:border-[#1E3250] dark:border-t-sky-400 dark:bg-[#0F1D33]">
          <div>
            <span className="font-bold text-slate-400 uppercase">Ad Soyad</span>
            <p className="mt-0.5 text-sm font-bold text-[#0B1F3A] dark:text-white">
              {profil.ad} {profil.soyad}
            </p>
          </div>
          <div>
            <span className="font-bold text-slate-400 uppercase">Öğrenci No</span>
            <p className="mt-0.5 font-mono text-sm font-bold text-[#0B1F3A] dark:text-sky-300">
              {profil.ogrencino}
            </p>
          </div>
          <div>
            <span className="font-bold text-slate-400 uppercase">Fakülte / Bölüm</span>
            <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
              {profil.fakulteadi} · {profil.bolumadi}
            </p>
          </div>
          <div>
            <span className="font-bold text-slate-400 uppercase">Sınıf / Kayıt</span>
            <p className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
              {profil.sinif}. Sınıf · {formatDateTR(profil.kayittarihi)}
            </p>
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="Kayıtlı ders bulunamadı"
          description="Henüz ders kaydınız bulunmamaktadır. Ders Kayıt menüsünden ders ekleyebilirsiniz."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:border-[#1E3250] dark:bg-[#13294B]">
                <tr>
                  <th className="px-4 py-3.5">Ders Kodu</th>
                  <th className="px-4 py-3.5">Ders Adı</th>
                  <th className="px-3 py-3.5 text-center">Kredi / AKTS</th>
                  <th className="px-3 py-3.5 text-center">Onay</th>
                  <th className="px-3 py-3.5 text-right">Vize (%40)</th>
                  <th className="px-3 py-3.5 text-right">Final (%60)</th>
                  <th className="px-3 py-3.5 text-right">Büt</th>
                  <th className="px-3 py-3.5 text-right">Ortalama</th>
                  <th className="px-3 py-3.5 text-center">Harf</th>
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
                    <td className="px-3 py-3.5 text-center text-slate-600 tabular-nums dark:text-slate-300">
                      {r.kredi} / {r.akts}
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
                  <td colSpan={2} className="px-4 py-3.5">
                    Toplam {rows.length} Ders
                  </td>
                  <td className="px-3 py-3.5 text-center tabular-nums">
                    {toplamKredi} Kredi / {toplamAkts} AKTS (Kazanılan: {kazanilanAkts})
                  </td>
                  <td colSpan={5} className="px-3 py-3.5 text-right">
                    Geçilen: {gecilenSayisi} · Kalan: {kalanSayisi}
                  </td>
                  <td
                    colSpan={2}
                    className="px-4 py-3.5 text-right text-sm font-extrabold text-[#0B1F3A] tabular-nums dark:text-white"
                  >
                    AGNO: {formatNumber(header?.agno, 2)}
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
          Ortalama hesabı Vize (%40) + Geçerli Sınav (varsa Bütünleme, yoksa
          Final) (%60) esasına göre yapılır. Final veya Bütünleme notu 40&apos;ın
          altındaysa harf notu <strong>FF</strong> olarak belirlenir; harf notu
          ve AGNO katkısı ders öğretim elemanı tarafından sonuçlandırıldıktan
          sonra kesinleşir.
        </p>
      </div>
    </div>
  );
}
