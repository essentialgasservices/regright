// Captures the browser's install prompt as early as possible (imported first in main.tsx),
// so the "Install App" button can trigger the native one-tap prompt on demand,
// and detects Facebook/Android in-app browsers to offer an "Open in Chrome" intent:// link.

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installed = true;
    notify();
  });
}

export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDeferredPrompt(): BeforeInstallPromptEvent | null {
  return deferredPrompt;
}

export function wasInstalled(): boolean {
  return installed;
}

export function clearDeferredPrompt(): void {
  deferredPrompt = null;
  notify();
}

export function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const standaloneDisplay =
    typeof window.matchMedia === "function" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.matchMedia("(display-mode: minimal-ui)").matches);
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(standaloneDisplay || iosStandalone);
}

export function detectBrowserEnvironment(ua?: string): {
  isAndroid: boolean;
  isIos: boolean;
  isInAppBrowser: boolean;
  isSamsungInternet: boolean;
} {
  const agent = ua ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  const isAndroid = /Android/i.test(agent);
  const isIos = /iPhone|iPad|iPod/i.test(agent);
  const isInAppBrowser = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Twitter|LinkedInApp|Snapchat|; wv\)/i.test(agent);
  const isSamsungInternet = /SamsungBrowser/i.test(agent);
  return { isAndroid, isIos, isInAppBrowser, isSamsungInternet };
}

export function buildAndroidChromeIntentUrl(currentUrl?: string): string {
  const raw = currentUrl ?? (typeof window !== "undefined" ? window.location.href : "https://regright.diyvolt-egs.workers.dev/");
  try {
    const u = new URL(raw);
    const scheme = u.protocol.replace(":", "") || "https";
    return `intent://${u.host}${u.pathname}${u.search}${u.hash}#Intent;scheme=${scheme};package=com.android.chrome;end`;
  } catch {
    return "intent://regright.diyvolt-egs.workers.dev/#Intent;scheme=https;package=com.android.chrome;end";
  }
}
