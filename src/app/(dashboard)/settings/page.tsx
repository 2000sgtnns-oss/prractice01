import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { SettingsClient } from "./SettingsClient"

export default async function SettingsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return null

  const [settings, workTypes, tags, nonBillableReasons] = await Promise.all([
    prisma.teamSettings.findFirst() ?? prisma.teamSettings.create({ data: { id: "default", companyName: "My Company" } }),
    prisma.workType.findMany({ orderBy: { name: "asc" } }),
    prisma.tag.findMany({ orderBy: { name: "asc" } }),
    prisma.nonBillableReason.findMany({ orderBy: { name: "asc" } }),
  ])

  return (
    <SettingsClient
      settings={await settings}
      workTypes={workTypes}
      tags={tags}
      nonBillableReasons={nonBillableReasons}
      role={session.user.role}
    />
  )
}
