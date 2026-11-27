import { useState } from "react";
import { ArrowLeft, Home, KeyRound, Plus, Share2, Sparkles, Trash2 } from "lucide-react";
import {
  createHouseholdUnified,
  hasConvexUrl,
  lookupHouseholdLocal,
  useConvexCreateHousehold,
  useConvexLookupCode,
} from "../hooks/useHouseholdData";
import {
  AvatarId,
  HouseholdSession,
  MemberItem,
  MemberRole,
} from "../types/finance";
import { AVATAR_CATALOG, CharacterPopOut } from "./CharacterPopOut";
import { Weather3DIllustration } from "./Weather3DIllustration";

interface OnboardingWizardProps {
  onComplete: (session: HouseholdSession) => void;
  onOpenMirador?: () => void;
  onNavigate?: (path: string) => void;
}

interface DraftMember {
  name: string;
  role: MemberRole;
  avatarId: AvatarId;
}

function CharacterCardPicker({
  value,
  onChange,
}: {
  value: AvatarId;
  onChange: (id: AvatarId) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2 py-1">
      {AVATAR_CATALOG.map((item) => {
        const isSelected = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`bg-frosted-card flex flex-col items-center rounded-[18px] border px-1.5 py-1.5 backdrop-blur-xl transition ${
              isSelected
                ? "neon-pill-active scale-[1.03]"
                : "border-white/15 opacity-70 hover:opacity-100"
            }`}
          >
            <CharacterPopOut
              avatarId={item.id}
              showEcosystem={false}
              className="h-14 w-12"
            />
            <span className="mt-0.5 text-[10px] font-semibold text-white">
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function OnboardingWizard({
  onComplete,
  onOpenMirador,
  onNavigate,
}: OnboardingWizardProps) {
  const [mode, setMode] = useState<"welcome" | "create" | "created" | "join">(
    "welcome"
  );

  const [householdName, setHouseholdName] = useState("Nuestro Hogar");
  const [creator, setCreator] = useState<DraftMember>({
    name: "",
    role: "adult",
    avatarId: "adulto_hombre",
  });
  const [partner, setPartner] = useState<DraftMember>({
    name: "",
    role: "adult",
    avatarId: "adulto_mujer",
  });
  const [children, setChildren] = useState<DraftMember[]>([]);
  const [createdResult, setCreatedResult] = useState<{
    householdId: string;
    inviteCode: string;
    creatorMemberId: string;
  } | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [codeInput, setCodeInput] = useState("");
  const convexCreate = hasConvexUrl ? useConvexCreateHousehold() : null;
  const convexLookup = useConvexLookupCode(codeInput);

  const localLookup =
    !hasConvexUrl && codeInput.trim().length >= 4
      ? lookupHouseholdLocal(codeInput)
      : null;

  const foundHousehold = hasConvexUrl ? convexLookup : localLookup;

  const handleCreate = async () => {
    if (!creator.name.trim()) {
      setError("Escribe tu nombre para empezar");
      return;
    }

    const members: DraftMember[] = [creator];
    if (partner.name.trim()) members.push(partner);
    for (const child of children) {
      if (child.name.trim()) members.push(child);
    }

    setCreating(true);
    setError(null);
    try {
      const res = await createHouseholdUnified(convexCreate, {
        householdName,
        members,
      });
      setCreatedResult(res);
      setMode("created");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear hogar");
    } finally {
      setCreating(false);
    }
  };

  const shareWhatsApp = (code: string) => {
    const text = encodeURIComponent(
      `¡Ya creé nuestro hogar en Juntos! Entra con el código: ${code}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="bg-night-purple flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-y-auto px-4 py-6 text-white">
      <div className="w-full max-w-sm space-y-4">
        {/* Tarjeta Hero Diagonal */}
        <div className="relative">
          <svg width="0" height="0" className="absolute">
            <defs>
              <clipPath id="onboardClip" clipPathUnits="objectBoundingBox">
                <path d="M 0,0.14 Q 0,0 0.08,0 L 0.92,0 Q 1,0 1,0.14 L 1,0.88 Q 1,1 0.9,0.97 L 0.08,0.77 Q 0,0.74 0,0.62 Z" />
              </clipPath>
            </defs>
          </svg>

          <div
            style={{ clipPath: "url(#onboardClip)" }}
            className="bg-hero-neon relative overflow-hidden rounded-[28px] border border-white/25 px-5 pt-5 pb-12 shadow-[0_18px_40px_rgba(255,41,133,0.3)]"
          >
            <div className="pointer-events-none absolute -left-10 -top-8 h-[140%] w-[58%] -rotate-12 bg-white/10" />
            <div className="relative z-10 max-w-[66%]">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-white/80">
                Hogar en tiempo real
              </span>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white">
                Juntos
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-white/85">
                Caja fuerte compartida, objetivos y finanzas familiares.
              </p>
            </div>
          </div>

          <div className="pointer-events-none absolute -bottom-4 right-0 z-20 scale-90">
            <Weather3DIllustration ambientMode="sunny" />
          </div>
        </div>

        {/* Panel de cristal oscuro */}
        <div className="rounded-[28px] border border-white/15 bg-white/[0.05] p-5 backdrop-blur-xl">
          {mode === "welcome" && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setMode("create")}
                className="bg-hero-neon flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(255,41,133,0.35)] transition active:scale-[0.98]"
              >
                <Home className="h-4 w-4" />
                <span>Crear nuestro Hogar</span>
              </button>

              <button
                type="button"
                onClick={() => setMode("join")}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-black/35 py-3.5 text-sm font-semibold text-white/90 transition hover:bg-white/10 active:scale-[0.98]"
              >
                <KeyRound className="h-4 w-4 text-pink-300" />
                <span>Entrar con Código</span>
              </button>
            </div>
          )}

          {mode === "create" && (
            <div className="space-y-3.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode("welcome")}
                  className="rounded-full bg-white/10 p-1.5 text-white/80"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <h2 className="text-sm font-bold text-white">
                  Crear nuestro Hogar
                </h2>
              </div>

              <input
                type="text"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                placeholder="Nombre del hogar"
                className="w-full rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs font-semibold text-white placeholder:text-white/40 focus:border-pink-400/60 focus:outline-none"
              />

              <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <input
                  type="text"
                  value={creator.name}
                  onChange={(e) =>
                    setCreator((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Tu nombre (ej. Hardy)"
                  className="mb-2 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-white/40 focus:outline-none"
                />
                <CharacterCardPicker
                  value={creator.avatarId}
                  onChange={(avatarId) =>
                    setCreator((p) => ({ ...p, avatarId }))
                  }
                />
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/25 p-3">
                <input
                  type="text"
                  value={partner.name}
                  onChange={(e) =>
                    setPartner((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Nombre de tu pareja (opcional)"
                  className="mb-2 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-white/40 focus:outline-none"
                />
                <CharacterCardPicker
                  value={partner.avatarId}
                  onChange={(avatarId) =>
                    setPartner((p) => ({ ...p, avatarId }))
                  }
                />
              </div>

              {children.map((child, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-black/25 p-3"
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-pink-300">
                      Hijo / Bebé #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setChildren((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={child.name}
                    onChange={(e) =>
                      setChildren((prev) =>
                        prev.map((c, i) =>
                          i === idx ? { ...c, name: e.target.value } : c
                        )
                      )
                    }
                    placeholder="Nombre (ej. Jaiden)"
                    className="mb-2 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-white/40 focus:outline-none"
                  />
                  <CharacterCardPicker
                    value={child.avatarId}
                    onChange={(avatarId) =>
                      setChildren((prev) =>
                        prev.map((c, i) =>
                          i === idx ? { ...c, avatarId } : c
                        )
                      )
                    }
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setChildren((prev) => [
                    ...prev,
                    { name: "", role: "child", avatarId: "bebe" },
                  ])
                }
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/25 py-2 text-xs font-semibold text-white/75 hover:bg-white/5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Agregar hijo / bebé</span>
              </button>

              {error && (
                <p className="rounded-xl bg-rose-500/20 px-3 py-2 text-center text-xs text-rose-200">
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={creating}
                onClick={() => void handleCreate()}
                className="bg-hero-neon w-full rounded-2xl py-3 text-sm font-bold text-white shadow-lg transition active:scale-[0.98] disabled:opacity-50"
              >
                {creating ? "Creando..." : "Crear Hogar"}
              </button>
            </div>
          )}

          {mode === "created" && createdResult && (
            <div className="space-y-4 text-center">
              <p className="text-xs font-medium text-white/75">
                Comparte este código con tu pareja:
              </p>
              <div className="rounded-2xl border border-pink-400/40 bg-black/40 py-3 text-2xl font-extrabold tracking-widest text-white shadow-[0_0_20px_rgba(255,41,133,0.25)]">
                {createdResult.inviteCode}
              </div>

              <button
                type="button"
                onClick={() => shareWhatsApp(createdResult.inviteCode)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/25 py-3 text-sm font-bold text-emerald-100"
              >
                <Share2 className="h-4 w-4" />
                <span>Compartir por WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onComplete({
                    householdId: createdResult.householdId,
                    memberId: createdResult.creatorMemberId,
                  })
                }
                className="bg-hero-neon w-full rounded-2xl py-3 text-sm font-bold text-white shadow-lg"
              >
                Entrar al Hogar
              </button>
            </div>
          )}

          {mode === "join" && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode("welcome")}
                  className="rounded-full bg-white/10 p-1.5 text-white/80"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <h2 className="text-sm font-bold text-white">
                  Entrar con Código
                </h2>
              </div>

              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="JUNTOS-000"
                className="w-full rounded-2xl border border-white/15 bg-black/40 px-4 py-3 text-center text-base font-extrabold tracking-widest text-white uppercase placeholder:text-white/30 focus:border-pink-400/60 focus:outline-none"
              />

              {foundHousehold ? (
                <div className="space-y-2.5">
                  <p className="text-center text-xs font-semibold text-pink-200">
                    {foundHousehold.household.name} — ¿Quién eres tú?
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {foundHousehold.members
                      .filter((m: MemberItem) => m.role === "adult")
                      .map((m: MemberItem) => (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() =>
                            onComplete({
                              householdId: foundHousehold.household._id,
                              memberId: m._id,
                            })
                          }
                          className="bg-frosted-card flex flex-col items-center rounded-[20px] border border-white/20 p-3 backdrop-blur-xl transition hover:border-pink-400/60 active:scale-95"
                        >
                          <CharacterPopOut
                            avatarId={m.avatarId}
                            showEcosystem={false}
                            className="h-14 w-14"
                          />
                          <span className="mt-1 text-xs font-bold text-white">
                            {m.name}
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              ) : (
                codeInput.trim().length >= 5 && (
                  <p className="text-center text-xs text-white/50">
                    {hasConvexUrl && foundHousehold === undefined
                      ? "Buscando hogar..."
                      : "No encontramos un hogar con ese código."}
                  </p>
                )
              )}
            </div>
          )}
        </div>

        {mode === "welcome" && onOpenMirador && (
          <button
            type="button"
            onClick={onOpenMirador}
            className="group relative flex w-full items-center justify-between overflow-hidden rounded-[26px] border border-indigo-400/30 bg-gradient-to-br from-indigo-950/80 via-slate-900/80 to-fuchsia-950/60 p-4 text-left shadow-[0_12px_32px_rgba(79,70,229,0.22)] backdrop-blur-xl transition hover:border-indigo-300/50 active:scale-[0.98]"
          >
            <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-indigo-500/20 blur-2xl transition group-hover:bg-fuchsia-500/25" />
            <div className="relative z-10 pr-3">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-200">
                  Mirador Social 2.5D
                </span>
              </div>
              <p className="mt-1 text-sm font-extrabold text-white">
                Entrar al Paisaje Vivo
              </p>
              <p className="mt-0.5 text-[11px] text-white/70">
                Azotea Nocturna • Pantalla horizontal
              </p>
            </div>
            <span className="relative z-10 shrink-0 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white group-hover:bg-white/20">
              Entrar
            </span>
          </button>
        )}

        {mode === "welcome" && onNavigate && (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onNavigate("/boda")}
              className="group relative flex w-full items-center justify-between overflow-hidden rounded-[26px] border border-amber-300/40 bg-gradient-to-br from-[#1b152a]/90 via-[#120e1e]/95 to-amber-950/60 p-4 text-left shadow-[0_12px_32px_rgba(212,175,55,0.2)] backdrop-blur-xl transition hover:border-amber-200/65 active:scale-[0.98]"
            >
              <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-amber-400/20 blur-2xl transition group-hover:bg-amber-300/30" />
              <div className="relative z-10 pr-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs">💍</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-amber-200">
                    Nuestra Boda • 5 Dic
                  </span>
                </div>
                <p className="mt-1 text-sm font-extrabold text-amber-50">
                  Helen &amp; Hardy
                </p>
                <p className="mt-0.5 text-[11px] text-amber-100/70">
                  Invitación interactiva 2.5D
                </p>
              </div>
              <span className="relative z-10 shrink-0 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-100 group-hover:bg-amber-400/25">
                Abrir
              </span>
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => onNavigate("/boda/invitar")}
                className="text-[11px] font-medium text-amber-200/65 underline decoration-amber-300/30 underline-offset-4 transition hover:text-amber-100"
              >
                Crear link con nombre
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
