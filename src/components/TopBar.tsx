import { Menu, Mic, Search, Sparkles } from "lucide-react";
import { MemberItem } from "../types/finance";
import { MemberAvatar3D } from "./CharacterPopOut";

interface TopBarProps {
  activeMember?: MemberItem;
  isListening: boolean;
  onOpenCodeModal: () => void;
  onToggleVoice: () => void;
  onOpenProfileMenu: () => void;
  onOpenMirador?: () => void;
}

export function TopBar({
  activeMember,
  isListening,
  onOpenCodeModal,
  onToggleVoice,
  onOpenProfileMenu,
  onOpenMirador,
}: TopBarProps) {
  return (
    <header className="flex w-full items-center justify-between gap-2.5 px-4 pt-[max(0.65rem,env(safe-area-inset-top))] pb-1.5">
      {/* Izquierda: Ícono 3x3 puntos blancos */}
      <button
        type="button"
        onClick={onOpenCodeModal}
        aria-label="Código del hogar"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:bg-white/10 active:scale-90"
      >
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 9 }).map((_, idx) => (
            <span
              key={idx}
              className="h-1 w-1 rounded-full bg-white/90"
            />
          ))}
        </div>
      </button>

      {/* Centro: Cápsula oscura hundida Hablar o buscar */}
      <button
        type="button"
        onClick={onToggleVoice}
        className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-full border px-4 py-2.5 text-left transition active:scale-[0.98] ${
          isListening
            ? "border-pink-400/70 bg-pink-500/20 shadow-[0_0_16px_rgba(255,41,133,0.4)]"
            : "border-white/10 bg-black/40 hover:border-white/20"
        }`}
      >
        {isListening ? (
          <Mic className="h-4 w-4 shrink-0 animate-pulse text-pink-300" />
        ) : (
          <Search className="h-4 w-4 shrink-0 text-white/55" />
        )}
        <span className="truncate text-xs font-medium text-white/65">
          {isListening ? "Escuchando comando..." : "Hablar o buscar..."}
        </span>
      </button>

      {/* Derecha: Mirador 2.5D + Cápsula de Perfil */}
      <div className="flex shrink-0 items-center gap-1.5">
        {onOpenMirador && (
          <button
            type="button"
            onClick={onOpenMirador}
            aria-label="Mirador 2.5D"
            title="Mirador 2.5D"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-indigo-400/35 bg-indigo-500/20 text-amber-200 transition hover:bg-indigo-500/35 active:scale-90"
          >
            <Sparkles className="h-4 w-4" />
          </button>
        )}
        <button
        type="button"
        onClick={onOpenProfileMenu}
        aria-label="Menú de perfil"
        className="flex shrink-0 items-center gap-2 rounded-full border border-white/25 bg-white/10 p-1 pr-3 backdrop-blur-md transition hover:bg-white/15 active:scale-95"
      >
        {activeMember ? (
          <MemberAvatar3D
            avatarId={activeMember.avatarId}
            uid={activeMember._id}
          />
        ) : (
          <span className="h-7 w-7 rounded-full bg-white/20" />
        )}
        <Menu className="h-4 w-4 text-white/90" />
      </button>
      </div>
    </header>
  );
}
