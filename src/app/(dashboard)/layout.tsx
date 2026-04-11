import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { Sidebar } from "@/components/layout/Sidebar"
import { Header } from "@/components/layout/Header"

const pageTitles: Record<string, string> = {
  "/": "ダッシュボード",
  "/tracker": "タイマー",
  "/logs": "作業ログ",
  "/clients": "クライアント",
  "/contracts": "契約",
  "/projects": "プロジェクト",
  "/members": "メンバー管理",
  "/rates": "単価管理",
  "/settings": "設定",
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession(authOptions)
  if (!session?.user) redirect("/login")
  if (!session.user.isActive) redirect("/login?error=inactive")

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header title="TimeTracker" />
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  )
}
