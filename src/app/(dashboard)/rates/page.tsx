import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/permissions"
import { RatesClient } from "./RatesClient"

export default async function RatesPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null
  if (!hasPermission(session.user.role, "rates:read-all")) redirect("/")

  const [memberRates, users, clients, projects] = await Promise.all([
    prisma.memberRate.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        client: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({ where: { isActive: true }, select: { id: true, name: true, email: true, defaultCostRate: true, defaultBillingRate: true }, orderBy: { name: "asc" } }),
    prisma.client.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.project.findMany({ where: { status: "ACTIVE" }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ])

  return <RatesClient memberRates={memberRates} users={users} clients={clients} projects={projects} />
}
