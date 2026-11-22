import { ArrowDownLeft, ArrowLeftRight, ShoppingBag, Undo2 } from "lucide-react";
import { MovementItem } from "../types/finance";
import { formatBs, formatRelativeTime } from "../utils/format";

function describeMovement(m: MovementItem): string {
  switch (m.type) {
    case "deposit_safe":
      return `${m.actorName} metió a Caja Fuerte`;
    case "withdraw_safe":
      return `${m.actorName} sacó de Caja Fuerte`;
    case "return_safe":
      return `${m.actorName} devolvió a Caja`;
    case "spend_member":
      return `${m.actorName} gastó de su bolsillo`;
    case "deposit_child":
      return `${m.actorName} guardó para ${m.targetMemberName ?? "peque"}`;
    case "spend_child":
      return `${m.actorName} usó de ${m.targetMemberName ?? "peque"}`;
    case "to_reserve":
      return `${m.actorName} apartó en Reserva`;
    case "from_reserve":
      return `${m.actorName} sacó de Reserva`;
  }
}

export function MovementsGlassList({
  movements,
  onUndo,
}: {
  movements: MovementItem[];
  onUndo?: (movementId: string) => Promise<void>;
}) {
  if (movements.length === 0) {
    return (
      <div className="px-4 py-10 text-center text-xs text-white/45">
        Aún no hay movimientos registrados.
      </div>
    );
  }

  return (
    <div className="no-scrollbar h-full space-y-2 overflow-y-auto px-4 pt-3 pb-24">
      {movements.map((m) => {
        const isIncome =
          m.type === "deposit_safe" ||
          m.type === "deposit_child" ||
          m.type === "return_safe";
        const isExpense =
          m.type === "spend_member" || m.type === "spend_child";
        const Icon = isIncome
          ? ArrowDownLeft
          : isExpense
            ? ShoppingBag
            : ArrowLeftRight;

        return (
          <div
            key={m._id}
            className="flex items-center justify-between gap-2.5 rounded-2xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 backdrop-blur-md"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  isIncome
                    ? "bg-emerald-500/20 text-emerald-300"
                    : isExpense
                      ? "bg-pink-500/20 text-pink-300"
                      : "bg-purple-500/20 text-purple-300"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white/95">
                  {describeMovement(m)}
                </p>
                <p className="truncate text-[10px] text-white/45">
                  {m.note ? `${m.note} · ` : ""}
                  {formatRelativeTime(m.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span
                className={`text-xs font-bold ${
                  isIncome
                    ? "text-emerald-300"
                    : isExpense
                      ? "text-pink-300"
                      : "text-white"
                }`}
              >
                {formatBs(m.amount)}
              </span>

              {onUndo && (
                <button
                  type="button"
                  onClick={() => void onUndo(m._id)}
                  title="Anular y revertir saldo"
                  className="rounded-lg bg-white/10 p-1.5 text-white/55 transition hover:bg-rose-500/25 hover:text-rose-200 active:scale-90"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
