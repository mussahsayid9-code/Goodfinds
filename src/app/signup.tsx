
"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import GoogleAuthButton from "@/components/google-auth-button";
import { capitalizeNameInitials } from "@/lib/name-format";
import styles from "./login.module.css";

export default function SignupPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    if (formData.get("password") !== formData.get("confirm-password")) {
      setMessage("Your passwords do not match.");
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: formData.get("full-name"),
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          data.email?.[0] ||
          data.password?.[0] ||
          data.full_name?.[0] ||
          data.detail ||
          data.message ||
          data.non_field_errors?.[0] ||
          "Registration failed. Please try again.";

        setMessage(errorMessage);
        return;
      }

      window.location.assign("/login");
    } catch {
      setMessage("Unable to connect to the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={styles.loginPage} aria-label="Sign up for Goodfinds">
      <div className={styles.loginCard}>
        <div className={styles.loginFormPanel}>
          <div className={styles.formIntro}>
            <span className={styles.formEyebrow}>JOIN GOODFINDS</span>
            <h2>Create account</h2>
            <p>Sign up to make your next visit a little easier.</p>
          </div>

          <form className={styles.loginForm} onSubmit={handleSubmit}>
            <label className={styles.fieldLabel} htmlFor="signup-name">
              Full name
            </label>
            <div className={styles.inputWrap}>
              <i className="bi bi-person" aria-hidden="true" />
              <input
                id="signup-name"
                name="full-name"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                required
                value={fullName}
                onChange={(event) =>
                  setFullName(capitalizeNameInitials(event.target.value))
                }
              />
            </div>

            <label className={styles.fieldLabel} htmlFor="signup-email">
              Email address
            </label>
            <div className={styles.inputWrap}>
              <i className="bi bi-envelope" aria-hidden="true" />
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value.toLowerCase())}
              />
            </div>

            <label className={styles.fieldLabel} htmlFor="signup-password">
              Password
            </label>
            <div className={styles.inputWrap}>
              <i className="bi bi-lock" aria-hidden="true" />
              <input
                id="signup-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                minLength={8}
                required
              />
              <button
                className={styles.passwordToggle}
                type="button"
                aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                <i
                  className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <label className={styles.fieldLabel} htmlFor="confirm-password">
              Confirm password
            </label>
            <div className={styles.inputWrap}>
              <i className="bi bi-lock" aria-hidden="true" />
              <input
                id="confirm-password"
                name="confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Enter your password again"
                minLength={8}
                required
              />
            </div>

            <button
              className={styles.submitButton}
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Creating account..." : "Create account"}
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>

            {message && (
              <p className={styles.formMessage} role="status" aria-live="polite">
                {message}
              </p>
            )}
          </form>

          <GoogleAuthButton mode="signup" />

          <p className={styles.formFootnote}>
            Already have an account? <Link href="/login">Log in</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
