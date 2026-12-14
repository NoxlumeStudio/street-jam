# STREET JAM — Nox Lume Studio

街そのものを楽器として演奏し、色彩と音楽を取り戻すリズムアクションゲームです。  
通常のブラウザゲームとしての公開（GitHub Pages）を維持したまま、スマートフォン・タブレット・PC へアプリとしてインストールできる **PWA（Progressive Web App）** に対応しています。

- 通常プレイ版: `https://noxlumestudio.github.io/street-jam/`
- テストモード: `https://noxlumestudio.github.io/street-jam/?test=1`

---

## 1. ローカル開発・ビルドコマンド

Node.js（ES Modules）環境で外部ビルドツール不要の静的構成になっています。

```bash
# ローカルサーバー起動 (http://localhost:3000)
npm run dev

# PWA アセット一覧と Service Worker キャッシュバージョンの同期
npm run pwa:sync

# ビルド（PWA 同期 + 全 JS ファイルの構文検証）
npm run build

# 構文チェックのみ
npm run lint
```

---

## 2. ファイル構成（PWA 関連を含む）

| パス | 役割 |
| --- | --- |
| `index.html` | ゲーム本体マークアップ・PWA メタタグ・インストール / 更新 / オフライン UI |
| `style.css` | 1200×675（16:9）全端末統一スケーリング・PWA 専用表示制御（スマホ PWA フルスクリーン非表示など） |
| `game.js` | ゲーム進行・入力・描画・PWA / モバイルライフサイクル統合 |
| `art.js` / `music.js` / `songs.js` / `world.js` | スプライト描画・Web Audio 楽曲エンジン・譜面・ステージデータ |
| `progress.js` | セーブデータ保存（`localStorage`）・JSON バックアップ出力 / 復元 |
| `pwa.js` | インストール誘導・Service Worker 登録・安全な自動アップデート通知・PWA / 端末判定・横向きロック補助 |
| `sw.js` | STREET JAM 専用 Service Worker（原子的プリキャッシュ・安全なバージョン更新・オフライン応答・キャッシュ分離） |
| `manifest.json` | Web App Manifest（GitHub Pages サブディレクトリ対応の相対パス構成） |
| `pwa-assets.json` | `npm run pwa:sync` により自動生成されるコアファイル・画像アセット一覧とバージョン情報 |
| `icons/` | アプリアイコン一式（`icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`） |
| `scripts/update-pwa-manifest.mjs` | ファイル内容から SHA-256 ハッシュを算出し、`pwa-assets.json` と `sw.js` のキャッシュバージョンを自動更新するスクリプト |
| `server.js` | ローカル検証用 HTTP サーバー（ポート 3000・`manifest.json` MIME Type・`sw.js` キャッシュ無効ヘッダー対応） |

---

## 3. PWA 仕様の概要

### 3.1 GitHub Pages サブディレクトリ対応とキャッシュ分離
- `manifest.json` の `id` / `start_url` / `scope` / `icons` および `sw.js` 内のキャッシュ対象はすべて相対パス（`./`）で統一しており、`https://noxlumestudio.github.io/street-jam/` 配下でそのまま動作します。
- Service Worker のスコープは `./`、キャッシュ名の接頭辞は `street-jam-pwa-` に固定しています。
- 古いキャッシュの削除は `street-jam-pwa-` で始まる自ゲームのキャッシュのみを対象とするため、同一ドメイン（`noxlumestudio.github.io`）上で他のゲームを公開していても互いに干渉しません。

