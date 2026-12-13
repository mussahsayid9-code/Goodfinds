import type { Metadata } from "next";
import { Suspense } from "react";
import { auth } from "@/auth";
import { SessionProvider } from "next-auth/react";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { StoreProvider } from "@/components/store-provider";
import "./globals.css";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "swiper/css";
import "aos/dist/aos.css";

export const metadata: Metadata = {
  title: "Goodfinds | Thoughtful Finds for Everyday Living",
  description:
    "Useful, beautiful things picked with care. Explore the Goodfinds collection of everyday essentials.",
};

async function AuthenticatedHeader() {
  const session = await auth();

  return (
    <Header
      isAuthenticated={Boolean(session?.user)}
      userName={session?.user?.name ?? ""}
    />
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <StoreProvider>
            <Suspense fallback={<Header isAuthenticated={false} />}>
              <AuthenticatedHeader />
            </Suspense>
            <main className="page-content">{children}</main>
            <Footer />
          </StoreProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
