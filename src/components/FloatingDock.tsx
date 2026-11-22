import { Heart, Home, Mic, PiggyBank } from "lucide-react";

export type DockSection = "home" | "voice" | "reserve" | "family";

interface FloatingDockProps {
  activeSection: DockSection;
  isListening: boolean;
  onSelectHome: () => void;
  onToggleVoice: () => void;
  onOpenReserve: () => void;
  onOpenFamily: () => void;
}

export function FloatingDock({
  activeSection,
  isListening,
  onSelectHome,
  onToggleVoice,
  onOpenReserve,
  onOpenFamily,
}: FloatingDockProps) {
  const items: Array<{
    id: DockSection;
    label: string;
    icon: typeof Home;
    onClick: () => void;
  }> = [
    { id: "home", label: "Inicio", icon: Home, onClick: onSelectHome },
    { id: "voice", label: "Voz", icon: Mic, onClick: onToggleVoice },
    { id: "reserve", label: "Reserva", icon: PiggyBank, onClick: onOpenReserve },
    { id: "family", label: "Árbol Familiar", icon: Heart, onClick: onOpenFamily },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-6">
      <div className="flex w-full max-w-[300px] items-center justify-between rounded-full border border-white/20 bg-white/[0.08] px-2.5 py-2 shadow-[0_14px_34px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-xl">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeSection === item.id || (item.id === "voice" && isListening);

          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-label={item.label}
              className={`relative flex h-11 w-14 items-center justify-center rounded-full transition active:scale-90 ${
                isActive
                  ? "border border-pink-400/80 bg-white/10 text-pink-400 shadow-[0_0_16px_rgba(255,75,145,0.45)]"
                  : item.id === "family"
                    ? "text-pink-300/85 hover:text-pink-300"
                    : "text-indigo-100/75 hover:text-white"
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  item.id === "family" ? "fill-pink-400/25" : ""
                } ${
                  item.id === "voice" && isListening
                    ? "animate-pulse text-pink-400"
                    : ""
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
