import type { Role, ViewScope } from "@prisma/client"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      role: Role
      viewScope: ViewScope
      isActive: boolean
    }
  }

  interface User {
    role: Role
    viewScope: ViewScope
    isActive: boolean
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: Role
    viewScope: ViewScope
    isActive: boolean
  }
}
