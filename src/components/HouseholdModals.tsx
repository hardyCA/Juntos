import { useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  LogOut,
  Share2,
  UserPlus,
  X,
} from "lucide-react";
import { AmbientOverride } from "../hooks/useAmbientWeather";
import {
  AvatarId,
  HouseholdInfo,
  MemberItem,
  MemberRole,
} from "../types/finance";
import { AVATAR_CATALOG, CharacterPopOut } from "./CharacterPopOut";

const AMBIENT_OPTIONS: Array<{ id: AmbientOverride; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "sunny", label: "Sol" },
  { id: "rain", label: "Lluvia" },
  { id: "cloudy", label: "Nublado" },
  { id: "night", label: "Noche" },
];

export function CodeModal({
  household,
  onClose,
}: {
  household: HouseholdInfo;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    void navigator.clipboard?.writeText(household.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const shareWhatsApp = () => {
    const text = encodeURIComponent(
      `Únete a nuestro hogar "${household.name}" en Juntos con el código: ${household.inviteCode}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-xs rounded-[28px] border border-white/20 bg-[#1a152c]/95 p-5 text-center text-white shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-white/60">
            Código del Hogar
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-1 text-white/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm font-bold text-white">{household.name}</p>
        <div className="my-3 rounded-2xl border border-pink-400/35 bg-black/40 py-3 text-2xl font-extrabold tracking-widest text-white shadow-[0_0_20px_rgba(255,41,133,0.2)]">
          {household.inviteCode}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={copyCode}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 py-2.5 text-xs font-semibold text-white"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? "Copiado" : "Copiar"}</span>
          </button>

          <button
            type="button"
            onClick={shareWhatsApp}
            className="bg-hero-neon flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold text-white"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ProfileMenuModal({
  members,
  activeMember,
  inviteCode,
  ambientOverride,
  onChangeAmbient,
  onSwitchMember,
  onTogglePrivacy,
  onOpenAddMember,
  onLeaveHousehold,
  onClose,
}: {
  members: MemberItem[];
  activeMember?: MemberItem;
  inviteCode: string;
  ambientOverride: AmbientOverride;
  onChangeAmbient: (mode: AmbientOverride) => void;
  onSwitchMember: (memberId: string) => void;
  onTogglePrivacy: (memberId: string) => void;
  onOpenAddMember: () => void;
  onLeaveHousehold: () => void;
  onClose: () => void;
}) {
  const adults = members.filter((m) => m.role === "adult");

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end bg-black/60 p-4 pt-16 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-xs rounded-[28px] border border-white/20 bg-[#1a152c]/95 p-4 text-white shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-white/65">
            ¿Quién tiene el celular?
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-1 text-white/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {adults.map((m) => (
            <button
              key={m._id}
              type="button"
              onClick={() => {
                onSwitchMember(m._id);
                onClose();
              }}
              className={`flex items-center gap-2 rounded-2xl border p-2 text-left transition ${
                m.isMe
                  ? "neon-pill-active"
                  : "border-white/10 bg-white/[0.05] hover:bg-white/10"
              }`}
            >
              <CharacterPopOut
                avatarId={m.avatarId}
                showEcosystem={false}
                className="h-9 w-8 shrink-0"
              />
              <span className="truncate text-xs font-bold">{m.name}</span>
            </button>
          ))}
        </div>

        {activeMember && activeMember.role === "adult" && (
          <button
            type="button"
            onClick={() => onTogglePrivacy(activeMember._id)}
            className="mt-3 flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-xs font-semibold"
          >
            <span>Privacidad de mi bolsillo</span>
            <span className="flex items-center gap-1 text-pink-300">
              {activeMember.isPrivate ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  Privado
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-emerald-300" />
                  Visible
                </>
              )}
            </span>
          </button>
        )}

        {/* Selector discreto para simular ambiente en vivo */}
        <div className="mt-3 rounded-2xl border border-white/10 bg-black/30 p-2.5">
          <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-white/50">
            Simular ambiente
          </span>
          <div className="flex flex-wrap gap-1.5">
            {AMBIENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeAmbient(opt.id)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
                  ambientOverride === opt.id
                    ? "neon-pill-active text-white"
                    : "bg-white/10 text-white/65 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2 text-xs text-white/70">
          <span>Código: {inviteCode}</span>
          <button
            type="button"
            onClick={() => void navigator.clipboard?.writeText(inviteCode)}
            className="font-semibold text-pink-300"
          >
            Copiar
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenAddMember}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/[0.07] py-2.5 text-xs font-semibold text-white transition hover:bg-white/15"
        >
          <UserPlus className="h-3.5 w-3.5 text-pink-300" />
          <span>Añadir familiar</span>
        </button>

        <button
          type="button"
          onClick={onLeaveHousehold}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-400/25 bg-rose-500/15 py-2.5 text-xs font-semibold text-rose-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Salir de este hogar</span>
        </button>
      </div>
    </div>
  );
}

export function AddMemberModal({
  onAddMember,
  onClose,
}: {
  onAddMember: (params: {
    name: string;
    role: MemberRole;
    avatarId: string;
  }) => Promise<void>;
  onClose: () => void;
}) {
  const [memberName, setMemberName] = useState("");
  const [memberRole, setMemberRole] = useState<MemberRole>("child");
  const [avatarId, setAvatarId] = useState<AvatarId>("nino_peque");

  const handleCreateMember = async () => {
    if (!memberName.trim()) return;
    await onAddMember({ name: memberName, role: memberRole, avatarId });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-sm rounded-[28px] border border-white/20 bg-[#1a152c]/95 p-5 text-white shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Añadir Familiar</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 p-1.5 text-white/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            placeholder="Nombre del familiar"
            className="w-full rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMemberRole("child")}
              className={`rounded-xl py-2 text-xs font-semibold ${
                memberRole === "child"
                  ? "neon-pill-active text-white"
                  : "bg-white/10 text-white/60"
              }`}
            >
              Hijo / Bebé
            </button>
            <button
              type="button"
              onClick={() => setMemberRole("adult")}
              className={`rounded-xl py-2 text-xs font-semibold ${
                memberRole === "adult"
                  ? "neon-pill-active text-white"
                  : "bg-white/10 text-white/60"
              }`}
            >
              Adulto
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 py-1">
            {AVATAR_CATALOG.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAvatarId(a.id)}
                className={`flex flex-col items-center rounded-2xl border p-1.5 ${
                  avatarId === a.id
                    ? "neon-pill-active"
                    : "border-white/10 bg-white/[0.05] opacity-70"
                }`}
              >
                <CharacterPopOut
                  avatarId={a.id}
                  showEcosystem={false}
                  className="h-14 w-12"
                />
                <span className="mt-1 text-[10px] font-medium">{a.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleCreateMember()}
            className="bg-hero-neon w-full rounded-2xl py-2.5 text-xs font-bold text-white"
          >
            Añadir a la familia
          </button>
        </div>
      </div>
    </div>
  );
}
