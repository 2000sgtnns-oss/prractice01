import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { projectSchema } from "@/lib/validations/project"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const contractId = searchParams.get("contractId")
  const clientId = searchParams.get("clientId")
  const status = searchParams.get("status")

  const projects = await prisma.project.findMany({
    where: {
      ...(contractId ? { contractId } : {}),
      ...(clientId ? { clientId } : {}),
      ...(status ? { status: status as "ACTIVE" | "ON_HOLD" | "COMPLETED" | "CANCELLED" } : {}),
    },
    include: {
      contract: { select: { id: true, name: true, billingType: true } },
      _count: { select: { workLogs: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(projects)
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()
  if (!hasPermission(session.user.role, "projects:write")) return forbiddenResponse()

  const body = await req.json()
  const parsed = projectSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { startDate, endDate, ...rest } = parsed.data
  const project = await prisma.project.create({
    data: {
      ...rest,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
    },
  })

  return NextResponse.json(project, { status: 201 })
}
