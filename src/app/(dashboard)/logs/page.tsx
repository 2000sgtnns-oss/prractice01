import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { LogsClient } from "./LogsClient"

export default async function LogsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null

  const [users, clients, workTypes, tags, nonBillableReasons] = await Promise.all([
    prisma.user.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.client.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.workType.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.tag.findMany({ select: { id: true, name: true, color: true }, orderBy: { name: "asc" } }),
    prisma.nonBillableReason.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ])

  return (
    <LogsClient
      currentUser={{ id: session.user.id, role: session.user.role }}
      users={users}
      clients={clients}
      workTypes={workTypes}
      tags={tags}
      nonBillableReasons={nonBillableReasons}
    />
  )
}
