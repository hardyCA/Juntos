import { useEffect, useState } from "react";

export type AmbientOverride = "auto" | "sunny" | "cloudy" | "rain" | "night";
export type AmbientMode = "sunny" | "cloudy" | "rain" | "night";

function isNightTime(): boolean {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes >= 18 * 60 + 30 || minutes < 6 * 60;
}

function mapWeatherCodeToDayMode(code: number): AmbientMode {
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    code >= 95
  ) {
    return "rain";
  }
  if (code >= 2 && code <= 48) {
    return "cloudy";
  }
  return "sunny";
}

export function useAmbientWeather(override: AmbientOverride) {
  const [detectedMode, setDetectedMode] = useState<AmbientMode>(() =>
    isNightTime() ? "night" : "sunny"
  );

  useEffect(() => {
    let cancelled = false;

    const fetchWeather = (lat: number, lon: number) => {
      if (isNightTime()) {
        if (!cancelled) setDetectedMode("night");
        return;
      }

      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code&timezone=auto`
      )
        .then((res) => res.json())
        .then((data) => {
          if (cancelled) return;
          const code = Number(data?.current?.weather_code ?? 0);
          setDetectedMode(mapWeatherCodeToDayMode(code));
        })
        .catch(() => {
          // Keep current ambient mode if offline
        });
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeather(-16.4897, -68.1193),
        { timeout: 4000, maximumAge: 600000 }
      );
    } else {
      fetchWeather(-16.4897, -68.1193);
    }

    const timer = window.setInterval(() => {
      if (isNightTime()) setDetectedMode("night");
    }, 60000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const activeMode: AmbientMode =
    override === "auto" ? detectedMode : override;

  return { activeMode };
}
