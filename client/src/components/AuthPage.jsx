import { useState } from "react";
import { loginUser, registerUser } from "../services/taskApi.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AuthPage({ onAuthSuccess, initialMessage = "" }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState(initialMessage);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === "register";

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setServerError("");
  };

  const validate = () => {
    const errors = {};
    if (isRegister) {
      if (name.trim().length < 2) {
        errors.name = "Name must be at least 2 characters.";
      } else if (name.trim().length > 60) {
        errors.name = "Name must be 60 characters or fewer.";
      }
    }

    if (!email.trim() || !EMAIL_PATTERN.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }

    if (isRegister && password.length < 6) {
      errors.password = "Password must be at least 6 characters.";
    } else if (!isRegister && !password) {
      errors.password = "Password is required.";
    }

    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = isRegister
        ? await registerUser({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
          })
        : await loginUser({
            email: email.trim().toLowerCase(),
            password,
          });

      onAuthSuccess(result.data.token, result.data.user, result.message);
    } catch (error) {
      setServerError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-hero" aria-hidden="true">
        <div className="auth-hero-brand">
          <div className="brand-logo">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="8 7 3 12 8 17" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="16 7 21 12 16 17" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="14" y1="4" x2="10" y2="20" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <div className="auth-hero-title">DevTrack</div>
            <div className="auth-hero-sub">Developer Task Management</div>
          </div>
        </div>

        <div className="auth-hero-body">
          <h2>Your private engineering workspace.</h2>
          <p>
            Sign in to manage your personal dashboard, track priorities, filter tasks,
            and keep every deadline visible — isolated securely to your account.
          </p>

          <ul className="auth-feature-list">
            <li>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M5 12l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Private per-user dashboard &amp; live statistics
            </li>
            <li>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M5 12l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              JWT authentication &amp; bcrypt-hashed passwords
            </li>
            <li>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M5 12l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Cloud-persisted tasks powered by MongoDB Atlas
            </li>
          </ul>
        </div>

        <div className="auth-hero-footer">Frigga Cloud Labs Assessment</div>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <div className="brand-logo">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="8 7 3 12 8 17" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points="16 7 21 12 16 17" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="14" y1="4" x2="10" y2="20" strokeLinecap="round" />
              </svg>
            </div>
            <span className="auth-mobile-title">DevTrack</span>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              className={`auth-tab ${!isRegister ? "auth-tab-active" : ""}`}
              onClick={() => switchMode("login")}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              className={`auth-tab ${isRegister ? "auth-tab-active" : ""}`}
              onClick={() => switchMode("register")}
            >
              Create Account
            </button>
          </div>

          <div className="auth-header">
            <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
            <p>
              {isRegister
                ? "Start tracking your personal development tasks in seconds."
                : "Sign in to open your private DevTrack dashboard."}
            </p>
          </div>

          {serverError && (
            <div className="form-alert" role="alert">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="task-form">
            {isRegister && (
              <div className="form-field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  className={`input-control ${fieldErrors.name ? "input-error" : ""}`}
                  placeholder="e.g., Sunitha Nenavath"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                  }}
                />
                {fieldErrors.name && (
                  <span className="field-error" role="alert">
                    {fieldErrors.name}
                  </span>
                )}
              </div>
            )}

            <div className="form-field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                className={`input-control ${fieldErrors.email ? "input-error" : ""}`}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                }}
              />
              {fieldErrors.email && (
                <span className="field-error" role="alert">
                  {fieldErrors.email}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">Password</label>
              <div className="password-field">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  className={`input-control password-input ${
                    fieldErrors.password ? "input-error" : ""
                  }`}
                  placeholder={isRegister ? "At least 6 characters" : "Enter your password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="field-error" role="alert">
                  {fieldErrors.password}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? isRegister
                  ? "Creating account..."
                  : "Signing in..."
                : isRegister
                  ? "Create Account & Open Dashboard"
                  : "Sign In to Dashboard"}
            </button>
          </form>

          <p className="auth-switch-text">
            {isRegister ? "Already have an account?" : "New to DevTrack?"}{" "}
            <button
              type="button"
              className="auth-switch-link"
              onClick={() => switchMode(isRegister ? "login" : "register")}
            >
              {isRegister ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}

export default AuthPage;
