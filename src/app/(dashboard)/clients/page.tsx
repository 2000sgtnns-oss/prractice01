import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ClientsClient } from "./ClientsClient"

export default async function ClientsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null

  const clients = await prisma.client.findMany({
    include: { _count: { select: { contracts: true } } },
    orderBy: { name: "asc" },
  })

  return <ClientsClient clients={clients} role={session.user.role} />
}
