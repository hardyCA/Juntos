import { useState } from "react";
import {
  Cake,
  Coffee,
  Cookie,
  CupSoda,
  Heart,
  Pizza,
  Utensils,
  X,
} from "lucide-react";
import { MemberItem } from "../types/finance";

export const CRAVING_PRESETS = [
  { id: "pollo", label: "Pollo", icon: Utensils },
  { id: "pastel", label: "Pastel", icon: Cake },
  { id: "cafe", label: "Café", icon: Coffee },
  { id: "refresco", label: "Refresco", icon: CupSoda },
  { id: "pizza", label: "Pizza", icon: Pizza },
  { id: "paseo", label: "Paseo", icon: Heart },
  { id: "dulce", label: "Dulce", icon: Cookie },
] as const;

export function getCravingIcon(iconId: string) {
  return CRAVING_PRESETS.find((p) => p.id === iconId)?.icon ?? Heart;
}

export function CravingModal({
  member,
  onSetCraving,
  onFulfillCraving,
  onClose,
}: {
  member: MemberItem;
  onSetCraving: (memberId: string, text: string, icon: string) => Promise<void>;
  onFulfillCraving: (memberId: string) => Promise<void>;
  onClose: () => void;
}) {
  const [text, setText] = useState(member.craving?.text ?? "");
  const [icon, setIcon] = useState(member.craving?.icon ?? "pollo");
  const canEdit = member.isMe || member.role === "child";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-xs rounded-[28px] border border-white/20 bg-[#1a152c]/95 p-5 text-white shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold">
            {canEdit
              ? `Antojo de ${member.name}`
              : `${member.name} quiere...`}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-1.5 text-white/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {canEdit ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {CRAVING_PRESETS.map((p) => {
                const Icon = p.icon;
                const active = icon === p.id && text === p.label;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setIcon(p.id);
                      setText(p.label);
                    }}
                    className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "neon-pill-active text-white"
                        : "border border-white/15 bg-white/10 text-white/80"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              maxLength={28}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="O escribe otro antojo..."
              className="w-full rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none"
            />

            <div className="flex gap-2">
              {member.craving && (
                <button
                  type="button"
                  onClick={() => void onFulfillCraving(member._id).then(onClose)}
                  className="rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white/80"
                >
                  Quitar
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  void onSetCraving(member._id, text, icon).then(onClose)
                }
                className="bg-hero-neon flex-1 rounded-2xl py-2.5 text-xs font-bold text-white"
              >
                Guardar antojo
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-center">
            <p className="rounded-2xl border border-pink-400/25 bg-pink-500/15 py-3 text-base font-extrabold text-pink-100">
              {member.craving?.text ?? "Sin antojo"}
            </p>
            <button
              type="button"
              onClick={() => void onFulfillCraving(member._id).then(onClose)}
              className="bg-hero-neon w-full rounded-2xl py-3 text-xs font-bold text-white"
            >
              ¡Concedido!
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
