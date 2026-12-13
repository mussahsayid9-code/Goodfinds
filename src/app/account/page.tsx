import { Suspense } from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import AccountDashboard from "@/components/account-dashboard";

async function AccountContent() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <AccountDashboard
      name={session.user.name || "Customer"}
      email={session.user.email || ""}
    />
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="container py-5">Loading your account...</div>}>
      <AccountContent />
    </Suspense>
  );
}
