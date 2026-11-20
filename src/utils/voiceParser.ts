import { MemberItem, ParsedVoiceCommand } from "../types/finance";

const WORD_NUMBERS: Record<string, number> = {
  cinco: 5,
  diez: 10,
  veinte: 20,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
  ciento: 100,
  doscientos: 200,
  quinientos: 500,
  mil: 1000,
};

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function extractAmount(normalized: string): number | null {
  const digitMatch = normalized.match(/(\d+(?:[.,]\d{1,2})?)/);
  if (digitMatch) {
    const parsed = parseFloat(digitMatch[1].replace(",", "."));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  for (const [word, value] of Object.entries(WORD_NUMBERS)) {
    if (new RegExp(`\\b${word}\\b`).test(normalized)) {
      return value;
    }
  }
  return null;
}

function extractNote(raw: string, ignoredNames: string[]): string | undefined {
  const match = raw.match(/\b(?:en|para|por|de)\s+([a-záéíóúñü0-9\s]{2,40})$/i);
  if (!match) return undefined;
  const candidate = match[1].trim();
  const lower = normalizeText(candidate);
  if (
    /^(la caja|caja|caja fuerte|fuerte|mi bolsillo|bolsillo|bebe|alcancia|reserva|intocable|bs|bolivianos)$/.test(
      lower
    )
  ) {
    return undefined;
  }
  if (ignoredNames.some((n) => normalizeText(n) === lower)) {
    return undefined;
  }
  return candidate;
}

export function parseVoiceCommand(
  transcript: string,
  members: MemberItem[]
): ParsedVoiceCommand | null {
  const normalized = normalizeText(transcript);
  const amount = extractAmount(normalized);
  if (!amount) return null;

  const children = members.filter((m) => m.role === "child");
  const matchedChild =
    children.find((c) =>
      new RegExp(`\\b${normalizeText(c.name)}\\b`).test(normalized)
    ) ??
    (/\b(bebe|alcancia|peque|hijo|hija)\b/.test(normalized)
      ? children[0]
      : undefined);

  const isReserve = /\b(reserva|intocable)\b/.test(normalized);
  const isSafe = /\b(caja|caja fuerte|fuerte|casa)\b/.test(normalized);
  const memberNames = members.map((m) => m.name);

  if (/\b(devolver|devolvi|regresar|retornar)\b/.test(normalized)) {
    return {
      action: "return_safe",
      amount,
      speechReply: `¡Devolví Bs ${amount}!`,
      mood: "happy",
    };
  }

  if (matchedChild) {
    if (/\b(sacar|gastar|gaste|retirar|quitar|usar)\b/.test(normalized)) {
      return {
        action: "spend_child",
        amount,
        note: extractNote(transcript, memberNames),
        targetMember: matchedChild,
        speechReply: `¡Usamos Bs ${amount}!`,
        mood: "spend",
      };
    }
    return {
      action: "deposit_child",
      amount,
      targetMember: matchedChild,
      speechReply: `¡Gracias por Bs ${amount}!`,
      mood: "happy",
    };
  }

  if (isReserve) {
    if (/\b(sacar|retirar|traer|pasar a la caja)\b/.test(normalized)) {
      return {
        action: "from_reserve",
        amount,
        speechReply: `¡Moví Bs ${amount} de reserva!`,
        mood: "happy",
      };
    }
    return {
      action: "to_reserve",
      amount,
      speechReply: `¡Guardé Bs ${amount} en reserva!`,
      mood: "happy",
    };
  }

  if (
    /\b(sacar|saque|retirar|retire|tomar)\b/.test(normalized) &&
    (isSafe || !/\bgast/.test(normalized))
  ) {
    return {
      action: "withdraw_safe",
      amount,
      speechReply: `¡Saqué Bs ${amount}!`,
      mood: "happy",
    };
  }

  if (
    /\b(meter|meti|ingresar|ingrese|poner|agregar|sumar|depositar|abonar)\b/.test(
      normalized
    )
  ) {
    return {
      action: "deposit_safe",
      amount,
      note: extractNote(transcript, memberNames),
      speechReply: `¡Metí Bs ${amount} a la casa!`,
      mood: "happy",
    };
  }

  if (/\b(gastar|gaste|pague|pagar|compre|comprar)\b/.test(normalized)) {
    const note = extractNote(transcript, memberNames);
    return {
      action: "spend_member",
      amount,
      note,
      speechReply: note ? `¡Gasté Bs ${amount} en ${note}!` : `¡Gasté Bs ${amount}!`,
      mood: "spend",
    };
  }

  return null;
}
