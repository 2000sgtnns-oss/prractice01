import { getServerSession } from "next-auth"
import { notFound } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hasPermission } from "@/lib/permissions"
import { LogDetailClient } from "./LogDetailClient"
import { toDatetimeLocal } from "@/lib/utils"

export default async function LogDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null

  const { id } = await params

  const log = await prisma.workLog.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true } },
      client: { select: { id: true, name: true } },
      contract: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
      workType: { select: { id: true, name: true } },
      nonBillableReason: { select: { id: true, name: true } },
      tags: { select: { id: true, name: true, color: true } },
      lockedByUser: { select: { id: true, name: true } },
    },
  })

  if (!log) notFound()

  // 他人のログは管理者/マネージャーのみ閲覧可
  if (log.userId !== session.user.id && !hasPermission(session.user.role, "work-logs:read-all")) {
    notFound()
  }

  const [users, clients, workTypes, tags, nonBillableReasons] = await Promise.all([
    prisma.user.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.client.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.workType.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.tag.findMany({ select: { id: true, name: true, color: true }, orderBy: { name: "asc" } }),
    prisma.nonBillableReason.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ])

  const defaultValues = {
    userId: log.userId,
    clientId: log.clientId ?? undefined,
    contractId: log.contractId ?? undefined,
    projectId: log.projectId ?? undefined,
    workTypeId: log.workTypeId ?? undefined,
    taskName: log.taskName,
    memo: log.memo ?? undefined,
    startedAt: toDatetimeLocal(log.startedAt),
    endedAt: toDatetimeLocal(log.endedAt),
    priority: log.priority,
    status: log.status === "LOCKED" ? "DONE" : log.status,
    isBillable: log.isBillable,
    nonBillableReasonId: log.nonBillableReasonId ?? undefined,
    costRate: Number(log.costRate),
    billingRate: Number(log.billingRate),
    transportationCost: Number(log.transportationCost),
    outsourcingCost: Number(log.outsourcingCost),
    tagIds: log.tags.map((t) => t.id),
  }

  return (
    <LogDetailClient
      logId={id}
      isLocked={log.isLocked}
      lockedByUser={log.lockedByUser}
      lockedAt={log.lockedAt?.toISOString()}
      defaultValues={defaultValues}
      currentUser={{ id: session.user.id, role: session.user.role }}
      users={users}
      clients={clients}
      workTypes={workTypes}
      tags={tags}
      nonBillableReasons={nonBillableReasons}
    />
  )
}
