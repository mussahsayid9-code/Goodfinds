"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import styles from "@/app/login.module.css";

type GoogleAuthButtonProps = {
  mode: "login" | "signup";
};

export default function GoogleAuthButton({ mode }: GoogleAuthButtonProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const label = mode === "signup" ? "Sign up with Google" : "Continue with Google";

  const handleClick = async () => {
    setPending(true);
    setError("");

    try {
      await signIn("google", {
        redirectTo: mode === "login" ? "/account" : "/",
      });
    } catch {
      setPending(false);
      setError("Google sign-in could not start. Please try again.");
    }
  };

  return (
    <div className={styles.socialLogin}>
      <div className={styles.socialDivider} aria-hidden="true">
        <span>or</span>
      </div>
      <button
        className={styles.googleButton}
        type="button"
        onClick={handleClick}
        disabled={pending}
        aria-busy={pending}
      >
        <span className={styles.googleLogo} aria-hidden="true" />
        {pending ? "Connecting to Google…" : label}
      </button>
      {error && (
        <p className={styles.formMessage} role="status" aria-live="polite">
          {error}
        </p>
      )}
    </div>
  );
}
