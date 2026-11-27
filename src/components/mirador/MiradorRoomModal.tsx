import { Component, ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import {
  Armchair,
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  Footprints,
  Globe,
  KeyRound,
  Lock,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  Plus,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  UserRound,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { hasConvexUrl } from "../../hooks/useHouseholdData";
import {
  MiradorRtcConvexBridge,
  useMiradorRtc,
} from "../../hooks/useMiradorRtc";
import {
  AvatarAccessory,
  AvatarHairStyle,
  AvatarOutfit,
  DEFAULT_MIRADOR_AVATAR,
  HAIR_COLORS,
  MiradorAvatarConfig,
  MiradorOccupant,
  OUTFIT_COLORS,
} from "../../types/mirador";
import { AzoteaNocturnaCanvas, LocalMiradorState } from "./AzoteaNocturnaCanvas";

const AVATAR_STORAGE_KEY = "juntos_mirador_avatar_v1";
const VISITOR_STORAGE_KEY = "juntos_mirador_visitor_v1";

function loadSavedAvatar(): MiradorAvatarConfig {
  try {
    const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
    if (!raw) return DEFAULT_MIRADOR_AVATAR;
    return { ...DEFAULT_MIRADOR_AVATAR, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_MIRADOR_AVATAR;
  }
}

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing) return existing;
    const next =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `v_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(VISITOR_STORAGE_KEY, next);
    return next;
  } catch {
    return `v_${Date.now()}`;
  }
}

interface MiradorErrorBoundaryProps {
  children: ReactNode;
  onFallbackSolo: () => void;
  onClose: () => void;
}

interface MiradorErrorBoundaryState {
  hasError: boolean;
}

class MiradorErrorBoundary extends Component<
  MiradorErrorBoundaryProps,
  MiradorErrorBoundaryState
> {
  state: MiradorErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): MiradorErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-[100dvh] w-full flex-col items-center justify-center bg-[#07081a] px-6 text-center text-white">
          <p className="text-sm font-bold text-white">
            No se pudo conectar con las salas en línea
          </p>
          <p className="mt-1.5 max-w-xs text-xs text-white/65">
            Puedes entrar en Modo Libre para disfrutar del paisaje ahora mismo.
          </p>
          <div className="mt-5 flex gap-2.5">
            <button
              type="button"
              onClick={this.props.onFallbackSolo}
              className="rounded-xl bg-gradient-to-r from-indigo-500 to-pink-500 px-4 py-2 text-xs font-bold text-white"
            >
              Entrar en Modo Libre
            </button>
            <button
              type="button"
              onClick={this.props.onClose}
              className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white/80"
            >
              Volver
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface MiradorRoomModalProps {
  onClose: () => void;
}

function MiradorRoomLobby({
  hasConvex,
  onEnterRoom,
  onEnterSolo,
  onClose,
}: {
  hasConvex: boolean;
  onEnterRoom: (roomId: Id<"miradorRooms">) => void;
  onEnterSolo: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("Azotea Nocturna");
  const [isPublic, setIsPublic] = useState(false);
  const [maxPeople, setMaxPeople] = useState(2);
  const [creating, setCreating] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const publicRooms = useQuery(
    api.mirador.listPublicRooms,
    hasConvex ? {} : "skip"
  );
  const lookupRoom = useQuery(
    api.mirador.getRoomByCode,
    hasConvex && codeInput.trim().length >= 4
      ? { code: codeInput }
      : "skip"
  );
  const createRoom = useMutation(api.mirador.createRoom);

  const handleCreate = async () => {
    if (!hasConvex) {
      onEnterSolo();
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const res = await createRoom({
        title,
        isPublic,
        maxPeople,
      });
      onEnterRoom(res.roomId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la sala");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex h-[100dvh] w-full items-center justify-center overflow-y-auto bg-gradient-to-b from-[#07081a] via-[#100c2b] to-[#080716] px-4 py-6">
      <div className="w-full max-w-lg space-y-4 rounded-[28px] border border-white/15 bg-white/[0.05] p-5 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-200">
                Mirador Social 2.5D
              </span>
            </div>
            <h2 className="mt-0.5 text-lg font-extrabold text-white">
              Azotea Nocturna
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/15 bg-white/10 p-2 text-white/80 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {/* Crear Sala */}
          <div className="space-y-2.5 rounded-2xl border border-white/10 bg-black/30 p-3.5">
            <p className="text-xs font-bold text-white">Crear una Sala</p>

            <input
              type="text"
              maxLength={32}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nombre de la sala"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs font-semibold text-white placeholder:text-white/35 focus:border-indigo-400 focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[11px] font-bold transition ${
                  !isPublic
                    ? "border-pink-400 bg-pink-500/25 text-white"
                    : "border-white/10 bg-white/5 text-white/65"
                }`}
              >
                <Lock className="h-3 w-3" />
                <span>Privada</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[11px] font-bold transition ${
                  isPublic
                    ? "border-indigo-400 bg-indigo-500/25 text-white"
                    : "border-white/10 bg-white/5 text-white/65"
                }`}
              >
                <Globe className="h-3 w-3" />
                <span>Pública</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] text-white/65">Aforo:</span>
              <div className="flex gap-1">
                {[2, 4, 10].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setMaxPeople(n)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      maxPeople === n
                        ? "border-indigo-400 bg-indigo-500/35 text-white"
                        : "border-white/10 bg-white/5 text-white/65"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={creating}
              onClick={() => void handleCreate()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 py-2.5 text-xs font-bold text-white shadow-lg transition active:scale-[0.98] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{creating ? "Creando..." : "Crear y Entrar"}</span>
            </button>
          </div>

          {/* Entrar con Código o Salas Públicas */}
          <div className="flex flex-col justify-between space-y-2.5 rounded-2xl border border-white/10 bg-black/30 p-3.5">
            <div className="space-y-2">
              <p className="text-xs font-bold text-white">Entrar con Código</p>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="AZO-123"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs font-bold tracking-wider text-white uppercase placeholder:text-white/30 focus:border-pink-400 focus:outline-none"
                />
              </div>

              {lookupRoom && (
                <button
                  type="button"
                  onClick={() => onEnterRoom(lookupRoom._id)}
                  className="flex w-full items-center justify-between rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3 py-2 text-left text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/30"
                >
                  <span className="truncate">{lookupRoom.title}</span>
                  <span className="shrink-0 text-[11px]">Entrar →</span>
                </button>
              )}

              {hasConvex && publicRooms && publicRooms.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/55">
                    Salas Públicas
                  </p>
                  <div className="max-h-24 space-y-1 overflow-y-auto pr-1">
                    {publicRooms.map((r) => (
                      <button
                        key={r._id}
                        type="button"
                        onClick={() => onEnterRoom(r._id)}
                        className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-left text-[11px] transition hover:border-indigo-400/50 hover:bg-white/10"
                      >
                        <span className="truncate font-semibold text-white">
                          {r.title}
                        </span>
                        <span className="flex shrink-0 items-center gap-1 text-indigo-200">
                          <Users className="h-3 w-3" />
                          {r.occupantCount}/{r.maxPeople}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onEnterSolo}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-[11px] font-semibold text-white/80 hover:bg-white/10"
            >
              <KeyRound className="h-3.5 w-3.5 text-indigo-300" />
              <span>Entrar solo (Modo Libre)</span>
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-xl bg-rose-500/20 px-3 py-2 text-center text-xs text-rose-200">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

interface RoomStateData {
  room: {
    _id: Id<"miradorRooms">;
    code: string;
    title: string;
    isPublic: boolean;
    maxPeople: number;
    lastStarSignalAt: number;
  };
  occupants: Array<{
    _id: Id<"miradorPresence">;
    visitorId: string;
    x: number;
    y: number;
    isSitting: boolean;
    facing: number;
    avatar: MiradorAvatarConfig;
    lastSeenAt: number;
  }>;
}

function MiradorRoomConvexBridge({
  roomId,
  visitorId,
  avatarConfig,
  localState,
  starTriggerCount,
  onRoomState,
  onJoinError,
}: {
  roomId: Id<"miradorRooms">;
  visitorId: string;
  avatarConfig: MiradorAvatarConfig;
  localState: LocalMiradorState;
  starTriggerCount: number;
  onRoomState: (data: RoomStateData | null | undefined) => void;
  onJoinError: (msg: string | null) => void;
}) {
  const roomState = useQuery(api.mirador.getRoomState, { roomId });
  const joinOrSync = useMutation(api.mirador.joinOrSyncPresence);
  const leaveRoomMutation = useMutation(api.mirador.leaveRoom);
  const triggerStarMutation = useMutation(api.mirador.triggerShootingStar);
  const saveProfileMutation = useMutation(api.mirador.saveProfile);

  const localStateRef = useRef(localState);
  localStateRef.current = localState;
  const avatarRef = useRef(avatarConfig);
  avatarRef.current = avatarConfig;
  const lastStarCountRef = useRef(starTriggerCount);

  useEffect(() => {
    onRoomState(roomState);
  }, [roomState, onRoomState]);

  const syncNow = useCallback(async () => {
    const st = localStateRef.current;
    try {
      const res = await joinOrSync({
        roomId,
        visitorId,
        x: st.x,
        y: st.y,
        isSitting: st.isSitting,
        facing: st.facing,
        avatar: avatarRef.current,
      });
      onJoinError(!res.ok && res.reason ? res.reason : null);
    } catch {
      // Ignore transient network hiccup
    }
  }, [joinOrSync, onJoinError, roomId, visitorId]);

  useEffect(() => {
    void syncNow();
  }, [localState, avatarConfig, syncNow]);

  useEffect(() => {
    void saveProfileMutation({ visitorId, avatar: avatarConfig }).catch(() => {});
  }, [avatarConfig, saveProfileMutation, visitorId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void syncNow();
    }, 10_000);
    return () => {
      window.clearInterval(timer);
      void leaveRoomMutation({ roomId, visitorId }).catch(() => {});
    };
  }, [leaveRoomMutation, roomId, syncNow, visitorId]);

  useEffect(() => {
    if (starTriggerCount !== lastStarCountRef.current) {
      lastStarCountRef.current = starTriggerCount;
      void triggerStarMutation({ roomId });
    }
  }, [roomId, starTriggerCount, triggerStarMutation]);

  return null;
}

export function MiradorRoomModal({ onClose }: MiradorRoomModalProps) {
  const [visitorId] = useState(getOrCreateVisitorId);
  const [activeRoomId, setActiveRoomId] = useState<Id<"miradorRooms"> | null>(
    null
  );
  const [soloMode, setSoloMode] = useState(!hasConvexUrl);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [shootingStarSignal, setShootingStarSignal] = useState(0);
  const [roomStarTriggerCount, setRoomStarTriggerCount] = useState(0);
  const [sitToggleSignal, setSitToggleSignal] = useState(0);
  const [isSitting, setIsSitting] = useState(false);
  const [showAvatarEditor, setShowAvatarEditor] = useState(false);
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [cinematicMode, setCinematicMode] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [roomState, setRoomState] = useState<RoomStateData | null | undefined>(
    undefined
  );
  const [avatarConfig, setAvatarConfig] =
    useState<MiradorAvatarConfig>(loadSavedAvatar);
  const [localState, setLocalState] = useState<LocalMiradorState>({
    x: 0.5,
    y: 0.84,
    isSitting: false,
    facing: 1,
  });

  const lastSeenStarAtRef = useRef<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(avatarConfig));
    } catch {
      // Ignore storage error
    }
  }, [avatarConfig]);

  // Sync shooting stars from room state
  useEffect(() => {
    const signalAt = roomState?.room.lastStarSignalAt ?? 0;
    if (signalAt > 0 && signalAt !== lastSeenStarAtRef.current) {
      const isInitialLoad = lastSeenStarAtRef.current === 0;
      lastSeenStarAtRef.current = signalAt;
      if (!isInitialLoad || Date.now() - signalAt < 5000) {
        setShootingStarSignal((s) => s + 1);
      }
    }
  }, [roomState?.room.lastStarSignalAt]);

  useEffect(() => {
    const checkOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth;
      const narrow = window.innerWidth < 900;
      setIsPortraitMobile(portrait && narrow);
    };

    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);
    return () => {
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const enterLandscapeFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      await orientation?.lock?.("landscape");
    } catch {
      // iOS Safari or non-PWA browsers may ignore orientation.lock
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await enterLandscapeFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const handleClose = async () => {
    setActiveRoomId(null);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore
    }
    onClose();
  };

  const handleTriggerStar = () => {
    if (hasConvexUrl && activeRoomId) {
      setRoomStarTriggerCount((c) => c + 1);
    } else {
      setShootingStarSignal((s) => s + 1);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleShareWhatsApp = (code: string) => {
    const text = encodeURIComponent(
      `¡Ven a mirar el cielo conmigo en Juntos (Azotea Nocturna)! Entra al Mirador con el código: ${code}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const remoteOccupants: MiradorOccupant[] = (roomState?.occupants ?? [])
    .filter((o) => o.visitorId !== visitorId)
    .map((o) => ({
      visitorId: o.visitorId,
      x: o.x,
      y: o.y,
      isSitting: o.isSitting,
      facing: o.facing,
      avatar: o.avatar,
    }));

  const remoteVisitorIds = remoteOccupants.map((o) => o.visitorId);

  const rtc = useMiradorRtc({
    roomId: activeRoomId,
    visitorId,
    displayName: avatarConfig.name,
    remoteVisitorIds,
    hasConvex: hasConvexUrl,
  });

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    rtc.sendChatMessage(chatInput);
    setChatInput("");
  };

  const hairOptions: { id: AvatarHairStyle; label: string }[] = [
    { id: "messy", label: "Despeinado" },
    { id: "short", label: "Corto" },
    { id: "long", label: "Largo" },
    { id: "bob", label: "Bob" },
    { id: "ponytail", label: "Coleta" },
  ];

  const outfitOptions: { id: AvatarOutfit; label: string }[] = [
    { id: "coat", label: "Abrigo" },
    { id: "hoodie", label: "Polera" },
    { id: "shirt", label: "Camisa" },
    { id: "dress", label: "Vestido" },
    { id: "shorts", label: "Shorts" },
  ];

  const accessoryOptions: { id: AvatarAccessory; label: string }[] = [
    { id: "headphones", label: "Audífonos" },
    { id: "scarf", label: "Bufanda" },
    { id: "cat", label: "Gatito" },
    { id: "none", label: "Nada" },
  ];

  if (!activeRoomId && !soloMode) {
    return (
      <div className="fixed inset-0 z-50 overflow-hidden bg-[#060717] text-white">
        <MiradorErrorBoundary
          onFallbackSolo={() => setSoloMode(true)}
          onClose={() => void handleClose()}
        >
          <MiradorRoomLobby
            hasConvex={hasConvexUrl}
            onEnterRoom={(id) => {
              lastSeenStarAtRef.current = 0;
              setActiveRoomId(id);
            }}
            onEnterSolo={() => setSoloMode(true)}
            onClose={() => void handleClose()}
          />
        </MiradorErrorBoundary>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#060717] text-white">
      {isPortraitMobile ? (
        <div className="flex h-[100dvh] w-full flex-col items-center justify-center px-6 text-center">
          <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-indigo-400/30 bg-indigo-500/15 shadow-[0_0_40px_rgba(99,102,241,0.3)]">
            <RotateCcw className="h-9 w-9 animate-spin text-indigo-200 [animation-duration:5s]" />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-white">
            Gira tu celular en horizontal
          </h2>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-white/70">
            El{" "}
            <span className="font-semibold text-indigo-200">Mirador 2.5D</span>{" "}
            está diseñado para pantalla echada y lucir todo el paisaje nocturno.
          </p>

          <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void enterLandscapeFullscreen()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 py-3 text-sm font-bold text-white shadow-lg active:scale-[0.98]"
            >
              <Maximize2 className="h-4 w-4" />
              <span>Pantalla completa horizontal</span>
            </button>
            <button
              type="button"
              onClick={() => void handleClose()}
              className="w-full rounded-2xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-white/80"
            >
              Volver
            </button>
          </div>
        </div>
      ) : (
        <div className="relative h-[100dvh] w-screen">
          {hasConvexUrl && activeRoomId && (
            <MiradorRoomConvexBridge
              roomId={activeRoomId}
              visitorId={visitorId}
              avatarConfig={avatarConfig}
              localState={localState}
              starTriggerCount={roomStarTriggerCount}
              onRoomState={setRoomState}
              onJoinError={setJoinError}
            />
          )}
          {hasConvexUrl && activeRoomId && (
            <MiradorRtcConvexBridge
              roomId={activeRoomId}
              visitorId={visitorId}
              remoteVisitorIds={remoteVisitorIds}
              peersRef={rtc._internals.peersRef}
              localStreamRef={rtc._internals.localStreamRef}
              processedSignalIdsRef={rtc._internals.processedSignalIdsRef}
              handleIncomingData={rtc._internals.handleIncomingData}
            />
          )}
          <AzoteaNocturnaCanvas
            shootingStarSignal={shootingStarSignal}
            sitToggleSignal={sitToggleSignal}
            avatarConfig={avatarConfig}
            remoteOccupants={remoteOccupants}
            speakingIds={rtc.speakingIds}
            activeBubbles={rtc.activeBubbles}
            onSittingChange={setIsSitting}
            onLocalStateChange={setLocalState}
          />

          {/* Top-left HUD */}
          {!cinematicMode && (
          <div
            className="pointer-events-none absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 sm:top-4 sm:left-4"
            style={{
              paddingLeft: "env(safe-area-inset-left)",
              paddingTop: "env(safe-area-inset-top)",
            }}
          >
            <button
              type="button"
              onClick={() => void handleClose()}
              className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/65 active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Salir</span>
            </button>

            {roomState?.room ? (
              <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-indigo-300/30 bg-black/50 px-3 py-1.5 text-[11px] font-semibold text-white/95 backdrop-blur-md">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <span className="tracking-wider text-indigo-200">
                  {roomState.room.code}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyCode(roomState.room.code)}
                  title="Copiar código"
                  className="text-white/75 hover:text-white"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleShareWhatsApp(roomState.room.code)}
                  title="Invitar por WhatsApp"
                  className="text-emerald-300 hover:text-emerald-200"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
                <span className="flex items-center gap-1 border-l border-white/15 pl-2 text-white/80">
                  <Users className="h-3 w-3" />
                  {roomState.occupants.length}/{roomState.room.maxPeople}
                </span>
              </div>
            ) : (
              <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-md sm:flex">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <span>Azotea Nocturna</span>
              </div>
            )}
          </div>
          )}

          {/* Join Error Banner */}
          {joinError && (
            <div className="pointer-events-none absolute top-14 left-1/2 z-30 -translate-x-1/2 rounded-full border border-rose-400/40 bg-rose-950/80 px-4 py-1.5 text-xs font-semibold text-rose-100 backdrop-blur-md">
              {joinError}
            </div>
          )}

          {/* Top-right HUD */}
          <div
            className="pointer-events-none absolute top-3 right-3 z-20 flex items-center gap-2 sm:top-4 sm:right-4"
            style={{
              paddingRight: "env(safe-area-inset-right)",
              paddingTop: "env(safe-area-inset-top)",
            }}
          >
            {!cinematicMode && (
              <>
                <button
                  type="button"
                  onClick={() => setShowAvatarEditor((v) => !v)}
                  className={`pointer-events-auto flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition active:scale-95 ${
                    showAvatarEditor
                      ? "border-pink-400/60 bg-pink-500/35 text-white"
                      : "border-white/20 bg-black/45 text-white hover:bg-black/65"
                  }`}
                >
                  <UserRound className="h-3.5 w-3.5 text-pink-300" />
                  <span>Avatar</span>
                </button>

                <button
                  type="button"
                  onClick={handleTriggerStar}
                  className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-indigo-300/30 bg-indigo-500/25 px-3 py-1.5 text-xs font-semibold text-indigo-100 backdrop-blur-md transition hover:bg-indigo-500/40 active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Estrella fugaz</span>
                </button>

                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  aria-label="Pantalla completa"
                  className="pointer-events-auto rounded-full border border-white/20 bg-black/45 p-2 text-white/90 backdrop-blur-md transition hover:bg-black/65 active:scale-95"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setCinematicMode((v) => !v);
                setShowAvatarEditor(false);
                setShowChatDrawer(false);
              }}
              aria-label={cinematicMode ? "Mostrar controles" : "Modo cine"}
              title={cinematicMode ? "Mostrar controles" : "Modo cine (ocultar botones)"}
              className={`pointer-events-auto rounded-full border p-2 backdrop-blur-md transition active:scale-95 ${
                cinematicMode
                  ? "border-white/15 bg-black/30 text-white/60 hover:text-white"
                  : "border-white/20 bg-black/45 text-white/90 hover:bg-black/65"
              }`}
            >
              {cinematicMode ? (
                <Eye className="h-3.5 w-3.5" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {/* Bottom-left Voice & Ephemeral Chat HUD */}
          {!cinematicMode && (
          <div
            className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-1.5 sm:bottom-4 sm:left-4"
            style={{
              paddingLeft: "env(safe-area-inset-left)",
              paddingBottom: "env(safe-area-inset-bottom)",
            }}
          >
            <button
              type="button"
              onClick={() => rtc.setMicEnabled((v) => !v)}
              title={rtc.micEnabled ? "Silenciar micrófono" : "Activar micrófono"}
              className={`pointer-events-auto flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold backdrop-blur-md transition active:scale-95 ${
                rtc.micEnabled
                  ? "border-cyan-300/60 bg-cyan-500/35 text-cyan-50 shadow-[0_0_16px_rgba(34,211,238,0.35)]"
                  : "border-white/20 bg-black/45 text-white/85 hover:bg-black/65"
              }`}
            >
              {rtc.micEnabled ? (
                <Mic className="h-3.5 w-3.5" />
              ) : (
                <MicOff className="h-3.5 w-3.5 text-rose-300" />
              )}
              <span className="hidden sm:inline">
                {rtc.micEnabled ? "Voz activa" : "Silenciado"}
              </span>
            </button>

            {!rtc.micEnabled && (
              <button
                type="button"
                onPointerDown={() => rtc.setPttActive(true)}
                onPointerUp={() => rtc.setPttActive(false)}
                onPointerLeave={() => rtc.setPttActive(false)}
                onPointerCancel={() => rtc.setPttActive(false)}
                className={`pointer-events-auto rounded-full border px-3 py-2 text-xs font-bold backdrop-blur-md transition select-none ${
                  rtc.pttActive
                    ? "border-cyan-300 bg-cyan-500/45 text-white"
                    : "border-white/20 bg-black/45 text-white/80 hover:bg-black/65"
                }`}
              >
                {rtc.pttActive ? "Hablando..." : "Mantener"}
              </button>
            )}

            <button
              type="button"
              onClick={() => rtc.setAmbientEnabled((v) => !v)}
              title="Sonido ambiente nocturno"
              className={`pointer-events-auto rounded-full border p-2 backdrop-blur-md transition active:scale-95 ${
                rtc.ambientEnabled
                  ? "border-indigo-300/50 bg-indigo-500/35 text-indigo-100"
                  : "border-white/20 bg-black/45 text-white/75 hover:bg-black/65"
              }`}
            >
              {rtc.ambientEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowChatDrawer((v) => !v)}
              className={`pointer-events-auto flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold backdrop-blur-md transition active:scale-95 ${
                showChatDrawer
                  ? "border-indigo-400/60 bg-indigo-500/35 text-white"
                  : "border-white/20 bg-black/45 text-white/90 hover:bg-black/65"
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5 text-indigo-300" />
              <span>Chat</span>
              {rtc.messages.length > 0 && (
                <span className="rounded-full bg-pink-500/80 px-1.5 text-[10px] text-white">
                  {rtc.messages.length}
                </span>
              )}
            </button>
          </div>
          )}

          {rtc.micError && (
            <div className="pointer-events-none absolute bottom-14 left-3 z-30 rounded-xl border border-rose-400/40 bg-rose-950/85 px-3 py-1.5 text-[11px] text-rose-100 backdrop-blur-md">
              {rtc.micError}
            </div>
          )}

          {/* Ephemeral Chat Drawer (left side, translucent, zero DB storage) */}
          {showChatDrawer && (
            <div
              className="absolute top-14 bottom-14 left-3 z-30 flex w-64 flex-col rounded-3xl border border-white/20 bg-slate-950/75 p-3 shadow-2xl backdrop-blur-xl sm:left-4 sm:w-72"
              style={{ marginLeft: "env(safe-area-inset-left)" }}
            >
              <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
                <div>
                  <p className="text-xs font-extrabold text-white">
                    Chat Efímero
                  </p>
                  <p className="text-[10px] text-white/55">
                    Cero guardado • Desaparece al salir
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowChatDrawer(false)}
                  className="rounded-full bg-white/10 p-1 text-white/75 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 space-y-1.5 overflow-y-auto pr-1 text-xs">
                {rtc.messages.length === 0 ? (
                  <p className="py-6 text-center text-[11px] text-white/45">
                    Escribe algo para que aparezca sobre tu personaje ✨
                  </p>
                ) : (
                  rtc.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl px-2.5 py-1.5 ${
                        m.senderId === "local"
                          ? "ml-4 bg-indigo-500/30 text-indigo-50"
                          : "mr-4 bg-white/10 text-white/90"
                      }`}
                    >
                      <span className="block text-[10px] font-bold text-pink-200/90">
                        {m.senderName}
                      </span>
                      <span className="break-words text-[11px]">{m.text}</span>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSendChat} className="mt-2 flex gap-1.5">
                <input
                  type="text"
                  maxLength={120}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Di algo..."
                  className="w-full rounded-xl border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white placeholder:text-white/35 focus:border-indigo-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-gradient-to-r from-indigo-500 to-pink-500 px-2.5 py-1.5 text-white active:scale-95"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          )}

          {/* Bottom-center hint */}
          {!cinematicMode && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-3 z-20 hidden justify-center px-4 md:flex"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="rounded-full border border-white/15 bg-black/45 px-3.5 py-1 text-[11px] text-white/80 backdrop-blur-md">
              Toca el piso para caminar • Toca la baranda para sentarte
            </div>
          </div>
          )}

          {/* Bottom-right Sit / Stand quick button */}
          {!cinematicMode && (
          <div
            className="pointer-events-none absolute right-3 bottom-3 z-20 sm:right-4 sm:bottom-4"
            style={{
              paddingRight: "env(safe-area-inset-right)",
              paddingBottom: "env(safe-area-inset-bottom)",
            }}
          >
            <button
              type="button"
              onClick={() => setSitToggleSignal((s) => s + 1)}
              className={`pointer-events-auto flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold shadow-lg backdrop-blur-md transition active:scale-95 ${
                isSitting
                  ? "border-amber-300/50 bg-amber-500/30 text-amber-100"
                  : "border-indigo-300/40 bg-indigo-600/40 text-white hover:bg-indigo-600/60"
              }`}
            >
              {isSitting ? (
                <>
                  <Footprints className="h-3.5 w-3.5" />
                  <span>Levantarse</span>
                </>
              ) : (
                <>
                  <Armchair className="h-3.5 w-3.5" />
                  <span>Sentarse</span>
                </>
              )}
            </button>
          </div>
          )}

          {/* Compact Translucent Avatar Customizer Drawer */}
          {showAvatarEditor && (
            <div
              className="absolute top-14 right-3 bottom-14 z-30 w-64 overflow-y-auto rounded-3xl border border-white/20 bg-slate-950/80 p-3.5 shadow-2xl backdrop-blur-xl sm:right-4 sm:w-72"
              style={{ marginRight: "env(safe-area-inset-right)" }}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-200">
                  Tu Avatar 2.5D
                </span>
                <button
                  type="button"
                  onClick={() => setShowAvatarEditor(false)}
                  className="rounded-full bg-white/10 p-1 text-white/75 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/60">
                    Nombre
                  </label>
                  <input
                    type="text"
                    maxLength={14}
                    value={avatarConfig.name}
                    onChange={(e) =>
                      setAvatarConfig((c) => ({ ...c, name: e.target.value }))
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs font-semibold text-white focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: "boy", label: "Chico" },
                      { id: "girl", label: "Chica" },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        setAvatarConfig((c) => ({ ...c, genderStyle: g.id }))
                      }
                      className={`rounded-xl border py-1.5 text-[11px] font-bold transition ${
                        avatarConfig.genderStyle === g.id
                          ? "border-indigo-400 bg-indigo-500/35 text-white"
                          : "border-white/10 bg-white/5 text-white/70"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/60">
                    Peinado
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {hairOptions.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() =>
                          setAvatarConfig((c) => ({ ...c, hairStyle: h.id }))
                        }
                        className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                          avatarConfig.hairStyle === h.id
                            ? "border-pink-400 bg-pink-500/30 text-white"
                            : "border-white/10 bg-white/5 text-white/70"
                        }`}
                      >
                        {h.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/60">
                    Color de cabello
                  </label>
                  <div className="flex items-center gap-2">
                    {HAIR_COLORS.map((hc) => (
                      <button
                        key={hc.value}
                        type="button"
                        title={hc.label}
                        onClick={() =>
                          setAvatarConfig((c) => ({ ...c, hairColor: hc.value }))
                        }
                        className={`h-6 w-6 rounded-full border-2 transition ${
                          avatarConfig.hairColor === hc.value
                            ? "scale-110 border-white"
                            : "border-white/25 opacity-75"
                        }`}
                        style={{ backgroundColor: hc.value }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/60">
                    Vestimenta
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {outfitOptions.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() =>
                          setAvatarConfig((c) => ({ ...c, outfit: o.id }))
                        }
                        className={`rounded-lg border py-1 text-[11px] font-semibold transition ${
                          avatarConfig.outfit === o.id
                            ? "border-indigo-400 bg-indigo-500/30 text-white"
                            : "border-white/10 bg-white/5 text-white/70"
                        }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/60">
                    Color de ropa
                  </label>
                  <div className="flex items-center gap-2">
                    {OUTFIT_COLORS.map((oc) => (
                      <button
                        key={oc.value}
                        type="button"
                        title={oc.label}
                        onClick={() =>
                          setAvatarConfig((c) => ({
                            ...c,
                            outfitColor: oc.value,
                          }))
                        }
                        className={`h-6 w-6 rounded-full border-2 transition ${
                          avatarConfig.outfitColor === oc.value
                            ? "scale-110 border-white"
                            : "border-white/25 opacity-75"
                        }`}
                        style={{ backgroundColor: oc.value }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-white/60">
                    Accesorio
                  </label>
                  <div className="grid grid-cols-2 gap-1">
                    {accessoryOptions.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() =>
                          setAvatarConfig((c) => ({ ...c, accessory: a.id }))
                        }
                        className={`rounded-lg border py-1 text-[11px] font-semibold transition ${
                          avatarConfig.accessory === a.id
                            ? "border-amber-300 bg-amber-400/25 text-amber-100"
                            : "border-white/10 bg-white/5 text-white/70"
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
