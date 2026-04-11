import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { LoginButton } from "./LoginButton"

export default async function LoginPage() {
  const session = await getServerSession(authOptions)
  if (session?.user) redirect("/")

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600 text-white mb-4">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">TimeTracker</h1>
          <p className="mt-1 text-sm text-gray-500">タイムトラッキング / 工数分析 / 請求管理</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-6 text-center">ログイン</h2>
          <LoginButton />
          <p className="mt-4 text-xs text-center text-gray-400">
            社内メンバーのみアクセスできます
          </p>
        </div>
      </div>
    </div>
  )
}
