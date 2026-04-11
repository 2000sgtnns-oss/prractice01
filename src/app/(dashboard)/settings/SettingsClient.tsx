"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { hasPermission } from "@/lib/permissions"
import type { Role } from "@prisma/client"
import { useForm } from "react-hook-form"

interface Settings { id: string; companyName: string; email: string | null; address: string | null; phone: string | null; invoicePrefix: string; taxRate: number; paymentTermsDays: number; invoiceNotes: string | null }
interface MasterItem { id: string; name: string }
interface TagItem { id: string; name: string; color: string }

export function SettingsClient({
  settings: initialSettings, workTypes: initialWorkTypes, tags: initialTags, nonBillableReasons: initialReasons, role,
}: { settings: Settings; workTypes: MasterItem[]; tags: TagItem[]; nonBillableReasons: MasterItem[]; role: Role }) {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [workTypes, setWorkTypes] = useState(initialWorkTypes)
  const [tags, setTags] = useState(initialTags)
  const [reasons, setReasons] = useState(initialReasons)
  const [newWorkType, setNewWorkType] = useState("")
  const [newTag, setNewTag] = useState({ name: "", color: "#6366f1" })
  const [newReason, setNewReason] = useState("")
  const canWrite = hasPermission(role, "settings:write")
  const canMaster = hasPermission(role, "masters:write")

  const { register, handleSubmit } = useForm({ defaultValues: { ...initialSettings, taxRate: Number(initialSettings.taxRate) } })

  const saveSettings = async (data: typeof initialSettings) => {
    setSaving(true)
    await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const addWorkType = async () => {
    if (!newWorkType.trim()) return
    await fetch("/api/work-types", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newWorkType }) })
    const res = await fetch("/api/work-types"); setWorkTypes(await res.json()); setNewWorkType("")
  }

  const deleteWorkType = async (id: string) => {
    if (!confirm("削除しますか？")) return
    await fetch(`/api/work-types/${id}`, { method: "DELETE" })
    setWorkTypes(workTypes.filter((w) => w.id !== id))
  }

  const addTag = async () => {
    if (!newTag.name.trim()) return
    await fetch("/api/tags", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(newTag) })
    const res = await fetch("/api/tags"); setTags(await res.json()); setNewTag({ name: "", color: "#6366f1" })
  }

  const addReason = async () => {
    if (!newReason.trim()) return
    await fetch("/api/non-billable-reasons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newReason }) })
    const res = await fetch("/api/non-billable-reasons"); setReasons(await res.json()); setNewReason("")
  }

  return (
    <div className="max-w-3xl space-y-6">
      <h2 className="text-xl font-bold text-gray-900">設定</h2>

      {/* 会社情報 */}
      <Card>
        <CardHeader><CardTitle>会社・チーム情報</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(saveSettings as never)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1">
                <Label>会社名</Label>
                <Input {...register("companyName")} disabled={!canWrite} />
              </div>
              <div className="space-y-1">
                <Label>メールアドレス</Label>
                <Input type="email" {...register("email")} disabled={!canWrite} />
              </div>
              <div className="space-y-1">
                <Label>電話番号</Label>
                <Input {...register("phone")} disabled={!canWrite} />
              </div>
              <div className="col-span-2 space-y-1">
                <Label>住所</Label>
                <Input {...register("address")} disabled={!canWrite} />
              </div>
              <div className="space-y-1">
                <Label>請求書プレフィックス</Label>
                <Input {...register("invoicePrefix")} disabled={!canWrite} placeholder="INV" />
              </div>
              <div className="space-y-1">
                <Label>消費税率（例: 0.1）</Label>
                <Input type="number" step={0.01} {...register("taxRate")} disabled={!canWrite} />
              </div>
              <div className="space-y-1">
                <Label>デフォルト支払サイト（日数）</Label>
                <Input type="number" {...register("paymentTermsDays")} disabled={!canWrite} />
              </div>
              <div className="col-span-2 space-y-1">
                <Label>請求書備考テンプレート</Label>
                <Textarea {...register("invoiceNotes")} rows={3} disabled={!canWrite} />
              </div>
            </div>
            {canWrite && (
              <div className="flex items-center gap-3">
                <Button type="submit" disabled={saving}>{saving ? "保存中..." : "保存"}</Button>
                {saved && <span className="text-sm text-green-600">✓ 保存しました</span>}
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* 作業種別マスタ */}
      <Card>
        <CardHeader><CardTitle>作業種別マスタ</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {workTypes.map((w) => (
              <div key={w.id} className="flex items-center gap-1 bg-gray-100 rounded-full px-3 py-1 text-sm">
                <span>{w.name}</span>
                {canMaster && (
                  <button type="button" onClick={() => deleteWorkType(w.id)} className="text-gray-400 hover:text-red-500 ml-1">×</button>
                )}
              </div>
            ))}
          </div>
          {canMaster && (
            <div className="flex gap-2">
              <Input value={newWorkType} onChange={(e) => setNewWorkType(e.target.value)} placeholder="新しい作業種別" className="max-w-xs" onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addWorkType())} />
              <Button type="button" size="sm" onClick={addWorkType}><Plus className="h-4 w-4" /></Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* タグマスタ */}
      <Card>
        <CardHeader><CardTitle>タグマスタ</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <div key={t.id} className="flex items-center gap-1 rounded-full px-3 py-1 text-sm text-white" style={{ backgroundColor: t.color }}>
                <span>{t.name}</span>
              </div>
            ))}
          </div>
          {canMaster && (
            <div className="flex gap-2">
              <Input value={newTag.name} onChange={(e) => setNewTag({ ...newTag, name: e.target.value })} placeholder="タグ名" className="max-w-xs" />
              <input type="color" value={newTag.color} onChange={(e) => setNewTag({ ...newTag, color: e.target.value })} className="h-9 w-12 rounded cursor-pointer border" />
              <Button type="button" size="sm" onClick={addTag}><Plus className="h-4 w-4" /></Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 請求不可理由マスタ */}
      <Card>
        <CardHeader><CardTitle>請求不可理由マスタ</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            {reasons.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-1.5 px-3 bg-gray-50 rounded text-sm">
                <span>{r.name}</span>
                {canMaster && (
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-gray-400 hover:text-red-500">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
          {canMaster && (
            <div className="flex gap-2">
              <Input value={newReason} onChange={(e) => setNewReason(e.target.value)} placeholder="新しい理由" className="max-w-xs" onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addReason())} />
              <Button type="button" size="sm" onClick={addReason}><Plus className="h-4 w-4" /></Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
