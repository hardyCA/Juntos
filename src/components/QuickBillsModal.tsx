import { useState } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import { HouseholdAction, MemberItem } from "../types/finance";

export interface BillsModalContext {
  title: string;
  primaryAction: HouseholdAction;
  primaryLabel: string;
  secondaryAction?: HouseholdAction;
  secondaryLabel?: string;
  targetMember?: MemberItem;
  showPrivacyToggle?: boolean;
}

interface QuickBillsModalProps {
  context: BillsModalContext;
  onTogglePrivacy?: (memberId: string) => void;
  onClose: () => void;
  onSubmit: (
    action: HouseholdAction,
    amount: number,
    note?: string,
    targetMemberId?: string
  ) => Promise<void>;
}

const BILLS = [10, 20, 50, 100, 200, 500];

export function QuickBillsModal({
  context,
  onTogglePrivacy,
  onClose,
  onSubmit,
}: QuickBillsModalProps) {
  const [selectedAction, setSelectedAction] = useState<HouseholdAction>(
    context.primaryAction
  );
  const [amountInput, setAmountInput] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async (val: number) => {
    if (!Number.isFinite(val) || val <= 0) {
      setError("Elige o escribe un monto válido en Bs");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(
        selectedAction,
        val,
        note.trim() || undefined,
        context.targetMember?._id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo completar");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-sm rounded-[28px] border border-white/20 bg-[#1a152c]/95 p-5 text-white shadow-[0_24px_56px_rgba(0,0,0,0.75)] backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="text-base font-bold tracking-tight text-white">
            {context.title}
          </h3>
          <div className="flex items-center gap-1.5">
            {context.showPrivacyToggle &&
              context.targetMember &&
              onTogglePrivacy && (
                <button
                  type="button"
                  onClick={() => onTogglePrivacy(context.targetMember!._id)}
                  className="flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/90 transition hover:bg-white/15"
                >
                  {context.targetMember.isPrivate ? (
                    <>
                      <EyeOff className="h-3 w-3 text-pink-300" />
                      <span>Privado</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3 text-emerald-300" />
                      <span>Visible</span>
                    </>
                  )}
                </button>
              )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-white/10 p-1.5 text-white/70 hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {context.secondaryAction && context.secondaryLabel && (
          <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-black/35 p-1">
            <button
              type="button"
              onClick={() => setSelectedAction(context.primaryAction)}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                selectedAction === context.primaryAction
                  ? "bg-hero-neon text-white shadow-md"
                  : "text-white/60 hover:text-white"
              }`}
            >
              {context.primaryLabel}
            </button>
            <button
              type="button"
              onClick={() => setSelectedAction(context.secondaryAction!)}
              className={`rounded-xl py-2 text-xs font-semibold transition ${
                selectedAction === context.secondaryAction
                  ? "bg-hero-neon text-white shadow-md"
                  : "text-white/60 hover:text-white"
              }`}
            >
              {context.secondaryLabel}
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          {BILLS.map((bill) => {
            const isSelected = Number(amountInput) === bill;
            return (
              <button
                key={bill}
                type="button"
                disabled={submitting}
                onClick={() => setAmountInput(String(bill))}
                className={`rounded-2xl border py-2.5 text-sm font-bold transition active:scale-95 ${
                  isSelected
                    ? "neon-pill-active text-white"
                    : "border-white/15 bg-white/[0.06] text-white/85 hover:bg-white/10"
                }`}
              >
                Bs {bill}
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.5"
            placeholder="Otro monto (Bs)"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm font-bold text-white placeholder:text-white/35 focus:border-pink-400/60 focus:outline-none"
          />
          <input
            type="text"
            maxLength={50}
            placeholder="Nota (opcional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-pink-400/60 focus:outline-none"
          />
        </div>

        {error && (
          <p className="mt-2.5 rounded-xl bg-rose-500/20 px-3 py-1.5 text-center text-xs font-medium text-rose-200">
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={submitting || !amountInput}
          onClick={() => void handleConfirm(parseFloat(amountInput))}
          className="bg-hero-neon mt-4 w-full rounded-2xl py-3 text-sm font-bold text-white shadow-[0_8px_24px_rgba(255,41,133,0.35)] transition active:scale-[0.98] disabled:opacity-40"
        >
          {submitting
            ? "Guardando..."
            : `Confirmar${amountInput ? ` · Bs ${amountInput}` : ""}`}
        </button>
      </div>
    </div>
  );
}
