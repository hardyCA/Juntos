import { useEffect, useRef, useState } from "react";

interface SealedEnvelope3DProps {
  guestName: string;
  onStartMusic: () => void;
  onOpened: () => void;
}

export function SealedEnvelope3D({
  guestName,
  onStartMusic,
  onOpened,
}: SealedEnvelope3DProps) {
  const [stage, setStage] = useState<"sealed" | "opening" | "done">("sealed");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const burstActiveRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const goldDust = Array.from({ length: 34 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vy: -(0.15 + Math.random() * 0.32),
      vx: (Math.random() - 0.5) * 0.22,
      r: Math.random() * 2.2 + 0.9,
      phase: Math.random() * Math.PI * 2,
    }));

    const burstParticles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      life: number;
      maxLife: number;
    }> = [];

    let burstSpawned = false;
    let elapsed = 0;

    const tick = () => {
      elapsed += 0.016;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      for (const g of goldDust) {
        g.x += g.vx + Math.sin(elapsed + g.phase) * 0.16;
        g.y += g.vy;
        if (g.y < -10) {
          g.y = h + 10;
          g.x = Math.random() * w;
        }
        const a = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(elapsed * 2 + g.phase));
        ctx.fillStyle = `rgba(255, 245, 200, ${a})`;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (burstActiveRef.current && !burstSpawned) {
        burstSpawned = true;
        const cx = w / 2;
        const cy = h / 2;
        for (let i = 0; i < 48; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.8 + Math.random() * 4.8;
          burstParticles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.8,
            r: 1.6 + Math.random() * 3,
            life: 0,
            maxLife: 46 + Math.random() * 24,
          });
        }
      }

      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = `rgba(255, 232, 150, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        if (p.life >= p.maxLife) {
          burstParticles.splice(i, 1);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const handleOpen = () => {
    if (stage !== "sealed") return;
    onStartMusic();
    burstActiveRef.current = true;
    setStage("opening");

    window.setTimeout(() => {
      setStage("done");
      onOpened();
    }, 950);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Toca para abrir la invitación"
      onClick={handleOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleOpen();
        }
      }}
      className={`fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden bg-[#ECE4D6] select-none transition-all duration-1000 ${
        stage === "done"
          ? "pointer-events-none scale-105 opacity-0"
          : stage === "opening"
            ? "scale-105 opacity-0"
            : "scale-100 opacity-100"
      }`}
    >
      {/* Full-Screen Mobile Golden Autumn Maple Cover */}
      <div
        className="relative flex h-full w-full max-w-[440px] flex-col items-center justify-center bg-cover bg-center px-8 text-center shadow-[0_0_60px_rgba(90,45,20,0.22)]"
        style={{ backgroundImage: "url('/boda/cover-autumn.jpg')" }}
      >
        <canvas
          ref={canvasRef}
          className="pointer-events-none fixed inset-0 h-full w-full"
        />

        {/* Center Monogram H & H + PARA: Guest Name (zero buttons) */}
        <div className="relative z-10 flex flex-col items-center pl-4">
          <div className="boda-float flex items-baseline gap-2.5 drop-shadow-[0_4px_14px_rgba(255,248,220,0.9)]">
            <span className="font-boda-serif text-6xl font-extrabold tracking-tight text-[#5A2918] sm:text-7xl">
              H
            </span>
            <span className="font-boda-script text-5xl text-[#B64926] sm:text-6xl">
              &amp;
            </span>
            <span className="font-boda-serif text-6xl font-extrabold tracking-tight text-[#5A2918] sm:text-7xl">
              H
            </span>
          </div>

          <div className="my-5 flex items-center gap-2.5">
            <span className="h-px w-10 bg-[#B64926]/50" />
            <span className="text-xs text-[#B64926]">✦</span>
            <span className="h-px w-10 bg-[#B64926]/50" />
          </div>

          <p className="font-boda-serif text-[11px] font-bold tracking-[0.28em] text-[#8E4A22] uppercase">
            PARA:
          </p>
          <p className="font-boda-serif mt-2 max-w-[270px] text-xl font-extrabold leading-snug tracking-wide text-[#4A1F12] drop-shadow-[0_2px_8px_rgba(255,248,220,0.85)] sm:text-2xl">
            {guestName}
          </p>

          <p className="font-boda-sans mt-10 animate-pulse text-[11px] font-semibold tracking-[0.22em] text-[#7A4424]/85 uppercase">
            Toca para abrir
          </p>
        </div>
      </div>
    </div>
  );
}
