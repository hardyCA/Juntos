import { useState } from "react";
import { Eye, EyeOff, RotateCcw, X } from "lucide-react";
import { CharacterMood, HouseholdAction, MemberItem } from "../types/finance";
import { formatBs } from "../utils/format";
import { AnimatedNumber } from "./AnimatedNumber";
import { CharacterPopOut } from "./CharacterPopOut";
import { GoldCoin3DIcon } from "./Weather3DIllustration";

interface PocketGameModalProps {
  member: MemberItem;
  receivedThisMonth: number;
  onTogglePrivacy: (memberId: string) => void;
  onExecute: (
    action: HouseholdAction,
    amount: number,
    note?: string,
    targetMemberId?: string
  ) => Promise<void>;
  onOpenCustom: () => void;
  onClose: () => void;
}

interface FloatingDelta {
  id: number;
  text: string;
  positive: boolean;
}

const PARTICLES = [
  { left: "10%", delay: "0s", duration: "8s", size: "h-1 w-1" },
  { left: "24%", delay: "2s", duration: "10s", size: "h-1.5 w-1.5" },
  { left: "42%", delay: "1s", duration: "9s", size: "h-1 w-1" },
  { left: "60%", delay: "3s", duration: "11s", size: "h-1.5 w-1.5" },
  { left: "78%", delay: "0.5s", duration: "8.5s", size: "h-1 w-1" },
  { left: "90%", delay: "2.5s", duration: "9.5s", size: "h-1.5 w-1.5" },
];

const SUBTRACT_AMOUNTS = [5, 10, 20, 50];
const ADD_AMOUNTS = [50, 100];

export function PocketGameModal({
  member,
  receivedThisMonth,
  onTogglePrivacy,
  onExecute,
  onOpenCustom,
  onClose,
}: PocketGameModalProps) {
  const [mood, setMood] = useState<CharacterMood>("idle");
  const [deltas, setDeltas] = useState<FloatingDelta[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isChild = member.role === "child";

  const triggerDelta = async (amount: number, positive: boolean) => {
    if (busy) return;
    setBusy(true);
    setError(null);

    const action: HouseholdAction = isChild
      ? positive
        ? "deposit_child"
        : "spend_child"
      : positive
        ? "withdraw_safe"
        : "spend_member";

    try {
      await onExecute(
        action,
        amount,
        undefined,
        isChild ? member._id : undefined
      );

      const id = Date.now() + Math.random();
      setDeltas((prev) => [
        ...prev,
        { id, text: `${positive ? "+" : "-"}${amount}`, positive },
      ]);
      setMood(positive ? "happy" : "spend");
      setTimeout(() => {
        setDeltas((prev) => prev.filter((d) => d.id !== id));
      }, 1200);
      setTimeout(() => setMood("idle"), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Saldo insuficiente");
      setTimeout(() => setError(null), 2600);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#120d24]/95 px-5 pt-5 pb-8 text-white backdrop-blur-2xl animate-pop-in">
      {/* Partículas estáticas de fondo */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            style={{
              left: p.left,
              top: `${15 + idx * 14}%`,
            }}
            className={`absolute rounded-full bg-white/30 ${p.size}`}
          />
        ))}
      </div>

      {/* Barra superior del modal */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="text-sm font-bold text-white/90">{member.name}</span>

        <div className="flex items-center gap-2">
          {member.isMe && member.role === "adult" && (
            <button
              type="button"
              onClick={() => onTogglePrivacy(member._id)}
              className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur-md"
            >
              {member.isPrivate ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-pink-300" />
                  <span>Privado</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Visible</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/80 backdrop-blur-md hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Arriba al centro: Píldora de resumen + Moneda 3D + Saldo GIGANTE */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="rounded-full border border-white/15 bg-white/10 px-4 py-1 text-xs font-medium text-white/80 backdrop-blur-md">
          {isChild
            ? "Alcancía compartida"
            : `Recibido este mes: ${formatBs(receivedThisMonth)}`}
        </div>

        <div className="mt-3 flex items-center justify-center gap-2.5">
          <GoldCoin3DIcon className="h-10 w-10" />
          <span className="text-5xl font-extrabold tracking-tight text-white drop-shadow-[0_6px_18px_rgba(255,255,255,0.2)]">
            <AnimatedNumber value={member.balance ?? 0} />
          </span>
        </div>

        {error && (
          <p className="mt-2 rounded-full border border-rose-400/40 bg-rose-500/20 px-3.5 py-1 text-xs font-semibold text-rose-200">
            {error}
          </p>
        )}
      </div>

      {/* Centro: Personaje 3D en grande + píldoras flotantes izquierda y derecha */}
      <div className="relative z-10 my-auto flex items-center justify-between gap-2">
        {/* Izquierda: Restar / Gastar */}
        <div className="flex flex-col gap-2.5">
          {SUBTRACT_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              disabled={busy}
              onClick={() => void triggerDelta(amt, false)}
              className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-rose-200 backdrop-blur-md transition hover:bg-rose-500/25 active:scale-90"
            >
              -{amt}
            </button>
          ))}
        </div>

        {/* Personaje central + animaciones "+50" / "-10" */}
        <div className="relative flex items-center justify-center">
          {deltas.map((d) => (
            <span
              key={d.id}
              className={`animate-float-delta pointer-events-none absolute -top-6 z-30 text-2xl font-extrabold drop-shadow-lg ${
                d.positive ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {d.text}
            </span>
          ))}

          <CharacterPopOut
            avatarId={member.avatarId}
            state={mood}
            uid={`game-${member._id}`}
            className="h-56 w-40"
          />
        </div>

        {/* Derecha: Sumar / Sacar de Caja o Meter a Alcancía */}
        <div className="flex flex-col gap-2.5">
          {ADD_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              disabled={busy}
              onClick={() => void triggerDelta(amt, true)}
              className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-emerald-200 backdrop-blur-md transition hover:bg-emerald-500/25 active:scale-90"
            >
              +{amt}
            </button>
          ))}
        </div>
      </div>

      {/* Botones inferiores discretos */}
      <div className="relative z-10 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={onOpenCustom}
          className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/15 active:scale-95"
        >
          {!isChild && <RotateCcw className="h-3.5 w-3.5 text-pink-300" />}
          <span>{isChild ? "Otro monto / Nota" : "Devolver / Otro monto"}</span>
        </button>
      </div>
    </div>
  );
}
