import { PrismaClient, Role, ViewScope, BillingType, ProjectStatus } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Seeding database...")

  // ─── TeamSettings ────────────────────────────────────────────────────────
  await prisma.teamSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      companyName: "株式会社サンプル",
      email: "info@example.com",
      address: "東京都渋谷区...",
      invoicePrefix: "INV",
      taxRate: 0.1,
      paymentTermsDays: 30,
    },
    update: {},
  })

  // ─── Admin User（SEED_ADMIN_EMAIL と一致するユーザーが最初にログインした時に紐づく） ──
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@example.com"
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      name: "管理者",
      role: Role.ADMIN,
      viewScope: ViewScope.ALL,
      defaultCostRate: 5000,
      defaultBillingRate: 10000,
    },
    update: {},
  })

  // サンプルメンバー
  const manager = await prisma.user.upsert({
    where: { email: "manager@example.com" },
    create: {
      email: "manager@example.com",
      name: "マネージャー 太郎",
      role: Role.MANAGER,
      viewScope: ViewScope.ALL,
      defaultCostRate: 4000,
      defaultBillingRate: 8000,
    },
    update: {},
  })

  const member = await prisma.user.upsert({
    where: { email: "member@example.com" },
    create: {
      email: "member@example.com",
      name: "メンバー 花子",
      role: Role.MEMBER,
      viewScope: ViewScope.SELF,
      defaultCostRate: 3000,
      defaultBillingRate: 6000,
    },
    update: {},
  })

  // ─── WorkTypes ────────────────────────────────────────────────────────────
  const workTypeNames = [
    "開発",
    "設計",
    "コードレビュー",
    "テスト",
    "ドキュメント",
    "会議",
    "調査・検討",
    "運用・保守",
    "その他",
  ]
  for (const name of workTypeNames) {
    await prisma.workType.upsert({
      where: { name },
      create: { name },
      update: {},
    })
  }

  // ─── Tags ─────────────────────────────────────────────────────────────────
  const tags = [
    { name: "緊急", color: "#ef4444" },
    { name: "バグ修正", color: "#f97316" },
    { name: "新機能", color: "#22c55e" },
    { name: "改善", color: "#3b82f6" },
    { name: "技術負債", color: "#8b5cf6" },
  ]
  for (const tag of tags) {
    await prisma.tag.upsert({
      where: { name: tag.name },
      create: tag,
      update: {},
    })
  }

  // ─── NonBillableReasons ───────────────────────────────────────────────────
  const reasons = [
    "社内業務",
    "学習・自己研鑽",
    "障害対応（無償）",
    "営業活動",
    "採用関連",
    "その他（請求不可）",
  ]
  for (const name of reasons) {
    await prisma.nonBillableReason.upsert({
      where: { name },
      create: { name },
      update: {},
    })
  }

  // ─── Clients ──────────────────────────────────────────────────────────────
  const clientA = await prisma.client.upsert({
    where: { code: "CLT-001" },
    create: {
      name: "株式会社アルファ",
      code: "CLT-001",
      contactName: "田中 一郎",
      contactEmail: "tanaka@alpha.example.com",
      address: "東京都千代田区...",
    },
    update: {},
  })

  const clientB = await prisma.client.upsert({
    where: { code: "CLT-002" },
    create: {
      name: "ベータ合同会社",
      code: "CLT-002",
      contactName: "鈴木 次郎",
      contactEmail: "suzuki@beta.example.com",
      address: "大阪府大阪市...",
    },
    update: {},
  })

  // ─── Contracts ────────────────────────────────────────────────────────────
  const contractA1 = await prisma.contract.upsert({
    where: { id: "contract-a1" },
    create: {
      id: "contract-a1",
      clientId: clientA.id,
      name: "Webシステム開発契約",
      billingType: BillingType.HOURLY,
      hourlyRate: 10000,
      estimatedHours: 200,
      billingDay: 31,
      paymentTermsDays: 30,
      taxRate: 0.1,
      startDate: new Date("2026-01-01"),
    },
    update: {},
  })

  const contractA2 = await prisma.contract.upsert({
    where: { id: "contract-a2" },
    create: {
      id: "contract-a2",
      clientId: clientA.id,
      name: "保守サポート契約",
      billingType: BillingType.MONTHLY_FIXED,
      monthlyFixedAmount: 150000,
      appropriateMonthlyHours: 15,
      billingDay: 31,
      paymentTermsDays: 30,
      taxRate: 0.1,
    },
    update: {},
  })

  const contractB1 = await prisma.contract.upsert({
    where: { id: "contract-b1" },
    create: {
      id: "contract-b1",
      clientId: clientB.id,
      name: "モバイルアプリ開発",
      billingType: BillingType.FIXED_PLUS_EXTRA,
      monthlyFixedAmount: 500000,
      baseHours: 60,
      extraHourlyRate: 12000,
      estimatedHours: 300,
      billingDay: 20,
      paymentTermsDays: 45,
      taxRate: 0.1,
      startDate: new Date("2026-02-01"),
    },
    update: {},
  })

  // ─── Projects ─────────────────────────────────────────────────────────────
  const projectA1 = await prisma.project.upsert({
    where: { id: "project-a1" },
    create: {
      id: "project-a1",
      contractId: contractA1.id,
      clientId: clientA.id,
      name: "フロントエンド開発",
      code: "PRJ-A1-01",
      estimatedHours: 120,
      status: ProjectStatus.ACTIVE,
      startDate: new Date("2026-01-15"),
    },
    update: {},
  })

  const projectA2 = await prisma.project.upsert({
    where: { id: "project-a2" },
    create: {
      id: "project-a2",
      contractId: contractA1.id,
      clientId: clientA.id,
      name: "バックエンド開発",
      code: "PRJ-A1-02",
      estimatedHours: 80,
      status: ProjectStatus.ACTIVE,
      startDate: new Date("2026-01-15"),
    },
    update: {},
  })

  const projectA3 = await prisma.project.upsert({
    where: { id: "project-a3" },
    create: {
      id: "project-a3",
      contractId: contractA2.id,
      clientId: clientA.id,
      name: "月次保守対応",
      code: "PRJ-A2-01",
      estimatedHours: 15,
      status: ProjectStatus.ACTIVE,
    },
    update: {},
  })

  const projectB1 = await prisma.project.upsert({
    where: { id: "project-b1" },
    create: {
      id: "project-b1",
      contractId: contractB1.id,
      clientId: clientB.id,
      name: "iOSアプリ開発",
      code: "PRJ-B1-01",
      estimatedHours: 150,
      status: ProjectStatus.ACTIVE,
      startDate: new Date("2026-02-01"),
    },
    update: {},
  })

  // ─── MemberRates ──────────────────────────────────────────────────────────
  // プロジェクト固有単価
  await prisma.memberRate.upsert({
    where: { id: "rate-admin-a1" },
    create: {
      id: "rate-admin-a1",
      userId: admin.id,
      projectId: projectA1.id,
      costRate: 6000,
      billingRate: 12000,
    },
    update: {},
  })

  await prisma.memberRate.upsert({
    where: { id: "rate-member-b1" },
    create: {
      id: "rate-member-b1",
      userId: member.id,
      projectId: projectB1.id,
      costRate: 3500,
      billingRate: 8000,
    },
    update: {},
  })

  // ─── Sample WorkLogs ──────────────────────────────────────────────────────
  const devType = await prisma.workType.findUnique({ where: { name: "開発" } })
  const meetingType = await prisma.workType.findUnique({ where: { name: "会議" } })

  if (devType && meetingType) {
    const logsData = [
      {
        id: "log-1",
        userId: admin.id,
        clientId: clientA.id,
        contractId: contractA1.id,
        projectId: projectA1.id,
        workTypeId: devType.id,
        taskName: "ログイン画面実装",
        startedAt: new Date("2026-04-07T09:00:00"),
        endedAt: new Date("2026-04-07T12:30:00"),
        durationMinutes: 210,
        costRate: 6000,
        billingRate: 12000,
        isBillable: true,
      },
      {
        id: "log-2",
        userId: member.id,
        clientId: clientA.id,
        contractId: contractA1.id,
        projectId: projectA2.id,
        workTypeId: devType.id,
        taskName: "APIエンドポイント実装",
        startedAt: new Date("2026-04-07T13:00:00"),
        endedAt: new Date("2026-04-07T17:00:00"),
        durationMinutes: 240,
        costRate: 3000,
        billingRate: 6000,
        isBillable: true,
      },
      {
        id: "log-3",
        userId: manager.id,
        clientId: clientA.id,
        contractId: contractA1.id,
        projectId: projectA1.id,
        workTypeId: meetingType.id,
        taskName: "週次定例ミーティング",
        startedAt: new Date("2026-04-08T10:00:00"),
        endedAt: new Date("2026-04-08T11:00:00"),
        durationMinutes: 60,
        costRate: 4000,
        billingRate: 0,
        isBillable: false,
      },
    ]

    for (const log of logsData) {
      await prisma.workLog.upsert({
        where: { id: log.id },
        create: log,
        update: {},
      })
    }
  }

  console.log("✅ Seed complete!")
  console.log(`   Admin user: ${adminEmail}`)
  console.log("   Users: 3 (admin, manager, member)")
  console.log("   Clients: 2, Contracts: 3, Projects: 4")
  console.log("   Sample WorkLogs: 3")
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
