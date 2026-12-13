
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { djangoApiUrl } from "@/lib/django-api";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google,

    Credentials({
      credentials: {
        email: {
          label: "Email",
          type: "email",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials) {
        if (
          typeof credentials.email !== "string" ||
          credentials.email.length > 254 ||
          typeof credentials.password !== "string" ||
          credentials.password.length === 0 ||
          credentials.password.length > 128
        ) {
          return null;
        }

        try {
          const response = await fetch(
            djangoApiUrl("api/auth/login/"),
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                email: credentials.email,
                password: credentials.password,
              }),
              cache: "no-store",
              signal: AbortSignal.timeout(10_000),
            }
          );

          if (!response.ok) {
            return null;
          }

          const data = await response.json();

          if (
            typeof data.user?.id !== "string" ||
            typeof data.user?.email !== "string" ||
            typeof data.user?.full_name !== "string" ||
            typeof data.token !== "string" ||
            data.token.length > 8192
          ) {
            return null;
          }

          return {
            id: data.user.id,
            name: data.user.full_name,
            email: data.user.email,
            djangoToken: data.token,
          } as {
            id: string;
            name: string;
            email: string;
            djangoToken: string;
          };
        } catch {
          return null;
        }
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const credentialsUser = user as typeof user & {
          djangoToken?: string;
        };

        if (credentialsUser.djangoToken) {
          (token as typeof token & { djangoToken?: string }).djangoToken =
            credentialsUser.djangoToken;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user && token.sub) {
        (session.user as typeof session.user & { id?: string }).id = token.sub;
      }

      return session;
    },
  },

  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },
});
