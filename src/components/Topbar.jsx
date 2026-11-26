
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Menu,
  ChevronDown,
  Settings,
  Info,
  LogOut,
  ShieldCheck,
  X,
  Bell
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";

export default function Topbar({ onMenu }) {
  const { user, profilePhotoUrl, logout } = useAuth();
  const navigate = useNavigate();

  const profileRef = useRef(null);

  const [profileOpen, setProfileOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const fullName =
    user?.fullName ||
    user?.name ||
    user?.username ||
    "Mercedes User";

  const email = user?.email || "";

  const role =
    user?.role ||
    user?.authorities?.[0]?.authority ||
    "Vehicle Intelligence User";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  // Close dropdown when clicking outside.
  // Also listen for the bottom-right AppLayout Sign out event.
  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        if (!loggingOut) {
          setProfileOpen(false);
          setConfirmLogout(false);
          setLogoutError("");
        }
      }
    }

    function handleConfirmLogout() {
      setProfileOpen(false);
      setLogoutError("");
      setConfirmLogout(true);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    window.addEventListener(
      "mercedes:confirm-logout",
      handleConfirmLogout
    );

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);

      window.removeEventListener(
        "mercedes:confirm-logout",
        handleConfirmLogout
      );
    };
  }, [loggingOut]);

  function openLogoutConfirmation() {
    setProfileOpen(false);
    setLogoutError("");
    setConfirmLogout(true);
  }

  function closeLogoutConfirmation() {
    if (loggingOut) return;

    setConfirmLogout(false);
    setLogoutError("");
  }

  async function handleLogout() {
    if (loggingOut) return;

    try {
      setLoggingOut(true);
      setLogoutError("");

      await logout();

      setProfileOpen(false);
      setConfirmLogout(false);

      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);

      setLogoutError(
        "Unable to complete logout. Please try again."
      );
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <header className="topbar">
        {/* LEFT SECTION */}
        <div className="topbar-left">
          <button
            type="button"
            className="mobile-menu-button"
            onClick={onMenu}
            aria-label="Open navigation menu"
          >
            <Menu size={21} />
          </button>

          <div className="topbar-heading">
            <div className="topbar-eyebrow">
              <span className="topbar-brand-indicator" />
              MERCEDES-BENZ
              <span className="topbar-heading-divider">/</span>
              VEHICLE INTELLIGENCE
            </div>

            <h1>Command Centre</h1>
          </div>
        </div>

        {/* RIGHT SECTION */}
        <div className="topbar-right">
          <div className="topbar-actions">
            <div className="topbar-system-status">
              <span className="system-status-dot" />
              SYSTEM ONLINE
            </div>

            <div className="topbar-theme">
              <ThemeToggle />
            </div>

            <Link
              to="/notifications"
              className="topbar-icon"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={19} />
            </Link>

            {/* PROFILE */}
            <div className="topbar-profile" ref={profileRef}>
              <button
                type="button"
                className={`profile-trigger ${
                  profileOpen ? "active" : ""
                }`}
                onClick={() => setProfileOpen((previous) => !previous)}
                aria-expanded={profileOpen}
                aria-label="Open user profile menu"
              >
                <span className="profile-avatar">
                  {profilePhotoUrl ? (
                    <img
                      src={profilePhotoUrl}
                      alt="Profile"
                      className="profile-avatar-image"
                    />
                  ) : (
                    initials || "MB"
                  )}
                </span>

                <span className="profile-trigger-info">
                  <span className="profile-trigger-name">
                    {fullName}
                  </span>

                  <span className="profile-trigger-role">
                    {role}
                  </span>
                </span>

                <ChevronDown
                  size={16}
                  className={`profile-chevron ${
                    profileOpen ? "rotated" : ""
                  }`}
                />
              </button>

              {/* PROFILE DROPDOWN */}
              {profileOpen && (
                <div className="profile-dropdown">
                  <div className="profile-dropdown-header">
                    <span className="profile-avatar large">
                      {profilePhotoUrl ? (
                        <img
                          src={profilePhotoUrl}
                          alt="Profile"
                          className="profile-avatar-image"
                        />
                      ) : (
                        initials || "MB"
                      )}
                    </span>

                    <div className="profile-dropdown-user">
                      <strong>{fullName}</strong>
                      <span>{email}</span>
                    </div>
                  </div>

                  <div className="profile-dropdown-role">
                    <ShieldCheck size={15} />
                    <span>{role}</span>
                  </div>

                  <div className="profile-dropdown-divider" />

                  <Link
                    to="/settings"
                    className="profile-dropdown-item"
                    onClick={() => setProfileOpen(false)}
                  >
                    <Settings size={16} />
                    <span>Settings</span>
                  </Link>

                  <Link
                    to="/about"
                    className="profile-dropdown-item"
                    onClick={() => setProfileOpen(false)}
                  >
                    <Info size={16} />
                    <span>About Mercedes-Benz</span>
                  </Link>

                  <div className="profile-dropdown-divider" />

                  <button
                    type="button"
                    className="profile-dropdown-item logout-item"
                    onClick={openLogoutConfirmation}
                  >
                    <LogOut size={16} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* LOGOUT CONFIRMATION MODAL */}
      {confirmLogout && (
        <div
          className="logout-modal-overlay"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !loggingOut
            ) {
              closeLogoutConfirmation();
            }
          }}
        >
          <div
            className="logout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            aria-describedby="logout-modal-description"
          >
            <button
              type="button"
              className="logout-modal-close"
              onClick={closeLogoutConfirmation}
              disabled={loggingOut}
              aria-label="Close logout confirmation"
            >
              <X size={18} />
            </button>

            <div className="logout-modal-icon">
              <LogOut size={28} />
            </div>

            <span className="logout-modal-eyebrow">
              MERCEDES-BENZ ACCOUNT
            </span>

            <h2 id="logout-modal-title">
              Sign out of your account?
            </h2>

            <p id="logout-modal-description">
              You are about to leave your Mercedes-Benz Vehicle
              Intelligence dashboard. Are you sure you want to
              continue?
            </p>

            {logoutError && (
              <p className="logout-modal-error" role="alert">
                {logoutError}
              </p>
            )}

            <div className="logout-modal-actions">
              <button
                type="button"
                className="logout-cancel-button"
                onClick={closeLogoutConfirmation}
                disabled={loggingOut}
              >
                Stay Logged In
              </button>

              <button
                type="button"
                className="logout-confirm-button"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                <LogOut size={15} />

                {loggingOut ? "Signing Out..." : "Yes, Sign Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
