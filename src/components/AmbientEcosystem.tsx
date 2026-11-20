import { AmbientMode } from "../hooks/useAmbientWeather";

const STARS = [
  { top: "6%", left: "14%" },
  { top: "12%", left: "34%" },
  { top: "8%", left: "58%" },
  { top: "16%", left: "78%" },
  { top: "24%", left: "22%" },
  { top: "28%", left: "88%" },
  { top: "36%", left: "10%" },
  { top: "40%", left: "72%" },
];

export function AmbientEcosystem({ mode }: { mode: AmbientMode }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {mode === "sunny" && (
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(circle at 80% 10%, rgba(251,191,36,0.28) 0%, rgba(255,142,60,0.12) 40%, transparent 70%)",
          }}
        />
      )}

      {mode === "rain" && (
        <div
          className="absolute inset-0 opacity-75"
          style={{
            background:
              "linear-gradient(180deg, rgba(15,23,42,0.75) 0%, rgba(30,41,59,0.35) 50%, transparent 100%)",
          }}
        />
      )}

      {mode === "night" &&
        STARS.map((s, idx) => (
          <span
            key={idx}
            style={{ top: s.top, left: s.left }}
            className="absolute h-1 w-1 rounded-full bg-white/60 shadow-[0_0_6px_#fff]"
          />
        ))}
    </div>
  );
}
