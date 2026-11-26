import { useSettings } from "../context/SettingsContext";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useSettings();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className="theme-switch"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle dark mode"
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      <span className="theme-switch-label">Dark Mode</span>

      <span className={`theme-switch-track ${isDark ? "active" : ""}`}>
        <span className="theme-switch-thumb" />
      </span>

      <span className="theme-switch-status">
        {isDark ? "ON" : "OFF"}
      </span>
    </button>
  );
}