# TimeTracker

社内向けタイムトラッキング / 工数分析 / 請求管理システム（Phase 2）

## 技術スタック

| 領域 | 技術 |
|------|------|
| フロント | Next.js 15 (App Router) + TypeScript |
| スタイリング | Tailwind CSS v4（カスタム UI コンポーネント） |
| 認証 | NextAuth.js v4 + Google OAuth |
| ORM | Prisma v7 |
| データベース | Supabase (PostgreSQL) |
| バリデーション | Zod + React Hook Form |
| タイマー状態 | Zustand |
| デプロイ | Vercel |

---

## ローカル起動手順

### 前提条件

- Node.js 18+
- Supabase プロジェクト（作成済み）
- Google Cloud Console の OAuth 2.0 クライアント

### 1. 環境変数の設定

```bash
cp .env.example .env.local
```

`.env.local` を編集して以下を設定：

#### DATABASE_URL / DIRECT_URL（Supabase）
1. [Supabase Dashboard](https://supabase.com/dashboard) → プロジェクト → Settings → Database
2. **Transaction mode** (port 6543) の接続文字列 → `DATABASE_URL` に設定
3. **Session mode** (port 5432) の接続文字列 → `DIRECT_URL` に設定
4. `DATABASE_URL` の末尾に `?pgbouncer=true&connection_limit=1` を追加

#### NEXTAUTH_SECRET
```bash
openssl rand -base64 32
```

#### GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
1. [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials
2. OAuth 2.0 クライアント ID を作成（Web アプリケーション）
3. **承認済みリダイレクト URI** に追加:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://your-domain.vercel.app/api/auth/callback/google`

#### SEED_ADMIN_EMAIL
初回ログイン時に ADMIN ロールを付与したい Google アカウントのメールアドレス。

### 2. 依存関係インストール

```bash
npm install
```

### 3. DB マイグレーション

```bash
# スキーマを DB に直接適用（開発時推奨）
npm run db:push

# または マイグレーションファイルを作成して適用
npm run db:migrate
```

### 4. シードデータ投入

```bash
npm run db:seed
```

シードで作成されるデータ:
- TeamSettings（会社情報）
- ADMIN ユーザー（`SEED_ADMIN_EMAIL` のアドレス）
- サンプルメンバー 2 名
- 作業種別 9 件 / タグ 5 件 / 請求不可理由 6 件
- サンプルクライアント 2 件 / 契約 3 件 / プロジェクト 4 件
- サンプル作業ログ 3 件

### 5. 開発サーバー起動

```bash
npm run dev
```

→ http://localhost:3000 にアクセス（Google ログイン画面にリダイレクト）

### 6. Prisma Studio（オプション）

```bash
npm run db:studio
```

---

## 実装済み機能（Phase 2）

### 認証・権限
- [x] Google OAuth ログイン / ログアウト
- [x] ロール管理（ADMIN / MANAGER / MEMBER）
- [x] 閲覧範囲制御（SELF / PROJECT / ALL）
- [x] API レベルの権限チェック（全エンドポイント）
- [x] 画面レベルの権限制御（ナビ非表示・操作無効化）
- [x] 非アクティブユーザーのアクセス拒否
- [x] NextAuth Middleware によるルート保護

### タイマー
- [x] 1人1タイマー制限（DB の UNIQUE 制約で保証）
- [x] タイマー起動（クライアント / 契約 / プロジェクト / 作業種別 / タスク名 / メモ）
- [x] リアルタイム経過時間表示（Zustand + setInterval）
- [x] 停止時に作業ログへ自動変換（DB トランザクション）
- [x] タイマー破棄（記録なし停止）
- [x] ヘッダーへのタイマーインジケーター表示

### 作業ログ
- [x] 手動ログ追加（全 22 項目）
- [x] ログ一覧（フィルタ / ページネーション）
- [x] ログ詳細・編集
- [x] ログ削除（権限チェック付き）
- [x] ロック / アンロック（管理者・マネージャーのみ）
- [x] 請求可否変更 / 請求不可理由設定
- [x] タグ設定（複数選択・カラー表示）
- [x] 優先度 / ステータス編集
- [x] クライアント→契約→プロジェクトのカスケード選択
- [x] 一括操作の基盤（チェックボックス実装済み）
- [x] 売上換算額・原価換算額の表示

### マスタ管理
- [x] クライアント CRUD
- [x] 契約 CRUD（HOURLY / MONTHLY_FIXED / FIXED_PLUS_EXTRA の 3 方式）
- [x] プロジェクト CRUD（工数進捗バー付き）
- [x] 作業種別 CRUD
- [x] タグ CRUD（カラー設定）
- [x] 請求不可理由 CRUD

### メンバー管理
- [x] メンバー一覧・ロール変更・閲覧範囲変更
- [x] アカウント有効 / 無効化
- [x] デフォルト原価 / 請求単価設定

### 単価管理
- [x] デフォルト単価（メンバー単位）
- [x] 固有単価（クライアント / プロジェクト単位）
- [x] 単価解決ロジック（プロジェクト固有 > クライアント固有 > デフォルト）
- [x] 作業ログ作成時の単価スナップショット保存

### ダッシュボード
- [x] 今月の KPI（総工数 / 請求可時間 / 売上換算 / 稼働プロジェクト数）
- [x] 最近の作業ログ一覧

### 設定
- [x] 会社・チーム情報
- [x] 請求書設定（プレフィックス / 消費税率 / 支払サイト）
- [x] マスタ管理 UI（作業種別 / タグ / 請求不可理由）

---

## 未実装（Phase 3 以降）

| 機能 | 予定フェーズ | 備考 |
|------|------------|------|
| CSV エクスポート / インポート | Phase 3 | |
| 請求書生成・PDF 出力 | Phase 3 | @react-pdf/renderer 予定 |
| 分析 / レポート画面 | Phase 3 | データ蓄積後に実装 |
| アラート機能（工数超過） | Phase 3 | |
| Google Calendar 連携 | Phase 4 | OAuth スコープ設定が必要 |
| AI 分析コメント | Phase 4 | Claude API 予定 |
| 一括操作 UI | Phase 3 | チェックボックス基盤は実装済み |

---

## 仮置き事項

| # | 仮置き内容 | 要確認事項 |
|---|------------|-----------|
| A | 消費税率 = 10%（デフォルト） | 軽減税率・税率変更の頻度 |
| B | 作業時間の単位 = 1分切り上げ | 15分単位への丸めが必要か |
| C | アラート通知 = アプリ内のみ | Slack / メール通知の要否 |
| D | 許可ドメイン制限なし | 社内ドメイン制限が必要な場合は `signIn` コールバックで実装 |
| E | 請求書番号 = `INV-YYYYMM-NNN` 形式（Phase 3 実装時） | 既存フォーマットの確認 |
| F | 原価単価はメンバー自身には非表示 | 給与ポリシーに依存 |
| G | タイマー停止後のログ確認ダイアログなし | 停止直後に編集 UI を表示するか要確認 |
| H | Google Calendar = 個人カレンダーのみ | Workspace 共有カレンダーの要否 |
