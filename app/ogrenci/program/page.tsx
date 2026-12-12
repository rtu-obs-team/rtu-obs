"use client";

import { useEffect, useState } from "react";
import { Calendar, Clock, FileDown, MapPin, User } from "lucide-react";
import { CourseTypeBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { GUNLER } from "@/lib/config";
import { downloadSchedulePdf } from "@/lib/schedule-pdf";
import type { OgrenciProfil, ProgramSatiri } from "@/lib/types";

export default function OgrenciProgramPage() {
  const [profil, setProfil] = useState<OgrenciProfil | null>(null);
  const [rows, setRows] = useState<ProgramSatiri[]>([]);
  const [loading, setLoading] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/ogrenci/program");
        const data = (await res.json()) as {
          profil?: OgrenciProfil | null;
          rows?: ProgramSatiri[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setToast({ type: "error", text: data.error ?? "Program alınamadı." });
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
      await downloadSchedulePdf(profil, rows);
      setToast({
        type: "success",
        text: `Ders programı (RTU_Ders_Programi_${profil.ogrencino}.pdf) indirildi.`,
      });
    } catch {
      setToast({
        type: "error",
        text: "Ders programı PDF dosyası oluşturulurken hata oluştu.",
      });
    } finally {
      setPdfBusy(false);
    }
  }

  if (loading) return <LoadingState label="Haftalık ders programı yükleniyor..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
              Haftalık Ders Programı
            </h1>
            {profil && (
              <span className="rounded-full bg-[#0B1F3A] px-2.5 py-0.5 text-xs font-bold text-white dark:bg-[#13294B]">
                {profil.bolumadi === "Adli Bilişim Mühendisliği" && profil.sinif === 2
                  ? "Şube 2"
                  : `${profil.bolumadi} · ${profil.sinif}. Sınıf`}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-700 dark:bg-[#13294B] dark:text-slate-200">
              vw_haftalikdersprogrami
            </code>{" "}
            görünümünden Pazartesi–Cuma Teorik ve Laboratuvar oturumlarınız.
          </p>
        </div>

        <button
          type="button"
          disabled={pdfBusy || !profil || rows.length === 0}
          onClick={handleDownloadPdf}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#C8102E] px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#A60D26] disabled:opacity-60 sm:self-auto"
        >
          <FileDown className="h-4 w-4" />
          {pdfBusy ? "PDF Hazırlanıyor..." : "Ders Programını PDF İndir"}
        </button>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {rows.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="Ders programı kaydı yok"
          description="Kayıtlı olduğunuz dersler için henüz ders programı tanımlanmamış."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
          {GUNLER.map((gun) => {
            const dayRows = rows.filter((r) => r.gun === gun);
            return (
              <div
                key={gun}
                className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]"
              >
                <div className="flex items-center justify-between rounded-t-xl border-b-2 border-[#C8102E] bg-[#0B1F3A] px-4 py-3 text-white dark:bg-[#13294B]">
                  <span className="text-sm font-bold">{gun}</span>
                  <span className="rounded-full bg-[#13294B] px-2 py-0.5 text-[11px] font-semibold text-slate-200 ring-1 ring-white/15 dark:bg-[#081529]">
                    {dayRows.length} oturum
                  </span>
                </div>
                <div className="flex-1 space-y-3 p-3">
                  {dayRows.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">
                      Ders bulunmuyor
                    </p>
                  ) : (
                    dayRows.map((item) => (
                      <div
                        key={item.programid}
                        className="rounded-lg border border-slate-200 bg-[#F3F5F8]/70 p-3 transition hover:border-[#0B1F3A]/40 hover:bg-white dark:border-[#1E3250] dark:bg-[#081529]/70 dark:hover:border-sky-400/40 dark:hover:bg-[#13294B]/60"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-[#0B1F3A] px-2 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-[#13294B]">
                            {item.derskodu}
                          </span>
                          <CourseTypeBadge tur={item.dersturu} />
                        </div>

                        <p className="mt-2 text-xs font-bold leading-snug text-slate-900 dark:text-white">
                          {item.dersadi}
                        </p>

                        <div className="mt-2.5 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                          <div className="flex items-center gap-1.5 font-bold text-[#C8102E] tabular-nums dark:text-rose-300">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {item.baslangic}–{item.bitis}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">{item.ogretimelemani}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {item.derslikkodu}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
