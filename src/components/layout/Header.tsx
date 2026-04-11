"use client"

import { useEffect } from "react"
import { signOut } from "next-auth/react"
import { Timer, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { secondsToHHMMSS } from "@/lib/utils"
import { useTimerStore } from "@/stores/timer"

interface HeaderProps {
  title: string
}

export function Header({ title }: HeaderProps) {
  const { timerId, elapsedSeconds, taskName } = useTimerStore()

  return (
    <header className="h-14 border-b border-gray-200 bg-white flex items-center justify-between px-6">
      <h1 className="text-lg font-semibold text-gray-900">{title}</h1>

      <div className="flex items-center gap-4">
        {timerId && (
          <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg px-3 py-1.5 text-sm">
            <Timer className="h-4 w-4 animate-pulse" />
            <span className="font-mono font-medium">{secondsToHHMMSS(elapsedSeconds)}</span>
            {taskName && <span className="text-xs text-indigo-500 max-w-32 truncate">{taskName}</span>}
          </div>
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="text-gray-500"
        >
          <LogOut className="h-4 w-4" />
          ログアウト
        </Button>
      </div>
    </header>
  )
}
