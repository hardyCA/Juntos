import { ArrowDownLeft, ArrowUpRight, BarChart3, X } from "lucide-react";
import { SafeSummary } from "../types/finance";
import { formatBs } from "../utils/format";

export function SafeSummaryModal({
  summary,
  safeBalance,
  onClose,
}: {
  summary: SafeSummary;
  safeBalance: number;
  onClose: () => void;
}) {
  const monthIn = summary.monthIn ?? summary.totalIn;
  const monthOut = summary.monthOut ?? summary.totalOut;
  const prevIn = summary.prevMonthIn ?? 0;
  const prevOut = summary.prevMonthOut ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-xs rounded-[28px] border border-white/20 bg-[#1a152c]/95 p-5 text-white shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-pink-300" />
            <h3 className="text-sm font-bold">Resumen Caja Fuerte</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-1.5 text-white/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 rounded-2xl border border-white/10 bg-black/35 p-3 text-center">
          <span className="text-[10px] font-medium text-white/55">
            Disponible ahora
          </span>
          <p className="mt-0.5 text-2xl font-extrabold text-white">
            {formatBs(safeBalance)}
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-3">
            <p className="mb-2 text-[11px] font-bold text-pink-200">
              Este mes
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-emerald-300">
                <ArrowDownLeft className="h-3.5 w-3.5" />
                <div>
                  <span className="block text-[10px] text-white/50">Entró</span>
                  <span className="font-bold">{formatBs(monthIn)}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-rose-300">
                <ArrowUpRight className="h-3.5 w-3.5" />
                <div>
                  <span className="block text-[10px] text-white/50">Salió</span>
                  <span className="font-bold">{formatBs(monthOut)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
            <p className="mb-1.5 text-[11px] font-semibold text-white/60">
              Mes anterior
            </p>
            <div className="flex justify-between text-xs text-white/80">
              <span>Entró: {formatBs(prevIn)}</span>
              <span>Salió: {formatBs(prevOut)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
