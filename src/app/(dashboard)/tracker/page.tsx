import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { TrackerClient } from "./TrackerClient"

export default async function TrackerPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null

  const [clients, workTypes] = await Promise.all([
    prisma.client.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.workType.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ])

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const todayLogs = await prisma.workLog.findMany({
    where: {
      userId: session.user.id,
      startedAt: { gte: todayStart },
    },
    include: {
      project: { select: { name: true } },
      workType: { select: { name: true } },
      client: { select: { name: true } },
      tags: { select: { id: true, name: true, color: true } },
    },
    orderBy: { startedAt: "desc" },
  })

  return (
    <TrackerClient
      clients={clients}
      workTypes={workTypes}
      initialLogs={todayLogs}
      userId={session.user.id}
    />
  )
}
