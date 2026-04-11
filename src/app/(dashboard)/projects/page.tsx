import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ProjectsClient } from "./ProjectsClient"

export default async function ProjectsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null

  const [projects, clients] = await Promise.all([
    prisma.project.findMany({
      include: {
        contract: { select: { id: true, name: true } },
        _count: { select: { workLogs: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.client.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ])

  // 作業ログの実績集計
  const actuals = await prisma.workLog.groupBy({
    by: ["projectId"],
    _sum: { durationMinutes: true },
    where: { projectId: { not: null } },
  })
  const actualMap = Object.fromEntries(actuals.map((a) => [a.projectId, (a._sum.durationMinutes ?? 0) / 60]))

  return <ProjectsClient projects={projects} clients={clients} actualMap={actualMap} role={session.user.role} />
}
