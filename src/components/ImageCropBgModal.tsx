import { useEffect, useRef, useState } from "react";
import { Eraser, RotateCcw, X, ZoomIn } from "lucide-react";
import { renderProcessedImage } from "../utils/imageProcessor";

interface ImageCropBgModalProps {
  image: HTMLImageElement;
  onCancel: () => void;
  onConfirm: (dataUrl: string) => void;
}

export function ImageCropBgModal({
  image,
  onCancel,
  onConfirm,
}: ImageCropBgModalProps) {
  const [removeBg, setRemoveBg] = useState(true);
  const [tolerance, setTolerance] = useState(42);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [previewUrl, setPreviewUrl] = useState("");

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  useEffect(() => {
    const url = renderProcessedImage(
      image,
      {
        removeBg,
        tolerance,
        zoom,
        offsetX: offset.x,
        offsetY: offset.y,
      },
      280
    );
    setPreviewUrl(url);
  }, [image, removeBg, tolerance, zoom, offset.x, offset.y]);

  const handlePointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    setOffset({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleSave = () => {
    const finalUrl = renderProcessedImage(
      image,
      {
        removeBg,
        tolerance,
        zoom,
        offsetX: offset.x,
        offsetY: offset.y,
      },
      340
    );
    onConfirm(finalUrl);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-xs rounded-[28px] border border-white/20 bg-[#1a152c] p-5 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h4 className="text-sm font-bold">Acomodar y quitar fondo</h4>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full bg-white/10 p-1.5 text-white/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Marco cuadrado con cuadrícula transparente (arrastrable) */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="mx-auto mb-3 flex h-56 w-56 cursor-grab touch-none items-center justify-center overflow-hidden rounded-3xl border border-white/25 active:cursor-grabbing"
          style={{
            backgroundImage:
              "linear-gradient(45deg, #27223a 25%, transparent 25%), linear-gradient(-45deg, #27223a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #27223a 75%), linear-gradient(-45deg, transparent 75%, #27223a 75%)",
            backgroundSize: "18px 18px",
            backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0",
            backgroundColor: "#1b1729",
          }}
        >
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Recorte"
              draggable={false}
              className="pointer-events-none h-full w-full object-contain"
            />
          )}
        </div>

        <p className="mb-3 text-center text-[10px] text-white/50">
          Arrastra la imagen para centrarla
        </p>

        {/* Controles de Zoom y Quitar Fondo */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <ZoomIn className="h-4 w-4 shrink-0 text-white/60" />
            <input
              type="range"
              min="0.7"
              max="2.5"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="w-full accent-pink-500"
            />
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              title="Centrar"
              className="rounded-lg bg-white/10 p-1.5 text-white/70"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-3 py-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Eraser className="h-4 w-4 text-pink-300" />
              <span>Quitar fondo</span>
            </div>
            <button
              type="button"
              onClick={() => setRemoveBg((v) => !v)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                removeBg
                  ? "bg-pink-500 text-white"
                  : "bg-white/15 text-white/70"
              }`}
            >
              {removeBg ? "Activado" : "Apagado"}
            </button>
          </div>

          {removeBg && (
            <div className="flex items-center gap-2.5 px-1">
              <span className="shrink-0 text-[10px] text-white/60">
                Limpieza:
              </span>
              <input
                type="range"
                min="15"
                max="95"
                step="2"
                value={tolerance}
                onChange={(e) => setTolerance(parseInt(e.target.value, 10))}
                className="w-full accent-pink-500"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="bg-hero-neon w-full rounded-2xl py-3 text-xs font-bold text-white"
          >
            Usar esta imagen
          </button>
        </div>
      </div>
    </div>
  );
}
