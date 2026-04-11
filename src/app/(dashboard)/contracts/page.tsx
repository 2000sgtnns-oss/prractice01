import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ContractsClient } from "./ContractsClient"

export default async function ContractsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null

  const [contracts, clients] = await Promise.all([
    prisma.contract.findMany({
      include: {
        client: { select: { id: true, name: true } },
        _count: { select: { projects: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.client.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ])

  return <ContractsClient contracts={contracts} clients={clients} role={session.user.role} />
}
