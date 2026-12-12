"use client";

import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Building2,
  GraduationCap,
  Layers,
  Plus,
  Search,
  UserCheck,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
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
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { formatDateTR, formatNumber } from "@/lib/format";
import type {
  AkademisyenSatiri,
  BolumSatiri,
  DersSatiri,
  FakulteSatiri,
  OgrenciSatiri,
} from "@/lib/types";

type TabKey = "fakulte" | "bolum" | "ders" | "ogrenci" | "akademisyen";

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseTabParam(raw: string | null): TabKey {
  if (
    raw === "fakulte" ||
    raw === "bolum" ||
    raw === "ders" ||
    raw === "ogrenci" ||
    raw === "akademisyen"
  ) {
    return raw;
  }
  return "fakulte";
}

function YoneticiAkademikContent() {
  const searchParams = useSearchParams();
  const [selectedTab, setSelectedTab] = useState<TabKey | null>(null);
  const tab = selectedTab ?? parseTabParam(searchParams.get("tab"));
  const setTab = (next: TabKey) => setSelectedTab(next);
  const [fakulteler, setFakulteler] = useState<FakulteSatiri[]>([]);
  const [bolumler, setBolumler] = useState<BolumSatiri[]>([]);
  const [dersler, setDersler] = useState<DersSatiri[]>([]);
  const [ogrenciler, setOgrenciler] = useState<OgrenciSatiri[]>([]);
  const [akademisyenler, setAkademisyenler] = useState<AkademisyenSatiri[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [dersBolumTab, setDersBolumTab] = useState<BolumTabKey>("grouped");
  const [dersSinifFiltre, setDersSinifFiltre] = useState<SinifFiltre>("all");
  const [dersArama, setDersArama] = useState("");

  const [ogrBolumTab, setOgrBolumTab] = useState<BolumTabKey>("grouped");
  const [ogrSinifFiltre, setOgrSinifFiltre] = useState<SinifFiltre>("all");
  const [ogrArama, setOgrArama] = useState("");

  const [akadBolumTab, setAkadBolumTab] = useState<BolumTabKey>("grouped");
  const [akadArama, setAkadArama] = useState("");

  // Form states
  const [fakulteAdi, setFakulteAdi] = useState("");
  const [binaKodu, setBinaKodu] = useState("");

  const [bolumAdi, setBolumAdi] = useState("");
  const [bolumFakulteKodu, setBolumFakulteKodu] = useState("");

  const [dersKodu, setDersKodu] = useState("");
  const [dersAdi, setDersAdi] = useState("");
  const [kredi, setKredi] = useState("3");
  const [akts, setAkts] = useState("5");
  const [zorunluMu, setZorunluMu] = useState(true);
  const [dersBolumKodu, setDersBolumKodu] = useState("");

  const [ogrenciNo, setOgrenciNo] = useState("");
  const [ad, setAd] = useState("");
  const [soyad, setSoyad] = useState("");
  const [dogumTarihi, setDogumTarihi] = useState("");
  const [kayitTarihi, setKayitTarihi] = useState(() => todayIsoDate());
  const [ilkSifre, setIlkSifre] = useState("123456");
  const [otomatikDersKaydi, setOtomatikDersKaydi] = useState(true);
  const [sinif, setSinif] = useState("1");
  const [ogrBolumKodu, setOgrBolumKodu] = useState("");
  const ogrFormRef = useRef<HTMLFormElement | null>(null);
  const ogrNoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    async function run() {
      try {
        const [fRes, bRes, dRes, oRes, aRes] = await Promise.all([
          fetch("/api/yonetici/fakulte"),
          fetch("/api/yonetici/bolum"),
          fetch("/api/yonetici/ders"),
          fetch("/api/yonetici/ogrenci"),
          fetch("/api/yonetici/akademisyen"),
        ]);

        const [fData, bData, dData, oData, aData] = (await Promise.all([
          fRes.json(),
          bRes.json(),
          dRes.json(),
          oRes.json(),
          aRes.json(),
        ])) as [
          { rows?: FakulteSatiri[] },
          { rows?: BolumSatiri[] },
          { rows?: DersSatiri[] },
          { rows?: OgrenciSatiri[] },
          { rows?: AkademisyenSatiri[] },
        ];

        if (!active) return;
        const fRows = fData.rows ?? [];
        const bRows = bData.rows ?? [];
        setFakulteler(fRows);
        setBolumler(bRows);
        setDersler(dData.rows ?? []);
        setOgrenciler(oData.rows ?? []);
        setAkademisyenler(aData.rows ?? []);

        if (fRows.length > 0) {
          setBolumFakulteKodu((prev) => prev || String(fRows[0].fakultekodu));
        }
        if (bRows.length > 0) {
          setDersBolumKodu((prev) => prev || String(bRows[0].bolumkodu));
          setOgrBolumKodu((prev) => prev || String(bRows[0].bolumkodu));
        }
      } catch {
        if (active) {
          setToast({ type: "error", text: "Akademik veriler yüklenemedi." });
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

  async function submitPost(url: string, payload: unknown, onReset: () => void) {
    setSubmitting(true);
    setToast(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setToast({ type: "error", text: data.error ?? "Kayıt eklenemedi." });
        return;
      }
      setToast({ type: "success", text: data.message ?? "Kayıt eklendi." });
      onReset();
      setRefreshTick((t) => t + 1);
    } catch {
      setToast({ type: "error", text: "Sunucuya bağlanılamadı." });
    } finally {
      setSubmitting(false);
    }
  }

  function handleAddFakulte(e: FormEvent) {
    e.preventDefault();
    void submitPost(
      "/api/yonetici/fakulte",
      { fakulteAdi, binaKodu },
      () => {
        setFakulteAdi("");
        setBinaKodu("");
      }
    );
  }

  function handleAddBolum(e: FormEvent) {
    e.preventDefault();
    void submitPost(
      "/api/yonetici/bolum",
      { bolumAdi, fakulteKodu: Number(bolumFakulteKodu) },
      () => setBolumAdi("")
    );
  }

  function handleAddDers(e: FormEvent) {
    e.preventDefault();
    void submitPost(
      "/api/yonetici/ders",
      {
        dersKodu,
        dersAdi,
        kredi: Number(kredi),
        akts: Number(akts),
        zorunluMu,
        bolumKodu: Number(dersBolumKodu),
      },
      () => {
        setDersKodu("");
        setDersAdi("");
      }
    );
  }

  function handleAddOgrenci(e: FormEvent) {
    e.preventDefault();
    void submitPost(
      "/api/yonetici/ogrenci",
      {
        ogrenciNo: Number(ogrenciNo),
        ad,
        soyad,
        dogumTarihi: dogumTarihi || null,
        kayitTarihi: kayitTarihi || todayIsoDate(),
        sinif: Number(sinif),
        bolumKodu: Number(ogrBolumKodu),
        sifre: ilkSifre.trim() || "123456",
        otomatikDersKaydi,
      },
      () => {
        setOgrenciNo("");
        setAd("");
        setSoyad("");
        setDogumTarihi("");
        setKayitTarihi(todayIsoDate());
        setIlkSifre("123456");
        setOtomatikDersKaydi(true);
      }
    );
  }

  function handleOpenNewStudentForm() {
    setTab("ogrenci");
    window.setTimeout(() => {
      ogrFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      ogrNoInputRef.current?.focus();
    }, 50);
  }

  if (loading) return <LoadingState label="Akademik yönetim yükleniyor..." />;

  const dq = dersArama.trim().toLowerCase();
  const dersSinifVeArama = dersler.filter((d) => {
    if (dersSinifFiltre !== "all" && dersSinifi(d.derskodu) !== dersSinifFiltre) {
      return false;
    }
    if (!dq) return true;
    return (
      d.derskodu.toLowerCase().includes(dq) ||
      d.dersadi.toLowerCase().includes(dq)
    );
  });
  const dersBolumTabs = buildBolumTabs(dersler, dersSinifVeArama);
  const filtrelenenDersler =
    dersBolumTab === "grouped"
      ? dersSinifVeArama
      : dersSinifVeArama.filter((d) => d.bolumadi === dersBolumTab);
  const dersGruplari = groupByBolum(filtrelenenDersler);

  const oq = ogrArama.trim().toLowerCase();
  const ogrSinifVeArama = ogrenciler.filter((o) => {
    if (ogrSinifFiltre !== "all" && o.sinif !== ogrSinifFiltre) return false;
    if (!oq) return true;
    return (
      String(o.ogrencino).includes(oq) ||
      `${o.ad} ${o.soyad}`.toLowerCase().includes(oq)
    );
  });
  const ogrBolumTabs = buildBolumTabs(ogrenciler, ogrSinifVeArama);
  const filtrelenenOgrenciler =
    ogrBolumTab === "grouped"
      ? ogrSinifVeArama
      : ogrSinifVeArama.filter((o) => o.bolumadi === ogrBolumTab);
  const ogrGruplari = groupByBolum(filtrelenenOgrenciler);

  const aq = akadArama.trim().toLowerCase();
  const akadAramaFiltreli = akademisyenler.filter((a) => {
    if (!aq) return true;
    return (
      String(a.sicilno).includes(aq) ||
      `${a.unvan} ${a.ad} ${a.soyad}`.toLowerCase().includes(aq) ||
      a.kullaniciadi.toLowerCase().includes(aq) ||
      a.kurumsaleposta.toLowerCase().includes(aq)
    );
  });
  const akadBolumTabs = buildBolumTabs(akademisyenler, akadAramaFiltreli);
  const filtrelenenAkademisyenler =
    akadBolumTab === "grouped"
      ? akadAramaFiltreli
      : akadAramaFiltreli.filter((a) => a.bolumadi === akadBolumTab);
  const akadGruplari = groupByBolum(filtrelenenAkademisyenler);

  function renderDersTable(list: DersSatiri[]) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
            <tr>
              <th className="px-5 py-3">Ders Kodu</th>
              <th className="px-4 py-3">Ders Adı</th>
              <th className="px-4 py-3">Bölüm</th>
              <th className="px-3 py-3 text-center">Tür</th>
              <th className="px-3 py-3 text-center">Kredi / AKTS</th>
              <th className="px-5 py-3 text-right">Kayıtlı</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
            {list.map((d) => (
              <tr key={d.derskodu} className="hover:bg-slate-50/70 dark:hover:bg-[#13294B]/40">
                <td className="px-5 py-3 font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                  {d.derskodu}
                </td>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                  {d.dersadi}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                  {d.bolumadi}
                </td>
                <td className="px-3 py-3 text-center">
                  <StatusBadge kind={d.zorunlumu ? "zorunlu" : "secmeli"} />
                </td>
                <td className="px-3 py-3 text-center tabular-nums dark:text-slate-200">
                  {d.kredi} / {d.akts}
                </td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums dark:text-white">
                  {d.kayitsayisi}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  function renderOgrenciTable(list: OgrenciSatiri[]) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
            <tr>
              <th className="px-5 py-3">Öğrenci No</th>
              <th className="px-4 py-3">Ad Soyad</th>
              <th className="px-4 py-3">Bölüm</th>
              <th className="px-3 py-3 text-center">Sınıf</th>
              <th className="px-3 py-3 text-right">AGNO</th>
              <th className="px-3 py-3 text-center">Ders</th>
              <th className="px-4 py-3">Kayıt Tarihi</th>
              <th className="px-5 py-3 text-right">Hesap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
            {list.map((o) => (
              <tr key={o.ogrencino} className="hover:bg-slate-50/70 dark:hover:bg-[#13294B]/40">
                <td className="px-5 py-3 font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                  {o.ogrencino}
                </td>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                  {o.ad} {o.soyad}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                  {o.bolumadi}
                </td>
                <td className="px-3 py-3 text-center dark:text-slate-300">
                  {o.sinif}. Sınıf
                </td>
                <td className="px-3 py-3 text-right font-bold tabular-nums dark:text-white">
                  {formatNumber(o.agno, 2)}
                </td>
                <td className="px-3 py-3 text-center tabular-nums dark:text-slate-200">
                  {o.derssayisi}
                </td>
                <td className="px-4 py-3 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {formatDateTR(o.kayittarihi)}
                </td>
                <td className="px-5 py-3 text-right">
                  <StatusBadge kind={o.aktifmi ? "aktif" : "pasif"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  function renderAkademisyenTable(list: AkademisyenSatiri[]) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
            <tr>
              <th className="px-5 py-3">Sicil No</th>
              <th className="px-4 py-3">Unvan &amp; Ad Soyad</th>
              <th className="px-4 py-3">Kullanıcı Adı</th>
              <th className="px-4 py-3">E-posta</th>
              <th className="px-3 py-3 text-center">Verdiği Ders</th>
              <th className="px-5 py-3 text-right">Hesap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
            {list.map((a) => (
              <tr key={a.sicilno} className="hover:bg-slate-50/70 dark:hover:bg-[#13294B]/40">
                <td className="px-5 py-3 font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                  {a.sicilno}
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {a.unvan} {a.ad} {a.soyad}
                  </p>
                  {a.brans && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {a.brans}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                  {a.kullaniciadi}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                  {a.kurumsaleposta}
                </td>
                <td className="px-3 py-3 text-center font-bold tabular-nums dark:text-white">
                  {a.derssayisi}
                </td>
                <td className="px-5 py-3 text-right">
                  <StatusBadge kind={a.aktifmi ? "aktif" : "pasif"} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const tabs: { key: TabKey; label: string; count: number; icon: typeof Building2 }[] = [
    { key: "fakulte", label: "Fakülteler", count: fakulteler.length, icon: Building2 },
    { key: "bolum", label: "Bölümler", count: bolumler.length, icon: Layers },
    { key: "ders", label: "Dersler", count: dersler.length, icon: BookOpen },
    { key: "ogrenci", label: "Öğrenciler", count: ogrenciler.length, icon: GraduationCap },
    { key: "akademisyen", label: "Akademisyenler", count: akademisyenler.length, icon: UserCheck },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
            Akademik Yönetim (CRUD)
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Yeni Fakülte, Bölüm, Ders veya Öğrenci ekleyin ve mevcut veritabanı kayıtlarını yönetin.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNewStudentForm}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#C8102E] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#A60D26]"
        >
          <Plus className="h-4 w-4" />
          Yeni Öğrenci Ekle
        </button>
      </div>

      {/* Sekmeler */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "border-[#0B1F3A] bg-[#0B1F3A] text-white shadow-xs dark:border-[#C8102E] dark:bg-[#C8102E]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#1E3250] dark:bg-[#0F1D33] dark:text-slate-200 dark:hover:bg-[#13294B]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600 dark:bg-[#081529] dark:text-slate-300"
                }`}
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />

      {/* FAKÜLTELER */}
      {tab === "fakulte" && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddFakulte}
            className="rounded-xl border border-slate-200 border-t-[3px] border-t-[#0B1F3A] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:border-t-sky-400 dark:bg-[#0F1D33]"
          >
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
              Yeni Fakülte Ekle
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Fakülte Adı
                </label>
                <input
                  type="text"
                  required
                  value={fakulteAdi}
                  onChange={(e) => setFakulteAdi(e.target.value)}
                  placeholder="Örn: Mühendislik Fakültesi"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Bina Kodu
                </label>
                <input
                  type="text"
                  value={binaKodu}
                  onChange={(e) => setBinaKodu(e.target.value)}
                  placeholder="Örn: MUH-A"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#13294B] disabled:opacity-60 dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
              >
                <Plus className="h-4 w-4" />
                {submitting ? "Ekleniyor..." : "Fakülte Ekle"}
              </button>
            </div>
          </form>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
                <tr>
                  <th className="px-5 py-3">Kod</th>
                  <th className="px-4 py-3">Fakülte Adı</th>
                  <th className="px-4 py-3">Bina Kodu</th>
                  <th className="px-5 py-3 text-right">Bölüm Sayısı</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
                {fakulteler.map((f) => (
                  <tr key={f.fakultekodu} className="hover:bg-slate-50/70 dark:hover:bg-[#13294B]/40">
                    <td className="px-5 py-3 font-mono text-xs font-bold text-slate-700 dark:text-sky-300">
                      #{f.fakultekodu}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {f.fakulteadi}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {f.binakodu ?? "—"}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-700 tabular-nums dark:text-slate-200">
                      {f.bolumsayisi}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BÖLÜMLER */}
      {tab === "bolum" && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddBolum}
            className="rounded-xl border border-slate-200 border-t-[3px] border-t-[#0B1F3A] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:border-t-sky-400 dark:bg-[#0F1D33]"
          >
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
              Yeni Bölüm Ekle
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Bölüm Adı
                </label>
                <input
                  type="text"
                  required
                  value={bolumAdi}
                  onChange={(e) => setBolumAdi(e.target.value)}
                  placeholder="Örn: Bilgisayar Mühendisliği"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Bağlı Fakülte
                </label>
                <select
                  required
                  value={bolumFakulteKodu}
                  onChange={(e) => setBolumFakulteKodu(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                >
                  {fakulteler.map((f) => (
                    <option key={f.fakultekodu} value={f.fakultekodu}>
                      {f.fakulteadi}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#13294B] disabled:opacity-60 dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
              >
                <Plus className="h-4 w-4" />
                {submitting ? "Ekleniyor..." : "Bölüm Ekle"}
              </button>
            </div>
          </form>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
                <tr>
                  <th className="px-5 py-3">Kod</th>
                  <th className="px-4 py-3">Bölüm Adı</th>
                  <th className="px-4 py-3">Fakülte</th>
                  <th className="px-3 py-3 text-center">Öğrenci</th>
                  <th className="px-3 py-3 text-center">Akademisyen</th>
                  <th className="px-5 py-3 text-right">Ders</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
                {bolumler.map((b) => (
                  <tr key={b.bolumkodu} className="hover:bg-slate-50/70 dark:hover:bg-[#13294B]/40">
                    <td className="px-5 py-3 font-mono text-xs font-bold text-slate-700 dark:text-sky-300">
                      #{b.bolumkodu}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {b.bolumadi}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {b.fakulteadi}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums dark:text-slate-200">
                      {b.ogrencisayisi}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums dark:text-slate-200">
                      {b.akademisyensayisi}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums dark:text-slate-200">
                      {b.derssayisi}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DERSLER */}
      {tab === "ders" && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddDers}
            className="rounded-xl border border-slate-200 border-t-[3px] border-t-[#0B1F3A] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:border-t-sky-400 dark:bg-[#0F1D33]"
          >
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
              Yeni Ders Ekle
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Ders Kodu
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={dersKodu}
                  onChange={(e) => setDersKodu(e.target.value)}
                  placeholder="ABM3101"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm uppercase outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Ders Adı
                </label>
                <input
                  type="text"
                  required
                  value={dersAdi}
                  onChange={(e) => setDersAdi(e.target.value)}
                  placeholder="Örn: İşletim Sistemleri"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Kredi
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={15}
                  value={kredi}
                  onChange={(e) => setKredi(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  AKTS
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={30}
                  value={akts}
                  onChange={(e) => setAkts(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Bölüm
                </label>
                <select
                  required
                  value={dersBolumKodu}
                  onChange={(e) => setDersBolumKodu(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                >
                  {bolumler.map((b) => (
                    <option key={b.bolumkodu} value={b.bolumkodu}>
                      {b.bolumadi}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={zorunluMu}
                  onChange={(e) => setZorunluMu(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0B1F3A]"
                />
                Zorunlu Ders
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#13294B] disabled:opacity-60 dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
              >
                <Plus className="h-4 w-4" />
                {submitting ? "Ekleniyor..." : "Ders Ekle"}
              </button>
            </div>
          </form>

          <div className="space-y-4">
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                  Ders Listesi ({filtrelenenDersler.length})
                </h3>
                <div className="flex flex-wrap items-center gap-2.5">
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
                  <SinifFiltreBar value={dersSinifFiltre} onChange={setDersSinifFiltre} />
                </div>
              </div>
              <BolumTabsBar
                tabs={dersBolumTabs}
                totalCount={dersSinifVeArama.length}
                value={dersBolumTab}
                onChange={setDersBolumTab}
              />
            </div>

            {filtrelenenDersler.length === 0 ? (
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
                {renderDersTable(filtrelenenDersler)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ÖĞRENCİLER */}
      {tab === "ogrenci" && (
        <div className="space-y-5">
          <form
            ref={ogrFormRef}
            onSubmit={handleAddOgrenci}
            className="rounded-xl border border-slate-200 border-t-[3px] border-t-[#C8102E] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:border-t-[#C8102E] dark:bg-[#0F1D33]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                  + Yeni Öğrenci Ekle
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Öğrenci hesabı ve kaydı yalnızca Yönetici tarafından tek atomik işlemde oluşturulur.
                </p>
              </div>
              <span className="rounded-full bg-[#0B1F3A]/8 px-3 py-1 text-xs font-semibold text-[#0B1F3A] dark:bg-sky-400/15 dark:text-sky-200">
                Giriş Kullanıcı Adı = Öğrenci No
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Bölüm Seçimi
                </label>
                <select
                  required
                  value={ogrBolumKodu}
                  onChange={(e) => setOgrBolumKodu(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                >
                  {bolumler.map((b) => (
                    <option key={b.bolumkodu} value={b.bolumkodu}>
                      {b.bolumadi} ({b.fakulteadi})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Sınıf
                </label>
                <select
                  value={sinif}
                  onChange={(e) => setSinif(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                >
                  {[1, 2, 3, 4].map((s) => (
                    <option key={s} value={s}>
                      {s}. Sınıf
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Öğrenci Numarası
                </label>
                <input
                  ref={ogrNoInputRef}
                  type="number"
                  required
                  value={ogrenciNo}
                  onChange={(e) => setOgrenciNo(e.target.value)}
                  placeholder="240541010"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Ad
                </label>
                <input
                  type="text"
                  required
                  value={ad}
                  onChange={(e) => setAd(e.target.value)}
                  placeholder="Örn: Deniz"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Soyad
                </label>
                <input
                  type="text"
                  required
                  value={soyad}
                  onChange={(e) => setSoyad(e.target.value)}
                  placeholder="Örn: Aksoy"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Kayıt Tarihi
                </label>
                <input
                  type="date"
                  required
                  value={kayitTarihi}
                  onChange={(e) => setKayitTarihi(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  İlk Giriş Şifresi
                </label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={ilkSifre}
                  onChange={(e) => setIlkSifre(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase dark:text-slate-300">
                  Doğum Tarihi (Opsiyonel)
                </label>
                <input
                  type="date"
                  value={dogumTarihi}
                  onChange={(e) => setDogumTarihi(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0B1F3A] dark:border-[#2B4263] dark:bg-[#081529] dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700 sm:mt-5 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={otomatikDersKaydi}
                    onChange={(e) => setOtomatikDersKaydi(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#0B1F3A]"
                  />
                  <span>
                    Seçilen bölüm ve sınıfın 2026-2027 Güz derslerine otomatik kaydet (Onaylı)
                  </span>
                </label>
              </div>

              <div className="flex justify-end sm:mt-5">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#13294B] disabled:opacity-60 dark:bg-[#C8102E] dark:hover:bg-[#A60D26]"
                >
                  <Plus className="h-4 w-4" />
                  {submitting ? "Ekleniyor..." : "Öğrenciyi Kaydet"}
                </button>
              </div>
            </div>
          </form>

          <div className="space-y-4">
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                  Öğrenci Listesi ({filtrelenenOgrenciler.length})
                </h3>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative w-full sm:w-56">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={ogrArama}
                      onChange={(e) => setOgrArama(e.target.value)}
                      placeholder="Öğrenci no veya ad ara..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#0B1F3A] dark:border-[#243B5E] dark:bg-[#081529] dark:text-white"
                    />
                  </div>
                  <SinifFiltreBar value={ogrSinifFiltre} onChange={setOgrSinifFiltre} />
                </div>
              </div>
              <BolumTabsBar
                tabs={ogrBolumTabs}
                totalCount={ogrSinifVeArama.length}
                value={ogrBolumTab}
                onChange={setOgrBolumTab}
              />
            </div>

            {filtrelenenOgrenciler.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-[#1E3250] dark:bg-[#0F1D33] dark:text-slate-400">
                Seçili kriterlere uygun öğrenci bulunamadı.
              </div>
            ) : ogrBolumTab === "grouped" ? (
              <div className="space-y-4">
                {ogrGruplari.map((g) => (
                  <BolumAccordionCard
                    key={g.bolumadi}
                    bolumadi={g.bolumadi}
                    fakulteadi={g.fakulteadi}
                    count={g.items.length}
                    unitLabel="Öğrenci"
                  >
                    {renderOgrenciTable(g.items)}
                  </BolumAccordionCard>
                ))}
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
                {renderOgrenciTable(filtrelenenOgrenciler)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* AKADEMİSYENLER */}
      {tab === "akademisyen" && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                Akademisyen Listesi ({filtrelenenAkademisyenler.length})
              </h3>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={akadArama}
                  onChange={(e) => setAkadArama(e.target.value)}
                  placeholder="Sicil, ad soyad veya e-posta ara..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#0B1F3A] dark:border-[#243B5E] dark:bg-[#081529] dark:text-white"
                />
              </div>
            </div>
            <BolumTabsBar
              tabs={akadBolumTabs}
              totalCount={akadAramaFiltreli.length}
              value={akadBolumTab}
              onChange={setAkadBolumTab}
            />
          </div>

          {filtrelenenAkademisyenler.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-[#1E3250] dark:bg-[#0F1D33] dark:text-slate-400">
              Seçili kriterlere uygun akademisyen bulunamadı.
            </div>
          ) : akadBolumTab === "grouped" ? (
            <div className="space-y-4">
              {akadGruplari.map((g) => (
                <BolumAccordionCard
                  key={g.bolumadi}
                  bolumadi={g.bolumadi}
                  fakulteadi={g.fakulteadi}
                  count={g.items.length}
                  unitLabel="Akademisyen"
                >
                  {renderAkademisyenTable(g.items)}
                </BolumAccordionCard>
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
              {renderAkademisyenTable(filtrelenenAkademisyenler)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function YoneticiAkademikPage() {
  return (
    <Suspense fallback={<LoadingState label="Akademik yönetim yükleniyor..." />}>
      <YoneticiAkademikContent />
    </Suspense>
  );
}
