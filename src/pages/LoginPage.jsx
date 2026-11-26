
import { useState } from "react";
import "../styles/login.css";
import "../styles/password-recovery.css";
import "../styles/login.css";

import {
  Link,
  Navigate,
  useLocation,
  useNavigate
} from "react-router-dom";

import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "../styles/password-recovery.css";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const passwordResetSuccess =
    location.state?.passwordResetSuccess;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      await login({ email, password });
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Unable to sign in. Please check your credentials and service."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page login-page">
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
          <span className="eyebrow">
            CONNECTED VEHICLE EXPERIENCE
          </span>

          <h1>
            Welcome to<br />
            your world of Mercedes-Benz.
          </h1>

          <p>
            Intelligent vehicle monitoring. Connected ownership.
            A seamless digital experience.
          </p>
        </section>

        <section className="auth-card">
          <div className="auth-card-heading">
            <span className="eyebrow">OWNER ACCESS</span>
            <h2>Sign in</h2>
            <p>
              Access your vehicle intelligence dashboard.
            </p>
          </div>

          {passwordResetSuccess && (
            <div className="auth-success">
              Your password has been changed successfully.
              Please sign in with your new password.
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <label htmlFor="email">
              Email address
            </label>

            <div className="auth-input-wrap">
              <Mail size={18} />

              <input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="name@example.com"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                required
              />
            </div>

            <label htmlFor="password">
              Password
            </label>

            <div className="auth-input-wrap">
              <LockKeyhole size={18} />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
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

            <div className="forgot-password-row">
              <Link
                to="/forgot-password"
                className="forgot-password-link"
              >
                Forgot password?
              </Link>
            </div>

            <div className="auth-options">
              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) =>
                    setRemember(event.target.checked)
                  }
                />
                Remember me
              </label>

              <span className="secure-label">
                <ShieldCheck size={15} />
                Secure access
              </span>
            </div>

            {error && (
              <div className="auth-error">
                {error}
              </div>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="auth-bottom">
            Don't have an account?{" "}
            <Link to="/signup">Create account</Link>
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
