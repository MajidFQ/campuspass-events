import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { apiFetch } from "./api";
import { authLogger } from "./logger";
import { correlationHeader } from "./correlation";
import type { LoginResponse } from "./types";

export const authOptions: NextAuthOptions = {
  pages: { signIn: "/login" },
  logger: authLogger,
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  providers: [
    CredentialsProvider({
      name: "Campus account",
      credentials: { username: { type: "text" }, password: { type: "password" } },
      async authorize(credentials, request) {
        if (!credentials?.username || !credentials.password) return null;
        const response = await apiFetch("/v1/auth/login", {
          method: "POST",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            [correlationHeader]: request.headers?.[correlationHeader] || crypto.randomUUID(),
          },
          body: JSON.stringify({ username: credentials.username, password: credentials.password }),
        });
        if (response.status === 401) return null;
        if (!response.ok) throw new Error("Login unavailable");
        const { accessToken, user }: LoginResponse = await response.json();
        if (!accessToken || !user?.id || !["student", "staff"].includes(user.role)) return null;
        return { ...user, id: String(user.id), accessToken };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.accessToken = user.accessToken;
      }
      return token;
    },
    session({ session, token }) {
      // The API token stays inside the encrypted, HTTP-only NextAuth cookie.
      session.user.id = token.sub!;
      session.user.role = token.role;
      return session;
    },
  },
};
