export type ThemePreference = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "theme";
export const THEME_OPTIONS: ThemePreference[] = ["light", "dark", "system"];

/**
 * Runs in <head> before first paint. Reads the saved preference and sets
 * data-theme on <html> to the resolved value ("light" or "dark").
 * Kept as a plain string so it can be inlined.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem("${THEME_STORAGE_KEY}");var d=p==="dark"||((p===null||p==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light")}catch(e){}})()`;

export function readThemePreference(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

export function resolveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference !== "system") return preference;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function applyTheme(preference: ThemePreference) {
  const root = document.documentElement;
  const next = resolveTheme(preference);
  if (root.getAttribute("data-theme") === next) return;

  // Without this, every element with transition-colors fades between themes.
  root.classList.add("theme-switching");
  root.setAttribute("data-theme", next);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => root.classList.remove("theme-switching")),
  );
}

export function saveThemePreference(preference: ThemePreference) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage unavailable (private mode). The theme still applies for this visit.
  }
  applyTheme(preference);
}
