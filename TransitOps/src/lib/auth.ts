import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },

  providers: [
    // Normal login (email/password + role)
    CredentialsProvider({
      id: "credentials",
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        role: { label: "Role", type: "text" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.toLowerCase().trim();
        const password = credentials?.password ?? "";
        const role = credentials?.role as any;

        if (!email || !password || !role) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

        // Admin must NOT login here
        if (user.role === "ADMIN") return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;

        if (user.role !== role) return null;

        return { id: user.id, email: user.email, name: user.name, role: user.role } as any;
      },
    }),

    // Admin OTP verification login
    CredentialsProvider({
      id: "admin-otp",
      name: "Admin OTP",
      credentials: {
        challengeId: { label: "Challenge ID", type: "text" },
        code: { label: "Code", type: "text" },
      },
      async authorize(credentials) {
        const challengeId = credentials?.challengeId;
        const code = credentials?.code;

        if (!challengeId || !code) return null;

        const challenge = await prisma.adminOtpChallenge.findUnique({
          where: { id: challengeId },
          include: { user: true },
        });
        if (!challenge) return null;

        if (challenge.verifiedAt) return null;
        if (challenge.attemptCount >= 5) return null;
        if (challenge.expiresAt.getTime() < Date.now()) return null;

        const ok = await bcrypt.compare(code, challenge.codeHash);
        if (!ok) {
          await prisma.adminOtpChallenge.update({
            where: { id: challengeId },
            data: { attemptCount: { increment: 1 } },
          });
          return null;
        }

        await prisma.adminOtpChallenge.update({
          where: { id: challengeId },
          data: { verifiedAt: new Date() },
        });

        const user = challenge.user;
        if (user.role !== "ADMIN") return null;

        return { id: user.id, email: user.email, name: user.name, role: user.role } as any;
      },
    }),

    // Google login (allowed only if email exists in DB and user is not ADMIN)
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      allowDangerousEmailAccountLinking: false,
    }),
  ],

  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        const email = user.email?.toLowerCase().trim();
        if (!email) return false;

        const dbUser = await prisma.user.findUnique({ where: { email } });
        if (!dbUser) return false;
        if (dbUser.role === "ADMIN") return false;

        // attach db identity + role into token on first sign-in
        (user as any).id = dbUser.id;
        (user as any).role = dbUser.role;
      }
      return true;
    },

    async jwt({ token, user }) {
      if (user) {
        token.sub = (user as any).id ?? token.sub;
        (token as any).role = (user as any).role;
      }
      return token;
    },

    async session({ session, token }) {
      (session as any).role = (token as any).role;
      (session.user as any).id = token.sub;
      return session;
    },
  },
};