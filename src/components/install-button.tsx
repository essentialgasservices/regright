import { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink, X } from "lucide-react";
import {
  buildAndroidChromeIntentUrl,
  clearDeferredPrompt,
  detectBrowserEnvironment,
  getDeferredPrompt,
  isRunningStandalone,
  subscribeInstall,
  wasInstalled,
} from "../lib/install";

export function InstallButton() {
  const [canPrompt, setCanPrompt] = useState(() => Boolean(getDeferredPrompt()));
  const [installed, setInstalled] = useState(() => isRunningStandalone() || wasInstalled());
  const [showHelp, setShowHelp] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return subscribeInstall(() => {
      setCanPrompt(Boolean(getDeferredPrompt()));
      setInstalled(isRunningStandalone() || wasInstalled());
    });
  }, []);

  if (installed) return null;

  const env = detectBrowserEnvironment();
  const chromeIntentUrl = buildAndroidChromeIntentUrl();

  async function handleInstallClick() {
    const promptEvent = getDeferredPrompt();
    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === "accepted") {
          clearDeferredPrompt();
        }
        return;
      } catch {
        clearDeferredPrompt();
      }
    }
    setShowHelp(true);
  }

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        data-testid="install-app-btn"
        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#e8820c] px-3 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#d17208]"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{canPrompt ? "Install App" : "Install App"}</span>
      </button>

      {showHelp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-dialog-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <h2 id="install-dialog-title" className="font-display text-lg font-bold text-[#0a1f44]">
                Install RegRight on Your Phone
              </h2>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                aria-label="Close install instructions"
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {env.isAndroid && env.isInAppBrowser ? (
              <div className="mt-3 space-y-3" data-testid="inapp-browser-help">
                <p className="text-sm text-slate-700">
                  You opened RegRight inside Facebook or another app&apos;s built-in browser, which blocks app installs. Open it in Chrome first:
                </p>
                <a
                  href={chromeIntentUrl}
                  data-testid="open-in-chrome-link"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0a1f44] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#132f63]"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Open in Chrome
                </a>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Link copied!" : "Copy link"}
                </button>
                <p className="text-xs text-slate-500">
                  Once RegRight opens in Chrome, tap <strong>Install App</strong> again to add it to your home screen for offline use.
                </p>
              </div>
            ) : env.isIos ? (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
                <li>
                  Tap the <strong>Share</strong> button (square with arrow) in Safari.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
                <li>
                  In Chrome, Edge, or Samsung Internet, open the browser menu (<strong>⋮</strong> or <strong>≡</strong>).
                </li>
                <li>
                  Tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.
                </li>
                <li>RegRight will work offline in the field once installed.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="mt-5 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#e8820c] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#d17208]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
