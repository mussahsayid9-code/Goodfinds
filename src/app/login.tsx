
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import GoogleAuthButton from "@/components/google-auth-button";
import styles from "./login.module.css";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const email = String(formData.get("email") || "");
    const password = String(formData.get("password") || "");

    setSubmitting(true);
    setMessage("");

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setMessage("Invalid email or password. Please try again.");
        return;
      }

      window.location.assign("/account");
    } catch {
      setMessage("Unable to sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.loginPage} aria-label="Log in to Goodfinds">
      <div className={styles.loginCard}>
        <div className={styles.loginFormPanel}>
          <div className={styles.formIntro}>
            <span className={styles.formEyebrow}>WELCOME BACK</span>
            <h2>Log in</h2>
            <p>Enter your details to continue to your account.</p>
          </div>

          <form className={styles.loginForm} onSubmit={handleSubmit}>
            <label className={styles.fieldLabel} htmlFor="account-email">
              Email address
            </label>
            <div className={styles.inputWrap}>
              <i className="bi bi-envelope" aria-hidden="true" />
              <input
                id="account-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value.toLowerCase())}
              />
            </div>

            <div className={styles.passwordLabelRow}>
              <label className={styles.fieldLabel} htmlFor="account-password">
                Password
              </label>
              <button
                className={styles.textButton}
                type="button"
                onClick={() =>
                  setMessage("Password reset is not available yet.")
                }
              >
                Forgot password?
              </button>
            </div>

            <div className={styles.inputWrap}>
              <i className="bi bi-lock" aria-hidden="true" />
              <input
                id="account-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
              />
              <button
                className={styles.passwordToggle}
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                <i
                  className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <label className={styles.rememberRow} htmlFor="remember-me">
              <input id="remember-me" name="remember-me" type="checkbox" />
              <span>Remember me</span>
            </label>

            <button
              className={styles.submitButton}
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Log in"}
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>

            {message && (
              <p className={styles.formMessage} role="status" aria-live="polite">
                {message}
              </p>
            )}
          </form>

          <GoogleAuthButton mode="login" />

          <p className={styles.formFootnote}>
            New to Goodfinds? <Link href="/signup">Sign up</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
