
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

import { useAuth } from "./AuthContext";

const SettingsContext = createContext(null);

const THEME_KEY = "mercedes_theme";

function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);

    return savedTheme === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function SettingsProvider({ children }) {
  const {
    user,
    profilePhotoUrl,
    updateProfile,
    requestPasswordChangeOtp,
    verifyPasswordChangeOtp,
    uploadProfilePhoto,
    downloadProfilePhoto,
    deleteProfilePhoto
  } = useAuth();

  const [theme, setThemeState] = useState(getInitialTheme);

  const setTheme = useCallback((nextTheme) => {
    if (nextTheme !== "light" && nextTheme !== "dark") {
      return;
    }

    setThemeState(nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((current) =>
      current === "light" ? "dark" : "light"
    );
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      theme
    );

    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      console.error("Unable to save theme preference:", error);
    }
  }, [theme]);

  const value = useMemo(
    () => ({
      user,
      profilePhotoUrl,

      theme,
      setTheme,
      toggleTheme,

      updateProfile,

      requestPasswordChangeOtp,
      verifyPasswordChangeOtp,

      uploadProfilePhoto,
      downloadProfilePhoto,
      deleteProfilePhoto
    }),
    [
      user,
      profilePhotoUrl,
      theme,
      setTheme,
      toggleTheme,
      updateProfile,
      requestPasswordChangeOtp,
      verifyPasswordChangeOtp,
      uploadProfilePhoto,
      downloadProfilePhoto,
      deleteProfilePhoto
    ]
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error(
      "useSettings must be used inside a SettingsProvider"
    );
  }

  return context;
}
