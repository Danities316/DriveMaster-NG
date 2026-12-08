import { useEffect, useState } from "react";
import { Download, Smartphone } from "lucide-react";

const DISMISSED_KEY = "drivemaster:installPromptDismissed";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type InstallPlatform = "ios" | "android" | "other";

function getPlatform(): InstallPlatform {
  const userAgent = navigator.userAgent;
  if (
    /iPad|iPhone|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1)
  )
    return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "other";
}

function isStandalone(): boolean {
  const standaloneNavigator = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    standaloneNavigator.standalone === true
  );
}

export function InstallAppPrompt({ mode = "home" }: { mode?: "home" | "more" }) {
  const [platform] = useState(getPlatform);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent>();
  const [installed, setInstalled] = useState(isStandalone);
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISSED_KEY) === "true"
  );
  const [showInstructions, setShowInstructions] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(undefined);
      localStorage.removeItem(DISMISSED_KEY);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const hasManualInstructions = platform === "ios" || platform === "android" || mode === "more";
  const showOnHome = !dismissed && (Boolean(installPrompt) || platform === "ios" || Boolean(error));
  if (installed || (mode === "home" && !showOnHome)) return null;

  async function install() {
    if (!installPrompt) return;
    setError("");
    try {
      const prompt = installPrompt;
      setInstallPrompt(undefined);
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result.outcome === "accepted") setInstalled(true);
    } catch {
      setError("The install prompt could not be opened. Try the install option in your browser menu.");
    }
  }

  function dismiss() {
    localStorage.setItem(DISMISSED_KEY, "true");
    setDismissed(true);
  }

  return (
    <aside
      aria-label="Install DriveMaster"
      className={`install-app-prompt${mode === "more" ? " install-app-help" : ""}`}
    >
      <span className="install-app-icon" aria-hidden="true">
        {mode === "more" ? <Smartphone size={21} /> : <Download size={21} />}
      </span>
      <div className="install-app-copy">
        <strong>Keep DriveMaster within reach</strong>
        <p>
          Open it from your home screen and save supported records when the network drops. They
          sync when you are back online.
        </p>
        {(installPrompt || hasManualInstructions || mode === "home") && (
          <div className="install-app-actions">
            {installPrompt && (
              <button className="dm-primary" type="button" onClick={() => void install()}>
                Install DriveMaster
              </button>
            )}
            {hasManualInstructions && (
              <button
                className="dm-secondary"
                type="button"
                aria-expanded={showInstructions}
                onClick={() => setShowInstructions((open) => !open)}
              >
                {showInstructions ? "Hide install steps" : "Show install steps"}
              </button>
            )}
            {mode === "home" && (
              <button className="install-app-later" type="button" onClick={dismiss}>
                Maybe later
              </button>
            )}
          </div>
        )}
        {showInstructions && platform === "ios" && (
          <p className="install-app-instructions">
            Tap your browser's <strong>Share</strong> or menu button, choose{" "}
            <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
          </p>
        )}
        {showInstructions && platform === "android" && (
          <p className="install-app-instructions">
            In Chrome, open the three-dot menu, choose <strong>Install app</strong> or{" "}
            <strong>Add to Home screen</strong>, then confirm.
          </p>
        )}
        {showInstructions && platform === "other" && (
          <p className="install-app-instructions">
            Look for <strong>Install DriveMaster</strong> or <strong>Add to Home Screen</strong> in
            your browser’s address bar or menu.
          </p>
        )}
        {error && (
          <p className="install-app-error" role="status">
            {error}
          </p>
        )}
      </div>
    </aside>
  );
}
