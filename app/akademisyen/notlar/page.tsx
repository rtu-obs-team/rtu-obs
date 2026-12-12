"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  Lock,
  RotateCcw,
  Save,
} from "lucide-react";
import { DurumBadge, GradeBadge, StatusBadge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { formatDateTimeTR, formatNumber } from "@/lib/format";
import type {
  AkademisyenDersi,
  DersOgrencisi,
  NotSonucu,
} from "@/lib/types";

type DraftScores = {
  vize: string;
  final: string;
  but: string;
};

type DersDurumu = {
  sonuclandirildi: boolean;
  sonuclandirmatarihi: string | null;
};

function scoreToInput(val: number | null): string {
  return val === null || val === undefined ? "" : String(val);
}

export default function AkademisyenNotlarPage() {
  const [dersler, setDersler] = useState<AkademisyenDersi[]>([]);
  const [selectedDers, setSelectedDers] = useState<string>("");
  const [ogrenciler, setOgrenciler] = useState<DersOgrencisi[]>([]);
  const [dersDurumu, setDersDurumu] = useState<DersDurumu>({
    sonuclandirildi: false,
    sonuclandirmatarihi: null,
  });
  const [drafts, setDrafts] = useState<Record<number, DraftScores>>({});
  const [loading, setLoading] = useState(true);
  const [loadingRows, setLoadingRows] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [finalizing, setFinalizing] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    async function loadCourses() {
      try {
        const res = await fetch("/api/akademisyen/dersler");
        const data = (await res.json()) as {
          dersler?: AkademisyenDersi[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setToast({ type: "error", text: data.error ?? "Dersler alınamadı." });
          return;
        }
        const list = data.dersler ?? [];
        setDersler(list);
        const paramDers =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("ders")
            : null;
        if (paramDers && list.some((d) => d.derskodu === paramDers)) {
          setSelectedDers(paramDers);
        } else if (list.length > 0) {
          setSelectedDers(list[0].derskodu);
        }
      } catch {
        if (active) {
          setToast({ type: "error", text: "Veritabanına bağlanılamadı." });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadCourses();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedDers) return;
    let active = true;
    async function run() {
      setLoadingRows(true);
      try {
        const res = await fetch(
          `/api/akademisyen/notlar?dersKodu=${encodeURIComponent(selectedDers)}`
        );
        const data = (await res.json()) as {
          ogrenciler?: DersOgrencisi[];
          dersDurumu?: DersDurumu;
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setToast({
            type: "error",
            text: data.error ?? "Öğrenci notları alınamadı.",
          });
          return;
        }
        const rows = data.ogrenciler ?? [];
        setOgrenciler(rows);
        setDersDurumu(
          data.dersDurumu ?? {
            sonuclandirildi: false,
            sonuclandirmatarihi: null,
          }
        );
        const nextDrafts: Record<number, DraftScores> = {};
        for (const r of rows) {
          nextDrafts[r.kayitid] = {
            vize: scoreToInput(r.vizenotu),
            final: scoreToInput(r.finalnotu),
            but: scoreToInput(r.butnotu),
          };
        }
        setDrafts(nextDrafts);
      } catch {
        if (active) {
          setToast({ type: "error", text: "Not listesi yüklenirken hata oluştu." });
        }
      } finally {
        if (active) setLoadingRows(false);
      }
    }
    void run();
    return () => {
      active = false;
    };
  }, [selectedDers]);

  function updateField(
    kayitId: number,
    field: keyof DraftScores,
    value: string
  ) {
    setDrafts((prev) => ({
      ...prev,
      [kayitId]: {
        ...(prev[kayitId] ?? { vize: "", final: "", but: "" }),
        [field]: value,
      },
    }));
  }

  async function handleSave(row: DersOgrencisi) {
    const draft = drafts[row.kayitid] ?? { vize: "", final: "", but: "" };
    setSavingId(row.kayitid);
    setToast(null);

    try {
      const res = await fetch("/api/akademisyen/notlar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kayitId: row.kayitid,
          vizeNotu: draft.vize.trim() === "" ? null : Number(draft.vize),
          finalNotu: draft.final.trim() === "" ? null : Number(draft.final),
          butNotu: draft.but.trim() === "" ? null : Number(draft.but),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        sonuc?: NotSonucu;
      };

      if (!res.ok || !data.sonuc) {
        setToast({ type: "error", text: data.error ?? "Not kaydedilemedi." });
        return;
      }

      const sonuc = data.sonuc;
      setToast({
        type: "success",
        text: data.message ?? "Not taslak olarak kaydedildi.",
      });

      setOgrenciler((prev) =>
        prev.map((item) =>
          item.kayitid === row.kayitid
            ? {
                ...item,
                vizenotu: sonuc.sonra.vizenotu,
                finalnotu: sonuc.sonra.finalnotu,
                butnotu: sonuc.sonra.butnotu,
                ortalama: sonuc.sonra.ortalama,
                harfnotu: sonuc.sonra.harfnotu,
                durum: sonuc.sonra.durum,
                sonuclandirildi: sonuc.sonra.sonuclandirildi,
                agno: sonuc.sonra.agno,
              }
            : item
        )
      );
    } catch {
      setToast({ type: "error", text: "Sunucuya bağlanılamadı." });
    } finally {
      setSavingId(null);
    }
  }

  async function handleFinalize(sonuclandir: boolean) {
    if (!selectedDers) return;
    setFinalizing(true);
    setToast(null);

    try {
      const res = await fetch("/api/akademisyen/notlar/sonuclandir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dersKodu: selectedDers,
          sonuclandir,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        sonuclandirildi?: boolean;
        sonuclandirmatarihi?: string | null;
        ogrenciler?: DersOgrencisi[];
      };

      if (!res.ok) {
        setToast({
          type: "error",
          text: data.error ?? "Ders sonuçlandırma işlemi başarısız.",
        });
        return;
      }

      setOgrenciler(data.ogrenciler ?? []);
      setDersDurumu({
        sonuclandirildi: Boolean(data.sonuclandirildi),
        sonuclandirmatarihi: data.sonuclandirmatarihi ?? null,
      });
      setToast({
        type: "success",
        text:
          data.message ??
          (sonuclandir
            ? "Ders başarıyla sonuçlandırıldı."
            : "Ders sonuçlandırması geri alındı."),
      });
    } catch {
      setToast({ type: "error", text: "Sunucuya bağlanılamadı." });
    } finally {
      setFinalizing(false);
    }
  }

  if (loading) return <LoadingState label="Not girişi ekranı hazırlanıyor..." />;

  const isFinalized = dersDurumu.sonuclandirildi;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
              Not Girişi ve Ders Sonuçlandırma
            </h1>
            {selectedDers && (
              <StatusBadge
                kind={isFinalized ? "sonuclandirildi" : "sonuclandirilmadi"}
                customLabel={
                  isFinalized
                    ? "Sonuçlandırıldı"
                    : "Sonuçlandırılmadı — Taslak"
                }
              />
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Vize, Final ve Bütünleme notlarını taslak olarak kaydedin; tüm notlar
            hazır olduğunda dersi sonuçlandırarak harf notlarını ilan edin.
          </p>
        </div>

        {dersler.length > 0 && (
          <div className="w-full sm:w-80">
            <label
              htmlFor="dersSecimi"
              className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300"
            >
              Ders Seçin
            </label>
            <select
              id="dersSecimi"
              value={selectedDers}
              onChange={(e) => setSelectedDers(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B1F3A] shadow-2xs outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#0F1D33] dark:text-white"
            >
              {dersler.map((d) => (
                <option key={d.derskodu} value={d.derskodu}>
                  {d.derskodu} — {d.dersadi}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {/* Ders Sonuçlandırma İşlem Çubuğu */}
      {selectedDers && ogrenciler.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 border-l-4 border-l-[#0B1F3A] bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center dark:border-[#1E3250] dark:border-l-[#C8102E] dark:bg-[#0F1D33]">
          <div className="text-xs text-slate-600 dark:text-slate-300">
            {isFinalized ? (
              <p>
                <strong className="font-bold text-[#0B1F3A] dark:text-white">
                  {selectedDers}
                </strong>{" "}
                dersi sonuçlandırılmıştır
                {dersDurumu.sonuclandirmatarihi
                  ? ` (${formatDateTimeTR(dersDurumu.sonuclandirmatarihi)})`
                  : ""}
                . Notlarda değişiklik yapmak için önce sonuçlandırmayı geri alın.
              </p>
            ) : (
              <p>
                <strong className="font-bold text-[#0B1F3A] dark:text-white">
                  {selectedDers}
                </strong>{" "}
                dersi şu an <strong>Taslak</strong> durumundadır. Harf notları ve
                AGNO katkısı dersi sonuçlandırdığınızda hesaplanır.
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {!isFinalized ? (
              <button
                type="button"
                disabled={finalizing || savingId !== null}
                onClick={() => handleFinalize(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#C8102E] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#A60D26] disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {finalizing ? "Sonuçlandırılıyor..." : "Dersi Sonuçlandır"}
              </button>
            ) : (
              <button
                type="button"
                disabled={finalizing || savingId !== null}
                onClick={() => handleFinalize(false)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-[#0B1F3A] shadow-2xs transition hover:bg-slate-50 disabled:opacity-60 dark:border-[#2B4263] dark:bg-[#081529] dark:text-slate-200 dark:hover:bg-[#13294B]"
              >
                <RotateCcw className="h-4 w-4" />
                {finalizing ? "Geri Alınıyor..." : "Sonuçlandırmayı Geri Al"}
              </button>
            )}
          </div>
        </div>
      )}

      {dersler.length === 0 ? (
        <EmptyState
          icon={Database}
          title="Not girişi yapılacak ders bulunamadı"
          description="Ders programınızda üzerinize tanımlı bir ders yer almıyor."
        />
      ) : loadingRows ? (
        <LoadingState label={`${selectedDers} dersi öğrencileri yükleniyor...`} />
      ) : ogrenciler.length === 0 ? (
        <EmptyState
          icon={Database}
          title={`${selectedDers} dersine kayıtlı öğrenci bulunmuyor`}
          description="Bu ders dönem programınızda yer almaktadır; henüz öğrenci kaydı açılmamıştır."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:border-[#1E3250] dark:bg-[#13294B]">
                <tr>
                  <th className="px-4 py-3.5">Öğrenci</th>
                  <th className="px-3 py-3.5 text-center">Vize (%40)</th>
                  <th className="px-3 py-3.5 text-center">Final (%60)</th>
                  <th className="px-3 py-3.5 text-center">Bütünleme</th>
                  <th className="px-3 py-3.5 text-right">Ortalama</th>
                  <th className="px-3 py-3.5 text-center">Harf</th>
                  <th className="px-3 py-3.5 text-center">Durum</th>
                  <th className="px-3 py-3.5 text-right">Güncel AGNO</th>
                  <th className="px-4 py-3.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
                {ogrenciler.map((o) => {
                  const d = drafts[o.kayitid] ?? { vize: "", final: "", but: "" };
                  const isSaving = savingId === o.kayitid;
                  const rowLocked = isFinalized || o.sonuclandirildi;

                  return (
                    <tr
                      key={o.kayitid}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#13294B]/40"
                    >
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                          {o.ogrencino}
                        </p>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {o.ad} {o.soyad}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          disabled={rowLocked}
                          value={d.vize}
                          onChange={(e) =>
                            updateField(o.kayitid, "vize", e.target.value)
                          }
                          aria-label={`${o.ogrencino} vize notu`}
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-center text-sm font-medium text-slate-900 tabular-nums outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/20 disabled:bg-slate-100 disabled:text-slate-500 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white dark:disabled:bg-[#081529]/50 dark:disabled:text-slate-500"
                        />
                      </td>
                      <td className="px-3 py-3 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          disabled={rowLocked}
                          value={d.final}
                          onChange={(e) =>
                            updateField(o.kayitid, "final", e.target.value)
                          }
                          aria-label={`${o.ogrencino} final notu`}
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-center text-sm font-medium text-slate-900 tabular-nums outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/20 disabled:bg-slate-100 disabled:text-slate-500 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white dark:disabled:bg-[#081529]/50 dark:disabled:text-slate-500"
                        />
                      </td>
                      <td className="px-3 py-3 text-center">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          placeholder="—"
                          disabled={rowLocked}
                          value={d.but}
                          onChange={(e) =>
                            updateField(o.kayitid, "but", e.target.value)
                          }
                          aria-label={`${o.ogrencino} bütünleme notu`}
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-center text-sm font-medium text-slate-900 tabular-nums outline-none placeholder:text-slate-300 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/20 disabled:bg-slate-100 disabled:text-slate-500 dark:border-[#2B4263] dark:bg-[#081529] dark:text-white dark:placeholder:text-slate-600 dark:disabled:bg-[#081529]/50 dark:disabled:text-slate-500"
                        />
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-slate-900 tabular-nums dark:text-white">
                        {formatNumber(o.ortalama, 2)}
                      </td>
                      <td className="px-3 py-3 text-center">
                        {o.sonuclandirildi ? (
                          <GradeBadge harf={o.harfnotu} />
                        ) : (
                          <span className="font-mono text-xs font-bold text-slate-400">
                            -
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <DurumBadge
                          durum={o.durum}
                          sonuclandirildi={o.sonuclandirildi}
                        />
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-[#0B1F3A] tabular-nums dark:text-sky-300">
                        {formatNumber(o.agno, 2)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {rowLocked ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            <Lock className="h-3.5 w-3.5" />
                            Kilitli
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={savingId !== null || finalizing}
                            onClick={() => handleSave(o)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#13294B] disabled:opacity-60 dark:bg-[#13294B] dark:hover:bg-[#1C3B6B]"
                          >
                            <Save className="h-3.5 w-3.5" />
                            {isSaving ? "Kaydediliyor..." : "Kaydet"}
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
      )}
    </div>
  );
}
