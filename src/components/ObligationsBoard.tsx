import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Clock, Plus, Trash2, X } from "lucide-react";
import { ObligationItem, ObligationKind } from "../types/finance";
import { formatBs, formatCountdown } from "../utils/format";
import { vibrateSuccess } from "../utils/haptics";

interface ObligationsBoardProps {
  obligations: ObligationItem[];
  activeMemberName: string;
  onCreateObligation: (params: {
    kind: ObligationKind;
    title: string;
    amount: number;
    dueDate?: string;
    note?: string;
    createdByName: string;
  }) => Promise<void>;
  onSettleObligation: (id: string, applyToSafe: boolean) => Promise<void>;
  onRemoveObligation: (id: string) => Promise<void>;
}

export function ObligationsBoard({
  obligations,
  activeMemberName,
  onCreateObligation,
  onSettleObligation,
  onRemoveObligation,
}: ObligationsBoardProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [kind, setKind] = useState<ObligationKind>("debt");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [applyToSafe, setApplyToSafe] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debts = obligations.filter((o) => o.kind === "debt");
  const receivables = obligations.filter((o) => o.kind === "receivable");

  const pendingDebtTotal = debts
    .filter((d) => !d.settled)
    .reduce((acc, d) => acc + d.amount, 0);
  const pendingReceivableTotal = receivables
    .filter((r) => !r.settled)
    .reduce((acc, r) => acc + r.amount, 0);

  const handleCreate = async () => {
    const val = parseFloat(amount);
    if (!title.trim() || !Number.isFinite(val) || val <= 0) {
      setError("Completa concepto y monto válido");
      return;
    }
    setError(null);
    await onCreateObligation({
      kind,
      title,
      amount: val,
      dueDate: dueDate || undefined,
      note: note.trim() || undefined,
      createdByName: activeMemberName,
    });
    vibrateSuccess();
    setTitle("");
    setAmount("");
    setDueDate("");
    setNote("");
    setShowAdd(false);
  };

  const handleSettle = async (id: string) => {
    try {
      setError(null);
      await onSettleObligation(id, applyToSafe);
      vibrateSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo aplicar");
    }
  };

  return (
    <div className="no-scrollbar flex h-full flex-col overflow-y-auto px-4 pt-3 pb-24">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex gap-2 text-[10px] font-semibold">
          <span className="rounded-full border border-rose-400/25 bg-rose-500/15 px-2.5 py-1 text-rose-200">
            Por pagar: {formatBs(pendingDebtTotal)}
          </span>
          <span className="rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2.5 py-1 text-emerald-200">
            Por cobrar: {formatBs(pendingReceivableTotal)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="bg-hero-neon flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-white active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Añadir</span>
        </button>
      </div>

      {error && (
        <p className="mb-2 rounded-xl bg-rose-500/20 px-3 py-1.5 text-center text-xs text-rose-200">
          {error}
        </p>
      )}

      {obligations.length === 0 ? (
        <div className="bg-frosted-card rounded-[24px] border border-white/15 px-5 py-8 text-center backdrop-blur-xl">
          <p className="text-xs font-semibold text-white/90">
            Sin deudas ni cobros pendientes
          </p>
          <p className="mt-1 text-[11px] text-white/55">
            Anota pagos de banco, servicios o ingresos que esperan cobrar.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {obligations.map((item) => {
            const isDebt = item.kind === "debt";
            const countdown = !item.settled
              ? formatCountdown(item.dueDate)
              : null;
            return (
              <div
                key={item._id}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 backdrop-blur-md ${
                  item.settled
                    ? "border-white/10 bg-white/[0.03] opacity-55"
                    : countdown?.urgent
                      ? "border-amber-400/35 bg-amber-500/10"
                      : "border-white/15 bg-white/[0.07]"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      isDebt
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-emerald-500/20 text-emerald-300"
                    }`}
                  >
                    {isDebt ? (
                      <ArrowUpRight className="h-4 w-4" />
                    ) : (
                      <ArrowDownLeft className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-bold text-white">
                        {item.title}
                      </p>
                      {countdown && (
                        <span
                          className={`flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                            countdown.urgent
                              ? "bg-amber-400/25 text-amber-200"
                              : "bg-white/10 text-white/70"
                          }`}
                        >
                          <Clock className="h-2.5 w-2.5" />
                          {countdown.short}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[10px] text-white/50">
                      {isDebt ? "Pago / Banco" : "Por cobrar"}
                      {item.note ? ` · ${item.note}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`text-xs font-extrabold ${
                      isDebt ? "text-rose-200" : "text-emerald-200"
                    }`}
                  >
                    {formatBs(item.amount)}
                  </span>

                  {item.settled ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleSettle(item._id)}
                      className={`rounded-xl px-2.5 py-1 text-[10px] font-bold text-white active:scale-95 ${
                        isDebt ? "bg-rose-500/80" : "bg-emerald-500/80"
                      }`}
                    >
                      {isDebt ? "Pagar" : "Cobrar"}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void onRemoveObligation(item._id)}
                    className="text-white/35 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="w-full max-w-sm rounded-[28px] border border-white/20 bg-[#1a152c]/95 p-5 text-white shadow-2xl backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">Nueva Cuenta</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-full bg-white/10 p-1.5 text-white/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setKind("debt")}
                className={`rounded-xl py-2 text-xs font-semibold ${
                  kind === "debt"
                    ? "neon-pill-active text-white"
                    : "bg-white/10 text-white/60"
                }`}
              >
                Deuda / Banco
              </button>
              <button
                type="button"
                onClick={() => setKind("receivable")}
                className={`rounded-xl py-2 text-xs font-semibold ${
                  kind === "receivable"
                    ? "neon-pill-active text-white"
                    : "bg-white/10 text-white/60"
                }`}
              >
                Ingreso por cobrar
              </button>
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  kind === "debt"
                    ? "Ej. Cuota Banco, Luz, Tarjeta..."
                    : "Ej. Sueldo, Préstamo, Venta..."
                }
                className="w-full rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Monto en Bs"
                  className="w-full rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none"
                />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-2xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:outline-none"
                />
              </div>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Vencimiento o nota (opcional)"
                className="w-full rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none"
              />

              <label className="flex items-center gap-2 pt-1 text-[11px] text-white/75">
                <input
                  type="checkbox"
                  checked={applyToSafe}
                  onChange={(e) => setApplyToSafe(e.target.checked)}
                  className="accent-pink-500"
                />
                <span>Al pagar/cobrar, actualizar la Caja Fuerte</span>
              </label>

              <button
                type="button"
                onClick={() => void handleCreate()}
                className="bg-hero-neon mt-2 w-full rounded-2xl py-3 text-xs font-bold text-white"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
