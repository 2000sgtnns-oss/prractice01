import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { userUpdateSchema } from "@/lib/validations/user"
import { hasPermission, unauthorizedResponse, forbiddenResponse } from "@/lib/permissions"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { id } = await params
  // 自分か管理者/マネージャーのみ
  if (id !== session.user.id && !hasPermission(session.user.role, "users:read")) {
    return forbiddenResponse()
  }

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true, email: true, name: true, image: true,
      role: true, viewScope: true, isActive: true,
      defaultCostRate: true, defaultBillingRate: true, createdAt: true,
    },
  })

  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(user)
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return unauthorizedResponse()

  const { id } = await params

  // role/isActive 変更は管理者のみ
  if (!hasPermission(session.user.role, "users:write")) {
    // 自分のプロフィール（name のみ）更新は許可
    if (id === session.user.id) {
      const body = await req.json()
      const user = await prisma.user.update({
        where: { id },
        data: { name: body.name },
        select: { id: true, name: true, email: true, image: true, role: true },
      })
      return NextResponse.json(user)
    }
    return forbiddenResponse()
  }

  const body = await req.json()
  const parsed = userUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const user = await prisma.user.update({
    where: { id },
    data: parsed.data,
    select: {
      id: true, email: true, name: true, image: true,
      role: true, viewScope: true, isActive: true,
      defaultCostRate: true, defaultBillingRate: true,
    },
  })

  return NextResponse.json(user)
}
