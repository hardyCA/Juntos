import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "juntos_pwa_dismissed";

function checkIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as unknown as { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function checkIsIos(): boolean {
  if (typeof window === "undefined") return false;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

let deferredPromptGlobal: BeforeInstallPromptEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPromptGlobal = e as BeforeInstallPromptEvent;
    window.dispatchEvent(new CustomEvent("juntos:pwa-ready"));
  });
}

export function usePwaInstall() {
  const [canPrompt, setCanPrompt] = useState(() => Boolean(deferredPromptGlobal));
  const [isInstalled, setIsInstalled] = useState(() => checkIsStandalone());
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });
  const isIos = checkIsIos();

  useEffect(() => {
    const onReady = () => setCanPrompt(Boolean(deferredPromptGlobal));
    const onInstalled = () => {
      deferredPromptGlobal = null;
      setCanPrompt(false);
      setIsInstalled(true);
    };
    window.addEventListener("juntos:pwa-ready", onReady);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("juntos:pwa-ready", onReady);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const installApp = useCallback(async () => {
    if (!deferredPromptGlobal) return false;
    await deferredPromptGlobal.prompt();
    const { outcome } = await deferredPromptGlobal.userChoice;
    if (outcome === "accepted") {
      deferredPromptGlobal = null;
      setCanPrompt(false);
      setIsInstalled(true);
      return true;
    }
    return false;
  }, []);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  }, []);

  const shouldShow = !isInstalled && !dismissed && (canPrompt || isIos);

  return {
    shouldShow,
    canPrompt,
    isIos,
    isInstalled,
    installApp,
    dismiss,
  };
}
