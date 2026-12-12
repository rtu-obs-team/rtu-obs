"use client";

import type { TDocumentDefinitions, TableCell } from "pdfmake/interfaces";
import { siteConfig } from "@/lib/config";
import { formatDateTR, formatNumber } from "@/lib/format";
import type { OgrenciProfil, TranskriptSatiri } from "@/lib/types";

type PdfMakeClient = {
  vfs?: Record<string, string>;
  addVirtualFileSystem?: (vfs: Record<string, string>) => void;
  createPdf: (docDefinition: TDocumentDefinitions) => {
    download: (defaultFileName?: string) => void;
  };
};

function resolveModule<T>(mod: unknown): T {
  if (mod && typeof mod === "object" && "default" in mod) {
    return (mod as { default: T }).default;
  }
  return mod as T;
}

/**
 * Türkçe UTF-8 (Roboto TTF) gömülü font kullanarak resmi üniversite
 * Not Döküm Belgesi (Transkript) PDF dosyası üretir ve tarayıcıdan indirir.
 */
export async function downloadTranscriptPdf(
  profil: OgrenciProfil,
  rows: TranskriptSatiri[]
): Promise<void> {
  const [pdfMakeRaw, vfsRaw] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);

  const pdfMake = resolveModule<PdfMakeClient>(pdfMakeRaw);
  const vfs = resolveModule<Record<string, string>>(vfsRaw);

  if (typeof pdfMake.addVirtualFileSystem === "function") {
    pdfMake.addVirtualFileSystem(vfs);
  } else {
    pdfMake.vfs = vfs;
  }

  const nowStr = new Date().toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  const toplamAlinanAkts = rows.reduce((sum, r) => sum + r.akts, 0);
  const kazanilanAkts = rows
    .filter((r) => r.durum === "Geçti")
    .reduce((sum, r) => sum + r.akts, 0);
  const toplamKredi = rows.reduce((sum, r) => sum + r.kredi, 0);
  const gecilenSayisi = rows.filter((r) => r.durum === "Geçti").length;
  const kalanSayisi = rows.filter((r) => r.durum === "Kaldı").length;

  const tableHeader: TableCell[] = [
    { text: "Ders Kodu", style: "th" },
    { text: "Ders Adı", style: "th" },
    { text: "Kredi", style: "th", alignment: "center" },
    { text: "AKTS", style: "th", alignment: "center" },
    { text: "Vize", style: "th", alignment: "right" },
    { text: "Final", style: "th", alignment: "right" },
    { text: "Büt", style: "th", alignment: "right" },
    { text: "Ort.", style: "th", alignment: "right" },
    { text: "Harf", style: "th", alignment: "center" },
    { text: "Durum", style: "th", alignment: "center" },
  ];

  const tableRows: TableCell[][] = rows.map((r, index) => {
    const fill = index % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
    const finalized = Boolean(r.sonuclandirildi);
    const harfText = finalized ? (r.harfnotu ?? "-") : "-";
    const durumText = finalized ? (r.durum ?? "Girilmedi") : "Sonuçlandırılmadı";
    const durumColor = !finalized
      ? "#B45309"
      : r.durum === "Geçti"
        ? "#047857"
        : r.durum === "Kaldı"
          ? "#C8102E"
          : "#475569";

    return [
      { text: r.derskodu, style: "tdCode", fillColor: fill },
      { text: r.dersadi, style: "td", fillColor: fill },
      { text: String(r.kredi), style: "td", alignment: "center", fillColor: fill },
      { text: String(r.akts), style: "td", alignment: "center", fillColor: fill },
      {
        text: formatNumber(r.vizenotu, 2),
        style: "td",
        alignment: "right",
        fillColor: fill,
      },
      {
        text: formatNumber(r.finalnotu, 2),
        style: "td",
        alignment: "right",
        fillColor: fill,
      },
      {
        text: formatNumber(r.butnotu, 2),
        style: "td",
        alignment: "right",
        fillColor: fill,
      },
      {
        text: formatNumber(r.ortalama, 2),
        style: "tdBold",
        alignment: "right",
        fillColor: fill,
      },
      {
        text: harfText,
        style: "tdBold",
        alignment: "center",
        color: durumColor,
        fillColor: fill,
      },
      {
        text: durumText,
        style: "tdBold",
        alignment: "center",
        color: durumColor,
        fillColor: fill,
      },
    ];
  });

  const docDefinition: TDocumentDefinitions = {
    pageSize: "A4",
    pageMargins: [34, 34, 34, 48],
    info: {
      title: `RTÜ Transkript - ${profil.ogrencino}`,
      author: siteConfig.universityName,
      subject: "Resmi Not Döküm Belgesi",
    },
    footer: (currentPage, pageCount) => ({
      margin: [34, 8, 34, 0],
      columns: [
        {
          text: `${siteConfig.universityName} · Öğrenci Bilgi Sistemi (${siteConfig.shortName}) tarafından elektronik ortamda üretilmiştir.`,
          fontSize: 7.5,
          color: "#64748B",
        },
        {
          text: `Sayfa ${currentPage} / ${pageCount}`,
          alignment: "right",
          fontSize: 7.5,
          color: "#64748B",
        },
      ],
    }),
    content: [
      // Üst Lacivert & Kırmızı Kurumsal Başlık
      {
        table: {
          widths: ["*"],
          body: [
            [
              {
                stack: [
                  {
                    columns: [
                      {
                        stack: [
                          {
                            text: "ROTA TEKNOLOJİ ÜNİVERSİTESİ",
                            fontSize: 14,
                            bold: true,
                            color: "#FFFFFF",
                          },
                          {
                            text: "ÖĞRENCİ İŞLERİ DAİRE BAŞKANLIĞI",
                            fontSize: 8.5,
                            bold: true,
                            color: "#CBD5E1",
                            margin: [0, 2, 0, 0],
                          },
                          {
                            text: "NOT DÖKÜM BELGESİ (TRANSKRİPT)",
                            fontSize: 10.5,
                            bold: true,
                            color: "#FFFFFF",
                            margin: [0, 6, 0, 0],
                          },
                        ],
                      },
                      {
                        width: 150,
                        alignment: "right",
                        stack: [
                          {
                            text: `Belge Tarihi: ${nowStr}`,
                            fontSize: 8.5,
                            color: "#E2E8F0",
                          },
                          {
                            text: `Dönem: ${siteConfig.academicYear} ${siteConfig.term}`,
                            fontSize: 8.5,
                            color: "#E2E8F0",
                            margin: [0, 3, 0, 0],
                          },
                        ],
                      },
                    ],
                  },
                ],
                fillColor: "#0B1F3A",
                margin: [14, 12, 14, 12],
              },
            ],
            [
              {
                text: "",
                fillColor: "#C8102E",
                margin: [0, 1.5, 0, 1.5],
              },
            ],
          ],
        },
        layout: "noBorders",
        margin: [0, 0, 0, 14],
      },

      // Öğrenci Kimlik ve Program Bilgileri Kutusu
      {
        table: {
          widths: [85, "*", 85, "*"],
          body: [
            [
              { text: "Adı Soyadı:", style: "metaLabel" },
              { text: `${profil.ad} ${profil.soyad}`, style: "metaValue" },
              { text: "Öğrenci No:", style: "metaLabel" },
              { text: String(profil.ogrencino), style: "metaValue" },
            ],
            [
              { text: "Fakülte:", style: "metaLabel" },
              { text: profil.fakulteadi, style: "metaValue" },
              { text: "Bölüm:", style: "metaLabel" },
              { text: profil.bolumadi, style: "metaValue" },
            ],
            [
              { text: "Sınıf:", style: "metaLabel" },
              { text: `${profil.sinif}. Sınıf`, style: "metaValue" },
              { text: "Kayıt Tarihi:", style: "metaLabel" },
              { text: formatDateTR(profil.kayittarihi), style: "metaValue" },
            ],
          ],
        },
        layout: {
          hLineWidth: () => 0.6,
          vLineWidth: () => 0.6,
          hLineColor: () => "#CBD5E1",
          vLineColor: () => "#CBD5E1",
          paddingLeft: () => 8,
          paddingRight: () => 8,
          paddingTop: () => 5,
          paddingBottom: () => 5,
        },
        margin: [0, 0, 0, 14],
      },

      // Dersler ve Notlar Tablosu
      {
        table: {
          headerRows: 1,
          widths: [56, "*", 28, 30, 34, 34, 30, 34, 28, 44],
          body: [tableHeader, ...tableRows],
        },
        layout: {
          hLineWidth: (i, node) =>
            i === 0 || i === 1 || i === node.table.body.length ? 0.9 : 0.4,
          vLineWidth: () => 0.4,
          hLineColor: (i) => (i <= 1 ? "#0B1F3A" : "#E2E8F0"),
          vLineColor: () => "#E2E8F0",
          paddingLeft: () => 5,
          paddingRight: () => 5,
          paddingTop: () => 5,
          paddingBottom: () => 5,
        },
        margin: [0, 0, 0, 14],
      },

      // Alt Özet Kutusu
      {
        table: {
          widths: ["*", "*", "*", "*"],
          body: [
            [
              {
                stack: [
                  { text: "TOPLAM ALINAN AKTS", style: "sumLabel" },
                  { text: `${toplamAlinanAkts} AKTS (${toplamKredi} Kredi)`, style: "sumValue" },
                ],
                fillColor: "#F3F5F8",
                margin: [8, 7, 8, 7],
              },
              {
                stack: [
                  { text: "KAZANILAN AKTS", style: "sumLabel" },
                  { text: `${kazanilanAkts} AKTS`, style: "sumValue" },
                ],
                fillColor: "#F3F5F8",
                margin: [8, 7, 8, 7],
              },
              {
                stack: [
                  { text: "GEÇİLEN / KALAN DERS", style: "sumLabel" },
                  { text: `${gecilenSayisi} Geçti / ${kalanSayisi} Kaldı`, style: "sumValue" },
                ],
                fillColor: "#F3F5F8",
                margin: [8, 7, 8, 7],
              },
              {
                stack: [
                  { text: "GENEL NOT ORTALAMASI (AGNO)", style: "sumLabelLight" },
                  { text: `${formatNumber(profil.agno, 2)} / 4.00`, style: "sumAgno" },
                ],
                fillColor: "#0B1F3A",
                margin: [8, 7, 8, 7],
              },
            ],
          ],
        },
        layout: {
          hLineWidth: () => 0.8,
          vLineWidth: () => 0.8,
          hLineColor: () => "#CBD5E1",
          vLineColor: () => "#CBD5E1",
        },
      },

      {
        text: "Not: Ortalama hesabı Vize (%40) + Final/Bütünleme (%60) esasına göre veritabanı tetikleyicisi ile hesaplanmaktadır. Final veya Bütünleme notu 40'ın altında olan derslerin harf notu FF olarak işlenir.",
        fontSize: 7.5,
        color: "#64748B",
        margin: [0, 12, 0, 0],
      },
    ],
    styles: {
      metaLabel: { fontSize: 8.5, bold: true, color: "#475569", fillColor: "#F8FAFC" },
      metaValue: { fontSize: 8.5, bold: true, color: "#0B1F3A" },
      th: {
        fontSize: 7.5,
        bold: true,
        color: "#FFFFFF",
        fillColor: "#0B1F3A",
      },
      td: { fontSize: 8, color: "#1E293B" },
      tdCode: { fontSize: 8, bold: true, color: "#0B1F3A" },
      tdBold: { fontSize: 8, bold: true, color: "#0B1F3A" },
      sumLabel: { fontSize: 7, bold: true, color: "#475569" },
      sumValue: { fontSize: 10, bold: true, color: "#0B1F3A", margin: [0, 2, 0, 0] },
      sumLabelLight: { fontSize: 7, bold: true, color: "#CBD5E1" },
      sumAgno: { fontSize: 11, bold: true, color: "#FFFFFF", margin: [0, 2, 0, 0] },
    },
    defaultStyle: {
      font: "Roboto",
    },
  };

  pdfMake
    .createPdf(docDefinition)
    .download(`RTU_Transkript_${profil.ogrencino}.pdf`);
}
