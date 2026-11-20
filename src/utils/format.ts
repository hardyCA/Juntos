export function formatBs(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) {
    return "Bs ••••";
  }
  const hasDecimals = Math.abs(amount % 1) > 0.001;
  return `Bs ${amount.toLocaleString("es-BO", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return "Hace un momento";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;

  return new Date(timestamp).toLocaleDateString("es-BO", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCountdown(
  dueDate?: string
): { short: string; full: string; urgent: boolean } | null {
  if (!dueDate) return null;
  const target = new Date(`${dueDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) {
    return { short: "¡Hoy!", full: "¡Es hoy!", urgent: true };
  }
  if (diffDays === 1) {
    return { short: "1 día", full: "Falta 1 día", urgent: true };
  }
  if (diffDays > 1) {
    return {
      short: `${diffDays} días`,
      full: `Faltan ${diffDays} días`,
      urgent: diffDays <= 7,
    };
  }
  const passed = Math.abs(diffDays);
  return {
    short: `-${passed}d`,
    full: passed === 1 ? "Fue ayer" : `Hace ${passed} días`,
    urgent: false,
  };
}
