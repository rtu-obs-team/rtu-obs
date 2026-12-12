"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  GraduationCap,
  Search,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { GradeBadge } from "@/components/ui/Badge";
import {
  BolumAccordionCard,
  BolumTabsBar,
  buildBolumTabs,
  groupByBolum,
  type BolumTabKey,
} from "@/components/ui/BolumGruplama";
import { LoadingState } from "@/components/ui/LoadingState";
import {
  SinifFiltreBar,
  dersSinifi,
  type SinifFiltre,
} from "@/components/ui/SinifFiltreBar";
import { StatCard } from "@/components/ui/StatCard";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { formatNumber } from "@/lib/format";
import type { AgnoSirasi, DersBasariOzeti, YoneticiRapor } from "@/lib/types";

type AgnoSiralama =
  | "agno_desc"
  | "agno_asc"
  | "ad_asc"
  | "ad_desc"
  | "no_asc"
  | "no_desc";

function SortIcon({
  activeAsc,
  activeDesc,
}: {
  activeAsc: boolean;
  activeDesc: boolean;
}) {
  if (activeAsc) {
    return <ArrowUp className="h-3.5 w-3.5 text-[#C8102E] dark:text-rose-300" />;
  }
  if (activeDesc) {
    return <ArrowDown className="h-3.5 w-3.5 text-[#C8102E] dark:text-rose-300" />;
  }
  return <ArrowUpDown className="h-3.5 w-3.5 opacity-55" />;
}

