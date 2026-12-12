"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CalendarX, PlusCircle } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { formatDateTR } from "@/lib/format";
import type { AkademisyenDersi, DersDevamsizlikKaydi } from "@/lib/types";

type SimpleStudent = {
  kayitid: number;
  ogrencino: number;
  ad: string;
  soyad: string;
};

export default function AkademisyenDevamsizlikPage() {
  const [dersler, setDersler] = useState<AkademisyenDersi[]>([]);
  const [selectedDers, setSelectedDers] = useState<string>("");
  const [ogrenciler, setOgrenciler] = useState<SimpleStudent[]>([]);
  const [kayitlar, setKayitlar] = useState<DersDevamsizlikKaydi[]>([]);
  const [kayitId, setKayitId] = useState<string>("");
  const [tarih, setTarih] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [saatSayisi, setSaatSayisi] = useState<string>("2");
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [submitting, setSubmitting] = useState(false);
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
        const list = data.dersler ?? [];
        setDersler(list);
        if (list.length > 0) setSelectedDers(list[0].derskodu);
      } catch {
        if (active) {
          setToast({ type: "error", text: "Dersler alınamadı." });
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
      try {
        const res = await fetch(
          `/api/akademisyen/devamsizlik?dersKodu=${encodeURIComponent(selectedDers)}`
        );
        const data = (await res.json()) as {
          ogrenciler?: SimpleStudent[];
          kayitlar?: DersDevamsizlikKaydi[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setToast({ type: "error", text: data.error ?? "Kayıtlar alınamadı." });
          return;
        }
        const stList = data.ogrenciler ?? [];
        setOgrenciler(stList);
        setKayitlar(data.kayitlar ?? []);
        setKayitId(stList[0] ? String(stList[0].kayitid) : "");
      } catch {
        if (active) {
          setToast({ type: "error", text: "Bağlantı hatası oluştu." });
        }
      }
    }
    void run();
    return () => {
      active = false;
    };
  }, [selectedDers, refreshTick]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setToast(null);
    try {
      const res = await fetch("/api/akademisyen/devamsizlik", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kayitId: Number(kayitId),
          tarih,
          saatSayisi: Number(saatSayisi),
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setToast({ type: "error", text: data.error ?? "Kayıt eklenemedi." });
        return;
      }
      setToast({
        type: "success",
        text: data.message ?? "Devamsızlık kaydı eklendi.",
      });
      setRefreshTick((t) => t + 1);
    } catch {
      setToast({ type: "error", text: "Sunucuya bağlanılamadı." });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingState label="Devamsızlık modülü yükleniyor..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
            Devamsızlık Girişi
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ders ve öğrenci seçerek{" "}
            <code className="font-mono text-xs">devamsizlik</code> tablosuna yeni saat kaydı ekleyin.
          </p>
        </div>

        {dersler.length > 0 && (
          <div className="w-full sm:w-80">
            <label
              htmlFor="devamsizlikDers"
              className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300"
            >
              Ders Seçin
            </label>
            <select
              id="devamsizlikDers"
              value={selectedDers}
              onChange={(e) => setSelectedDers(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/15 dark:border-[#2B4263] dark:bg-[#0F1D33] dark:text-white"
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

      {/* Yeni Devamsızlık Formu (3 sütun, raporlu/raporsuz ayrımı olmadan) */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 border-t-[3px] border-t-[#0B1F3A] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:border-t-sky-400 dark:bg-[#0F1D33]"
      >
        <div className="flex items-center gap-2">
          <PlusCircle className="h-4 w-4 text-[#C8102E]" />
          <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
            Yeni Devamsızlık Kaydı Ekle ({selectedDers})
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
              Öğrenci
            </label>
            <select
              required
              value={kayitId}
              onChange={(e) => setKayitId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
            >
              {ogrenciler.map((o) => (
                <option key={o.kayitid} value={o.kayitid}>
                  {o.ogrencino} — {o.ad} {o.soyad}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
              Tarih
            </label>
            <input
              type="date"
              required
              value={tarih}
              onChange={(e) => setTarih(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
              Saat Sayısı
            </label>
            <input
              type="number"
              required
              min={1}
              max={24}
              value={saatSayisi}
              onChange={(e) => setSaatSayisi(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={submitting || !kayitId}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#13294B] disabled:opacity-60 dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
          >
            <PlusCircle className="h-4 w-4" />
            {submitting ? "Kaydediliyor..." : "Devamsızlık Ekle"}
          </button>
        </div>
      </form>

      {/* Kayıt Listesi */}
      {kayitlar.length === 0 ? (
        <EmptyState
          icon={CalendarX}
          title="Bu derse ait devamsızlık kaydı yok"
          description="Yukarıdaki formu kullanarak öğrenci bazlı devamsızlık kaydı ekleyebilirsiniz."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-[#1E3250]">
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
              {selectedDers} — İşlenen Devamsızlık Kayıtları ({kayitlar.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
                <tr>
                  <th className="px-5 py-3">Tarih</th>
                  <th className="px-4 py-3">Öğrenci No</th>
                  <th className="px-4 py-3">Ad Soyad</th>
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
                      {k.ogrencino}
                    </td>
                    <td className="px-4 py-3 text-slate-800 dark:text-slate-200">
                      {k.ad} {k.soyad}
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
