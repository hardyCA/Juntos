import { RefreshCw } from "lucide-react";
import { AmbientMode } from "../hooks/useAmbientWeather";
import { SafeSummary } from "../types/finance";
import { formatBs } from "../utils/format";
import { AnimatedNumber } from "./AnimatedNumber";
import {
  Reserve3DIcon,
  Weather3DIllustration,
} from "./Weather3DIllustration";

interface HeroDiagonalCardProps {
  ambientMode: AmbientMode;
  safeBalance: number;
  reserveBalance: number;
  safeSummary: SafeSummary;
  onTapSafeBalance: () => void;
  onTapSummary: () => void;
  onTapReserve: () => void;
}

const HERO_GRADIENTS: Record<AmbientMode, string> = {
  sunny: "linear-gradient(135deg, #A638FF 0%, #FF2985 52%, #FF8E3C 100%)",
  cloudy: "linear-gradient(135deg, #5B4B9A 0%, #7C6FA8 50%, #94A3B8 100%)",
  rain: "linear-gradient(135deg, #1E3A8A 0%, #0284C7 52%, #38BDF8 100%)",
  night: "linear-gradient(135deg, #1E1B4B 0%, #581C87 58%, #831843 100%)",
};

function getFormattedDate(): string {
  const raw = new Date().toLocaleDateString("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function HeroDiagonalCard({
  ambientMode,
  safeBalance,
  reserveBalance,
  safeSummary,
  onTapSafeBalance,
  onTapSummary,
  onTapReserve,
}: HeroDiagonalCardProps) {
  const dateLabel = getFormattedDate();

  return (
    <div className="relative mx-4 mt-1 mb-1">
      {/* Sub-tarjeta de Reserva compacta integrada debajo del corte diagonal */}
      <button
        type="button"
        onClick={onTapReserve}
        className="absolute bottom-0 left-0 z-10 flex cursor-pointer items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3 pt-4 pb-2 backdrop-blur-md transition hover:bg-white/[0.08] active:scale-95"
      >
        <Reserve3DIcon className="h-5 w-5 shrink-0" />
        <div className="text-left">
          <span className="block text-[9px] font-medium leading-tight text-white/55">
            Reserva:
          </span>
          <span className="text-[11px] font-bold leading-tight text-white">
            <AnimatedNumber value={reserveBalance} />
          </span>
        </div>
      </button>

      {/* SVG clipPath para el corte diagonal curvo inferior */}
      <svg width="0" height="0" className="absolute">
        <defs>
          <clipPath id="heroDiagonalClip" clipPathUnits="objectBoundingBox">
            <path d="M 0,0.12 Q 0,0 0.08,0 L 0.92,0 Q 1,0 1,0.12 L 1,0.88 Q 1,1 0.9,0.98 L 0.08,0.78 Q 0,0.75 0,0.63 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Contenedor Hero con borde luminoso SVG exacto (altura adaptable) */}
      <div className="relative z-20 h-[clamp(182px,26dvh,214px)] w-full">
        <div
          style={{
            clipPath: "url(#heroDiagonalClip)",
            background: HERO_GRADIENTS[ambientMode],
          }}
          className="relative h-full w-full overflow-hidden px-4 pt-3.5 pb-10 shadow-[0_18px_40px_rgba(255,41,133,0.28)] transition-all duration-500 sm:px-5 sm:pt-4"
        >
          {/* Franja diagonal translúcida de cristal en la mitad izquierda */}
          <div
            className="pointer-events-none absolute -left-10 -top-8 h-[140%] w-[56%] -rotate-12 bg-white/10"
            aria-hidden="true"
          />

          {/* Botón circular superior derecho */}
          <button
            type="button"
            onClick={onTapSafeBalance}
            aria-label="Operar Caja Fuerte"
            className="absolute right-3.5 top-3.5 z-30 flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/20 text-white backdrop-blur-md transition hover:bg-white/30 active:scale-90 sm:right-4 sm:top-4 sm:h-9 sm:w-9"
          >
            <RefreshCw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>

          {/* Contenido izquierdo: Caja Fuerte (siempre en 1 línea sin cortarse) */}
          <div className="relative z-10 max-w-[70%] text-left">
            <button
              type="button"
              onClick={onTapSafeBalance}
              className="text-left focus:outline-none active:scale-[0.98]"
            >
              <h2 className="text-[clamp(1.25rem,5.5vw,1.625rem)] font-extrabold leading-tight tracking-tight text-white">
                Caja Fuerte
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-white/85 sm:text-xs">
                {dateLabel}
              </p>
              <div className="mt-1.5 whitespace-nowrap text-[clamp(1.75rem,8.5vw,2.6rem)] font-black leading-none tracking-tight text-white drop-shadow-sm">
                <AnimatedNumber value={safeBalance} />
              </div>
            </button>
            <button
              type="button"
              onClick={onTapSummary}
              className="mt-2 block truncate rounded-full bg-black/15 px-2 py-0.5 text-[10px] font-semibold text-white/95 transition hover:bg-black/25 active:scale-95 sm:text-[11px]"
            >
              Entró: {formatBs(safeSummary.totalIn)} &nbsp;—&nbsp; Salió:{" "}
              {formatBs(safeSummary.totalOut)}
            </button>
          </div>
        </div>

        {/* Borde fino luminoso trazando todo el contorno diagonal */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="heroRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
              <stop offset="50%" stopColor="rgba(255,255,255,0.22)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.45)" />
            </linearGradient>
          </defs>
          <path
            d="M 0.3,12 Q 0.3,0.4 8,0.4 L 92,0.4 Q 99.7,0.4 99.7,12 L 99.7,88 Q 99.7,99.4 90,97.6 L 8,77.8 Q 0.3,74.8 0.3,63 Z"
            fill="none"
            stroke="url(#heroRimGrad)"
            strokeWidth="0.6"
          />
        </svg>
      </div>

      {/* Ilustración 3D del Clima sobresaliendo por el borde inferior derecho (sin bloquear clics) */}
      <div
        className="pointer-events-none absolute -bottom-3 right-0 z-20"
        aria-hidden="true"
      >
        <Weather3DIllustration ambientMode={ambientMode} />
      </div>

      {/* Espaciador para la sub-tarjeta inferior */}
      <div className="h-8" />
    </div>
  );
}
