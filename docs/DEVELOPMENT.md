# 開発の手引き

対象は `hane-san/ARPG-02-retrostyle`（旧 `fantasy-adventure-test`）。進め方・マージの条件・守ることの正本は [AGENTS.md](../AGENTS.md) の2節。この文書は、そのための手順とコマンド、ファイルの受け持ちをまとめる。大きな Issue ごとの当時の記録は [開発の記録](DEVELOPMENT-HISTORY.md)。

## 一つの仕事の流れ

1. **現在地**：`git status --short`、`git fetch origin`、開いている PR を見る。ほかの担当の変更は捨てない。同じファイル（とくに `game.js`）を触る PR が開いていれば、先に取り込むか、範囲を分ける。
2. **ブランチ**：最新の `origin/main` から切る（`git switch -c <名前> origin/main`。クラウドのセッションに決まったブランチがあれば、それを最新の main に合わせて使う）。
3. **作る**：直したい症状があれば、まず再現する。不具合の修正には、直す前に落ちる検査を足す。
4. **確かめる**：下の「実行と検証」と `/verify`。
5. **PR**：[テンプレート](../.github/pull_request_template.md)の見出しで書く。`git push -u origin <ブランチ>`。本文に「未採用」「マージ保留」の語があると `gate` が落ちるので、説明のためにも使わない。
6. **マージ**：条件（AGENTS の2節）を満たしたら merge commit で入れる。main が進んでいたら、取り込んで検査し直す。
7. **見届ける**：main の `Atlas checks` と Pages の成功を確かめる。
8. **書き残す**：決めたことは [DECISIONS](DECISIONS.md)、残りと試してほしいことは [ROADMAP](ROADMAP.md)、結果は「自動操縦の日報」Issue に一件（手間のかけ方が「速く」の直しは、PR の本文だけでよい）。

## 危険度の見分け方

| 危険度 | 例 | すること |
|---|---|---|
| low | 文言、文書、会話の誤字、色や大きさだけの直し | 関係する検査。見た目を変えたら、その画面を一枚見る |
| medium | 画面と入力、カメラの調整、音と選曲、一つの盤面や地形、ドット絵、小さな動き | 関係する検査と `/verify`。周りの振る舞いも見る |
| high | 経路探索の基盤・水域・橋・ワープ、世界の切替、`tidal-atlas:` の保存名、110曲の ID や譜面、つながった巡礼の世界データの中核 | PR 本文に短い技術設計を書いてから作る。5つのまとまりの検査を全部。仕上げは「とことん」（[手間のかけ方](../AGENTS.md)、`/bug-hunt`）で確かめる |

独立監査は、実装に関わっていないセッションか人が差分を見たときだけそう呼ぶ。自分の差分を見直したものは「自己確認」。どちらもマージの条件ではない。

## 実行と検証

Node.js 22+、Python 3.12、GitHub Pages。アプリに本番npm依存・外部CDN・バックエンドはない。
```sh
npm run dev              # python3 -m http.server 4173
npm run check            # syntax + deterministic Node tests
npm run test:browser     # Playwright installed separately (see QA)
```

Chromium検査は一時的に `npm install --no-save --package-lock=false playwright@1.57.0` と `npx playwright install chromium` が必要。iPhone本体とタッチ模擬は同一視しない。

画面の検査は `BROWSER_GROUP=core|landscapes|journey|fixed|atlas` の5つに分かれる。指定しなければ全部を回す。GitHubでは5つを並べて走らせ、全部が成功したときだけ、まとめ役の `browser` が成功する。Playwright 1.57.0 はUbuntu 26.04で部品を入れられないため、実行環境は `ubuntu-24.04` に固定している。
**dist生成は不要**。公開時はrootの `index.html` が入口。

## ファイルの受け持ち

- `fixed-*.js`：既定の入口、100枚の画面切替の旅。`fixed-atlas-data.js`・`fixed-journey-data.js` が盤面、`fixed-geography.js` が画面どうしのつながり、`fixed-walking.js` がタップの道のりと角の描き方、`fixed-walk.js` が指や二つのキーで直に導く歩き、`fixed-people.js` が人と会話、`fixed-areas.js` が地域と曲、`fixed-sky.js` が空、`fixed-*-art.js` が絵。
- `pilgrimage-world.js` / `pilgrimage-art.js`：つながった巡礼（`?walk=1`、Issue #80）。配置変更の採用範囲と事前計画は [PILGRIMAGE-LOOP](PILGRIMAGE-LOOP.md)。以前のatlasは `?atlas=previous` の比較資料。
- `world.js`、`silk-world.js`：地形、遮断、水域、道、施設、NPC、橋、ワープ接続・A*。
- `prototype-world.js`：通常版の座標系を保つ80×110の切り出し。4施設・4NPC・2地区、通常版と共通の経路探索。小さな旅の詳細と未確認の独立監査は[PROTOTYPE](PROTOTYPE.md)。
- `game.js`：描画、タッチ/マウス/キー、NPC会話、UI、世界切替、カメラ統合。
- `camera-limits.js`：物理的なカメラの可視範囲、パン/追従の時間依存補間。
- `music.js`、`audio.js`、`zone-music.js`、`silk-music.js`：曲生成、合成、スケジューリング、クロスフェード、選曲、効果音。
- `scenic-biomes.js`、`silk-art.js`、`sprite-srpg.js`：32px基準の手描き風ドット絵。
- `dialogue-data.js`、`silk-dialogue.js`：会話・施設の叙述。名称と設定が分離している場合は矛盾を確認。
- `tests/`：決定論テストと最小のブラウザ検査。テストのために本番アプリへ公開デバッグAPIを追加しない。

実機挙動、音切れの完全な解消、カメラの体感はNodeテストだけでは保証しない。音声再生には利用者操作によるWeb Audioアンロックが必要。
