import { useState } from "react";
import { Download, Share, X } from "lucide-react";
import { usePwaInstall } from "../hooks/usePwaInstall";

export function InstallPwaBanner() {
  const { shouldShow, canPrompt, isIos, installApp, dismiss } = usePwaInstall();
  const [showIosHelp, setShowIosHelp] = useState(false);

  if (!shouldShow) return null;

  const handleInstall = async () => {
    if (canPrompt) {
      await installApp();
    } else if (isIos) {
      setShowIosHelp((v) => !v);
    }
  };

  return (
    <div className="fixed inset-x-0 top-3 z-50 flex justify-center px-4">
      <div className="animate-pop-in w-full max-w-sm rounded-3xl border border-pink-400/35 bg-[#1a152c]/95 p-3.5 text-white shadow-[0_18px_42px_rgba(0,0,0,0.75)] backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/icon-192.png"
              alt="Juntos"
              className="h-10 w-10 shrink-0 rounded-2xl border border-white/20"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-white">
                Instalar Juntos en tu celular
              </p>
              <p className="truncate text-[10px] text-white/65">
                Crea un acceso directo como app
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleInstall()}
              className="bg-hero-neon flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold text-white shadow-md active:scale-95"
            >
              {canPrompt ? (
                <>
                  <Download className="h-3 w-3" />
                  <span>Instalar</span>
                </>
              ) : (
                <>
                  <Share className="h-3 w-3" />
                  <span>Acceso directo</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={dismiss}
              aria-label="Cerrar"
              className="rounded-full bg-white/10 p-1.5 text-white/65 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {showIosHelp && (
          <p className="mt-2.5 rounded-2xl border border-white/10 bg-black/35 px-3 py-2 text-[11px] leading-relaxed text-white/85">
            En Safari toca el botón <strong>Compartir</strong> abajo y elige{" "}
            <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong>.
          </p>
        )}
      </div>
    </div>
  );
}
