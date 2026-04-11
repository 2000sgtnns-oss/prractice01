import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/permissions"
import { MembersClient } from "./MembersClient"

export default async function MembersPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null
  if (!hasPermission(session.user.role, "users:read")) redirect("/")

  const users = await prisma.user.findMany({
    select: {
      id: true, email: true, name: true, image: true,
      role: true, viewScope: true, isActive: true,
      defaultCostRate: true, defaultBillingRate: true, createdAt: true,
    },
    orderBy: { name: "asc" },
  })

  return <MembersClient users={users} currentRole={session.user.role} />
}
