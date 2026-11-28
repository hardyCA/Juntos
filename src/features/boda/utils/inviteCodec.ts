export interface BodaInvitePayload {
  name: string;
  note: boolean;
}

const DEFAULT_GUEST_NAME = "Nuestra Familia y Amigos";

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded =
    str.replace(/-/g, "+").replace(/_/g, "/") +
    "===".slice((str.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function encodeInvitePayload(payload: BodaInvitePayload): string {
  const compact = JSON.stringify({
    n: payload.name.trim() || DEFAULT_GUEST_NAME,
    m: payload.note ? 1 : 0,
  });
  const bytes = new TextEncoder().encode(compact);
  return toBase64Url(bytes);
}

export function decodeInviteFromUrl(
  pathname: string,
  search: string
): BodaInvitePayload {
  try {
    const params = new URLSearchParams(search);
    const p = params.get("p");
    if (p) {
      const json = new TextDecoder().decode(fromBase64Url(p));
      const parsed = JSON.parse(json) as { n?: string; m?: number };
      return {
        name: (parsed.n || "").trim() || DEFAULT_GUEST_NAME,
        note: parsed.m === 1,
      };
    }

    // Support /boda/:slug (e.g. /boda/marcos-mamani)
    const cleanPath = pathname.replace(/\/+$/, "");
    if (cleanPath.startsWith("/boda/") && cleanPath !== "/boda/invitar") {
      const rawSlug = decodeURIComponent(cleanPath.slice("/boda/".length));
      if (rawSlug) {
        const pretty = rawSlug
          .replace(/[-_]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());
        return { name: pretty, note: true };
      }
    }
  } catch {
    // Fallback gracefully
  }

  return {
    name: DEFAULT_GUEST_NAME,
    note: false,
  };
}

export function buildInviteUrl(payload: BodaInvitePayload): string {
  const token = encodeInvitePayload(payload);
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://juntos-bay-one.vercel.app";
  return `${origin}/boda?p=${token}&v=2`;
}
