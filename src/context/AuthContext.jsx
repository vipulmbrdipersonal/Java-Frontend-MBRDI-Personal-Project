import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState
} from "react";

import { authService } from "../api/services";

import {
  clearToken,
  getToken,
  saveToken
} from "../api/clients";

const AuthContext = createContext(null);

function findToken(result) {
  return (
    result?.accessToken ||
    result?.access_token ||
    result?.token ||
    result?.jwt ||
    result?.data?.accessToken ||
    result?.data?.access_token ||
    result?.data?.token ||
    result?.data?.jwt ||
    null
  );
}

function extractUser(result) {
  return (
    result?.user ||
    result?.profile ||
    result?.data?.user ||
    result?.data?.profile ||
    result?.data ||
    result ||
    null
  );
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);

  const photoUrlRef = useRef(null);

  // Replace profile photo safely.
  const replaceProfilePhoto = useCallback((blob) => {
    if (!blob || blob.size === 0) {
      return;
    }

    const nextUrl = URL.createObjectURL(blob);

    if (photoUrlRef.current) {
      URL.revokeObjectURL(photoUrlRef.current);
    }

    photoUrlRef.current = nextUrl;
    setProfilePhotoUrl(nextUrl);
  }, []);

  // Clear profile photo.
  const clearProfilePhoto = useCallback(() => {
    if (photoUrlRef.current) {
      URL.revokeObjectURL(photoUrlRef.current);
      photoUrlRef.current = null;
    }

    setProfilePhotoUrl(null);
  }, []);

  // Refresh profile photo.
  const refreshProfilePhoto = useCallback(async () => {
    try {
      const blob = await authService.getProfilePhoto();

      if (blob && blob.size > 0) {
        replaceProfilePhoto(blob);
      } else {
        clearProfilePhoto();
      }
    } catch (error) {
      if (error.response?.status === 404) {
        clearProfilePhoto();
        return;
      }

      throw error;
    }
  }, [replaceProfilePhoto, clearProfilePhoto]);

  // Refresh authenticated user.
  const refreshUser = useCallback(async () => {
    const profile = await authService.me();

    setUser(extractUser(profile));

    try {
      await refreshProfilePhoto();
    } catch (error) {
      console.error(
        "Unable to refresh profile photo:",
        error
      );
    }

    return profile;
  }, [refreshProfilePhoto]);

  // Login.
  const login = useCallback(async (credentials) => {
    const result = await authService.login(credentials);
    const token = findToken(result);

    if (token) {
      saveToken(token);
    }

    const authenticatedUser = extractUser(result);

    if (authenticatedUser) {
      setUser(authenticatedUser);
    } else if (credentials.email || credentials.identifier) {
      setUser({
        email: credentials.email || credentials.identifier
      });
    }

    if (getToken()) {
      try {
        await refreshUser();
      } catch (error) {
        console.error(
          "Unable to refresh authenticated user:",
          error
        );
      }
    }

    return result;
  }, [refreshUser]);

  // Signup.
  const signup = useCallback(async (payload) => {
    return authService.signup(payload);
  }, []);

  // Logout.
  // Local logout always completes, even if backend logout fails.
  const logout = useCallback(async () => {
    const token = getToken();

    try {
      if (token) {
        await authService.logout();
      }
    } catch (error) {
      console.error(
        "Backend logout failed. Completing local logout:",
        error
      );
    } finally {
      clearToken();
      setUser(null);
      clearProfilePhoto();
    }
  }, [clearProfilePhoto]);

  // Update profile details.
  // Backend may return a replacement JWT after an email update.
  const updateProfile = useCallback(async (payload) => {
    const result = await authService.updateProfile(payload);

    const newToken = findToken(result);

    if (newToken) {
      saveToken(newToken);
    }

    const updatedUser = extractUser(result);

    if (updatedUser && updatedUser.email) {
      setUser(updatedUser);
    } else {
      await refreshUser();
    }

    return result;
  }, [refreshUser]);

  // Step 1: Request email OTP.
  const requestPasswordChangeOtp = useCallback(
    async (currentPassword) => {
      return authService.requestPasswordChangeOtp(
        currentPassword
      );
    },
    []
  );

  // Step 2: Verify OTP and update password.
  const verifyPasswordChangeOtp = useCallback(
    async (payload) => {
      const result =
        await authService.verifyPasswordChangeOtp(payload);

      const newToken = findToken(result);

      if (newToken) {
        saveToken(newToken);
      }

      return result;
    },
    []
  );

  // Upload profile photo.
  const uploadProfilePhoto = useCallback(async (file) => {
    await authService.uploadProfilePhoto(file);

    const blob = await authService.getProfilePhoto();

    if (!blob || blob.size === 0) {
      throw new Error(
        "The uploaded profile photo could not be loaded."
      );
    }

    replaceProfilePhoto(blob);

    setUser((current) => (
      current
        ? { ...current, hasProfilePhoto: true }
        : current
    ));

    return blob;
  }, [replaceProfilePhoto]);

  // Download profile photo.
  const downloadProfilePhoto = useCallback(async () => {
    const result = await authService.downloadProfilePhoto();

    const blobUrl = URL.createObjectURL(result.blob);
    const anchor = document.createElement("a");

    anchor.href = blobUrl;
    anchor.download = "profile-photo";

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    URL.revokeObjectURL(blobUrl);
  }, []);

  // Delete profile photo.
  const deleteProfilePhoto = useCallback(async () => {
    await authService.deleteProfilePhoto();

    clearProfilePhoto();

    setUser((current) => (
      current
        ? { ...current, hasProfilePhoto: false }
        : current
    ));
  }, [clearProfilePhoto]);

  // Initialize authentication on application startup.
  useEffect(() => {
    let active = true;

    async function initialize() {
      if (!getToken()) {
        if (active) {
          setLoading(false);
        }

        return;
      }

      try {
        const profile = await authService.me();

        if (!active) return;

        setUser(extractUser(profile));

        try {
          const blob = await authService.getProfilePhoto();

          if (active && blob && blob.size > 0) {
            replaceProfilePhoto(blob);
          }
        } catch (error) {
          if (error.response?.status !== 404) {
            console.error(
              "Unable to initialize profile photo:",
              error
            );
          }
        }
      } catch (error) {
        if (!active) return;

        if (error.response?.status === 401) {
          clearToken();
          setUser(null);
          clearProfilePhoto();
        } else {
          console.error(
            "Unable to initialize authentication:",
            error
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    initialize();

    const handleUnauthorized = () => {
      clearToken();
      setUser(null);
      clearProfilePhoto();
    };

    window.addEventListener(
      "mercedes:unauthorized",
      handleUnauthorized
    );

    return () => {
      active = false;

      window.removeEventListener(
        "mercedes:unauthorized",
        handleUnauthorized
      );
    };
  }, [replaceProfilePhoto, clearProfilePhoto]);

  // Synchronize profile photo with Settings page events.
  useEffect(() => {
    function handlePhotoUpdated(event) {
      const blob = event.detail?.blob;

      if (blob && blob.size > 0) {
        replaceProfilePhoto(blob);

        setUser((current) => (
          current
            ? { ...current, hasProfilePhoto: true }
            : current
        ));
      }
    }

    function handlePhotoRemoved() {
      clearProfilePhoto();

      setUser((current) => (
        current
          ? { ...current, hasProfilePhoto: false }
          : current
      ));
    }

    window.addEventListener(
      "mercedes:profile-photo-updated",
      handlePhotoUpdated
    );

    window.addEventListener(
      "mercedes:profile-photo-removed",
      handlePhotoRemoved
    );

    return () => {
      window.removeEventListener(
        "mercedes:profile-photo-updated",
        handlePhotoUpdated
      );

      window.removeEventListener(
        "mercedes:profile-photo-removed",
        handlePhotoRemoved
      );
    };
  }, [replaceProfilePhoto, clearProfilePhoto]);

  // Clean up profile photo object URL.
  useEffect(() => {
    return () => {
      if (photoUrlRef.current) {
        URL.revokeObjectURL(photoUrlRef.current);
        photoUrlRef.current = null;
      }
    };
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(getToken()),
    profilePhotoUrl,

    login,
    signup,
    logout,
    refreshUser,

    updateProfile,

    requestPasswordChangeOtp,
    verifyPasswordChangeOtp,

    refreshProfilePhoto,
    uploadProfilePhoto,
    downloadProfilePhoto,
    deleteProfilePhoto
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider"
    );
  }

  return context;
}