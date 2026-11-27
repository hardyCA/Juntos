import { useEffect, useRef } from "react";

export function BodaFairyOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, rect.width * dpr);
      canvas.height = Math.max(1, rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const fairyParticles = Array.from({ length: 46 }, (_, idx) => ({
      x: Math.random() * 440,
      y: Math.random() * 900,
      r: Math.random() * 2.2 + 0.9,
      vx: (Math.random() - 0.5) * 0.35,
      vy:
        idx % 6 === 0
          ? 0.25 + Math.random() * 0.3
          : -(0.18 + Math.random() * 0.35),
      phase: Math.random() * Math.PI * 2,
      speed: 1.5 + Math.random() * 2.2,
      kind: idx % 6 === 0 ? "leaf" : idx % 3 === 0 ? "star" : "orb",
    }));

    let elapsed = 0;
    const tick = () => {
      elapsed += 0.016;
      const w = canvas.clientWidth || 440;
      const h = canvas.clientHeight || 800;
      ctx.clearRect(0, 0, w, h);

      for (const p of fairyParticles) {
        p.x += p.vx + Math.sin(elapsed * 1.4 + p.phase) * 0.25;
        p.y += p.vy;
        if (p.y < -12) {
          p.y = h + 12;
          p.x = Math.random() * w;
        } else if (p.y > h + 12) {
          p.y = -12;
          p.x = Math.random() * w;
        }
        if (p.x < -12) p.x = w + 12;
        if (p.x > w + 12) p.x = -12;

        const twinkle =
          0.28 + 0.7 * (0.5 + 0.5 * Math.sin(elapsed * p.speed + p.phase));

        if (p.kind === "leaf") {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(elapsed * 1.1 + p.phase);
          ctx.fillStyle = `rgba(217, 114, 46, ${twinkle * 0.72})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 2.2, p.r * 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.kind === "star") {
          const s = p.r * 2.6;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.fillStyle = `rgba(255, 224, 140, ${twinkle * 0.92})`;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(0, 0, s, 0);
          ctx.quadraticCurveTo(0, 0, 0, s);
          ctx.quadraticCurveTo(0, 0, -s, 0);
          ctx.quadraticCurveTo(0, 0, 0, -s);
          ctx.fill();
          ctx.restore();
        } else {
          const grad = ctx.createRadialGradient(
            p.x,
            p.y,
            0,
            p.x,
            p.y,
            p.r * 2.8
          );
          grad.addColorStop(0, `rgba(255, 240, 185, ${twinkle * 0.92})`);
          grad.addColorStop(0.5, `rgba(235, 168, 72, ${twinkle * 0.45})`);
          grad.addColorStop(1, "rgba(235, 168, 72, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2);
          ctx.fill();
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

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex justify-center overflow-hidden">
      <div className="relative h-full w-full max-w-[440px] overflow-hidden">
        {/* Shimmering Fairy Dust & Drifting Autumn Leaves */}
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {/* Real Transparent PNG Watercolor Autumn Branches anchored flush in ALL 4 corners */}
        {/* Top-Left */}
        <div className="pointer-events-none absolute top-0 left-0 w-36 sm:w-40">
          <img
            src="/boda/autumn-corner.png"
            alt=""
            className="boda-sway-left w-full drop-shadow-[0_4px_10px_rgba(60,30,15,0.18)]"
          />
        </div>

        {/* Top-Right (mirrored X on wrapper so CSS animation never overrides flip) */}
        <div className="pointer-events-none absolute top-0 right-0 w-36 -scale-x-100 sm:w-40">
          <img
            src="/boda/autumn-corner.png"
            alt=""
            className="boda-sway-left w-full drop-shadow-[0_4px_10px_rgba(60,30,15,0.18)]"
          />
        </div>

        {/* Bottom-Left (mirrored Y on wrapper -> flush to bottom-left corner) */}
        <div className="pointer-events-none absolute bottom-0 left-0 w-32 -scale-y-100 sm:w-36">
          <img
            src="/boda/autumn-corner.png"
            alt=""
            className="boda-sway-left w-full drop-shadow-[0_4px_8px_rgba(60,30,15,0.14)]"
          />
        </div>

        {/* Bottom-Right (mirrored X & Y on wrapper -> flush to bottom-right corner) */}
        <div className="pointer-events-none absolute right-0 bottom-0 w-32 -scale-x-100 -scale-y-100 sm:w-36">
          <img
            src="/boda/autumn-corner.png"
            alt=""
            className="boda-sway-left w-full drop-shadow-[0_4px_8px_rgba(60,30,15,0.14)]"
          />
        </div>
      </div>
    </div>
  );
}
