
"use client";

import { signOut } from "next-auth/react";

export default function LogoutButton() {
  return (
    <button
      type="button"
      className="btn btn-dark"
      onClick={() => signOut({ callbackUrl: "/login" })}
    >
      <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
      Log out
    </button>
  );
}
