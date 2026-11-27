import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, History, ShoppingBag, X } from "lucide-react";
import { CharacterMood, HouseholdAction, MemberItem, MovementItem } from "../types/finance";
import { formatBs, formatRelativeTime } from "../utils/format";
import { vibrateError, vibrateSuccess } from "../utils/haptics";
import { AnimatedNumber } from "./AnimatedNumber";
import { CharacterPopOut } from "./CharacterPopOut";
import { GoldCoin3DIcon } from "./Weather3DIllustration";

interface PocketGameModalProps {
  member: MemberItem;
  receivedThisMonth: number;
  memberMovements: MovementItem[];
  onTogglePrivacy: (memberId: string) => void;
  onExecute: (
    action: HouseholdAction,
    amount: number,
    note?: string,
    targetMemberId?: string
  ) => Promise<void>;
  onOpenSpendCustom: () => void;
  onOpenIncomeCustom: () => void;
  onClose: () => void;
}

const PARTICLES = [
  { left: "10%", size: "h-1 w-1" },
  { left: "24%", size: "h-1.5 w-1.5" },
  { left: "42%", size: "h-1 w-1" },
  { left: "60%", size: "h-1.5 w-1.5" },
  { left: "78%", size: "h-1 w-1" },
  { left: "90%", size: "h-1.5 w-1.5" },
];

const SUBTRACT_AMOUNTS = [5, 10, 20, 50];
const ADD_AMOUNTS = [50, 100];

export function PocketGameModal({
  member,
  receivedThisMonth,
  memberMovements,
  onTogglePrivacy,
  onExecute,
  onOpenSpendCustom,
  onOpenIncomeCustom,
  onClose,
}: PocketGameModalProps) {
  const [mood, setMood] = useState<CharacterMood>("idle");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isChild = member.role === "child";

  const handleQuick = async (amount: number, positive: boolean) => {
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
      vibrateSuccess();
      setMood(positive ? "happy" : "spend");
      setFeedback(
        positive
          ? isChild
            ? `+Bs ${amount} a ${member.name}`
            : `+Bs ${amount} de Caja Fuerte`
          : `-Bs ${amount} gastado`
      );
      setTimeout(() => setFeedback(null), 1800);
      setTimeout(() => setMood("idle"), 1500);
    } catch (err) {
      vibrateError();
      setError(err instanceof Error ? err.message : "Saldo insuficiente");
      setTimeout(() => setError(null), 2600);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#120d24]/95 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white backdrop-blur-2xl">
      {/* Partículas estáticas de fondo */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            style={{ left: p.left, top: `${15 + idx * 14}%` }}
            className={`absolute rounded-full bg-white/30 ${p.size}`}
          />
        ))}
      </div>

      {/* Barra superior del modal */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="text-sm font-bold text-white/90">{member.name}</span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition ${
              showHistory
                ? "neon-pill-active text-white"
                : "border-white/20 bg-white/10 text-white/85"
            }`}
          >
            <History className="h-3.5 w-3.5 text-pink-300" />
            <span>Historial</span>
          </button>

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

        <div className="mt-2.5 flex items-center justify-center gap-2.5">
          <GoldCoin3DIcon className="h-9 w-9" />
          <span className="text-4xl font-extrabold tracking-tight text-white drop-shadow-[0_6px_18px_rgba(255,255,255,0.2)] sm:text-5xl">
            <AnimatedNumber value={member.balance ?? 0} />
          </span>
        </div>

        {(error || feedback) && (
          <p
            className={`mt-2 rounded-full border px-3.5 py-1 text-xs font-semibold ${
              error
                ? "border-rose-400/40 bg-rose-500/20 text-rose-200"
                : "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
            }`}
          >
            {error ?? feedback}
          </p>
        )}
      </div>

      {/* Centro: Historial propio o Personaje 3D + botones claros de Gastar / Ingresar */}
      {showHistory ? (
        <div className="no-scrollbar relative z-10 my-3 flex-1 space-y-2 overflow-y-auto rounded-3xl border border-white/15 bg-black/35 p-3.5 backdrop-blur-md">
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/55">
            Movimientos de {member.name}
          </p>
          {memberMovements.length === 0 ? (
            <p className="py-10 text-center text-xs text-white/45">
              Aún no hay gastos ni ingresos en este bolsillo.
            </p>
          ) : (
            memberMovements.map((mv) => {
              const isPlus =
                mv.type === "withdraw_safe" || mv.type === "deposit_child";
              return (
                <div
                  key={mv._id}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.05] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      {mv.type === "spend_member" || mv.type === "spend_child"
                        ? "Gasto"
                        : mv.type === "return_safe"
                          ? "Devuelto a Caja"
                          : isChild
                            ? "Ingreso a alcancía"
                            : "Sacado de Caja Fuerte"}
                      {mv.note ? ` · ${mv.note}` : ""}
                    </p>
                    <p className="text-[10px] text-white/45">
                      {formatRelativeTime(mv.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold ${
                      isPlus ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {isPlus ? "+" : "-"}
                    {formatBs(mv.amount)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="relative z-10 my-auto flex items-center justify-between gap-2">
          {/* Izquierda: GASTAR */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300/90">
              Gastar
            </span>
            {SUBTRACT_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={busy}
                onClick={() => void handleQuick(amt, false)}
                className="rounded-full border border-rose-300/25 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-100 backdrop-blur-md transition hover:bg-rose-500/30 active:scale-90"
              >
                -Bs {amt}
              </button>
            ))}
          </div>

          {/* Personaje central */}
          <div className="relative flex items-center justify-center">
            <CharacterPopOut
              avatarId={member.avatarId}
              state={mood}
              className="h-48 w-36 sm:h-56 sm:w-40"
            />
          </div>

          {/* Derecha: INGRESAR / SACAR DE CAJA */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/90">
              {isChild ? "Meter" : "De Caja"}
            </span>
            {ADD_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={busy}
                onClick={() => void handleQuick(amt, true)}
                className="rounded-full border border-emerald-300/25 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-100 backdrop-blur-md transition hover:bg-emerald-500/30 active:scale-90"
              >
                +Bs {amt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Botones inferiores claros: Gastar con nota vs Ingresar / Devolver */}
      <div className="relative z-10 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onOpenSpendCustom}
          className="flex items-center justify-center gap-1.5 rounded-2xl border border-rose-400/30 bg-rose-500/20 py-3 text-xs font-bold text-rose-100 backdrop-blur-md transition active:scale-95"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>Gastar otro monto</span>
        </button>

        <button
          type="button"
          onClick={onOpenIncomeCustom}
          className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/30 bg-emerald-500/20 py-3 text-xs font-bold text-emerald-100 backdrop-blur-md transition active:scale-95"
        >
          {isChild ? (
            <ArrowDownLeft className="h-3.5 w-3.5" />
          ) : (
            <ArrowUpRight className="h-3.5 w-3.5" />
          )}
          <span>{isChild ? "Meter otro monto" : "Sacar / Devolver"}</span>
        </button>
      </div>
    </div>
  );
}
