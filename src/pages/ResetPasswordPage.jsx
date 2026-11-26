
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  CheckCircle2
} from "lucide-react";

import { authService } from "../api/services";
import "../styles/ResetPasswordPage.css";

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const resetToken = location.state?.resetToken;

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // A reset token is required to access this page.
  if (!resetToken) {
    return <Navigate to="/forgot-password" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    if (newPassword.length < 8 || newPassword.length > 72) {
      setError("Password must contain between 8 and 72 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await authService.resetForgottenPassword({
        resetToken,
        newPassword,
        confirmPassword
      });

      navigate("/login", {
        replace: true,
        state: {
          passwordResetSuccess: true
        }
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Unable to reset password. Please verify your code and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page reset-password-page">
      <div className="auth-background" />

      <header className="auth-header">
        <img
          src="/assets/images/mercedes-logo.svg"
          alt="Mercedes-Benz"
        />
        <span>THE BEST OR NOTHING</span>
      </header>

      <main className="auth-main">
        <section className="auth-intro">
          <span className="eyebrow">ACCOUNT SECURITY</span>

          <h1>
            A fresh start.
            <br />
            A secure future.
          </h1>

          <p>
            Create a new password to regain access to your
            Mercedes-Benz Vehicle Intelligence experience.
          </p>
        </section>

        <section className="auth-card reset-password-card">
          <div className="auth-card-heading">
            <span className="eyebrow">SECURE YOUR ACCOUNT</span>

            <div className="recovery-icon">
              <ShieldCheck size={25} />
            </div>

            <h2>Reset password</h2>

            <p>
              Choose a strong password that you haven't used before.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <label htmlFor="new-password">New password</label>

            <div className="auth-input-wrap">
              <LockKeyhole size={18} />

              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(event) =>
                  setNewPassword(event.target.value)
                }
                minLength={8}
                maxLength={72}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowPassword((value) => !value)
                }
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>

            <label htmlFor="confirm-password">
              Confirm new password
            </label>

            <div className="auth-input-wrap">
              <LockKeyhole size={18} />

              <input
                id="confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                minLength={8}
                maxLength={72}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowConfirmPassword((value) => !value)
                }
                aria-label={
                  showConfirmPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>

            <div className="password-hint">
              <CheckCircle2 size={15} />
              Password must be between 8 and 72 characters.
            </div>

            {error && (
              <div className="auth-error">{error}</div>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? (
                "Updating password..."
              ) : (
                <>
                  Update password <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="auth-bottom">
            <Link to="/login" className="back-to-login">
              <ArrowLeft size={15} />
              Back to sign in
            </Link>
          </div>
        </section>
      </main>

      <footer className="auth-footer">
        <span>
          © {new Date().getFullYear()} Mercedes-Benz Vehicle Intelligence
        </span>
        <span>THE BEST OR NOTHING</span>
      </footer>
    </div>
  );
}
