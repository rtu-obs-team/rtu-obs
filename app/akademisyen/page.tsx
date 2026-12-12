"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Mail,
  MapPin,
  Users,
} from "lucide-react";
import {
  CourseTypeBadge,
  DurumBadge,
  GradeBadge,
  StatusBadge,
} from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Toast, type ToastMessage } from "@/components/ui/Toast";
import { GUNLER } from "@/lib/config";
import { formatNumber } from "@/lib/format";
import type {
  AkademisyenDersi,
  AkademisyenProfil,
  DersOgrencisi,
  ProgramSatiri,
} from "@/lib/types";

export default function AkademisyenDashboardPage() {
  const [profil, setProfil] = useState<AkademisyenProfil | null>(null);
  const [dersler, setDersler] = useState<AkademisyenDersi[]>([]);
  const [program, setProgram] = useState<ProgramSatiri[]>([]);
  const [selectedDers, setSelectedDers] = useState<string>("");
  const [ogrenciler, setOgrenciler] = useState<DersOgrencisi[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/akademisyen/dersler");
        const data = (await res.json()) as {
          profil?: AkademisyenProfil;
          dersler?: AkademisyenDersi[];
          program?: ProgramSatiri[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setToast({ type: "error", text: data.error ?? "Dersler alınamadı." });
          return;
        }
        setProfil(data.profil ?? null);
        const dList = data.dersler ?? [];
        setDersler(dList);
        setProgram(data.program ?? []);
        if (dList.length > 0) {
          setSelectedDers(dList[0].derskodu);
        }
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

  useEffect(() => {
    if (!selectedDers) return;
    let active = true;
    async function loadStudents() {
      setLoadingStudents(true);
      try {
        const res = await fetch(
          `/api/akademisyen/notlar?dersKodu=${encodeURIComponent(selectedDers)}`
        );
        const data = (await res.json()) as {
          ogrenciler?: DersOgrencisi[];
          error?: string;
        };
        if (!active) return;
        if (res.ok) {
          setOgrenciler(data.ogrenciler ?? []);
        }
      } finally {
        if (active) setLoadingStudents(false);
      }
    }
    void loadStudents();
    return () => {
      active = false;
    };
  }, [selectedDers]);

  if (loading) return <LoadingState label="Akademisyen paneli yükleniyor..." />;

  return (
    <div className="space-y-6">
      <Toast message={toast} onClose={() => setToast(null)} />

      {profil && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 border-t-[3px] border-t-[#C8102E] bg-gradient-to-r from-[#0B1F3A] to-[#13294B] p-6 text-white shadow-sm sm:flex-row sm:items-center">
          <div>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white ring-1 ring-white/25">
              {profil.bolumadi}
            </span>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight">
              {profil.unvan} {profil.ad} {profil.soyad}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-300">
              <span>Sicil No: {profil.sicilno}</span>
              {profil.brans && <span>· Branş: {profil.brans}</span>}
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5 text-slate-200" />
                {profil.kurumsaleposta}
              </span>
            </p>
          </div>

          <Link
            href="/akademisyen/notlar"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#C8102E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#A60D26]"
          >
            Not Girişi ve Sonuçlandırma
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* Verdiği Dersler */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#0B1F3A] dark:text-white">
            Verdiğiniz Dersler ({dersler.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Öğrenci listesini görmek için bir ders kartı seçin
          </p>
        </div>

        {dersler.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Atanmış ders bulunamadı"
            description="Bu dönem için ders programınızda tanımlı bir ders oturumu bulunmuyor."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {dersler.map((d) => {
              const active = d.derskodu === selectedDers;
              return (
                <button
                  key={d.derskodu}
                  type="button"
                  onClick={() => setSelectedDers(d.derskodu)}
                  className={`rounded-xl border border-t-[3px] p-5 text-left transition ${
                    active
                      ? "border-slate-300 border-t-[#C8102E] bg-white ring-2 ring-[#0B1F3A]/15 shadow-sm dark:border-[#2B4263] dark:border-t-[#C8102E] dark:bg-[#13294B]/70 dark:ring-sky-400/20"
                      : "border-slate-200 border-t-[#0B1F3A] bg-white hover:border-[#0B1F3A]/50 dark:border-[#1E3250] dark:border-t-sky-400 dark:bg-[#0F1D33] dark:hover:border-sky-400/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-[#0B1F3A] px-2.5 py-1 font-mono text-xs font-bold text-white dark:bg-[#081529]">
                      {d.derskodu}
                    </span>
                    <StatusBadge kind={d.zorunlumu ? "zorunlu" : "secmeli"} />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-[#0B1F3A] dark:text-white">
                    {d.dersadi}
                  </h3>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#C8102E]" />
                      {d.ogrencisayisi} öğrenci
                    </span>
                    <span>· {d.kredi} Kredi / {d.akts} AKTS</span>
                    <span>· {d.oturumsayisi} oturum</span>
                  </div>
                  <p className="mt-2 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    Derslikler: {d.derslikler}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Seçili Dersin Öğrenci Listesi */}
      {selectedDers && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center dark:border-[#1E3250]">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0B1F3A] dark:text-sky-400" />
              <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                {selectedDers} — Kayıtlı Öğrenci Listesi ({ogrenciler.length})
              </h2>
            </div>
            <Link
              href={`/akademisyen/notlar?ders=${encodeURIComponent(selectedDers)}`}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#C8102E] hover:text-[#A60D26] dark:text-rose-300"
            >
              Bu Ders İçin Not Gir
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loadingStudents ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Öğrenci listesi yükleniyor...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0B1F3A] text-[11px] font-bold tracking-wider text-white uppercase dark:bg-[#13294B]">
                  <tr>
                    <th className="px-5 py-3">Öğrenci No</th>
                    <th className="px-4 py-3">Ad Soyad</th>
                    <th className="px-3 py-3 text-center">Vize</th>
                    <th className="px-3 py-3 text-center">Final</th>
                    <th className="px-3 py-3 text-center">Büt</th>
                    <th className="px-3 py-3 text-right">Ortalama</th>
                    <th className="px-3 py-3 text-center">Harf</th>
                    <th className="px-4 py-3 text-center">Durum</th>
                    <th className="px-5 py-3 text-right">Devamsızlık</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E3250]">
                  {ogrenciler.map((o) => (
                    <tr key={o.kayitid} className="hover:bg-slate-50/80 dark:hover:bg-[#13294B]/40">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#0B1F3A] dark:text-sky-300">
                        {o.ogrencino}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                        {o.ad} {o.soyad}
                      </td>
                      <td className="px-3 py-3 text-center tabular-nums text-slate-700 dark:text-slate-300">
                        {formatNumber(o.vizenotu, 0)}
                      </td>
                      <td className="px-3 py-3 text-center tabular-nums text-slate-700 dark:text-slate-300">
                        {formatNumber(o.finalnotu, 0)}
                      </td>
                      <td className="px-3 py-3 text-center tabular-nums text-slate-700 dark:text-slate-300">
                        {formatNumber(o.butnotu, 0)}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatNumber(o.ortalama, 2)}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <GradeBadge harf={o.harfnotu} />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <DurumBadge durum={o.durum} />
                      </td>
                      <td className="px-5 py-3 text-right text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
                        {o.devamsizliksaat} saat
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Akademisyenin Haftalık Ders Programı */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[#C8102E]" />
          <h2 className="text-base font-extrabold text-[#0B1F3A] dark:text-white">
            Haftalık Ders Programınız
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          {GUNLER.map((gun) => {
            const items = program.filter((p) => p.gun === gun);
            return (
              <div
                key={gun}
                className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#1E3250] dark:bg-[#0F1D33]"
              >
                <div className="flex items-center justify-between rounded-t-xl border-b-2 border-[#C8102E] bg-[#0B1F3A] px-3.5 py-2.5 text-white dark:bg-[#13294B]">
                  <span className="text-xs font-bold uppercase">{gun}</span>
                  <span className="text-[11px] font-medium text-slate-300">
                    {items.length} ders
                  </span>
                </div>
                <div className="space-y-2 p-3">
                  {items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      Oturum yok
                    </p>
                  ) : (
                    items.map((p) => (
                      <div
                        key={p.programid}
                        className="rounded-lg border border-slate-200 bg-[#F3F5F8]/70 p-2.5 dark:border-[#1E3250] dark:bg-[#081529]/70"
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px]">
                          <span className="font-mono font-bold text-[#0B1F3A] dark:text-sky-300">
                            {p.derskodu}
                          </span>
                          <CourseTypeBadge tur={p.dersturu} />
                        </div>
                        <p className="mt-1.5 text-xs font-semibold text-slate-800 dark:text-white">
                          {p.dersadi}
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#C8102E] tabular-nums dark:text-rose-300">
                          <Clock className="h-3 w-3" />
                          {p.baslangic}–{p.bitis}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{p.derslikkodu}</span>
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
