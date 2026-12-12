"use client";

import type { TDocumentDefinitions, TableCell } from "pdfmake/interfaces";
import { siteConfig } from "@/lib/config";
import type { OgrenciProfil, ProgramSatiri } from "@/lib/types";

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
 * Türkçe UTF-8 (Roboto TTF) gömülü font kullanarak resmi Şube 2
 * Haftalık Ders Programı PDF belgesi üretir ve tarayıcıdan indirir.
 */
export async function downloadSchedulePdf(
  profil: OgrenciProfil,
  rows: ProgramSatiri[]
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

  const tableHeader: TableCell[] = [
    { text: "Gün", style: "th" },
    { text: "Saat", style: "th", alignment: "center" },
    { text: "Ders Kodu", style: "th" },
    { text: "Ders Adı", style: "th" },
    { text: "Tür", style: "th", alignment: "center" },
    { text: "Derslik", style: "th" },
    { text: "Öğretim Elemanı", style: "th" },
  ];

  const tableRows: TableCell[][] = rows.map((r, index) => {
    const fill = index % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
    const turColor = r.dersturu === "Lab" ? "#C8102E" : "#0B1F3A";
    return [
      { text: r.gun, style: "tdBold", fillColor: fill },
      {
        text: `${r.baslangic} - ${r.bitis}`,
        style: "td",
        alignment: "center",
        fillColor: fill,
      },
      { text: r.derskodu, style: "tdCode", fillColor: fill },
      { text: r.dersadi, style: "td", fillColor: fill },
      {
        text: r.dersturu,
        style: "tdBold",
        alignment: "center",
        color: turColor,
        fillColor: fill,
      },
      { text: r.derslikkodu, style: "td", fillColor: fill },
      { text: r.ogretimelemani, style: "td", fillColor: fill },
    ];
  });

  const isAbm2 =
    profil.bolumadi === "Adli Bilişim Mühendisliği" && profil.sinif === 2;
  const programEtiketi = isAbm2
    ? "Şube 2"
    : `${profil.bolumadi} · ${profil.sinif}. Sınıf`;

  const docDefinition: TDocumentDefinitions = {
    pageSize: "A4",
    pageOrientation: "landscape",
    pageMargins: [32, 30, 32, 42],
    info: {
      title: `RTÜ Haftalık Ders Programı - ${profil.ogrencino}`,
      author: siteConfig.universityName,
      subject: `Haftalık Ders Programı (${programEtiketi})`,
    },
    footer: (currentPage, pageCount) => ({
      margin: [32, 8, 32, 0],
      columns: [
        {
          text: `${siteConfig.universityName} · Öğrenci Bilgi Sistemi (${siteConfig.shortName}) — ${programEtiketi} Haftalık Ders Programı`,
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
      {
        table: {
          widths: ["*"],
          body: [
            [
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
                        text: isAbm2
                          ? "HAFTALIK DERS PROGRAMI (ŞUBE 2)"
                          : "HAFTALIK DERS PROGRAMI",
                        fontSize: 10.5,
                        bold: true,
                        color: "#E2E8F0",
                        margin: [0, 4, 0, 0],
                      },
                    ],
                  },
                  {
                    width: 170,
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
        margin: [0, 0, 0, 12],
      },

      {
        table: {
          widths: [85, "*", 85, "*", 60, 80],
          body: [
            [
              { text: "Adı Soyadı:", style: "metaLabel" },
              { text: `${profil.ad} ${profil.soyad}`, style: "metaValue" },
              { text: "Öğrenci No:", style: "metaLabel" },
              { text: String(profil.ogrencino), style: "metaValue" },
              { text: isAbm2 ? "Şube:" : "Sınıf:", style: "metaLabel" },
              {
                text: isAbm2 ? "Şube 2" : `${profil.sinif}. Sınıf`,
                style: "metaValue",
              },
            ],
            [
              { text: "Fakülte:", style: "metaLabel" },
              { text: profil.fakulteadi, style: "metaValue" },
              { text: "Bölüm:", style: "metaLabel" },
              { text: profil.bolumadi, style: "metaValue" },
              { text: "Sınıf:", style: "metaLabel" },
              { text: `${profil.sinif}. Sınıf`, style: "metaValue" },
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
        margin: [0, 0, 0, 12],
      },

      {
        table: {
          headerRows: 1,
          widths: [66, 74, 62, "*", 46, 108, 140],
          body: [tableHeader, ...tableRows],
        },
        layout: {
          hLineWidth: (i, node) =>
            i === 0 || i === 1 || i === node.table.body.length ? 0.9 : 0.4,
          vLineWidth: () => 0.4,
          hLineColor: (i) => (i <= 1 ? "#0B1F3A" : "#E2E8F0"),
          vLineColor: () => "#E2E8F0",
          paddingLeft: () => 6,
          paddingRight: () => 6,
          paddingTop: () => 5,
          paddingBottom: () => 5,
        },
      },
    ],
    styles: {
      metaLabel: { fontSize: 8.5, bold: true, color: "#475569", fillColor: "#F8FAFC" },
      metaValue: { fontSize: 8.5, bold: true, color: "#0B1F3A" },
      th: { fontSize: 8, bold: true, color: "#FFFFFF", fillColor: "#0B1F3A" },
      td: { fontSize: 8.5, color: "#1E293B" },
      tdCode: { fontSize: 8.5, bold: true, color: "#0B1F3A" },
      tdBold: { fontSize: 8.5, bold: true, color: "#0B1F3A" },
    },
    defaultStyle: {
      font: "Roboto",
    },
  };

  pdfMake
    .createPdf(docDefinition)
    .download(`RTU_Ders_Programi_${profil.ogrencino}.pdf`);
}
