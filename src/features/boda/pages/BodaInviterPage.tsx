import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Heart,
  Lock,
  Share2,
  Sparkles,
} from "lucide-react";
import "../boda.css";
import { buildInviteUrl } from "../utils/inviteCodec";

const INVITER_PIN = "2103";
const PIN_SESSION_KEY = "boda_inviter_unlocked_2103";

const HONORIFIC_PREFIXES = [
  "Señor:",
  "Señora:",
  "Sr. y Sra.",
  "Familia:",
  "Joven:",
  "Srta.",
];

export function BodaInviterPage({
  onNavigate,
}: {
  onNavigate: (path: string) => void;
}) {
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(PIN_SESSION_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);

  const [prefix, setPrefix] = useState("Señor:");
  const [rawName, setRawName] = useState("");
  const [includeNote, setIncludeNote] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "💍 Helen & Hardy — Crear Invitación";
    const iconLink = document.querySelector(
      'link[rel="icon"]'
    ) as HTMLLinkElement | null;
    const prevHref = iconLink?.href ?? "/icon-192.png";
    const prevType = iconLink?.type ?? "image/png";
    if (iconLink) {
      iconLink.type = "image/jpeg";
      iconLink.href = "/boda/og-pareja.jpg?v=2";
    }
    return () => {
      document.title = prevTitle;
      if (iconLink) {
        iconLink.type = prevType;
        iconLink.href = prevHref;
      }
    };
  }, []);

  const tryUnlock = (value: string) => {
    const clean = value.replace(/\D/g, "").slice(0, 4);
    setPinInput(clean);
    setPinError(false);
    if (clean.length === 4) {
      if (clean === INVITER_PIN) {
        try {
          sessionStorage.setItem(PIN_SESSION_KEY, "1");
        } catch {
          // Ignore storage error
        }
        setUnlocked(true);
      } else {
        setPinError(true);
      }
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === INVITER_PIN) {
      try {
        sessionStorage.setItem(PIN_SESSION_KEY, "1");
      } catch {
        // Ignore storage error
      }
      setUnlocked(true);
    } else {
      setPinError(true);
    }
  };

  if (!unlocked) {
    return (
      <div className="font-boda-sans flex min-h-[100dvh] w-full items-center justify-center bg-[radial-gradient(circle_at_50%_15%,#22193f_0%,#0c0918_55%,#05040b_100%)] px-4 py-6 text-white">
        <div className="w-full max-w-sm space-y-4">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/85 transition hover:bg-white/15"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver a Juntos</span>
          </button>

          <form
            onSubmit={handlePinSubmit}
            className="space-y-4 rounded-[28px] border border-amber-300/35 bg-black/50 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-300/45 bg-amber-400/15">
              <Lock className="h-5 w-5 text-amber-200" />
            </div>
            <div>
              <h1 className="font-boda-serif boda-gold-text text-lg font-extrabold tracking-wider uppercase">
                Acceso Novios
              </h1>
              <p className="mt-1 text-xs text-white/65">
                Ingresa el PIN de 4 dígitos para crear invitaciones con nombre.
              </p>
            </div>

            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              value={pinInput}
              onChange={(e) => tryUnlock(e.target.value)}
              placeholder="••••"
              className="w-full rounded-2xl border border-amber-200/35 bg-black/55 px-4 py-3 text-center text-2xl font-extrabold tracking-[0.55em] text-amber-100 placeholder:tracking-[0.4em] placeholder:text-white/25 focus:border-amber-300 focus:outline-none"
            />

            {pinError && (
              <p className="rounded-xl bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-200">
                PIN incorrecto. Intenta nuevamente.
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-2xl bg-gradient-to-r from-[#d4af37] via-[#f5d061] to-[#b6862c] py-3 text-sm font-extrabold text-amber-950 shadow-[0_10px_28px_rgba(212,175,55,0.35)] transition active:scale-[0.98]"
            >
              Entrar
            </button>
          </form>
        </div>
      </div>
    );
  }

  const fullName = rawName.trim()
    ? `${prefix} ${rawName.trim()}`
    : `${prefix} Marcos Mamani`;

  const inviteUrl = buildInviteUrl({
    name: fullName,
    note: includeNote,
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleWhatsApp = () => {
    const text = encodeURIComponent(
      `✨ Con mucha alegría queremos compartir con ${fullName} la invitación a nuestra boda:\n\n💍 *Helen & Hardy*\n📅 Sábado 5 de Diciembre, 2026\n\nToca la carta aquí para abrirla:\n${inviteUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const handlePreview = () => {
    const url = new URL(inviteUrl);
    onNavigate(`${url.pathname}${url.search}`);
  };

  return (
    <div className="font-boda-sans min-h-[100dvh] w-full overflow-y-auto bg-[radial-gradient(circle_at_50%_15%,#22193f_0%,#0c0918_55%,#05040b_100%)] px-4 py-6 text-white">
      <div className="mx-auto w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/85 transition hover:bg-white/15"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver a Juntos</span>
          </button>

          <span className="font-boda-serif text-[10px] font-bold tracking-[0.22em] text-amber-200/80 uppercase">
            Helen &amp; Hardy
          </span>
        </div>

        <div className="rounded-[28px] border border-amber-300/35 bg-black/45 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl">
          <div className="mb-4 text-center">
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full border border-amber-300/45 bg-amber-400/15">
              <Heart className="h-5 w-5 text-amber-200" />
            </div>
            <h1 className="font-boda-serif boda-gold-text text-lg font-extrabold tracking-wider uppercase">
              Generar Invitación Personal
            </h1>
            <p className="mt-1 text-xs text-white/65">
              Crea el link con el nombre exacto de tu invitado al instante.
            </p>
          </div>

          <div className="space-y-4">
            {/* Quick Honorific Prefix Chips */}
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-amber-100/75 uppercase">
                Trato
              </label>
              <div className="flex flex-wrap gap-1.5">
                {HONORIFIC_PREFIXES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPrefix(p)}
                    className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                      prefix === p
                        ? "border-amber-300 bg-amber-400/25 text-amber-100"
                        : "border-white/15 bg-white/5 text-white/70 hover:bg-white/10"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Full Name Input */}
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-amber-100/75 uppercase">
                Nombre completo
              </label>
              <input
                type="text"
                maxLength={60}
                value={rawName}
                onChange={(e) => setRawName(e.target.value)}
                placeholder="Ej: Marcos Mamani"
                className="w-full rounded-2xl border border-amber-200/30 bg-black/50 px-4 py-3 text-sm font-semibold text-white placeholder:text-white/35 focus:border-amber-300 focus:outline-none"
              />
            </div>

            {/* Live Preview Badge */}
            <div className="rounded-2xl border border-amber-300/35 bg-gradient-to-br from-amber-500/15 via-amber-900/20 to-orange-950/30 px-4 py-3.5 text-center">
              <p className="font-boda-serif text-xl font-extrabold text-amber-200">
                H &amp; H
              </p>
              <p className="mt-1 text-[10px] font-semibold tracking-[0.24em] text-amber-200/75 uppercase">
                PARA:
              </p>
              <p className="font-boda-serif boda-gold-text mt-0.5 text-base font-bold">
                {fullName}
              </p>
            </div>

            {/* Affectionate Note Switch */}
            <button
              type="button"
              onClick={() => setIncludeNote((v) => !v)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-left transition hover:bg-white/10"
            >
              <span className="text-xs leading-snug text-white/85">
                Incluir nota cariñosa por no haber podido entregar la invitación
                en mano
              </span>
              <span
                className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                  includeNote ? "bg-amber-400" : "bg-white/20"
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    includeNote ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </span>
            </button>

            {/* Generated Link Box */}
            <div className="rounded-xl border border-white/10 bg-black/55 px-3 py-2 text-[11px] break-all text-amber-100/70">
              {inviteUrl}
            </div>

            {/* 3 Action Buttons */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#d4af37] via-[#f5d061] to-[#b6862c] py-3.5 text-sm font-extrabold text-amber-950 shadow-[0_10px_28px_rgba(212,175,55,0.35)] transition active:scale-[0.98]"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>¡Link copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copiar Link</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleWhatsApp}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 py-3 text-sm font-bold text-emerald-100 transition hover:bg-emerald-500/30 active:scale-[0.98]"
              >
                <Share2 className="h-4 w-4" />
                <span>Enviar directo a WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handlePreview}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300/35 bg-white/5 py-3 text-xs font-bold text-amber-100 transition hover:bg-white/10 active:scale-[0.98]"
              >
                <Eye className="h-4 w-4" />
                <span>Probar cómo se ve la carta</span>
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
