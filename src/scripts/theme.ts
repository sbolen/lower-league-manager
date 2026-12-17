type ThemePreference = "system" | "light" | "dark";

const STORAGE_KEY = "llm-theme";
const media = window.matchMedia("(prefers-color-scheme: dark)");

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") return stored;
  } catch {
    // Ignore unavailable storage.
  }
  return "system";
}

function resolveMode(preference: ThemePreference): "light" | "dark" {
  if (preference === "light" || preference === "dark") return preference;
  return media.matches ? "dark" : "light";
}

function labelFor(preference: ThemePreference): string {
  return `Theme: ${preference.charAt(0).toUpperCase()}${preference.slice(1)}`;
}

function applyPreference(preference: ThemePreference, persist = false): void {
  const root = document.documentElement;
  const mode = resolveMode(preference);
  root.dataset.themePreference = preference;
  root.dataset.mode = mode;
  root.style.colorScheme = mode;
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      // Ignore unavailable storage.
    }
  }
  for (const toggle of document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")) {
    toggle.textContent = labelFor(preference);
    toggle.setAttribute("aria-label", `${labelFor(preference)}. Click to change theme.`);
  }
}

const nextPreference: Record<ThemePreference, ThemePreference> = {
  system: "light",
  light: "dark",
  dark: "system",
};

function initTheme(): void {
  applyPreference(readPreference());
  for (const toggle of document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")) {
    toggle.addEventListener("click", () => {
      const next = nextPreference[readPreference()];
      applyPreference(next, true);
    });
  }
  media.addEventListener("change", () => {
    if (readPreference() === "system") applyPreference("system");
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTheme);
} else {
  initTheme();
}