### 3.2 自動アップデートとプレイ保護
- 更新時は `scripts/update-pwa-manifest.mjs` により、コアファイルおよび画像アセットの内容ハッシュから `APP_CACHE_VERSION` が自動生成されます。
- 新しい `sw.js` を検知すると、まずバックグラウンドで新バージョンのコアファイル一式を **原子的に（すべて取得成功した場合のみ）** 新キャッシュへ保存します。取得途中で通信断や失敗が起きた場合は、旧バージョンのキャッシュを維持したまま安全に動作を継続します。
- 演奏中・フィナーレ中（`play` / `finale` 画面）は自動でリロードせず、更新通知も出しません。タイトル画面・ステージ選択・リザルト・エンディング等の安全な画面にいるタイミングでのみ更新バナー（`今すぐ更新` / `あとで`）を表示します。

### 3.3 スマートフォン PWA 表示制御
- **PC ブラウザ / PC PWA / スマートフォンブラウザ**: 既存のフルスクリーン切替ボタン（タイトル画面・HUD・一時停止・設定）をそのまま利用できます。
- **スマートフォン PWA（ホーム画面起動時）**: すでにアプリ枠で表示されるため、冗長なフルスクリーン切替ボタンを自動的に非表示にし、HUD の空きスペースを詰めて視認性を確保します。
- 起動時およびユーザー操作時に横向き固定（`screen.orientation.lock('landscape')`）を試行し、OS 仕様でロックできない端末が縦向きになった場合は、1200×675 のゲーム画面比率を維持したまま外側余白に横向き案内（`↻ 端末を横向きにしてください`）を表示します。

### 3.4 オフライン対応
- 初回起動時にゲーム起動に必要なコアファイル一式をキャッシュし、その後バックグラウンドでステージ・キャラクター等の `.webp` 素材を順次キャッシュします。
- オーディオはすべて Web Audio API によるリアルタイム合成のため、アセットのキャッシュ完了後はオフライン環境でもプレイ可能です（Google Fonts が取得できない場合はシステムフォントへ安全にフォールバックします）。

### 3.5 セーブデータ保護とバックアップ
- セーブデータは Service Worker キャッシュとは完全に分離された `localStorage`（キー: `street-jam-progress-v1`）に保存されます。アプリ更新やキャッシュ入れ替えでセーブデータが消去されることはありません。
- **iOS Safari に関する注意点**: iOS の仕様上、Safari ブラウザとホーム画面に追加した PWA は `localStorage` の保存領域が分離されます。引き継ぎが必要な場合は、ゲーム内の **設定（⚙）→「セーブ書き出し」** で JSON ファイルを保存し、PWA 側の **設定（⚙）→「セーブ読込」** から読み込んでください。

---

## 4. 今後の開発・アップデート手順（GitHub Pages 運用）

コード修正・譜面変更・画像素材の追加や差し替えを行ったあとは、以下の手順で公開するだけで、既存の PWA ユーザーへ自動的にアップデートが配信されます（アプリの再インストールは不要です）。

1. ゲームのコードや `assets/` 内の画像を編集・追加する。
2. コマンドを実行して `pwa-assets.json` と `sw.js` のバージョンハッシュを更新し、構文チェックを行う:
   ```bash
   npm run build
   ```
   （アセット一覧とバージョン同期だけ行う場合は `npm run pwa:sync`）
3. `npm run dev` でローカル動作確認を行う。
4. 変更ファイル一式（**更新された `sw.js` と `pwa-assets.json` を必ず含める**）を Git にコミットし、GitHub Pages の公開ブランチへ push する。
5. GitHub Pages の反映後、既存 PWA ユーザーがオンライン状態でアプリを起動または復帰すると、新バージョンがバックグラウンド取得され、安全な画面に更新バナーが表示されます。

### 注意事項
- `sw.js` や `manifest.json` をリネームしないでください（既存ユーザーの自動更新が途切れます）。
- 新しい JS ファイルを追加した場合は、`scripts/update-pwa-manifest.mjs` の `CORE_FILES` と `sw.js` の `CORE_FILES` に相対パス（`./new-file.js`）を追加してから `npm run build` を実行してください。
- `assets/` 直下または `art.js` から参照される画像ファイルは `npm run pwa:sync` が自動検出して `pwa-assets.json` に組み込みます。
