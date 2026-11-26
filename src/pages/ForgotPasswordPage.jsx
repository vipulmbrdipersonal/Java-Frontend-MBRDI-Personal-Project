
import { useState } from "react";
import "../styles/password-recovery.css";
import "../styles/ForgotPasswordPage.css";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  ShieldCheck,
  KeyRound
} from "lucide-react";
import { authService } from "../api/services";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleRequestOtp(event) {
    event.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await authService.requestForgotPasswordOtp(
        email.trim()
      );

      setMessage(
        response?.message ||
        "If an account exists for this email, a verification code will be sent."
      );

      setStep("otp");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to process your request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the valid 6-digit verification code.");
      return;
    }

    setLoading(true);

    try {
      const response = await authService.verifyForgotPasswordOtp({
        email: email.trim(),
        otp
      });

      const resetToken =
        response?.resetToken ||
        response?.data?.resetToken;

      if (!resetToken) {
        throw new Error(
          "Verification succeeded without a reset token. Please try again."
        );
      }

      navigate("/reset-password", {
        replace: true,
        state: { resetToken }
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Invalid or expired verification code."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const response = await authService.requestForgotPasswordOtp(
        email.trim()
      );

      setOtp("");
      setMessage(
        response?.message ||
        "If an account exists for this email, a new verification code will be sent."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to resend the verification code. Please try again later."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page forgot-password-page">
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
            Your access.
            <br />
            Your control.
          </h1>

          <p>
            Recover access to your Mercedes-Benz Vehicle Intelligence
            account through secure email verification.
          </p>
        </section>

        <section className="auth-card forgot-password-card">
          <div className="auth-card-heading">
            <span className="eyebrow">ACCOUNT RECOVERY</span>

            <div className="recovery-icon">
              {step === "email" ? (
                <Mail size={25} />
              ) : (
                <KeyRound size={25} />
              )}
            </div>

            <h2>
              {step === "email"
                ? "Forgot password?"
                : "Verify your email"}
            </h2>

            <p>
              {step === "email"
                ? "Enter your registered email address. We'll send you a verification code."
                : `Enter the 6-digit verification code sent to ${email}.`}
            </p>
          </div>

          {step === "email" ? (
            <form onSubmit={handleRequestOtp}>
              <label htmlFor="recovery-email">Email address</label>

              <div className="auth-input-wrap">
                <Mail size={18} />

                <input
                  id="recovery-email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>

              {error && (
                <div className="auth-error">{error}</div>
              )}

              {message && (
                <div className="auth-success">{message}</div>
              )}

              <button
                className="auth-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  "Sending verification code..."
                ) : (
                  <>
                    Send verification code <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp}>
              <label htmlFor="recovery-otp">Verification code</label>

              <div className="auth-input-wrap">
                <ShieldCheck size={18} />

                <input
                  id="recovery-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(event) =>
                    setOtp(
                      event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 6)
                    )
                  }
                  maxLength={6}
                  required
                />
              </div>

              {error && (
                <div className="auth-error">{error}</div>
              )}

              {message && (
                <div className="auth-success">{message}</div>
              )}

              <button
                className="auth-submit"
                type="submit"
                disabled={loading || otp.length !== 6}
              >
                {loading ? (
                  "Verifying..."
                ) : (
                  <>
                    Verify code <ArrowRight size={17} />
                  </>
                )}
              </button>

              <button
                type="button"
                className="resend-otp-button"
                onClick={handleResendOtp}
                disabled={loading}
              >
                Resend verification code
              </button>
            </form>
          )}

          <div className="auth-bottom">
            <Link
              to="/login"
              className="back-to-login"
              onClick={() => {
                setError("");
                setMessage("");
              }}
            >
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
