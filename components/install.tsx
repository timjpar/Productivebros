"use client";
import { useRef, useState } from "react";
import { APP_NAME } from "@/lib/brand";

type InstallPrompt = Event & { prompt: () => Promise<unknown> };

// Chrome and Edge offer the install once per page load, so keep it outside the component.
let offer: InstallPrompt | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e as InstallPrompt; });
  window.addEventListener("appinstalled", () => { offer = null; });
}

/** What to do in browsers that don't let a button install the app. */
function stepsFor(ua: string, touch: boolean) {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch))
    return ["Tap the Share button. In Safari it may be behind the ••• button.", "Scroll down and tap “Add to Home Screen”.", "Tap Add."];
  if (/Android/.test(ua))
    return ["Open your browser’s menu, usually ⋮ or ☰.", "Tap “Install app” or “Add to Home screen”.", "Confirm."];
  if (/Edg\//.test(ua)) return ["Open the ••• menu.", "Go to “Apps” (it may be under “More tools”).", "Choose to install this site as an app."];
  if (/Chrome\//.test(ua)) return ["Open the ⋮ menu.", "Go to “Cast, save, and share”.", "Choose “Install page as app”."];
  if (/Macintosh/.test(ua) && /Safari\//.test(ua)) return ["Open the File menu.", "Choose “Add to Dock”.", "Click Add."];
  return ["Open this page in Chrome or Edge.", `Press “Download app” again.`];
}

/** Hidden by CSS when the app is already running as an installed app. */
export function InstallButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const install = async () => {
    if (offer) {
      const e = offer;
      offer = null; // Each offer works once.
      try { await e.prompt(); return; } catch { /* Show the steps instead. */ }
    }
    setSteps(stepsFor(navigator.userAgent, navigator.maxTouchPoints > 1));
    dialog.current?.showModal();
  };
  return (
    <div className="install">
      <button type="button" className="btn" onClick={install}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 3v10m-4-4 4 4 4-4M4 17h12" /></svg>
        Download app
      </button>
      <dialog ref={dialog} className="card" aria-labelledby="install-title">
        <div className="stack">
          <h2 id="install-title">Get {APP_NAME} as an app</h2>
          <ol className="steps">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <p className="soft">If it’s already installed, open it from your home screen or apps.</p>
          <div><button type="button" className="btn main" onClick={() => dialog.current?.close()}>Got it</button></div>
        </div>
      </dialog>
    </div>
  );
}
