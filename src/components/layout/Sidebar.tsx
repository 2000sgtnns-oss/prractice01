"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import {
  LayoutDashboard, Timer, ClipboardList, Building2,
  FileText, FolderOpen, Users, DollarSign, Settings, ChevronRight
} from "lucide-react"
import { cn } from "@/lib/utils"
import { hasPermission } from "@/lib/permissions"
import type { Role } from "@prisma/client"

const navItems = [
  { href: "/", label: "ダッシュボード", icon: LayoutDashboard, permission: null },
  { href: "/tracker", label: "タイマー", icon: Timer, permission: null },
  { href: "/logs", label: "作業ログ", icon: ClipboardList, permission: null },
  { href: "/clients", label: "クライアント", icon: Building2, permission: "clients:read" as const },
  { href: "/contracts", label: "契約", icon: FileText, permission: "contracts:read" as const },
  { href: "/projects", label: "プロジェクト", icon: FolderOpen, permission: "projects:read" as const },
  { href: "/members", label: "メンバー管理", icon: Users, permission: "users:read" as const },
  { href: "/rates", label: "単価管理", icon: DollarSign, permission: "rates:read-all" as const },
  { href: "/settings", label: "設定", icon: Settings, permission: "settings:read" as const },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const role = session?.user?.role as Role | undefined

  return (
    <aside className="w-60 min-h-screen bg-gray-900 text-gray-100 flex flex-col">
      <div className="flex items-center gap-2 px-6 py-5 border-b border-gray-700">
        <Timer className="h-6 w-6 text-indigo-400" />
        <span className="text-lg font-bold">TimeTracker</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon, permission }) => {
          if (permission && role && !hasPermission(role, permission)) return null

          const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href)

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-indigo-600 text-white"
                  : "text-gray-400 hover:bg-gray-800 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{label}</span>
              {isActive && <ChevronRight className="h-3 w-3" />}
            </Link>
          )
        })}
      </nav>

      <div className="px-3 py-4 border-t border-gray-700">
        <div className="flex items-center gap-3 px-3 py-2">
          {session?.user?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={session.user.image} alt="" className="h-8 w-8 rounded-full" />
          ) : (
            <div className="h-8 w-8 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold">
              {session?.user?.name?.[0] ?? "?"}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{session?.user?.name}</p>
            <p className="text-xs text-gray-400 truncate">{session?.user?.role}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
