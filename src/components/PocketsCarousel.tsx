import { ArrowUpRight, Heart } from "lucide-react";
import { CharacterMood, MemberItem } from "../types/finance";
import { AnimatedNumber } from "./AnimatedNumber";
import { CharacterPopOut } from "./CharacterPopOut";

interface PocketsCarouselProps {
  members: MemberItem[];
  moods: Record<string, CharacterMood>;
  onSelectMember: (member: MemberItem) => void;
}

function PocketCard({
  member,
  mood,
  compact = false,
  onSelect,
}: {
  member: MemberItem;
  mood: CharacterMood;
  compact?: boolean;
  onSelect: (member: MemberItem) => void;
}) {
  const canInteract = member.isMe || member.role === "child";

  return (
    <button
      type="button"
      disabled={!canInteract}
      onClick={() => canInteract && onSelect(member)}
      className={`bg-frosted-card relative flex flex-col justify-between overflow-visible rounded-[20px] border p-2 text-left backdrop-blur-xl ${
        compact ? "h-[126px] w-[112px]" : "h-[136px] w-[124px]"
      } ${
        member.isMe
          ? "border-white/30 shadow-[0_10px_24px_rgba(255,41,133,0.16)]"
          : "border-white/20"
      } ${canInteract ? "cursor-pointer active:scale-95" : "cursor-default"}`}
    >
      {/* Reflejo diagonal sutil */}
      <span
        className="pointer-events-none absolute inset-0 rounded-[20px] bg-gradient-to-br from-white/15 via-transparent to-transparent"
        aria-hidden="true"
      />

      {/* Personaje 3D sobresaliendo por arriba */}
      <div
        className={`relative z-10 flex w-full items-start justify-center overflow-visible ${
          compact ? "-mt-10 h-[84px]" : "-mt-11 h-[92px]"
        }`}
      >
        <CharacterPopOut
          avatarId={member.avatarId}
          state={mood}
          showEcosystem={false}
          className={compact ? "h-[88px] w-[68px]" : "h-[96px] w-[76px]"}
        />
      </div>

      {/* Pie de tarjeta: Nombre + Saldo a la izquierda, botón rosa ↗ a la derecha */}
      <div className="relative z-20 flex w-full items-end justify-between gap-1">
        <div className="min-w-0">
          <span className="block truncate text-[11px] font-medium text-white/85">
            {member.name}
          </span>
          <span className="block text-xs font-extrabold tracking-tight text-white">
            {member.isHidden ? (
              "Bs •••"
            ) : (
              <AnimatedNumber value={member.balance ?? 0} />
            )}
          </span>
        </div>

        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-slate-950 shadow-[0_2px_8px_rgba(244,114,182,0.55)]">
          <ArrowUpRight className="h-3 w-3 stroke-[2.5]" />
        </span>
      </div>
    </button>
  );
}

export function PocketsCarousel({
  members,
  moods,
  onSelectMember,
}: PocketsCarouselProps) {
  const adults = members.filter((m) => m.role === "adult");
  const children = members.filter((m) => m.role === "child");

  return (
    <div className="no-scrollbar flex h-full flex-col items-center overflow-y-auto px-4 pt-9 pb-20">
      {/* Nivel 1: Padres / Adultos */}
      <div className="relative flex items-center justify-center gap-6">
        {adults.length >= 2 && (
          <div
            className="pointer-events-none absolute top-1/2 left-1/2 z-0 flex -translate-x-1/2 -translate-y-1/2 items-center"
            aria-hidden="true"
          >
            <div className="h-[2px] w-14 bg-gradient-to-r from-purple-400/50 via-pink-400/80 to-orange-300/50" />
            <span className="absolute left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full border border-pink-300/60 bg-[#231433] shadow-[0_0_12px_rgba(255,41,133,0.5)]">
              <Heart className="h-2.5 w-2.5 fill-pink-400 text-pink-400" />
            </span>
          </div>
        )}

        {adults.map((adult) => (
          <div key={adult._id} className="relative z-10">
            <PocketCard
              member={adult}
              mood={moods[adult._id] ?? "idle"}
              onSelect={onSelectMember}
            />
          </div>
        ))}
      </div>

      {/* Ramas conectoras hacia los hijos */}
      {children.length > 0 && (
        <div className="relative flex w-full flex-col items-center">
          {/* Tallo vertical desde la unión de los padres */}
          <div className="h-5 w-[2px] bg-gradient-to-b from-pink-400/80 to-purple-400/60" />

          {/* Barra horizontal si hay 2 o más hijos */}
          {children.length > 1 && (
            <div className="mb-4 h-[2px] w-[58%] max-w-[210px] rounded-full bg-gradient-to-r from-purple-400/40 via-pink-400/75 to-purple-400/40" />
          )}

          {/* Nivel 2: Hijos / Bebés */}
          <div
            className={`flex flex-wrap items-start justify-center gap-3 ${
              children.length === 1 ? "mt-5" : "mt-3"
            }`}
          >
            {children.map((child) => (
              <div key={child._id} className="relative flex flex-col items-center">
                {children.length > 1 && (
                  <div className="-mt-7 mb-7 h-3 w-[2px] bg-pink-400/60" />
                )}
                <PocketCard
                  member={child}
                  mood={moods[child._id] ?? "idle"}
                  compact
                  onSelect={onSelectMember}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
