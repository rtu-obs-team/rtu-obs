/**
 * RTÜ ÖBS — Gerçekçi Ders Ortalamaları ve Tek %100 Başarı Oranı Güncellemesi (İdempotent)
 *
 * Kurallar:
 * - 230541001 (İrem Erkan) kayıtlarına kesinlikle dokunulmaz.
 * - Tüm diğer öğrencilerin (1., 2., 3., 4. sınıf) vize/final/bütünleme notları
 *   sonuclandirildi = TRUE ile güncellenir; PostgreSQL trigger'ları
 *   ortalama, harfnotu, durum ve ogrenci.agno değerlerini yeniden hesaplar.
 * - vw_dersbasariozeti içinde YALNIZCA 1 ders (ABM4147) %100 başarı oranına sahip olur;
 *   diğer tüm kayıtlı derslerin başarı oranları %45–%89 arasında, ortalamaları ise
 *   zor (42–60), orta (60–72) ve kolay (72–80) kademelerinde dağılır.
 */

import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;

function loadDatabaseUrl() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local dosyası bulunamadı.");
  }
  const content = fs.readFileSync(envPath, "utf8");
  const line = content
    .split(/\r?\n/)
    .find((l) => l.trim().startsWith("DATABASE_URL="));
  if (!line) {
    throw new Error(".env.local içinde DATABASE_URL tanımlı değil.");
  }
  const raw = line
    .slice(line.indexOf("=") + 1)
    .trim()
    .replace(/^["']|["']$/g, "");
  const url = new URL(raw);
  url.searchParams.delete("sslmode");
  return url.toString();
}

const COURSE_SPECS = {
  // Tek %100 ders (4 öğr -> 0 kalan, hedef ort ~77)
  ABM4147: { tier: "only100", targetFails: 0, failAvg: 34, passScores: [70, 76, 80, 84] },

  // Zor dersler (hedef ortalama 42–60)
  MAT2171: { tier: "hard", targetFails: 4, failAvg: 29, passScores: [56, 61, 65, 70, 74] }, // İrem FF (28.40) dahil 4 kalan
  MAT1161: { tier: "hard", targetFails: 4, failAvg: 28, passScores: [58, 63, 68, 72, 76] },
  FİZ1111: { tier: "hard", targetFails: 3, failAvg: 30, passScores: [54, 60, 66, 70, 74, 78] },
  ABM2105: { tier: "hard", targetFails: 3, failAvg: 29, passScores: [56, 62, 66, 70, 74] }, // İrem 60.40 geçti
  ABM1101: { tier: "hard", targetFails: 3, failAvg: 30, passScores: [58, 64, 68, 72, 76, 80] },
  ABM2101: { tier: "hard", targetFails: 3, failAvg: 31, passScores: [58, 64, 68, 72, 77] }, // İrem 66.40 geçti
  ABM2107: { tier: "hard", targetFails: 3, failAvg: 30, passScores: [55, 62, 66, 70, 75] }, // İrem 80.40 geçti
  ABM3107: { tier: "hard", targetFails: 3, failAvg: 31, passScores: [56, 63, 67, 72, 76, 80] },
  ABM3109: { tier: "hard", targetFails: 1, failAvg: 29, passScores: [62, 70] },
  ABM3123: { tier: "hard", targetFails: 1, failAvg: 31, passScores: [64, 72] },
  ABM3125: { tier: "hard", targetFails: 1, failAvg: 30, passScores: [63, 71] },
  ABM4113: { tier: "hard", targetFails: 2, failAvg: 29, passScores: [64, 72] },
  ABM4117: { tier: "hard", targetFails: 2, failAvg: 32, passScores: [68, 76] },
  ABM4119: { tier: "hard", targetFails: 2, failAvg: 30, passScores: [65, 74] },
  ABM4127: { tier: "hard", targetFails: 2, failAvg: 31, passScores: [66, 74] },

  // Orta zorluktaki dersler (hedef ortalama 60–72)
  ABM1103: { tier: "medium", targetFails: 2, failAvg: 33, passScores: [62, 68, 72, 75, 78, 82, 85] },
  FİZ1105: { tier: "medium", targetFails: 2, failAvg: 34, passScores: [64, 68, 72, 76, 80, 83, 86] },
  YDİ107:  { tier: "medium", targetFails: 2, failAvg: 33, passScores: [62, 67, 71, 74, 78, 82, 86] },
  ABM2103: { tier: "medium", targetFails: 2, failAvg: 32, passScores: [62, 66, 70, 75, 79, 83] }, // İrem 74.20 geçti
  AİT209:  { tier: "medium", targetFails: 2, failAvg: 33, passScores: [64, 68, 72, 76, 80, 84] }, // İrem 66.40 geçti
  SSD2950: { tier: "medium", targetFails: 2, failAvg: 34, passScores: [64, 70, 74, 78, 82, 85] }, // İrem 66.80 geçti
  ABM3101: { tier: "medium", targetFails: 2, failAvg: 33, passScores: [62, 67, 71, 75, 79, 83, 87] },
  ABM3103: { tier: "medium", targetFails: 2, failAvg: 34, passScores: [64, 68, 72, 76, 80, 84, 88] },
  ABM3105: { tier: "medium", targetFails: 2, failAvg: 32, passScores: [60, 65, 70, 74, 78, 82, 86] },
  ABM3111: { tier: "medium", targetFails: 1, failAvg: 35, passScores: [76, 82] },
  ABM3115: { tier: "medium", targetFails: 1, failAvg: 34, passScores: [74, 80] },
  ABM4109: { tier: "medium", targetFails: 2, failAvg: 34, passScores: [63, 68, 72, 76, 80, 84, 87] },
  ABM4111: { tier: "medium", targetFails: 2, failAvg: 33, passScores: [62, 66, 71, 75, 79, 83, 86] },
  ABM4121: { tier: "medium", targetFails: 1, failAvg: 34, passScores: [72, 76, 80] },
  ABM4123: { tier: "medium", targetFails: 1, failAvg: 35, passScores: [70, 75, 81] },
  ABM4125: { tier: "medium", targetFails: 1, failAvg: 33, passScores: [71, 77, 82] },
  ABM4145: { tier: "medium", targetFails: 1, failAvg: 34, passScores: [73, 78, 83] },

  // Nispeten kolay dersler (hedef ortalama 72–80, ama yine 1 kalan var -> %67–%89)
  ABM1105: { tier: "easy", targetFails: 1, failAvg: 38, passScores: [68, 72, 76, 79, 82, 85, 88, 91] },
  TRD109:  { tier: "easy", targetFails: 1, failAvg: 38, passScores: [70, 74, 77, 80, 83, 86, 89, 92] },
  SSD3101: { tier: "easy", targetFails: 1, failAvg: 37, passScores: [69, 73, 76, 79, 82, 85, 88, 91] },
  ABM3119: { tier: "easy", targetFails: 1, failAvg: 38, passScores: [88, 92] },
};

function makePair(targetScore, isFail, variantSeed) {
  if (isFail) {
    // v_eff < 40 garantili FF; bazı kayıtlara düşük/orta but eklenir
    const vize = Math.max(20, Math.min(48, targetScore + ((variantSeed % 3) - 1) * 4));
    const final = Math.max(20, Math.min(38, Math.round((targetScore - vize * 0.4) / 0.6)));
    const hasBut = variantSeed % 4 === 0;
    return {
      vize,
      final: hasBut ? Math.max(18, final - 4) : final,
      but: hasBut ? final : null,
    };
  }
  const vize = Math.max(46, Math.min(95, targetScore - 3 + (variantSeed % 5)));
  const eff = Math.max(46, Math.min(98, Math.round((targetScore - vize * 0.4) / 0.6)));
  // Bazı geçen derslerde finalden kalıp bütünlemede geçen gerçekçi örnekler
  if (variantSeed % 7 === 0 && targetScore >= 58 && targetScore <= 74) {
    return { vize, final: 34, but: eff };
  }
  return { vize, final: eff, but: null };
}

async function main() {
  const pool = new Pool({
    connectionString: loadDatabaseUrl(),
    ssl: { rejectUnauthorized: false },
  });

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const rows = (
      await client.query(`
        SELECT dk.kayitid, dk.ogrencino, dk.derskodu, s.durum
        FROM ders_kayit dk
        LEFT JOIN sinav_sonuc s ON s.kayitid = dk.kayitid
        ORDER BY dk.derskodu, dk.ogrencino
      `)
    ).rows;

    const byCourse = new Map();
    for (const r of rows) {
      if (!byCourse.has(r.derskodu)) byCourse.set(r.derskodu, []);
      byCourse.get(r.derskodu).push(r);
    }

    const courseCodes = [...byCourse.keys()].sort();
    for (let cIdx = 0; cIdx < courseCodes.length; cIdx++) {
      const code = courseCodes[cIdx];
      const spec = COURSE_SPECS[code];
      if (!spec) {
        throw new Error(`COURSE_SPECS içinde eksik ders: ${code}`);
      }

      const list = byCourse.get(code);
      const iremAlreadyFailed = list.some(
        (r) => r.ogrencino === 230541001 && r.durum === "Kaldı"
      );
      const mutable = list.filter((r) => r.ogrencino !== 230541001);
      const mutableFailsNeeded = Math.max(
        0,
        spec.targetFails - (iremAlreadyFailed ? 1 : 0)
      );

      // Kalan öğrencileri ders bazında döndürerek dağıt (aynı öğrenci hep en altta kalmasın)
      const n = mutable.length;
      const failIndices = new Set();
      for (let k = 0; k < mutableFailsNeeded; k++) {
        // 230541009 gibi sonlardaki öğrencileri önceliklendirmemek için cIdx ile kaydır
        const idx = (n - 1 - ((cIdx * 2 + k) % n) + n) % n;
        failIndices.add(idx);
      }

      const passIndices = [];
      for (let i = 0; i < n; i++) {
        if (!failIndices.has(i)) passIndices.push(i);
      }

      // Geçen öğrencilere düşükten yükseğe passScores dağıt
      for (let p = 0; p < passIndices.length; p++) {
        const row = mutable[passIndices[p]];
        const target = spec.passScores[p % spec.passScores.length];
        const grades = makePair(target, false, cIdx + passIndices[p]);
        await client.query(
          `UPDATE sinav_sonuc
           SET vizenotu = $1,
               finalnotu = $2,
               butnotu = $3,
               sonuclandirildi = TRUE,
               sonuclandirmatarihi = COALESCE(sonuclandirmatarihi, CURRENT_TIMESTAMP)
           WHERE kayitid = $4`,
          [grades.vize, grades.final, grades.but, row.kayitid]
        );
      }

      let fStep = 0;
      for (const fIdx of failIndices) {
        const row = mutable[fIdx];
        const target = Math.max(22, spec.failAvg - fStep * 2);
        fStep++;
        const grades = makePair(target, true, cIdx + fIdx);
        await client.query(
          `UPDATE sinav_sonuc
           SET vizenotu = $1,
               finalnotu = $2,
               butnotu = $3,
               sonuclandirildi = TRUE,
               sonuclandirmatarihi = COALESCE(sonuclandirmatarihi, CURRENT_TIMESTAMP)
           WHERE kayitid = $4`,
          [grades.vize, grades.final, grades.but, row.kayitid]
        );
      }
    }

    await client.query("COMMIT");
    console.log("Not dağılımı başarıyla güncellendi.");

    // SQL Doğrulamaları
    const viewRows = (
      await pool.query(`
        SELECT derskodu, dersadi, kayitliogrenci::INT, sinifortalamasi,
               gecensayisi::INT, kalansayisi::INT,
               ROUND((gecensayisi::NUMERIC / NULLIF(kayitliogrenci, 0)) * 100, 1) AS basari_pct
        FROM vw_dersbasariozeti
        WHERE kayitliogrenci > 0
        ORDER BY basari_pct DESC, derskodu
      `)
    ).rows;

    const hundredPct = viewRows.filter((r) => Number(r.basari_pct) === 100);
    const outOfRangePct = viewRows.filter(
      (r) => Number(r.basari_pct) < 100 && (Number(r.basari_pct) < 45 || Number(r.basari_pct) > 89)
    );

    const iremCheck = (
      await pool.query(`
        SELECT o.agno,
               JSON_AGG(JSON_BUILD_OBJECT('derskodu', dk.derskodu, 'ort', s.ortalama, 'harf', s.harfnotu, 'durum', s.durum) ORDER BY dk.derskodu) AS notlar
        FROM ogrenci o
        JOIN ders_kayit dk ON dk.ogrencino = o.ogrencino
        JOIN sinav_sonuc s ON s.kayitid = dk.kayitid
        WHERE o.ogrencino = 230541001
        GROUP BY o.agno
      `)
    ).rows[0];

    const zeroAgno = (
      await pool.query(`SELECT COUNT(*)::INT AS c FROM ogrenci WHERE agno <= 0 OR agno IS NULL`)
    ).rows[0].c;

    const classStats = (
      await pool.query(`
        SELECT sinif, COUNT(*)::INT AS adet, ROUND(MIN(agno), 2) AS min_agno, ROUND(AVG(agno), 2) AS avg_agno, ROUND(MAX(agno), 2) AS max_agno
        FROM ogrenci
        GROUP BY sinif
        ORDER BY sinif
      `)
    ).rows;

    console.log("%100 başarılı ders sayısı:", hundredPct.length, JSON.stringify(hundredPct));
    console.log("Kapsam dışı (<45% veya >89%) dersler:", JSON.stringify(outOfRangePct));
    console.log("230541001 İrem Erkan kontrol:", JSON.stringify(iremCheck));
    console.log("AGNO <= 0 öğrenci:", zeroAgno);
    console.log("Sınıf AGNO istatistikleri:", JSON.stringify(classStats));
    console.log("Tüm dersler vw_dersbasariozeti:");
    for (const r of viewRows) {
      console.log(
        `  ${r.derskodu.padEnd(8)} | Ort: ${String(r.sinifortalamasi).padStart(5)} | G/K: ${r.gecensayisi}/${r.kalansayisi} (%${r.basari_pct}) | ${r.dersadi}`
      );
    }
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Hata:", err);
  process.exit(1);
});
