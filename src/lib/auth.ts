import { PrismaAdapter } from "@auth/prisma-adapter"
import GoogleProvider from "next-auth/providers/google"
import type { NextAuthOptions } from "next-auth"
import { prisma } from "./prisma"
import type { Role, ViewScope } from "@prisma/client"

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as NextAuthOptions["adapter"],
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  session: {
    strategy: "database",
  },
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { id: true, role: true, viewScope: true, isActive: true },
        })
        session.user.id = user.id
        session.user.role = (dbUser?.role ?? "MEMBER") as Role
        session.user.viewScope = (dbUser?.viewScope ?? "SELF") as ViewScope
        session.user.isActive = dbUser?.isActive ?? true
      }
      return session
    },
    async signIn({ user }) {
      // 非アクティブユーザーはログイン拒否
      if (user.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email },
          select: { isActive: true },
        })
        // DB にユーザーが存在し、かつ非アクティブな場合は拒否
        if (dbUser && !dbUser.isActive) {
          return false
        }
        // SEED_ADMIN_EMAIL と一致する場合は初回ログインで ADMIN 昇格
        if (process.env.SEED_ADMIN_EMAIL && user.email === process.env.SEED_ADMIN_EMAIL) {
          await prisma.user.upsert({
            where: { email: user.email },
            create: {
              email: user.email,
              name: user.name,
              image: user.image,
              role: "ADMIN",
              viewScope: "ALL",
            },
            update: { role: "ADMIN", viewScope: "ALL" },
          })
        }
      }
      return true
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
}
