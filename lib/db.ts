import { Pool, types, type PoolClient, type QueryResultRow } from "pg";

/**
 * Neon PostgreSQL bağlantı havuzu (node-postgres / pg).
 *
 * - ORM KULLANILMAZ: tüm sorgular API route'larında ham SQL olarak yazılır.
 * - PostgreSQL tırnaksız tanımlanan sütun adlarını küçük harfe çevirir
 *   (ör. `ogrenciNo` -> `ogrencino`, `harfNotu` -> `harfnotu`). Bu yüzden
 *   TypeScript tipleri (lib/types.ts) küçük harfli adlarla tanımlanmıştır.
 */

// --- Tip dönüştürücüler -------------------------------------------------------
// NUMERIC (1700) -> number   (ör. agno, vizenotu, ortalama)
// (NULL değerler için dönüştürücü çağrılmaz, doğrudan null döner.)
types.setTypeParser(1700, (v: string) => parseFloat(v));
// INT8 / BIGINT (20) -> number (COUNT(*), SUM(int) sonuçları)
types.setTypeParser(20, (v: string) => parseInt(v, 10));
// DATE (1082) -> "YYYY-MM-DD" metni (saat dilimi kaymasını önler)
types.setTypeParser(1082, (v) => v);
// TIMESTAMP (1114) -> metin
types.setTypeParser(1114, (v) => v);

/**
 * Neon bağlantı dizesindeki `sslmode` parametresi, pg'nin `ssl` ayarını ezer.
 * İstenen `ssl: { rejectUnauthorized: false }` davranışının uygulanması için
 * bu parametre bağlantı dizesinden çıkarılır.
 */
function normalizeConnectionString(raw: string): string {
  try {
    const url = new URL(raw);
    url.searchParams.delete("sslmode");
    return url.toString();
  } catch {
    return raw;
  }
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL ortam değişkeni tanımlı değil. Lütfen .env.local dosyasına Neon bağlantı dizesini ekleyin."
    );
  }

  const pool = new Pool({
    connectionString: normalizeConnectionString(connectionString),
    ssl: { rejectUnauthorized: false },
    max: 5, // serverless (Vercel) ortamı için düşük tutulur
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
  });

  pool.on("error", (err) => {
    console.error("[pg] Beklenmeyen havuz hatası:", err.message);
  });

  return pool;
}

// Geliştirme ortamında hot-reload sırasında tek havuz kullanılması için global saklanır.
const globalForPg = globalThis as unknown as { __rtuPgPool?: Pool };

export function getPool(): Pool {
  if (!globalForPg.__rtuPgPool) {
    globalForPg.__rtuPgPool = createPool();
  }
  return globalForPg.__rtuPgPool;
}

/** Parametreli SQL sorgusu çalıştırır ve satırları döndürür. */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const result = await getPool().query<T>(text, params);
  return result.rows;
}

/** Tek satır döndüren sorgular için yardımcı. */
export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/**
 * BEGIN / COMMIT / ROLLBACK ile transaction yürütür.
 * Hata durumunda tüm değişiklikler geri alınır.
 */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
