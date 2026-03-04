// DWELLZER — Auth.js Configuration
// Credentials + Google OAuth · JWT sessions · role + tier + kycStatus in token

import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations/auth";
import type { UserRole, UserTier, KycStatus } from "@prisma/client";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;

        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
            passwordHash: true,
            role: true,
            tier: true,
            kycStatus: true,
            isActive: true,
          },
        });

        if (!user || !user.passwordHash || !user.isActive) return null;

        const passwordValid = await compare(password, user.passwordHash);
        if (!passwordValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.avatar,
          role: user.role,
          tier: user.tier,
          kycStatus: user.kycStatus,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      // Initial sign-in — embed role, tier, kycStatus into token
      if (user) {
        token.id = user.id;
        token.role = (user as any).role as UserRole;
        token.tier = (user as any).tier as UserTier;
        token.kycStatus = (user as any).kycStatus as KycStatus;
      }

      // On session update trigger — refresh all three from DB
      if (trigger === "update" && token.id) {
        const freshUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { role: true, tier: true, kycStatus: true },
        });
        if (freshUser) {
          token.role = freshUser.role;
          token.tier = freshUser.tier;
          token.kycStatus = freshUser.kycStatus;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        (session.user as any).role = token.role as UserRole;
        (session.user as any).tier = token.tier as UserTier;
        (session.user as any).kycStatus = token.kycStatus as KycStatus;
      }
      return session;
    },

    async signIn({ account }) {
      // Google OAuth — user record created by PrismaAdapter with schema defaults
      // role: USER, tier: DEALING, kycStatus: NOT_SUBMITTED all applied automatically
      if (account?.provider === "google") {
        return true;
      }
      return true;
    },
  },
});
