import type { Role } from "@prisma/client"

// ─── Permission 定義 ──────────────────────────────────────────────────────────

export const PERMISSIONS = {
  // 作業ログ
  "work-logs:read-all": ["ADMIN", "MANAGER"] as Role[],
  "work-logs:read-own": ["ADMIN", "MANAGER", "MEMBER"] as Role[],
  "work-logs:create": ["ADMIN", "MANAGER", "MEMBER"] as Role[],
  "work-logs:edit-own": ["ADMIN", "MANAGER", "MEMBER"] as Role[],
  "work-logs:edit-all": ["ADMIN", "MANAGER"] as Role[],
  "work-logs:delete-own": ["ADMIN", "MANAGER", "MEMBER"] as Role[],
  "work-logs:delete-all": ["ADMIN"] as Role[],
  "work-logs:lock": ["ADMIN", "MANAGER"] as Role[],
  "work-logs:unlock": ["ADMIN"] as Role[],

  // クライアント
  "clients:read": ["ADMIN", "MANAGER", "MEMBER"] as Role[],
  "clients:write": ["ADMIN", "MANAGER"] as Role[],
  "clients:delete": ["ADMIN"] as Role[],

  // 契約
  "contracts:read": ["ADMIN", "MANAGER", "MEMBER"] as Role[],
  "contracts:write": ["ADMIN", "MANAGER"] as Role[],
  "contracts:delete": ["ADMIN"] as Role[],

  // プロジェクト
  "projects:read": ["ADMIN", "MANAGER", "MEMBER"] as Role[],
  "projects:write": ["ADMIN", "MANAGER"] as Role[],
  "projects:delete": ["ADMIN"] as Role[],

  // ユーザー管理
  "users:read": ["ADMIN", "MANAGER"] as Role[],
  "users:write": ["ADMIN"] as Role[],
  "users:delete": ["ADMIN"] as Role[],

  // 単価
  "rates:read-all": ["ADMIN"] as Role[],
  "rates:read-own": ["ADMIN", "MANAGER"] as Role[],
  "rates:write": ["ADMIN"] as Role[],

  // マスタ（WorkType, Tag, NonBillableReason）
  "masters:read": ["ADMIN", "MANAGER", "MEMBER"] as Role[],
  "masters:write": ["ADMIN"] as Role[],

  // 設定
  "settings:read": ["ADMIN", "MANAGER", "MEMBER"] as Role[],
  "settings:write": ["ADMIN"] as Role[],

  // ダッシュボード（チーム全体表示）
  "dashboard:team": ["ADMIN", "MANAGER"] as Role[],
} as const

export type Permission = keyof typeof PERMISSIONS

export function hasPermission(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as Role[]).includes(role)
}

/** 権限がなければ Error を throw */
export function requirePermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`Permission denied: ${permission} requires one of [${PERMISSIONS[permission].join(", ")}], got ${role}`)
  }
}

/** API Route 用: 401/403 レスポンスを返す */
export function forbiddenResponse(message = "Forbidden"): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 403,
    headers: { "Content-Type": "application/json" },
  })
}

export function unauthorizedResponse(): Response {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  })
}
