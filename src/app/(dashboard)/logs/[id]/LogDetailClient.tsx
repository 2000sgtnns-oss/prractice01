"use client"

import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LogForm } from "@/components/logs/LogForm"
import type { WorkLogInput } from "@/lib/validations/work-log"
import type { Role } from "@prisma/client"

interface Option { id: string; name: string }
interface TagOption { id: string; name: string; color: string }

interface LogDetailClientProps {
  logId: string
  isLocked: boolean
  lockedByUser?: { id: string; name: string | null } | null
  lockedAt?: string
  defaultValues: Partial<WorkLogInput>
  currentUser: { id: string; role: Role }
  users: Option[]
  clients: Option[]
  workTypes: Option[]
  tags: TagOption[]
  nonBillableReasons: Option[]
}

export function LogDetailClient({
  logId,
  isLocked,
  lockedByUser,
  lockedAt,
  defaultValues,
  currentUser,
  users,
  clients,
  workTypes,
  tags,
  nonBillableReasons,
}: LogDetailClientProps) {
  const router = useRouter()

  const handleSubmit = async (data: WorkLogInput) => {
    const res = await fetch(`/api/work-logs/${logId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const err = await res.json()
      throw new Error(err.error?.message ?? "更新に失敗しました")
    }
    router.push("/logs")
    router.refresh()
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/logs">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h2 className="text-xl font-bold text-gray-900">作業ログ詳細・編集</h2>
          {isLocked && (
            <div className="flex items-center gap-1.5 mt-1 text-amber-600 text-sm">
              <Lock className="h-3.5 w-3.5" />
              <span>
                ロック済み（{lockedByUser?.name ?? "不明"} が
                {lockedAt ? ` ${new Date(lockedAt).toLocaleDateString("ja-JP")} に` : ""}ロック）
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        {isLocked ? (
          <div className="py-8 text-center text-gray-500">
            <Lock className="h-8 w-8 text-gray-300 mx-auto mb-2" />
            <p>このログはロックされています。管理者にアンロックを依頼してください。</p>
          </div>
        ) : (
          <LogForm
            defaultValues={defaultValues}
            currentUserId={currentUser.id}
            users={users}
            clients={clients}
            workTypes={workTypes}
            tags={tags}
            nonBillableReasons={nonBillableReasons}
            onSubmit={handleSubmit}
            onCancel={() => router.push("/logs")}
            submitLabel="更新"
          />
        )}
      </div>
    </div>
  )
}
