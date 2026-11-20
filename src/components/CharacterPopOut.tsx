import { AvatarId, CharacterMood } from "../types/finance";

export const AVATAR_CATALOG: Array<{
  id: AvatarId;
  label: string;
  haloColor: string;
}> = [
  { id: "adulto_hombre", label: "Papá", haloColor: "rgba(96,165,250,0.45)" },
  { id: "adulto_mujer", label: "Mamá", haloColor: "rgba(244,114,182,0.45)" },
  { id: "nino_peque", label: "Niño", haloColor: "rgba(251,191,36,0.45)" },
  { id: "bebe", label: "Bebé", haloColor: "rgba(52,211,153,0.45)" },
];

export function resolveAvatarId(raw: string): AvatarId {
  if (raw === "adulto_hombre" || raw === "papa") return "adulto_hombre";
  if (raw === "adulto_mujer" || raw === "mama") return "adulto_mujer";
  if (raw === "nino_peque" || raw === "gato" || raw === "oso" || raw === "conejo") {
    return "nino_peque";
  }
  if (raw === "bebe") return "bebe";
  return "adulto_hombre";
}

function getHaloColor(id: AvatarId): string {
  return (
    AVATAR_CATALOG.find((a) => a.id === id)?.haloColor ??
    "rgba(166,56,255,0.4)"
  );
}

export function CharacterPopOut({
  avatarId,
  showEcosystem = true,
  className = "h-32 w-24",
}: {
  avatarId: string;
  state?: CharacterMood;
  uid?: string;
  staggerIndex?: number;
  showEcosystem?: boolean;
  className?: string;
}) {
  const resolved = resolveAvatarId(avatarId);
  const src = `/assets/characters/${resolved}.png`;
  const halo = getHaloColor(resolved);
  return (
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      {/* Halo de luz detrás del personaje */}
      {showEcosystem && (
        <div
          className="pointer-events-none absolute inset-x-1 top-3 bottom-3 rounded-full blur-xl"
          style={{
            background: `radial-gradient(circle, ${halo} 0%, transparent 72%)`,
          }}
        />
      )}

      {/* Render 3D Pixar estático */}
      <img
        src={src}
        alt={resolved}
        className="relative z-10 h-full w-full object-contain drop-shadow-[0_12px_16px_rgba(0,0,0,0.65)]"
      />

      {/* Sombra fija debajo de los pies */}
      {showEcosystem && (
        <div className="pointer-events-none -mt-2 h-2.5 w-14 rounded-full bg-black/55 blur-[2px] ring-1 ring-white/10" />
      )}
    </div>
  );
}

export function MemberAvatar3D({
  avatarId,
}: {
  avatarId: string;
  uid?: string;
}) {
  const resolved = resolveAvatarId(avatarId);
  return (
    <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-purple-400/35 to-pink-500/35 ring-1 ring-white/30">
      <img
        src={`/assets/characters/${resolved}.png`}
        alt={resolved}
        className="h-full w-full object-cover object-top"
      />
    </div>
  );
}