export default function YoneticiDashboardPage() {
  const [rapor, setRapor] = useState<YoneticiRapor | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [dersBolumTab, setDersBolumTab] = useState<BolumTabKey>("grouped");
  const [dersSinifFiltre, setDersSinifFiltre] = useState<SinifFiltre>("all");
  const [dersArama, setDersArama] = useState("");

  const [agnoBolumTab, setAgnoBolumTab] = useState<BolumTabKey>("grouped");
  const [agnoSinifFiltre, setAgnoSinifFiltre] = useState<SinifFiltre>("all");
  const [agnoSiralama, setAgnoSiralama] = useState<AgnoSiralama>("agno_desc");
  const [agnoArama, setAgnoArama] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/yonetici/rapor");
        const data = (await res.json()) as YoneticiRapor & { error?: string };
        if (!active) return;
        if (!res.ok) {
          setToast({ type: "error", text: data.error ?? "Rapor alınamadı." });
          return;
        }
        setRapor(data);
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

  if (loading) return <LoadingState label="Raporlama verileri yükleniyor..." />;
  if (!rapor) return <Toast message={toast} />;

  const { sayilar, dersler, agno, harfler } = rapor;
  const maxHarf = Math.max(1, ...harfler.map((h) => h.adet));

  // Ders filtreleme
  const dersQuery = dersArama.trim().toLowerCase();
  const derslerSinifVeArama = dersler.filter((d) => {
    if (dersSinifFiltre !== "all" && dersSinifi(d.derskodu) !== dersSinifFiltre) {
      return false;
    }
    if (!dersQuery) return true;
    return (
      d.derskodu.toLowerCase().includes(dersQuery) ||
      d.dersadi.toLowerCase().includes(dersQuery)
    );
  });
  const dersBolumTabs = buildBolumTabs(dersler, derslerSinifVeArama);
  const gosterilecekDersler =
    dersBolumTab === "grouped"
      ? derslerSinifVeArama
      : derslerSinifVeArama.filter((d) => d.bolumadi === dersBolumTab);
  const dersGruplari = groupByBolum(gosterilecekDersler);

  // Öğrenci AGNO filtreleme & sıralama
  const agnoQuery = agnoArama.trim().toLowerCase();
  const agnoSinifVeArama = agno
    .filter((o) => {
      if (agnoSinifFiltre !== "all" && o.sinif !== agnoSinifFiltre) return false;
      if (!agnoQuery) return true;
      return (
        String(o.ogrencino).includes(agnoQuery) ||
        `${o.ad} ${o.soyad}`.toLowerCase().includes(agnoQuery)
      );
    })
    .slice()
    .sort((a, b) => {
      switch (agnoSiralama) {
        case "agno_asc":
          return Number(a.agno) - Number(b.agno) || a.ogrencino - b.ogrencino;
        case "ad_asc":
          return (
            `${a.ad} ${a.soyad}`.localeCompare(`${b.ad} ${b.soyad}`, "tr") ||
            a.ogrencino - b.ogrencino
          );
        case "ad_desc":
          return (
            `${b.ad} ${b.soyad}`.localeCompare(`${a.ad} ${a.soyad}`, "tr") ||
            a.ogrencino - b.ogrencino
          );
        case "no_asc":
          return a.ogrencino - b.ogrencino;
        case "no_desc":
          return b.ogrencino - a.ogrencino;
        case "agno_desc":
        default:
          return Number(b.agno) - Number(a.agno) || a.ogrencino - b.ogrencino;
      }
    });
  const agnoBolumTabs = buildBolumTabs(agno, agnoSinifVeArama);
  const gosterilecekAgno =
    agnoBolumTab === "grouped"
      ? agnoSinifVeArama
      : agnoSinifVeArama.filter((o) => o.bolumadi === agnoBolumTab);
  const agnoGruplari = groupByBolum(gosterilecekAgno);

  function toggleColumnSort(field: "no" | "ad" | "agno") {
    if (field === "agno") {
      setAgnoSiralama((prev) => (prev === "agno_desc" ? "agno_asc" : "agno_desc"));
    } else if (field === "ad") {
      setAgnoSiralama((prev) => (prev === "ad_asc" ? "ad_desc" : "ad_asc"));
    } else {
      setAgnoSiralama((prev) => (prev === "no_asc" ? "no_desc" : "no_asc"));
    }
  }

  function renderDersBars(list: DersBasariOzeti[]) {
    return (
      <div className="space-y-4">
        {list.map((d) => {
          const degerlendirilen = d.gecensayisi + d.kalansayisi;
          const gecenPct =
            degerlendirilen > 0
              ? Math.round((d.gecensayisi / degerlendirilen) * 100)
              : 0;
          const ortPct = Math.min(
            100,
            Math.max(0, Number(d.sinifortalamasi ?? 0))
          );

          return (
            <div key={d.derskodu} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-mono font-bold text-[#0B1F3A] dark:text-sky-300">
                    {d.derskodu}
                  </span>{" "}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {d.dersadi}
                  </span>
                </div>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400">
                    Ort:{" "}
                    <strong className="text-slate-900 dark:text-white">
                      {formatNumber(d.sinifortalamasi, 2)}
                    </strong>
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    {d.gecensayisi}G
                  </span>
                  <span className="font-semibold text-[#C8102E] dark:text-rose-300">
                    {d.kalansayisi}K
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-12 items-center gap-2">
                <div className="col-span-7 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-[#081529]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0B1F3A] to-[#13294B] transition-all dark:from-sky-500 dark:to-sky-400"
                    style={{ width: `${ortPct}%` }}
                    title={`Sınıf Ortalaması: ${formatNumber(d.sinifortalamasi, 2)}`}
                  />
                </div>
                <div className="col-span-5 flex h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-[#081529]">
                  {degerlendirilen > 0 && (
                    <>
                      <div
                        className="h-full bg-emerald-600"
                        style={{ width: `${gecenPct}%` }}
                        title={`Geçen: ${d.gecensayisi}`}
                      />
                      <div
                        className="h-full bg-[#C8102E]"
                        style={{ width: `${100 - gecenPct}%` }}
                        title={`Kalan: ${d.kalansayisi}`}
                      />
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  function renderDersTable(list: DersBasariOzeti[]) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
            <tr>
              <th className="px-5 py-3">Ders Kodu</th>
              <th className="px-4 py-3">Ders Adı</th>
              <th className="px-3 py-3 text-center">Kredi / AKTS</th>
              <th className="px-3 py-3 text-center">Kayıtlı Öğrenci</th>
              <th className="px-3 py-3 text-right">Sınıf Ortalaması</th>
              <th className="px-3 py-3 text-center">Geçen</th>
              <th className="px-4 py-3 text-center">Kalan</th>
              <th className="px-5 py-3 text-right">Başarı Oranı</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
            {list.map((d) => {
              const top = d.gecensayisi + d.kalansayisi;
              const oran =
                top > 0 ? Math.round((d.gecensayisi / top) * 100) : null;
              return (
                <tr
                  key={d.derskodu}
                  className="hover:bg-slate-50/80 dark:hover:bg-[#13294B]/40"
                >
                  <td className="px-5 py-3 font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                    {d.derskodu}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {d.dersadi}
                  </td>
                  <td className="px-3 py-3 text-center text-slate-600 tabular-nums dark:text-slate-300">
                    {d.kredi} / {d.akts}
                  </td>
                  <td className="px-3 py-3 text-center font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                    {d.kayitliogrenci}
                  </td>
                  <td className="px-3 py-3 text-right font-bold text-slate-900 tabular-nums dark:text-white">
                    {formatNumber(d.sinifortalamasi, 2)}
                  </td>
                  <td className="px-3 py-3 text-center font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
                    {d.gecensayisi}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-[#C8102E] tabular-nums dark:text-rose-300">
                    {d.kalansayisi}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                    {oran === null ? "—" : `%${oran}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  function renderAgnoTable(list: AgnoSirasi[]) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
            <tr>
              <th className="px-5 py-3">Sıra</th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleColumnSort("no")}
                  className="inline-flex items-center gap-1 uppercase hover:text-sky-200"
                >
                  Öğrenci No
                  <SortIcon
                    activeAsc={agnoSiralama === "no_asc"}
                    activeDesc={agnoSiralama === "no_desc"}
                  />
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleColumnSort("ad")}
                  className="inline-flex items-center gap-1 uppercase hover:text-sky-200"
                >
                  Ad Soyad
                  <SortIcon
                    activeAsc={agnoSiralama === "ad_asc"}
                    activeDesc={agnoSiralama === "ad_desc"}
                  />
                </button>
              </th>
              <th className="px-4 py-3">Bölüm</th>
              <th className="px-3 py-3 text-center">Sınıf</th>
              <th className="px-5 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleColumnSort("agno")}
                  className="inline-flex items-center justify-end gap-1 uppercase hover:text-sky-200"
                >
                  AGNO
                  <SortIcon
                    activeAsc={agnoSiralama === "agno_asc"}
                    activeDesc={agnoSiralama === "agno_desc"}
                  />
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
            {list.map((o, idx) => (
              <tr
                key={o.ogrencino}
                className="hover:bg-slate-50/80 dark:hover:bg-[#13294B]/40"
              >
                <td className="px-5 py-3">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                      agnoSiralama === "agno_desc" && idx === 0
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                        : agnoSiralama === "agno_desc" && idx === 1
                          ? "bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200"
                          : agnoSiralama === "agno_desc" && idx === 2
                            ? "bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {idx + 1}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                  {o.ogrencino}
                </td>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                  {o.ad} {o.soyad}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                  {o.bolumadi}
                </td>
                <td className="px-3 py-3 text-center text-slate-600 dark:text-slate-300">
                  {o.sinif}. Sınıf
                </td>
                <td className="px-5 py-3 text-right font-extrabold text-[#0B1F3A] tabular-nums dark:text-white">
                  {formatNumber(o.agno, 2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 border-t-[3px] border-t-[#C8102E] bg-gradient-to-r from-[#0B1F3A] to-[#13294B] p-6 text-white shadow-sm">
        <span className="rounded-full bg-[#C8102E] px-2.5 py-0.5 text-xs font-semibold text-white">
          Öğrenci İşleri &amp; Sistem Yönetimi
        </span>
        <h1 className="mt-2.5 text-2xl font-bold tracking-tight">
          Yönetici Genel Bakış ve Başarı Analizi
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Bölümlere göre ayrıştırılmış{" "}
          <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-slate-100">
            vw_dersbasariozeti
          </code>{" "}
          başarı özetleri ve canlı AGNO sıralaması.
        </p>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {/* KPI Kartları */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Toplam Öğrenci"
          value={sayilar.ogrenci}
          sublabel={`${sayilar.akademisyen} akademisyen görevli`}
          icon={GraduationCap}
          tone="navy"
        />
        <StatCard
          label="Fakülte / Bölüm / Ders"
          value={`${sayilar.fakulte} / ${sayilar.bolum} / ${sayilar.ders}`}
          sublabel="Aktif akademik yapı"
          icon={Building2}
          tone="red"
        />
        <StatCard
          label="Kullanıcı Hesapları"
          value={`${sayilar.aktifkullanici} Aktif`}
          sublabel={`${sayilar.pasifkullanici} pasif hesap`}
          icon={ShieldCheck}
          tone={sayilar.pasifkullanici > 0 ? "amber" : "emerald"}
        />
        <StatCard
          label="Onay Bekleyen Kayıt"
          value={sayilar.bekleyenonay}
          sublabel="Danışman onayı bekleyen ders"
          icon={CheckCircle2}
          tone={sayilar.bekleyenonay > 0 ? "amber" : "emerald"}
        />
      </div>

      {/* Görsel Çubuk Grafik + Harf Dağılımı */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2 dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#C8102E]" />
              <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                Ders Başarı Oranları ve Sınıf Ortalamaları ({gosterilecekDersler.length})
              </h2>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" /> Geçen
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#C8102E]" /> Kalan
              </span>
            </div>
          </div>

          <BolumTabsBar
            tabs={dersBolumTabs}
            totalCount={derslerSinifVeArama.length}
            value={dersBolumTab}
            onChange={setDersBolumTab}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <SinifFiltreBar value={dersSinifFiltre} onChange={setDersSinifFiltre} />
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={dersArama}
                onChange={(e) => setDersArama(e.target.value)}
                placeholder="Ders kodu veya adı ara..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#0B1F3A] dark:border-[#243B5E] dark:bg-[#081529] dark:text-white"
              />
            </div>
          </div>

          {gosterilecekDersler.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Seçili kriterlere uygun ders bulunamadı.
            </p>
          ) : dersBolumTab === "grouped" ? (
            <div className="space-y-4">
              {dersGruplari.map((g) => (
                <BolumAccordionCard
                  key={g.bolumadi}
                  bolumadi={g.bolumadi}
                  fakulteadi={g.fakulteadi}
                  count={g.items.length}
                  unitLabel="Ders"
                >
                  <div className="p-4">{renderDersBars(g.items)}</div>
                </BolumAccordionCard>
              ))}
            </div>
          ) : (
            renderDersBars(gosterilecekDersler)
          )}
        </div>

        {/* Harf Notu Dağılımı */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[#C8102E]" />
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
              Harf Notu Dağılımı
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tüm sınav sonuçlarına göre genel not dağılımı.
          </p>

          <div className="mt-4 space-y-2.5">
            {harfler.map((h) => {
              const pct = Math.round((h.adet / maxHarf) * 100);
              return (
                <div key={h.harfnotu} className="flex items-center gap-3">
                  <div className="w-10 shrink-0">
                    <GradeBadge harf={h.harfnotu} />
                  </div>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-[#081529]">
                    <div
                      className="h-full rounded-full bg-[#0B1F3A] dark:bg-sky-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-xs font-bold text-slate-700 tabular-nums dark:text-slate-200">
                    {h.adet}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* vw_dersbasariozeti Tablosu */}
      <div className="space-y-4">
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#0B1F3A] dark:text-sky-400" />
              <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                Ders Başarı Özeti Tablosu (vw_dersbasariozeti — {gosterilecekDersler.length} Ders)
              </h2>
            </div>
            <SinifFiltreBar value={dersSinifFiltre} onChange={setDersSinifFiltre} />
          </div>
          <BolumTabsBar
            tabs={dersBolumTabs}
            totalCount={derslerSinifVeArama.length}
            value={dersBolumTab}
            onChange={setDersBolumTab}
          />
        </div>

        {gosterilecekDersler.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-[#1E3250] dark:bg-[#0F1D33] dark:text-slate-400">
            Seçili kriterlere uygun ders bulunamadı.
          </div>
        ) : dersBolumTab === "grouped" ? (
          <div className="space-y-4">
            {dersGruplari.map((g) => (
              <BolumAccordionCard
                key={g.bolumadi}
                bolumadi={g.bolumadi}
                fakulteadi={g.fakulteadi}
                count={g.items.length}
                unitLabel="Ders"
              >
                {renderDersTable(g.items)}
              </BolumAccordionCard>
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
            {renderDersTable(gosterilecekDersler)}
          </div>
        )}
      </div>

      {/* Öğrenci AGNO Sıralaması */}
      <div className="space-y-4">
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#C8102E]" />
              <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                Öğrenci AGNO Sıralaması ({gosterilecekAgno.length} Öğrenci)
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={agnoArama}
                  onChange={(e) => setAgnoArama(e.target.value)}
                  placeholder="Öğrenci no veya ad ara..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#0B1F3A] dark:border-[#243B5E] dark:bg-[#081529] dark:text-white"
                />
              </div>
              <SinifFiltreBar value={agnoSinifFiltre} onChange={setAgnoSinifFiltre} />
              <select
                aria-label="AGNO Sıralama Ölçütü"
                value={agnoSiralama}
                onChange={(e) => setAgnoSiralama(e.target.value as AgnoSiralama)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3A] outline-none focus:border-[#0B1F3A] dark:border-[#243B5E] dark:bg-[#081529] dark:text-slate-100"
              >
                <option value="agno_desc">AGNO: Yüksekten Düşüğe</option>
                <option value="agno_asc">AGNO: Düşükten Yükseğe</option>
                <option value="ad_asc">Ad Soyad: A → Z</option>
                <option value="ad_desc">Ad Soyad: Z → A</option>
                <option value="no_asc">Öğrenci No: Artan</option>
                <option value="no_desc">Öğrenci No: Azalan</option>
              </select>
            </div>
          </div>

          <BolumTabsBar
            tabs={agnoBolumTabs}
            totalCount={agnoSinifVeArama.length}
            value={agnoBolumTab}
            onChange={setAgnoBolumTab}
          />
        </div>

        {gosterilecekAgno.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-[#1E3250] dark:bg-[#0F1D33] dark:text-slate-400">
            Seçili kriterlere uygun öğrenci bulunamadı.
          </div>
        ) : agnoBolumTab === "grouped" ? (
          <div className="space-y-4">
            {agnoGruplari.map((g) => (
              <BolumAccordionCard
                key={g.bolumadi}
                bolumadi={g.bolumadi}
                fakulteadi={g.fakulteadi}
                count={g.items.length}
                unitLabel="Öğrenci"
              >
                {renderAgnoTable(g.items)}
              </BolumAccordionCard>
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
            {renderAgnoTable(gosterilecekAgno)}
          </div>
        )}
      </div>
    </div>
  );
}
