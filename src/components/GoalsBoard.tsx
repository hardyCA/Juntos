import { useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ImagePlus,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { GoalItem, MemberItem } from "../types/finance";
import { formatCountdown } from "../utils/format";
import { loadImageFromFile } from "../utils/imageProcessor";
import { GoalDetailModal } from "./GoalDetailModal";
import { ImageCropBgModal } from "./ImageCropBgModal";

interface GoalsBoardProps {
  goals: GoalItem[];
  members: MemberItem[];
  activeMemberName: string;
  onCreateGoal: (params: {
    title: string;
    description?: string;
    dueDate?: string;
    targetAmount?: number;
    imageDataUrl?: string;
    suggestedByName: string;
  }) => Promise<void>;
  onFulfillGoal: (goalId: string, fulfilledByName: string) => Promise<void>;
  onRemoveGoal: (goalId: string) => Promise<void>;
}

const QUICK_IDEAS = [
  "Que cocine para mí",
  "Mascota",
  "Juguete bebé",
  "TV nueva",
  "Auto",
];

const CARD_PALETTES = [
  "linear-gradient(180deg, #DC2626 0%, #991B1B 100%)",
  "linear-gradient(180deg, #2563EB 0%, #1D4ED8 100%)",
  "linear-gradient(180deg, #7C3AED 0%, #4C1D95 100%)",
  "linear-gradient(180deg, #059669 0%, #065F46 100%)",
];

export function GoalsBoard({
  goals,
  members,
  activeMemberName,
  onCreateGoal,
  onFulfillGoal,
  onRemoveGoal,
}: GoalsBoardProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<{
    goal: GoalItem;
    gradient: string;
  } | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [targetInput, setTargetInput] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>();
  const [rawImage, setRawImage] = useState<HTMLImageElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const scrollToCard = (idx: number) => {
    const clamped = Math.max(0, Math.min(goals.length - 1, idx));
    setActiveIndex(clamped);
    const el = carouselRef.current?.children[clamped] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };

  const handleCarouselScroll = () => {
    const container = carouselRef.current;
    if (!container) return;
    const center = container.scrollLeft + container.clientWidth / 2;
    let closestIdx = 0;
    let minDist = Infinity;
    Array.from(container.children).forEach((child, idx) => {
      const el = child as HTMLElement;
      const childCenter = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(center - childCenter);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });
    setActiveIndex(closestIdx);
  };

  const adults = members.filter((m) => m.role === "adult");
  const scores = adults.map((a) => ({
    name: a.name,
    count: goals.filter(
      (g) => g.completed && g.fulfilledByName === a.name
    ).length,
  }));
  const hasScores = scores.some((s) => s.count > 0);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const img = await loadImageFromFile(file);
      setRawImage(img);
    } catch {
      // ignore invalid file
    }
  };

  const handleSubmit = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      const parsedTarget = parseFloat(targetInput);
      await onCreateGoal({
        title,
        description: description.trim() || undefined,
        dueDate: dueDate || undefined,
        targetAmount:
          Number.isFinite(parsedTarget) && parsedTarget > 0
            ? parsedTarget
            : undefined,
        imageDataUrl,
        suggestedByName: activeMemberName,
      });
      setTitle("");
      setDescription("");
      setDueDate("");
      setTargetInput("");
      setImageDataUrl(undefined);
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full flex-col px-4 pt-2 pb-20">
      {/* Cabecera compacta: Marcador de logros + botón sugerir */}
      <div className="mb-1 flex items-center justify-between gap-2">
        {hasScores ? (
          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-amber-200">
            <Award className="h-3.5 w-3.5 text-amber-300" />
            <span>
              {scores.map((s) => `${s.name}: ${s.count}`).join(" · ")}
            </span>
          </div>
        ) : (
          <span className="text-[11px] font-medium text-white/55">
            Toca una tarjeta para ver detalles
          </span>
        )}

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="bg-hero-neon flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-white shadow-[0_4px_14px_rgba(255,41,133,0.4)] active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Sugerir</span>
        </button>
      </div>

      {/* Carrusel centrado con snap y puntos indicadores */}
      {goals.length === 0 ? (
        <div className="bg-frosted-card mt-4 flex flex-col items-center justify-center rounded-[24px] border border-white/15 px-5 py-8 text-center backdrop-blur-xl">
          <Sparkles className="mb-2 h-7 w-7 text-pink-300" />
          <p className="text-xs font-semibold text-white/90">
            Aún no hay objetivos o retos
          </p>
          <p className="mt-1 text-[11px] text-white/55">
            Sube la foto de un auto, una TV, una mascota o un reto como
            &ldquo;Que cocine para mí&rdquo;.
          </p>
        </div>
      ) : (
        <div className="relative flex flex-1 flex-col justify-center">
          {goals.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => scrollToCard(activeIndex - 1)}
                disabled={activeIndex === 0}
                aria-label="Anterior"
                className="absolute left-0 top-1/2 z-30 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/80 backdrop-blur-md transition disabled:opacity-20"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToCard(activeIndex + 1)}
                disabled={activeIndex === goals.length - 1}
                aria-label="Siguiente"
                className="absolute right-0 top-1/2 z-30 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/80 backdrop-blur-md transition disabled:opacity-20"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}

          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="no-scrollbar -mx-4 flex snap-x snap-mandatory items-end gap-4 overflow-x-auto overflow-y-visible px-[calc(50%-clamp(72px,21vw,88px))] pt-[clamp(3.4rem,9dvh,5.5rem)] pb-2"
          >
            {goals.map((goal, idx) => {
              const gradient = CARD_PALETTES[idx % CARD_PALETTES.length];
              const isCentered = idx === activeIndex;
              const countdown = !goal.completed
                ? formatCountdown(goal.dueDate)
                : null;
              return (
                <button
                  key={goal._id}
                  type="button"
                  onClick={() => setSelectedGoal({ goal, gradient })}
                  style={{ background: gradient }}
                  className={`relative flex h-[clamp(112px,17dvh,148px)] w-[clamp(144px,42vw,176px)] shrink-0 snap-center flex-col justify-end overflow-visible rounded-[24px] border border-white/25 p-3 text-left shadow-[0_16px_30px_rgba(0,0,0,0.5)] transition duration-200 active:scale-95 ${
                    isCentered ? "scale-100 opacity-100" : "scale-90 opacity-65"
                  }`}
                >
                  {/* Imagen Pop-Out grande adaptable a la altura del celular */}
                  <div className="pointer-events-none absolute -top-[clamp(3.2rem,8.5dvh,4.8rem)] left-1/2 z-10 flex h-[clamp(108px,16dvh,152px)] w-[clamp(108px,16dvh,152px)] -translate-x-1/2 items-end justify-center">
                    {goal.imageDataUrl ? (
                      <img
                        src={goal.imageDataUrl}
                        alt={goal.title}
                        className="h-full w-full object-contain drop-shadow-[0_16px_20px_rgba(0,0,0,0.65)]"
                      />
                    ) : (
                      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                        <Sparkles className="h-9 w-9 text-white" />
                      </div>
                    )}
                  </div>

                  {/* Pie ultra limpio: solo nombre (y cuenta regresiva o logro) */}
                  <div className="relative z-20">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="truncate text-base font-extrabold leading-tight text-white">
                        {goal.title}
                      </p>
                      {countdown && (
                        <span className="flex shrink-0 items-center gap-0.5 rounded-full border border-white/25 bg-black/35 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                          <Clock className="h-2.5 w-2.5" />
                          {countdown.short}
                        </span>
                      )}
                    </div>
                    {goal.completed && (
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-bold text-amber-200">
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        <span>{goal.fulfilledByName ?? "Logrado"}</span>
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Puntos indicadores del carrusel */}
          {goals.length > 1 && (
            <div className="mt-1 flex items-center justify-center gap-1.5">
              {goals.map((g, idx) => (
                <button
                  key={g._id}
                  type="button"
                  onClick={() => scrollToCard(idx)}
                  aria-label={`Ir a ${g.title}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex
                      ? "w-5 bg-pink-400"
                      : "w-1.5 bg-white/30"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal de detalle estilo Fortnite al tocar una tarjeta */}
      {selectedGoal && (
        <GoalDetailModal
          goal={selectedGoal.goal}
          activeMemberName={activeMemberName}
          accentGradient={selectedGoal.gradient}
          onFulfill={onFulfillGoal}
          onRemove={onRemoveGoal}
          onClose={() => setSelectedGoal(null)}
        />
      )}

      {/* Modal para sugerir objetivo con foto, descripción y fecha */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowAdd(false)}
        >
          <div
            className="max-h-[88dvh] w-full max-w-sm overflow-y-auto rounded-[28px] border border-white/20 bg-[#1a152c]/95 p-5 text-white shadow-2xl backdrop-blur-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">Nuevo Objetivo o Reto</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-full bg-white/10 p-1.5 text-white/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
              {QUICK_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setTitle(idea)}
                  className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white/85 hover:bg-white/20"
                >
                  {idea}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nombre (ej. Mascota, TV, Que cocine...)"
                className="w-full rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:outline-none"
              />

              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descripción o detalle (opcional)"
                className="w-full resize-none rounded-2xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] text-white/55">
                    ¿Para qué fecha?
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-2xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-white/55">
                    Meta en Bs (opcional)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-2xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none"
                  />
                </div>
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleFile(e)}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 bg-white/[0.04] py-3 text-xs font-semibold text-white/80 hover:bg-white/10"
              >
                <ImagePlus className="h-4 w-4 text-pink-300" />
                <span>
                  {imageDataUrl
                    ? "Foto lista (toca para cambiar)"
                    : "Subir foto y quitar fondo"}
                </span>
              </button>

              {imageDataUrl && (
                <div className="flex justify-center">
                  <img
                    src={imageDataUrl}
                    alt="Vista previa"
                    className="h-20 w-20 object-contain"
                  />
                </div>
              )}

              <button
                type="button"
                disabled={saving || !title.trim()}
                onClick={() => void handleSubmit()}
                className="bg-hero-neon w-full rounded-2xl py-3 text-xs font-bold text-white disabled:opacity-40"
              >
                {saving ? "Guardando..." : "Publicar en nuestro tablero"}
              </button>
            </div>
          </div>
        </div>
      )}

      {rawImage && (
        <ImageCropBgModal
          image={rawImage}
          onCancel={() => setRawImage(null)}
          onConfirm={(processedUrl) => {
            setImageDataUrl(processedUrl);
            setRawImage(null);
          }}
        />
      )}
    </div>
  );
}
