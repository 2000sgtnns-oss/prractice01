"use client"

import { useState } from "react"
import { Pencil, UserCheck, UserX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { hasPermission } from "@/lib/permissions"
import { formatCurrency } from "@/lib/utils"
import type { Role } from "@prisma/client"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { userUpdateSchema, type UserUpdateInput } from "@/lib/validations/user"

interface UserRow {
  id: string
  email: string
  name: string | null
  image: string | null
  role: string
  viewScope: string
  isActive: boolean
  defaultCostRate: number | null
  defaultBillingRate: number | null
  createdAt: Date
}

const roleLabel: Record<string, { label: string; variant: "destructive" | "default" | "secondary" }> = {
  ADMIN: { label: "管理者", variant: "destructive" },
  MANAGER: { label: "マネージャー", variant: "default" },
  MEMBER: { label: "メンバー", variant: "secondary" },
}

const scopeLabel: Record<string, string> = {
  SELF: "自分のみ",
  PROJECT: "プロジェクト",
  ALL: "全体",
}

export function MembersClient({ users: initial, currentRole }: { users: UserRow[]; currentRole: Role }) {
  const [users, setUsers] = useState(initial)
  const [editTarget, setEditTarget] = useState<UserRow | null>(null)
  const canWrite = hasPermission(currentRole, "users:write")

  const refresh = async () => {
    const res = await fetch("/api/users")
    setUsers(await res.json())
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">メンバー管理</h2>
        <p className="text-sm text-gray-500">{users.length}名</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3 text-left">メンバー</th>
              <th className="px-4 py-3 text-left">メールアドレス</th>
              <th className="px-4 py-3 text-center">ロール</th>
              <th className="px-4 py-3 text-center">閲覧範囲</th>
              {canWrite && <th className="px-4 py-3 text-right">原価単価</th>}
              {canWrite && <th className="px-4 py-3 text-right">請求単価</th>}
              <th className="px-4 py-3 text-center">状態</th>
              {canWrite && <th className="px-4 py-3 text-center">操作</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => {
              const r = roleLabel[u.role] ?? roleLabel.MEMBER
              return (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {u.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={u.image} alt="" className="h-8 w-8 rounded-full" />
                      ) : (
                        <div className="h-8 w-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-bold">
                          {u.name?.[0] ?? "?"}
                        </div>
                      )}
                      <span className="font-medium text-gray-900">{u.name ?? "(未設定)"}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{u.email}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={r.variant}>{r.label}</Badge>
                  </td>
                  <td className="px-4 py-3 text-center text-xs text-gray-600">
                    {scopeLabel[u.viewScope] ?? u.viewScope}
                  </td>
                  {canWrite && (
                    <td className="px-4 py-3 text-right text-xs font-mono text-gray-700">
                      {u.defaultCostRate ? `${formatCurrency(Number(u.defaultCostRate))}/h` : "-"}
                    </td>
                  )}
                  {canWrite && (
                    <td className="px-4 py-3 text-right text-xs font-mono text-gray-700">
                      {u.defaultBillingRate ? `${formatCurrency(Number(u.defaultBillingRate))}/h` : "-"}
                    </td>
                  )}
                  <td className="px-4 py-3 text-center">
                    <Badge variant={u.isActive ? "success" : "secondary"}>
                      {u.isActive ? "有効" : "無効"}
                    </Badge>
                  </td>
                  {canWrite && (
                    <td className="px-4 py-3 text-center">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditTarget(u)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={!!editTarget} onClose={() => setEditTarget(null)} title="メンバー設定">
        {editTarget && (
          <UserForm
            defaultValues={{
              name: editTarget.name ?? "",
              role: editTarget.role as Role,
              viewScope: editTarget.viewScope as "SELF" | "PROJECT" | "ALL",
              isActive: editTarget.isActive,
              defaultCostRate: editTarget.defaultCostRate ? Number(editTarget.defaultCostRate) : null,
              defaultBillingRate: editTarget.defaultBillingRate ? Number(editTarget.defaultBillingRate) : null,
            }}
            onSubmit={async (data) => {
              const res = await fetch(`/api/users/${editTarget.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
              })
              if (!res.ok) throw new Error("更新に失敗しました")
              setEditTarget(null)
              refresh()
            }}
            onCancel={() => setEditTarget(null)}
          />
        )}
      </Dialog>
    </div>
  )
}

function UserForm({ defaultValues, onSubmit, onCancel }: {
  defaultValues?: Partial<UserUpdateInput>
  onSubmit: (data: UserUpdateInput) => Promise<void>
  onCancel: () => void
}) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit } = useForm<UserUpdateInput>({
    resolver: zodResolver(userUpdateSchema),
    defaultValues,
  })

  const submit = async (data: UserUpdateInput) => {
    setSubmitting(true); setError(null)
    try { await onSubmit(data) }
    catch (e: unknown) { setError(e instanceof Error ? e.message : "エラー") }
    finally { setSubmitting(false) }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2 space-y-1">
          <Label>名前</Label>
          <Input {...register("name")} />
        </div>
        <div className="space-y-1">
          <Label>ロール</Label>
          <Select {...register("role")}>
            <option value="ADMIN">管理者</option>
            <option value="MANAGER">マネージャー</option>
            <option value="MEMBER">メンバー</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>閲覧範囲</Label>
          <Select {...register("viewScope")}>
            <option value="SELF">自分のみ</option>
            <option value="PROJECT">プロジェクト</option>
            <option value="ALL">全体</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>デフォルト原価単価（円/時）</Label>
          <Input type="number" min={0} {...register("defaultCostRate")} />
        </div>
        <div className="space-y-1">
          <Label>デフォルト請求単価（円/時）</Label>
          <Input type="number" min={0} {...register("defaultBillingRate")} />
        </div>
        <div className="col-span-2 flex items-center gap-2">
          <input type="checkbox" id="isActiveU" {...register("isActive")} />
          <Label htmlFor="isActiveU">アカウント有効</Label>
        </div>
      </div>
      {error && <p className="text-sm text-red-500">{error}</p>}
      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={submitting}>{submitting ? "保存中..." : "更新"}</Button>
      </div>
    </form>
  )
}
