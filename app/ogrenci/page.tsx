"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  CalendarX,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  MapPin,
  PlusCircle,
  Radio,
  User,
  UserCheck,
  UserCog,
  X,
} from "lucide-react";
import { CourseTypeBadge } from "@/components/ui/Badge";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { siteConfig } from "@/lib/config";
import { formatDateTR, formatNumber } from "@/lib/format";
import { findNextClass } from "@/lib/next-class";
import type { OgrenciOzet, ProgramSatiri } from "@/lib/types";

export default function OgrenciDashboardPage() {
  const [ozet, setOzet] = useState<OgrenciOzet | null>(null);
  const [programRows, setProgramRows] = useState<ProgramSatiri[]>([]);
  const [now, setNow] = useState<Date>(() => new Date());
  const [loading, setLoading] = useState(true);
  const [showInfoBar, setShowInfoBar] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [ozetRes, progRes] = await Promise.all([
          fetch("/api/ogrenci/ozet"),
          fetch("/api/ogrenci/program"),
        ]);
        const ozetData = (await ozetRes.json()) as OgrenciOzet & { error?: string };
        const progData = (await progRes.json()) as {
          rows?: ProgramSatiri[];
          error?: string;
        };

        if (!active) return;
        if (!ozetRes.ok) {
          setToast({ type: "error", text: ozetData.error ?? "Özet alınamadı." });
          return;
        }
        setOzet(ozetData);
        setProgramRows(progData.rows ?? []);
      } catch {
        if (active) {
          setToast({
            type: "error",
            text: "Veriler yüklenirken bağlantı hatası oluştu.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();

    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  if (loading) return <LoadingState label="Öğrenci özetiniz yükleniyor..." />;

  if (!ozet) {
    return (
      <div className="space-y-4">
        <Toast message={toast} />
      </div>
    );
  }

  const { profil, istatistik, onayBekleyen, onayliDers, danisman } = ozet;
  const nextClass = findNextClass(programRows, now);

  // Yalnızca temel kimlik ve akademik durum kartları (modül tekrarları yok)
  const coreCards = [
    {
      title: "Öğrenci Kimliği",
      accent: "border-t-[#0B1F3A] dark:border-t-sky-400",
      iconBg:
        "bg-[#0B1F3A]/8 text-[#0B1F3A] dark:bg-sky-500/15 dark:text-sky-300",
      icon: UserCheck,
      primary: `${profil.ad} ${profil.soyad}`,
      lines: [
        `Öğrenci No: ${profil.ogrencino}`,
        `Kullanıcı Adı: ${profil.kullaniciadi ?? profil.ogrencino}`,
      ],
    },
    {
      title: "Program Bilgisi",
      accent: "border-t-[#C8102E]",
      iconBg:
        "bg-[#C8102E]/10 text-[#C8102E] dark:bg-[#C8102E]/20 dark:text-rose-300",
      icon: Building2,
      primary: profil.bolumadi,
      lines: [profil.fakulteadi, `${profil.sinif}. Sınıf (Lisans)`],
    },
    {
      title: "Öğrenim Durumu & AGNO",
      accent: "border-t-emerald-600 dark:border-t-emerald-400",
      iconBg:
        "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
      icon: GraduationCap,
      primary: `AGNO: ${formatNumber(profil.agno, 2)} / 4.00`,
      lines: [
        `Kayıt Tarihi: ${formatDateTR(profil.kayittarihi)}`,
        `Durum: ${profil.aktifmi === false ? "Pasif" : "Aktif Öğrenci"}`,
      ],
    },
    {
      title: "AKTS Bilgisi",
      accent: "border-t-slate-600 dark:border-t-slate-400",
      iconBg: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
      icon: Layers,
      primary: `${istatistik.toplamakts} / 30 AKTS`,
      lines: [
        `Alınan: ${istatistik.toplamakts} AKTS (${istatistik.toplamders} ders)`,
        `Kazanılan: ${istatistik.kazanilanakts} AKTS`,
      ],
    },
    {
      title: "Danışman",
      accent: "border-t-[#0B1F3A] dark:border-t-sky-400",
      iconBg:
        "bg-[#0B1F3A]/8 text-[#0B1F3A] dark:bg-sky-500/15 dark:text-sky-300",
      icon: UserCog,
      primary: danisman ? danisman.adsoyad : "Atanmadı",
      lines: danisman
        ? [danisman.bolumadi, danisman.kurumsaleposta]
        : ["Danışman bilgisi bulunamadı"],
    },
  ];

  const quickLinks = [
    {
      href: "/ogrenci/transkript",
      title: "Transkript Bilgisi",
      desc: "Tüm derslerin vize, final, bütünleme, ortalama, harf notu ve resmi PDF dökümü.",
      icon: FileSpreadsheet,
      badge: `${istatistik.toplamders} Ders`,
    },
    {
      href: "/ogrenci/program",
      title: "Haftalık Ders Programı",
      desc: "Şube 2 bazlı Teorik/Lab ders saatleri, öğretim elemanları, derslikler ve PDF dökümü.",
      icon: Calendar,
      badge: "Şube 2",
    },
    {
      href: "/ogrenci/ders-kayit",
      title: "Ders Kayıt Süreçleri",
      desc: "Danışman onay durumu takibi, yeni ders ekleme ve notsuz ders bırakma işlemleri.",
      icon: PlusCircle,
      badge: `${onayliDers} Onaylı`,
    },
    {
      href: "/ogrenci/devamsizlik",
      title: "Devamsızlık Durumu",
      desc: "Ders bazlı toplam devamsızlık saatleri ve tarih sıralı devamsızlık kayıtları.",
      icon: CalendarX,
      badge: `${ozet.devamsizlik.toplam} Saat`,
    },
  ];

  return (
    <div className="space-y-6">
      <Toast message={toast} onClose={() => setToast(null)} />

      {/* Kapatılabilir Kurumsal Bilgilendirme Çubuğu */}
      {showInfoBar && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#0B1F3A]/20 border-l-4 border-l-[#C8102E] bg-white px-4 py-3 text-sm text-slate-800 shadow-xs dark:border-[#1E3250] dark:border-l-[#C8102E] dark:bg-[#0F1D33] dark:text-slate-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B1F3A] dark:text-sky-400" />
            <p className="text-xs sm:text-sm">
              <strong className="font-bold text-[#0B1F3A] dark:text-white">
                Bilgilendirme:
              </strong>{" "}
              {siteConfig.academicYear} {siteConfig.term} Döneminde{" "}
              <strong className="font-bold text-[#0B1F3A] dark:text-white">
                {onayliDers}
              </strong>{" "}
              adet onaylı ders kaydınız mevcut
              {onayBekleyen > 0
                ? `, ${onayBekleyen} adet dersiniz danışman onayı bekliyor.`
                : "."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowInfoBar(false)}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="Bilgilendirmeyi kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Başlık */}
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-[#0B1F3A] dark:text-white">
          Öğrenci Genel Bakış
        </h1>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
          {profil.fakulteadi} · {profil.bolumadi}
        </p>
      </div>

      {/* 5 Temel Kimlik / Akademik Durum Kartı */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {coreCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`rounded-xl border border-slate-200 border-t-[3px] bg-white p-4.5 shadow-xs transition hover:shadow-sm dark:border-[#1E3250] dark:bg-[#0F1D33] ${card.accent}`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.iconBg}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    {card.title}
                  </p>
                  <p className="mt-1 truncate text-sm font-extrabold text-[#0B1F3A] tabular-nums dark:text-white">
                    {card.primary}
                  </p>
                  <div className="mt-1.5 space-y-0.5 text-xs text-slate-600 dark:text-slate-300">
                    {card.lines.map((line, i) => (
                      <p key={i} className="truncate" title={line}>
                        {line}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sıradaki Ders Bölümü (Europe/Istanbul anlık gün/saat & Şube 2) */}
      <section className="rounded-xl border border-slate-200 border-l-4 border-l-[#C8102E] bg-white p-5 shadow-xs dark:border-[#1E3250] dark:border-l-[#C8102E] dark:bg-[#0F1D33]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1F3A] px-2.5 py-0.5 text-[11px] font-bold text-white dark:bg-[#13294B]">
                <Clock className="h-3 w-3 text-[#C8102E]" />
                Sıradaki Ders (Şube 2)
              </span>
              {nextClass && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    nextClass.state === "ongoing"
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : nextClass.state === "today"
                        ? "bg-[#C8102E]/10 text-[#C8102E] ring-1 ring-[#C8102E]/25 dark:bg-[#C8102E]/20 dark:text-rose-200"
                        : "bg-slate-100 text-slate-700 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-600"
                  }`}
                >
                  {nextClass.state === "ongoing" && (
                    <Radio className="h-3 w-3 animate-pulse" />
                  )}
                  {nextClass.statusLabel}
                </span>
              )}
            </div>

            {nextClass ? (
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-[#0B1F3A] dark:text-sky-300">
                    {nextClass.row.derskodu}
                  </span>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {nextClass.row.dersadi}
                  </h2>
                  <CourseTypeBadge tur={nextClass.row.dersturu} />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3A] dark:text-slate-200">
                    <Calendar className="h-3.5 w-3.5 text-[#C8102E]" />
                    {nextClass.row.gun} · {nextClass.row.baslangic}–{nextClass.row.bitis}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {nextClass.row.derslikkodu}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    {nextClass.row.ogretimelemani}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Şube 2 için kayıtlı ders programı oturumu bulunamadı.
              </p>
            )}
          </div>

          <Link
            href="/ogrenci/program"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#13294B] md:self-center dark:bg-[#13294B] dark:hover:bg-[#1C3B6B]"
          >
            Tüm Programı Gör
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Hızlı Erişim Modülleri */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="h-4 w-1 rounded-full bg-[#C8102E]" />
          <h2 className="text-sm font-extrabold tracking-wide text-[#0B1F3A] uppercase dark:text-white">
            Hızlı Erişim
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#0B1F3A] hover:shadow-sm dark:border-[#1E3250] dark:bg-[#0F1D33] dark:hover:border-sky-400/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B1F3A]/8 text-[#0B1F3A] transition group-hover:bg-[#0B1F3A] group-hover:text-white dark:bg-sky-500/15 dark:text-sky-300 dark:group-hover:bg-[#C8102E] dark:group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-[#F3F5F8] px-2.5 py-0.5 text-[11px] font-bold text-[#0B1F3A] ring-1 ring-slate-200 dark:bg-[#081529] dark:text-slate-200 dark:ring-[#1E3250]">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-sm font-bold text-[#0B1F3A] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-1 text-xs font-bold text-[#C8102E] dark:text-rose-300">
                  <span>Modüle Git</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
