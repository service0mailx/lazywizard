import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const {
  handlers: { GET, POST },
  auth,
} = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  trustHost: true,
  pages: {
    signIn: "/login",
    newUser: "/signup",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = (credentials?.email as string) || "";
        const password = (credentials?.password as string) || "";
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.passwordHash) return null;

        if (user.isSuspended) {
          throw new Error("ACCOUNT_SUSPENDED");
        }

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          plan: user.plan,
          isAdmin: user.isAdmin,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.plan = user.plan;
        token.isAdmin = user.isAdmin;
      }
      // Sync from DB on every request so old tokens pick up new fields
      // and admin/suspension changes take effect without forcing logout.
      if (token.sub) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.sub as string },
            select: { plan: true, isAdmin: true, isSuspended: true },
          });
          if (dbUser) {
            token.plan = dbUser.plan;
            token.isAdmin = dbUser.isAdmin;
            if (dbUser.isSuspended) {
              token.isSuspended = true;
            }
          }
        } catch {
          // ignore DB errors during token refresh to avoid breaking sessions
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.plan = token.plan as string;
        session.user.isAdmin = token.isAdmin as boolean;
      }
      return session;
    },
  },
});
