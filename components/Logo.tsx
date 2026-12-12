import { siteConfig } from "@/lib/config";

type LogoProps = {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showText?: boolean;
};

const SIZE_MAP = {
  sm: "h-9 w-9",
  md: "h-14 w-14",
  lg: "h-20 w-20",
};

/**
 * Rota Teknoloji Üniversitesi — Lacivert, Beyaz ve Pusula Kırmızısı
 * dairesel özel kurumsal amblem (SVG).
 */
export function Logo({
  variant = "dark",
  size = "md",
  showText = false,
}: LogoProps) {
  const isLight = variant === "light";

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        viewBox="0 0 100 100"
        fill="none"
        className={`${SIZE_MAP[size]} shrink-0 drop-shadow-xs`}
        aria-label="Rota Teknoloji Üniversitesi Amblemi"
      >
        {/* Dış kurumsal lacivert daire */}
        <circle cx="50" cy="50" r="47" fill="#0B1F3A" />
        {/* Dış pusula kırmızısı ince halka */}
        <circle
          cx="50"
          cy="50"
          r="45.5"
          stroke="#C8102E"
          strokeWidth="2.5"
        />
        {/* İç beyaz halka */}
        <circle
          cx="50"
          cy="50"
          r="38"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="1.5"
        />
        {/* İnce derece çemberi */}
        <circle
          cx="50"
          cy="50"
          r="31"
          stroke="#FFFFFF"
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {/* Ana yön işaretleri (K, G, D, B) */}
        <path
          d="M50 8V15M50 85V92M8 50H15M85 50H92"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Ara yön çizgileri */}
        <path
          d="M21 21L25.5 25.5M74.5 74.5L79 79M79 21L74.5 25.5M25.5 74.5L21 79"
          stroke="#FFFFFF"
          strokeOpacity="0.45"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Pusula yıldızı yan kanatlar (Doğu / Batı) */}
        <polygon points="50,43 72,50 50,57" fill="#FFFFFF" fillOpacity="0.22" />
        <polygon points="50,43 28,50 50,57" fill="#FFFFFF" fillOpacity="0.14" />

        {/* Güney ibresi (temiz beyaz/gümüş) */}
        <polygon
          points="50,50 58,53 50,82 42,53"
          fill="#E2E8F0"
        />
        {/* Kuzey / Rota ibresi (Pusula Kırmızısı #C8102E) */}
        <polygon
          points="50,16 58,47 50,50 42,47"
          fill="#C8102E"
        />
        {/* Kuzey ibresi parlak sağ yarı */}
        <polygon
          points="50,16 58,47 50,50"
          fill="#E02441"
        />

        {/* Merkez mil */}
        <circle cx="50" cy="50" r="5.5" fill="#0B1F3A" stroke="#FFFFFF" strokeWidth="2" />
        <circle cx="50" cy="50" r="2" fill="#C8102E" />
      </svg>

      {showText && (
        <div className="min-w-0 leading-tight">
          <div
            className={`truncate text-sm font-bold tracking-tight ${
              isLight ? "text-white" : "text-[#0B1F3A]"
            }`}
          >
            {siteConfig.shortName}
          </div>
          <div
            className={`truncate text-[11px] font-medium ${
              isLight ? "text-slate-300" : "text-slate-500"
            }`}
          >
            {siteConfig.universityName}
          </div>
        </div>
      )}
    </div>
  );
}
