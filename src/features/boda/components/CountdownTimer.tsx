import { useEffect, useState } from "react";
import { BODA_TARGET_ISO } from "../config/bodaMedia";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  arrived: boolean;
}

function calcTimeLeft(): TimeLeft {
  const target = new Date(BODA_TARGET_ISO).getTime();
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, arrived: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, arrived: false };
}

export function CountdownTimer({
  variant = "cards",
}: {
  variant?: "cards" | "minimal";
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calcTimeLeft);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft(calcTimeLeft());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (timeLeft.arrived) {
    return (
      <div className="rounded-xl border border-[#D8C3A0] bg-[#F4ECE0] px-4 py-4 text-center">
        <p className="font-boda-script text-3xl text-[#4B2E2B]">
          ¡Hoy es nuestro gran día!
        </p>
      </div>
    );
  }

  const units = [
    { label: "Días", value: timeLeft.days },
    { label: "Horas", value: timeLeft.hours },
    { label: "Min", value: timeLeft.minutes },
    { label: "Seg", value: timeLeft.seconds },
  ];

  if (variant === "minimal") {
    return (
      <div className="flex items-center justify-center gap-3 sm:gap-4">
        {units.map((u, idx) => (
          <div key={u.label} className="flex items-center gap-3 sm:gap-4">
            <div className="flex flex-col items-center">
              <span className="font-boda-serif text-2xl font-bold text-[#4B2E2B] tabular-nums">
                {String(u.value).padStart(2, "0")}
              </span>
              <span className="font-boda-sans text-[9px] font-semibold tracking-[0.14em] text-[#7D634A] uppercase">
                {u.label}
              </span>
            </div>
            {idx < units.length - 1 && (
              <span className="mb-3 text-xs font-bold text-[#B48D4C]">•</span>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-2">
      {units.map((u) => (
        <div
          key={u.label}
          className="flex flex-col items-center rounded-lg border border-[#D8C3A0] bg-[#F4ECE0]/90 px-1 py-2.5 shadow-[0_2px_8px_rgba(75,46,43,0.06)]"
        >
          <span className="font-boda-serif text-xl font-bold text-[#4B2E2B] tabular-nums sm:text-2xl">
            {String(u.value).padStart(2, "0")}
          </span>
          <span className="font-boda-sans mt-0.5 text-[9px] font-semibold tracking-[0.16em] text-[#7D634A] uppercase">
            {u.label}
          </span>
        </div>
      ))}
    </div>
  );
}
