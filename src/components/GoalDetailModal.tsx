import { Award, Calendar, CheckCircle2, Clock, Sparkles, Trash2, X } from "lucide-react";
import { GoalItem } from "../types/finance";
import { formatBs, formatCountdown } from "../utils/format";

interface GoalDetailModalProps {
  goal: GoalItem;
  activeMemberName: string;
  accentGradient: string;
  onFulfill: (goalId: string, fulfilledByName: string) => Promise<void>;
  onRemove: (goalId: string) => Promise<void>;
  onClose: () => void;
}

function formatDueDate(raw?: string): string | null {
  if (!raw) return null;
  const parsed = new Date(`${raw}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString("es-BO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function GoalDetailModal({
  goal,
  activeMemberName,
  accentGradient,
  onFulfill,
  onRemove,
  onClose,
}: GoalDetailModalProps) {
  const dateLabel = formatDueDate(goal.dueDate);
  const countdown = !goal.completed ? formatCountdown(goal.dueDate) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-5 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Botón cerrar arriba a la izquierda */}
        <button
          type="button"
          onClick={onClose}
          className="absolute -top-3 left-2 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-[#17122b] text-white/85 shadow-lg"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Tarjeta principal estilo Fortnite / Hero Pop-Out */}
        <div
          style={{ background: accentGradient }}
          className="relative overflow-visible rounded-[32px] border border-white/25 px-5 pt-6 pb-6 text-white shadow-[0_24px_56px_rgba(0,0,0,0.75)]"
        >
          {/* Marca de agua gigante vertical/diagonal detrás */}
          <span
            className="pointer-events-none absolute left-4 top-6 select-none text-5xl font-black uppercase tracking-tighter text-white/10"
            aria-hidden="true"
          >
            {goal.completed ? "LOGRO" : "META"}
          </span>

          {/* Imagen Pop-Out sobresaliendo enorme por arriba a la derecha */}
          <div className="pointer-events-none relative -mt-20 mb-2 flex justify-end pr-1">
            {goal.imageDataUrl ? (
              <img
                src={goal.imageDataUrl}
                alt={goal.title}
                className="h-44 w-44 object-contain drop-shadow-[0_18px_24px_rgba(0,0,0,0.65)]"
              />
            ) : (
              <div className="flex h-32 w-32 items-center justify-center rounded-3xl bg-white/15 backdrop-blur-md">
                <Sparkles className="h-14 w-14 text-white" />
              </div>
            )}
          </div>

          {/* Título y datos principales */}
          <div className="relative z-10 space-y-3">
            <div>
              <span className="inline-block rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/85">
                Sugerido por {goal.suggestedByName ?? "Familia"}
              </span>
              <h3 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-white">
                {goal.title}
              </h3>
            </div>

            {goal.description && (
              <p className="rounded-2xl border border-white/15 bg-black/20 px-3.5 py-2.5 text-xs leading-relaxed text-white/90 backdrop-blur-sm">
                {goal.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              {countdown && (
                <span className="flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/20 px-3 py-1 font-extrabold text-amber-100">
                  <Clock className="h-3.5 w-3.5 text-amber-200" />
                  <span>{countdown.full}</span>
                </span>
              )}
              {dateLabel && (
                <span className="flex items-center gap-1.5 rounded-full border border-white/20 bg-black/25 px-3 py-1 text-white/90">
                  <Calendar className="h-3.5 w-3.5 text-white/75" />
                  <span>{dateLabel}</span>
                </span>
              )}
              {goal.targetAmount && (
                <span className="rounded-full border border-white/20 bg-black/25 px-3 py-1 text-amber-200">
                  Meta: {formatBs(goal.targetAmount)}
                </span>
              )}
            </div>

            {/* Acciones */}
            <div className="flex items-center gap-2 pt-2">
              {goal.completed ? (
                <div className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-emerald-300/45 bg-emerald-500/30 py-3 text-xs font-extrabold text-white backdrop-blur-md">
                  <Award className="h-4 w-4 text-amber-200" />
                  <span>Logro de {goal.fulfilledByName ?? "Todos"}</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    void onFulfill(goal._id, activeMemberName).then(onClose)
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white py-3 text-xs font-extrabold text-slate-950 shadow-lg transition active:scale-95"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>¡Lo cumplí!</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void onRemove(goal._id).then(onClose)}
                aria-label="Eliminar objetivo"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/30 text-white/80 hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
