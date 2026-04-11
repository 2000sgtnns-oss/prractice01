import { prisma } from "./prisma"

interface RateResult {
  costRate: number
  billingRate: number
}

/**
 * ユーザーの適用単価を解決する（優先順位: プロジェクト固有 > クライアント固有 > デフォルト）
 */
export async function resolveRate(
  userId: string,
  projectId?: string | null,
  clientId?: string | null
): Promise<RateResult> {
  // 1. プロジェクト固有単価を検索
  if (projectId) {
    const projectRate = await prisma.memberRate.findFirst({
      where: {
        userId,
        projectId,
        validTo: null,
      },
      orderBy: { validFrom: "desc" },
    })
    if (projectRate) {
      return {
        costRate: Number(projectRate.costRate),
        billingRate: Number(projectRate.billingRate),
      }
    }
  }

  // 2. クライアント固有単価を検索
  if (clientId) {
    const clientRate = await prisma.memberRate.findFirst({
      where: {
        userId,
        clientId,
        projectId: null,
        validTo: null,
      },
      orderBy: { validFrom: "desc" },
    })
    if (clientRate) {
      return {
        costRate: Number(clientRate.costRate),
        billingRate: Number(clientRate.billingRate),
      }
    }
  }

  // 3. デフォルト単価（User テーブルから）
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { defaultCostRate: true, defaultBillingRate: true },
  })

  return {
    costRate: Number(user?.defaultCostRate ?? 0),
    billingRate: Number(user?.defaultBillingRate ?? 0),
  }
}
