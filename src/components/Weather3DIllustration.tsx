import { AmbientMode } from "../hooks/useAmbientWeather";

export function GoldCoin3DIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={`${className} drop-shadow-[0_6px_14px_rgba(250,204,21,0.5)]`}>
      <defs>
        <radialGradient id="coin3dMain" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="48%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#coin3dMain)" />
      <circle cx="24" cy="24" r="15" fill="none" stroke="#FEF08A" strokeWidth="2" opacity="0.65" />
      <text
        x="24"
        y="29"
        textAnchor="middle"
        fontSize="14"
        fontWeight="800"
        fill="#78350F"
      >
        Bs
      </text>
    </svg>
  );
}

export function Reserve3DIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={`${className} drop-shadow-[0_4px_8px_rgba(148,163,184,0.35)]`}>
      <defs>
        <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M16 21V15C16 10.582 19.582 7 24 7C28.418 7 32 10.582 32 15V21"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <rect x="11" y="20" width="26" height="21" rx="6" fill="url(#goldGrad)" />
      <rect x="14" y="23" width="8" height="4" rx="2" fill="#FFFFFF" opacity="0.45" />
      <circle cx="24" cy="30" r="2.8" fill="#451A03" />
      <rect x="22.8" y="31" width="2.4" height="4.5" rx="1" fill="#451A03" />
    </svg>
  );
}

export function Weather3DIllustration({
  ambientMode = "sunny",
}: {
  ambientMode?: AmbientMode;
}) {
  return (
    <svg
      viewBox="0 0 190 175"
      className="h-40 w-44 drop-shadow-[0_20px_24px_rgba(0,0,0,0.45)]"
    >
      <defs>
        {/* Sol 3D clay/Pixar */}
        <radialGradient id="sunClay" cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFDE7" />
          <stop offset="38%" stopColor="#FFD54F" />
          <stop offset="78%" stopColor="#FFA726" />
          <stop offset="100%" stopColor="#EF6C00" />
        </radialGradient>
        <linearGradient id="rayClay" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE082" />
          <stop offset="60%" stopColor="#FFB300" />
          <stop offset="100%" stopColor="#E65100" />
        </linearGradient>

        {/* Nube 3D voluminosa por esferas */}
        <radialGradient id="cloudSphere1" cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="62%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </radialGradient>
        <radialGradient id="cloudSphere2" cx="38%" cy="25%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="58%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </radialGradient>

        {/* Luna 3D nocturna */}
        <radialGradient id="moonClay" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>

        {/* Gotas 3D cristalinas */}
        <radialGradient id="dropClay" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#E0F7FA" />
          <stop offset="45%" stopColor="#4FC3F7" />
          <stop offset="100%" stopColor="#0277BD" />
        </radialGradient>
      </defs>

      {/* 1. SOL (sunny): solo el Sol 3D brillante con rayos */}
      {ambientMode === "sunny" && (
        <g transform="translate(-2, 12)">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <rect
              key={deg}
              x="98"
              y="12"
              width="10"
              height="22"
              rx="5"
              fill="url(#rayClay)"
              transform={`rotate(${deg} 103 62)`}
            />
          ))}
          <circle cx="103" cy="62" r="28" fill="url(#sunClay)" />
          <ellipse
            cx="93"
            cy="50"
            rx="8"
            ry="4.5"
            transform="rotate(-25 93 50)"
            fill="#FFFFFF"
            opacity="0.45"
          />
        </g>
      )}

      {/* 2. NOCHE (night): solo Luna 3D creciente/brillante + estrellitas */}
      {ambientMode === "night" && (
        <g>
          <circle cx="106" cy="72" r="42" fill="#FDE68A" opacity="0.16" />
          <circle cx="106" cy="72" r="30" fill="url(#moonClay)" />
          <circle cx="95" cy="64" r="5" fill="#D97706" opacity="0.22" />
          <circle cx="115" cy="80" r="7" fill="#D97706" opacity="0.18" />
          <circle cx="113" cy="57" r="3.5" fill="#D97706" opacity="0.2" />
          {/* Estrellitas */}
          <path d="M56 46 L58 52 L64 54 L58 56 L56 62 L54 56 L48 54 L54 52 Z" fill="#FFFBEB" />
          <path d="M148 40 L149.5 44.5 L154 46 L149.5 47.5 L148 52 L146.5 47.5 L142 46 L146.5 44.5 Z" fill="#FDE68A" />
          <circle cx="66" cy="96" r="2.5" fill="#FFFBEB" opacity="0.85" />
        </g>
      )}

      {/* 3. NUBLADO (cloudy): solo Nube 3D esponjosa limpia */}
      {ambientMode === "cloudy" && (
        <g transform="translate(0, 8)">
          <ellipse cx="104" cy="116" rx="54" ry="12" fill="rgba(15,23,42,0.22)" />
          <circle cx="64" cy="94" r="26" fill="url(#cloudSphere2)" />
          <circle cx="140" cy="94" r="26" fill="url(#cloudSphere2)" />
          <circle cx="106" cy="68" r="34" fill="url(#cloudSphere1)" />
          <circle cx="78" cy="80" r="25" fill="url(#cloudSphere1)" />
          <rect x="64" y="82" width="76" height="38" rx="19" fill="url(#cloudSphere2)" />
          <ellipse cx="98" cy="50" rx="17" ry="7" fill="#FFFFFF" opacity="0.7" />
        </g>
      )}

      {/* 4. LLUVIA (rain): Nube 3D + Gotas celestes 3D */}
      {ambientMode === "rain" && (
        <g>
          <ellipse cx="104" cy="114" rx="50" ry="10" fill="rgba(15,23,42,0.2)" />
          <circle cx="64" cy="92" r="24" fill="url(#cloudSphere2)" />
          <circle cx="138" cy="92" r="24" fill="url(#cloudSphere2)" />
          <circle cx="106" cy="68" r="32" fill="url(#cloudSphere1)" />
          <circle cx="80" cy="80" r="24" fill="url(#cloudSphere1)" />
          <rect x="64" y="80" width="74" height="36" rx="18" fill="url(#cloudSphere2)" />
          <ellipse cx="98" cy="51" rx="16" ry="7" fill="#FFFFFF" opacity="0.7" />

          {[
            [68, 122],
            [92, 128],
            [116, 122],
            [80, 142],
            [104, 146],
            [128, 138],
            [92, 158],
          ].map(([gx, gy], i) => (
            <g key={i} transform={`translate(${gx}, ${gy}) rotate(12)`}>
              <path
                d="M0,-8 C0,-8 -6,1 -6,5 C-6,8.3 -3.3,11 0,11 C3.3,11 6,8.3 6,5 C6,1 0,-8 0,-8 Z"
                fill="url(#dropClay)"
              />
              <ellipse cx="-1.5" cy="3.5" rx="1.3" ry="2.4" fill="#FFFFFF" opacity="0.65" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
