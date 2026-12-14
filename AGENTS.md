# AGENTS.md — STREET JAM 開発・保守ガイドライン（AI 開発者向け）

このファイルは、今後の AI による機能追加・素材差し替え・バグ修正の際に、**既存のゲーム品質・全端末統一表示・PWA 機能・自動アップデート・他ゲーム共存性** を壊さないための不変ルールをまとめたものです。

---

## 1. 絶対に守るべき設計原則

1. **単一コードベース（ブラウザ版 & PWA 版共通）**
   - ブラウザ版と PWA 版を分岐・二重管理しないこと。
   - 既存のゲーム仕様、Ver.4.0 音楽・リズムエンジン、ステージ構成、セーブ形式を変更指示なく壊さないこと。

2. **1200×675（16:9）全端末統一スケーリングの維持**
   - `#stage-slot` を論理解像度 `1200×675` に固定し、`--scale` で一律拡大・縮小する方式を維持すること。
   - 端末ごとのレスポンシブ再配置、引き伸ばし、見切れを起こさないこと。
   - モーダル・バナー・バッジ等の追加 UI は `#stage-slot` の 1200×675 座標系の中に収め、縦向き案内（`#rotate-hint`）のみ `#frame` の外側レターボックス領域に配置すること。

3. **フルスクリーン機能の維持とスマホ PWA 専用制御**
   - 既存のフルスクリーン切替ボタン（`[data-fullscreen-toggle]`: `#title-fullscreen-btn`, `#full`, `#pause-full`, `#calib-full`）を削除しないこと。
   - フルスクリーンボタンの自動非表示は **スマートフォン PWA（`#frame.is-phone-pwa`）限定** とし、PC ブラウザ・PC PWA・スマホブラウザでは引き続き表示・動作させること。
   - スマホ PWA で非表示にした際、HUD 右上に不自然な空白が残らないよう余白詰めの CSS を維持すること。

4. **GitHub Pages サブディレクトリ（`/street-jam/`）互換の相対パス**
   - `manifest.json`・`index.html`・`sw.js`・`pwa.js`・`pwa-assets.json` でルート絶対パス（`/game.js`, `/icons/...`, `/sw.js` 等）を使わないこと。必ず相対パス（`./...`）を使用すること。

5. **マルチゲーム共存のためのキャッシュ完全分離**
   - `sw.js` のキャッシュ接頭辞は `street-jam-pwa-` を維持し、`activate` で削除する対象は `street-jam-pwa-` で始まる旧キャッシュのみとすること。
   - 同一オリジン上の他ゲームのキャッシュや `localStorage` キーを削除・変更しないこと。

6. **セーブデータの絶対保護**
   - セーブキーは `street-jam-progress-v1` を維持すること。
   - Service Worker の更新やキャッシュ削除処理から `localStorage` を操作しないこと。
   - 設定モーダル（`#calib-modal`）内の JSON エクスポート / インポート機能（`progress.js` の `exportSaveBackup` / `importSaveBackup`）を維持すること。

7. **プレイを中断しない安全な自動アップデート**
   - `sw.js` は初回インストール（既存クライアントなし）を除き、`install` 時に無断で `self.skipWaiting()` を呼ばないこと。
   - コアファイルのキャッシュ取得は原子的（`precacheCoreAtomic`）に行い、1 件でも失敗した場合は旧バージョンを維持すること。
   - 更新通知バナーは安全な画面（`title`, `select`, `results`, `ending`）でのみ表示し、`play` / `finale` 中に割り込み表示や自動リロードを行わないこと。

---

## 2. 変更時の必須メンテナンス手順

以下のいずれかを変更した場合は、**必ず `npm run build`（または `npm run pwa:sync`）を実行してから作業を完了すること**。

- `index.html`, `style.css`, `game.js`, `art.js`, `music.js`, `songs.js`, `world.js`, `progress.js`, `pwa.js`, `manifest.json` の変更
- `assets/` 内および `icons/` 内の画像素材の追加・変更・削除

### 新しいコアファイルを追加した場合
1. `scripts/update-pwa-manifest.mjs` の `CORE_FILES` に `./ファイル名` を追加する。
2. `sw.js` の `CORE_FILES` にも同じ `./ファイル名` を追加する。
3. `package.json` の `build` / `lint` の構文チェック対象（JS の場合）に追加する。
4. `npm run build` を実行し、`pwa-assets.json` と `sw.js` の `APP_CACHE_VERSION` が自動更新されたことを確認する。

### 禁止事項
- `window.alert` / `window.confirm` / `window.open` を使用しないこと（アプリ内モーダル UI を使うこと）。
- `sw.js` や `manifest.json` のファイル名・`manifest.json` の `id` / `scope` を変更しないこと。
- ビルド成果物（`pwa-assets.json` と更新済み `sw.js`）を同期しないままリリースしないこと。
