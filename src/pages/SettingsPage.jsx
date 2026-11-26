
import { useRef, useState, useEffect } from "react";

import {
  User,
  Camera,
  Download,
  Trash2,
  Save,
  Lock,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Bell,
  Mail,
  ShieldCheck,
  Settings as SettingsIcon,
  Loader2
} from "lucide-react";

import { useSettings } from "../context/SettingsContext";

import "../styles/settings.css";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const PHOTO_TYPES = [
  "image/jpeg",
  "image/png"
];

const PREFERENCE_KEY = "mercedes_notification_preferences";

function getNotificationPreferences() {
  try {
    const saved = localStorage.getItem(PREFERENCE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved);

      return {
        alertNotifications:
          parsed.alertNotifications !== false,

        emailNotifications:
          parsed.emailNotifications !== false
      };
    }
  } catch (error) {
    console.error(
      "Unable to load notification preferences:",
      error
    );
  }

  return {
    alertNotifications: true,
    emailNotifications: true
  };
}

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

export default function SettingsPage() {
  const {
    user,
    profilePhotoUrl,
    theme,
    setTheme,
    updateProfile,
    requestPasswordChangeOtp,
    verifyPasswordChangeOtp,
    uploadProfilePhoto,
    downloadProfilePhoto,
    deleteProfilePhoto
  } = useSettings();

  const photoInputRef = useRef(null);

  const [email, setEmail] = useState(
    user?.email || ""
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [downloadingPhoto, setDownloadingPhoto] = useState(false);
  const [deletingPhoto, setDeletingPhoto] = useState(false);

  // Password and OTP state
  const [currentPassword, setCurrentPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [otpRequested, setOtpRequested] = useState(false);
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [verifyingPassword, setVerifyingPassword] = useState(false);

  const [showCurrentPassword, setShowCurrentPassword] =
    useState(false);

  const [showNewPassword, setShowNewPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [preferences, setPreferences] = useState(
    getNotificationPreferences
  );

  const [message, setMessage] = useState({
    type: "",
    text: ""
  });

  useEffect(() => {
    setEmail(user?.email || "");
  }, [user?.email]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PREFERENCE_KEY,
        JSON.stringify(preferences)
      );
    } catch (error) {
      console.error(
        "Unable to save notification preferences:",
        error
      );
    }
  }, [preferences]);

  function showMessage(type, text) {
    setMessage({ type, text });
  }

  function clearMessage() {
    setMessage({ type: "", text: "" });
  }

  /* =========================================
     PROFILE DETAILS
  ========================================= */

  async function handleProfileUpdate(event) {
    event.preventDefault();
    clearMessage();

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      showMessage("error", "Email address is required.");
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      showMessage(
        "error",
        "Please enter a valid email address."
      );
      return;
    }

    if (normalizedEmail === user?.email?.toLowerCase()) {
      showMessage(
        "success",
        "Your profile details are already up to date."
      );
      return;
    }

    try {
      setSavingProfile(true);

      await updateProfile({
        email: normalizedEmail
      });

      showMessage(
        "success",
        "Your profile details have been updated."
      );
    } catch (error) {
      showMessage(
        "error",
        getErrorMessage(
          error,
          "Unable to update your profile."
        )
      );
    } finally {
      setSavingProfile(false);
    }
  }

  /* =========================================
     PROFILE PHOTO
  ========================================= */

  function openPhotoPicker() {
    photoInputRef.current?.click();
  }

  async function handlePhotoSelection(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    clearMessage();

    if (!PHOTO_TYPES.includes(file.type)) {
      showMessage(
        "error",
        "Only JPG, JPEG and PNG images are allowed."
      );
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      showMessage(
        "error",
        "Profile photo must be smaller than 5 MB."
      );
      return;
    }

    try {
      setUploadingPhoto(true);

      await uploadProfilePhoto(file);

      showMessage(
        "success",
        "Your profile photo has been updated successfully."
      );
    } catch (error) {
      showMessage(
        "error",
        getErrorMessage(
          error,
          "Unable to upload your profile photo."
        )
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handlePhotoDownload() {
    clearMessage();

    try {
      setDownloadingPhoto(true);

      await downloadProfilePhoto();

      showMessage(
        "success",
        "Profile photo download started."
      );
    } catch (error) {
      showMessage(
        "error",
        getErrorMessage(
          error,
          "Unable to download your profile photo."
        )
      );
    } finally {
      setDownloadingPhoto(false);
    }
  }

  async function handlePhotoDelete() {
    const confirmed = window.confirm(
      "Are you sure you want to remove your profile photo?"
    );

    if (!confirmed) return;

    clearMessage();

    try {
      setDeletingPhoto(true);

      await deleteProfilePhoto();

      showMessage(
        "success",
        "Your profile photo has been removed."
      );
    } catch (error) {
      showMessage(
        "error",
        getErrorMessage(
          error,
          "Unable to remove your profile photo."
        )
      );
    } finally {
      setDeletingPhoto(false);
    }
  }

  /* =========================================
     PASSWORD - REQUEST OTP
  ========================================= */

  async function handleRequestOtp(event) {
    event.preventDefault();
    clearMessage();

    if (!currentPassword.trim()) {
      showMessage(
        "error",
        "Please enter your current password."
      );
      return;
    }

    try {
      setRequestingOtp(true);

      await requestPasswordChangeOtp(currentPassword);

      setOtpRequested(true);
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");

      showMessage(
        "success",
        `A verification OTP has been sent to ${user?.email || "your registered email address"}.`
      );
    } catch (error) {
      showMessage(
        "error",
        getErrorMessage(
          error,
          "Unable to send the verification OTP."
        )
      );
    } finally {
      setRequestingOtp(false);
    }
  }

  /* =========================================
     PASSWORD - VERIFY OTP AND UPDATE
  ========================================= */

  async function handlePasswordChange(event) {
    event.preventDefault();
    clearMessage();

    if (!otpRequested) {
      showMessage(
        "error",
        "Please request an email verification OTP first."
      );
      return;
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      showMessage(
        "error",
        "Please enter the valid 6-digit OTP sent to your email."
      );
      return;
    }

    if (!currentPassword) {
      showMessage(
        "error",
        "Current password is required."
      );
      return;
    }

    if (!newPassword || !confirmPassword) {
      showMessage(
        "error",
        "Please complete both new password fields."
      );
      return;
    }

    if (newPassword.length < 8) {
      showMessage(
        "error",
        "New password must contain at least 8 characters."
      );
      return;
    }

    if (newPassword.length > 72) {
      showMessage(
        "error",
        "New password cannot exceed 72 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      showMessage(
        "error",
        "New password and confirmation do not match."
      );
      return;
    }

    if (currentPassword === newPassword) {
      showMessage(
        "error",
        "New password must be different from the current password."
      );
      return;
    }

    try {
      setVerifyingPassword(true);

      await verifyPasswordChangeOtp({
        otp: otp.trim(),
        currentPassword,
        newPassword
      });

      setCurrentPassword("");
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");

      setOtpRequested(false);

      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);

      showMessage(
        "success",
        "Your password has been changed successfully. A confirmation email will be sent to your registered email address."
      );
    } catch (error) {
      showMessage(
        "error",
        getErrorMessage(
          error,
          "Unable to verify the OTP or change your password."
        )
      );
    } finally {
      setVerifyingPassword(false);
    }
  }

  /* =========================================
     RESET PASSWORD OTP FLOW
  ========================================= */

  function handleResetOtpFlow() {
    setOtpRequested(false);
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");

    clearMessage();
  }

  /* =========================================
     NOTIFICATION PREFERENCES
  ========================================= */

  function handlePreferenceChange(name) {
    setPreferences((current) => ({
      ...current,
      [name]: !current[name]
    }));
  }

  /* =========================================
     RENDER
  ========================================= */

  return (
    <div className="settings-page content-page">

      <div className="page-heading settings-heading">
        <div>
          <span className="settings-eyebrow">
            PERSONALIZATION
          </span>

          <h1>Settings</h1>

          <p>
            Manage your account, security and application preferences.
          </p>
        </div>

        <div className="settings-heading-icon">
          <SettingsIcon size={25} />
        </div>
      </div>

      {message.text && (
        <div
          className={`settings-message ${message.type}`}
          role="status"
        >
          {message.type === "success" ? (
            <ShieldCheck size={18} />
          ) : (
            <Bell size={18} />
          )}

          <span>{message.text}</span>

          <button
            type="button"
            className="settings-message-close"
            onClick={clearMessage}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      {/* =====================================
          ACCOUNT MANAGEMENT
      ===================================== */}

      <section className="dashboard-section settings-section">

        <div className="section-heading">
          <div>
            <h2>Account Management</h2>
            <p>
              Manage your personal information and profile photo.
            </p>
          </div>
        </div>

        <div className="settings-profile-card">

          <div className="settings-profile-photo">

            <div className="settings-avatar">
              {profilePhotoUrl ? (
                <img
                  src={profilePhotoUrl}
                  alt="Profile"
                />
              ) : (
                <User size={48} />
              )}
            </div>

            <div className="settings-photo-actions">

              <button
                type="button"
                className="primary-button"
                onClick={openPhotoPicker}
                disabled={uploadingPhoto}
              >
                {uploadingPhoto ? (
                  <Loader2
                    size={16}
                    className="settings-spinner"
                  />
                ) : (
                  <Camera size={16} />
                )}

                {uploadingPhoto
                  ? "Uploading..."
                  : "Change Photo"}
              </button>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png"
                hidden
                onChange={handlePhotoSelection}
              />

              {profilePhotoUrl && (
                <>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={handlePhotoDownload}
                    disabled={downloadingPhoto}
                  >
                    {downloadingPhoto ? (
                      <Loader2
                        size={16}
                        className="settings-spinner"
                      />
                    ) : (
                      <Download size={16} />
                    )}

                    Download
                  </button>

                  <button
                    type="button"
                    className="danger-button"
                    onClick={handlePhotoDelete}
                    disabled={deletingPhoto}
                  >
                    {deletingPhoto ? (
                      <Loader2
                        size={16}
                        className="settings-spinner"
                      />
                    ) : (
                      <Trash2 size={16} />
                    )}

                    Remove
                  </button>
                </>
              )}

            </div>

            <p className="settings-photo-hint">
              JPG or PNG. Maximum file size: 5 MB.
            </p>

          </div>

          <div className="settings-profile-details">

            <div className="settings-card-title">
              <User size={19} />
              <h3>Personal Information</h3>
            </div>

            <form onSubmit={handleProfileUpdate}>

              <div className="settings-form-group">
                <label htmlFor="settings-name">
                  Full Name
                </label>

                <input
                  id="settings-name"
                  type="text"
                  value={user?.name || ""}
                  readOnly
                  disabled
                />

                <small>
                  Name cannot currently be changed from Settings.
                </small>
              </div>

              <div className="settings-form-group">
                <label htmlFor="settings-email">
                  Email Address
                </label>

                <input
                  id="settings-email"
                  type="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  placeholder="Enter your email address"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="settings-form-actions">
                <button
                  type="submit"
                  className="primary-button"
                  disabled={savingProfile}
                >
                  {savingProfile ? (
                    <Loader2
                      size={16}
                      className="settings-spinner"
                    />
                  ) : (
                    <Save size={16} />
                  )}

                  {savingProfile
                    ? "Saving..."
                    : "Save Changes"}
                </button>
              </div>

            </form>

          </div>

        </div>
      </section>

      {/* =====================================
          SECURITY
      ===================================== */}

      <section className="dashboard-section settings-section">

        <div className="section-heading">
          <div>
            <h2>Security</h2>
            <p>
              Protect your account by updating your password.
            </p>
          </div>
        </div>

        <div className="settings-panel">

          <div className="settings-card-title">
            <Lock size={19} />
            <h3>Change Password</h3>
          </div>

          <form
            className="settings-password-form"
            onSubmit={
              otpRequested
                ? handlePasswordChange
                : handleRequestOtp
            }
          >

            {/* CURRENT PASSWORD */}

            <div className="settings-form-group">
              <label htmlFor="current-password">
                Current Password
              </label>

              <div className="settings-password-input">
                <input
                  id="current-password"
                  type={
                    showCurrentPassword ? "text" : "password"
                  }
                  value={currentPassword}
                  onChange={(event) =>
                    setCurrentPassword(event.target.value)
                  }
                  autoComplete="current-password"
                  placeholder="Enter current password"
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowCurrentPassword((value) => !value)
                  }
                  aria-label={
                    showCurrentPassword
                      ? "Hide current password"
                      : "Show current password"
                  }
                >
                  {showCurrentPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {!otpRequested && (
              <>
                <div className="settings-password-note">
                  <ShieldCheck size={17} />
                  <span>
                    Verify your identity first. A six-digit OTP
                    will be sent to your registered email address.
                  </span>
                </div>

                <div className="settings-form-actions">
                  <button
                    type="submit"
                    className="primary-button"
                    disabled={requestingOtp}
                  >
                    {requestingOtp ? (
                      <Loader2
                        size={16}
                        className="settings-spinner"
                      />
                    ) : (
                      <Mail size={16} />
                    )}

                    {requestingOtp
                      ? "Sending OTP..."
                      : "Send Verification OTP"}
                  </button>
                </div>
              </>
            )}

            {/* OTP AND NEW PASSWORD */}

            {otpRequested && (
              <>
                <div className="settings-otp-panel">

                  <div className="settings-otp-heading">
                    <Mail size={19} />

                    <div>
                      <h4>Email Verification</h4>

                      <p>
                        Enter the six-digit OTP sent to{" "}
                        <strong>
                          {user?.email || "your registered email"}
                        </strong>.
                      </p>
                    </div>
                  </div>

                  <div className="settings-form-group">
                    <label htmlFor="password-change-otp">
                      Verification OTP
                    </label>

                    <input
                      id="password-change-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={otp}
                      onChange={(event) =>
                        setOtp(
                          event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 6)
                        )
                      }
                      placeholder="Enter 6-digit OTP"
                      maxLength={6}
                      pattern="[0-9]{6}"
                      required
                    />

                    <small>
                      The OTP expires after 5 minutes. It can
                      only be used once.
                    </small>
                  </div>

                </div>

                <div className="settings-form-group">
                  <label htmlFor="new-password">
                    New Password
                  </label>

                  <div className="settings-password-input">
                    <input
                      id="new-password"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(event) =>
                        setNewPassword(event.target.value)
                      }
                      autoComplete="new-password"
                      placeholder="Enter new password"
                      minLength={8}
                      maxLength={72}
                      required
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowNewPassword((value) => !value)
                      }
                      aria-label={
                        showNewPassword
                          ? "Hide new password"
                          : "Show new password"
                      }
                    >
                      {showNewPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="settings-form-group">
                  <label htmlFor="confirm-password">
                    Confirm New Password
                  </label>

                  <div className="settings-password-input">
                    <input
                      id="confirm-password"
                      type={
                        showConfirmPassword ? "text" : "password"
                      }
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      autoComplete="new-password"
                      placeholder="Confirm new password"
                      minLength={8}
                      maxLength={72}
                      required
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword((value) => !value)
                      }
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirmation password"
                          : "Show confirmation password"
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="settings-password-note">
                  <ShieldCheck size={17} />
                  <span>
                    Your new password must contain at least
                    8 characters and must be different from
                    your current password.
                  </span>
                </div>

                <div className="settings-form-actions">

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={verifyingPassword}
                  >
                    {verifyingPassword ? (
                      <Loader2
                        size={16}
                        className="settings-spinner"
                      />
                    ) : (
                      <Lock size={16} />
                    )}

                    {verifyingPassword
                      ? "Verifying..."
                      : "Verify OTP & Update Password"}
                  </button>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={handleRequestOtp}
                    disabled={requestingOtp || verifyingPassword}
                  >
                    {requestingOtp ? (
                      <Loader2
                        size={16}
                        className="settings-spinner"
                      />
                    ) : (
                      <Mail size={16} />
                    )}

                    Resend OTP
                  </button>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={handleResetOtpFlow}
                    disabled={requestingOtp || verifyingPassword}
                  >
                    Cancel
                  </button>

                </div>
              </>
            )}

          </form>

        </div>
      </section>

      {/* =====================================
          PREFERENCES
      ===================================== */}

      <section className="dashboard-section settings-section">

        <div className="section-heading">
          <div>
            <h2>Preferences</h2>
            <p>
              Customize the appearance and notification preferences
              of your Mercedes-Benz application.
            </p>
          </div>
        </div>

        <div className="settings-preferences">

          {/* THEME */}

          <div className="settings-preference-item">

            <div className="settings-preference-info">

              <div className="settings-preference-icon">
                {theme === "dark" ? (
                  <Moon size={21} />
                ) : (
                  <Sun size={21} />
                )}
              </div>

              <div>
                <h3>Application Theme</h3>
                <p>
                  Choose between light and dark appearance.
                </p>
              </div>

            </div>

            <div className="settings-preference-control">

              <select
                value={theme}
                onChange={(event) =>
                  setTheme(event.target.value)
                }
                aria-label="Application theme"
              >
                <option value="light">Light Mode</option>
                <option value="dark">Dark Mode</option>
              </select>

            </div>

          </div>

          <div className="settings-preference-divider" />

          {/* IN-APP ALERTS */}

          <div className="settings-preference-item">

            <div className="settings-preference-info">

              <div className="settings-preference-icon">
                <Bell size={21} />
              </div>

              <div>
                <h3>Vehicle Alert Notifications</h3>
                <p>
                  Receive vehicle health alerts and warning
                  notifications inside the application.
                </p>
              </div>

            </div>

            <label className="settings-switch">
              <input
                type="checkbox"
                checked={preferences.alertNotifications}
                onChange={() =>
                  handlePreferenceChange("alertNotifications")
                }
              />

              <span className="settings-switch-slider" />
            </label>

          </div>

          <div className="settings-preference-divider" />

          {/* EMAIL ALERTS */}

          <div className="settings-preference-item">

            <div className="settings-preference-info">

              <div className="settings-preference-icon">
                <Mail size={21} />
              </div>

              <div>
                <h3>Email Notifications</h3>
                <p>
                  Receive vehicle warnings and critical alerts
                  through your registered email address.
                </p>
              </div>

            </div>

            <label className="settings-switch">
              <input
                type="checkbox"
                checked={preferences.emailNotifications}
                onChange={() =>
                  handlePreferenceChange("emailNotifications")
                }
              />

              <span className="settings-switch-slider" />
            </label>

          </div>

        </div>

        <p className="settings-preference-notice">
          Theme changes are applied globally. Notification
          preferences are currently saved in this browser only;
          they will be connected to your backend and Notification
          Service in the next implementation stage.
        </p>

      </section>

    </div>
  );
}
