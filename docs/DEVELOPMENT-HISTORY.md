# 開発の記録（2026-11-04〜11-09）

大きな Issue ごとに書き足していた、当時の実装と公開の記録。ファイルの役割と検査の説明は今も参考になる。進め方・マージ・権限についての文は当時のもので、今は [AGENTS.md](../AGENTS.md) の2節に従う。いまの手順は [開発の手引き](DEVELOPMENT.md)。

## #106の実装・公開引継ぎ（2026-11-04）

本Issueは制作者がCodexに通常PRマージまで明示委任した例外。上記の一般役割に関わらず、最新headのrules/browser成功、最新mainと競合なし、hold/BLOCKなしを確認してPR mergeを行い、main CIとPagesと公開起動を確認する。直push/force/auto-merge/Approve/Settings変更は禁止。失敗は修正PRまたはrevert PRで復旧。実機／実耳／独立監査は未実施を明示する。

`western-world.js` が12地域・接続路・衝突、`western-art.js` が静的地面と可視範囲の空／光、`western-music.js` が12独自譜面と追加音色を持つ。巡礼への統合は `pilgrimage-world.js` / `pilgrimage-art.js`、選曲は既存 `journey-music.js` / `game.js`。地形は480×832で、旧モードの実寸をハードコードで上書きしない。

`tests/western.test.mjs`、`western-browser.mjs`、`western-audio-browser.mjs` を既存check/browserに追加。ブラウザ時計で歩行を進めるが、主人公座標や製品速度を書き換えない。`test-results/western/` の各サイズの入口／構図／見回し画像とJSONはCIの `atlas-browser-evidence` に7日保持。継続保存の五つの独自試聴は `docs/audio/western/`。地域・主曲・参照・残件は [WESTERN-SKY-STUDIES](WESTERN-SKY-STUDIES.md)。

## #108の開発と公開

制作者が今回もCodexに通常PRマージまで明示委任。#106と同じ全ゲートを守り、一般役割の恒久変更はしない。最新headのrules/browser、最新mainとの無競合、hold/BLOCKなし、通常merge後のmain CIとPages・起動を確認する。

[景観計画・台帳](LIVING-LANDSCAPES.md)を正本に、`landscape-geometry.js`／`landscape-objects.js`と`southeast-{world,art,music}.js`を巡礼へ統合。Nodeの`living-landscapes.test.mjs`で標準カメラ、橋・固体・土の先端・自然物の余裕、旧102曲の完全保持を検査。`western-browser.mjs`は既存12＋南東4を三サイズで通常歩行し、往復の選曲を確認する。以前の#96/#101の数値回帰は明示した`?camera=directional`で存続。標準#105の静止／前進検査は`/`で行う。

全16地域を三画面サイズで歩き、南東の往復も追加したため、browserジョブの実行上限は40分から50分へ確保。既存の検査やアサーションは削らない。

## #110 空・土地・試遊移動の開発

本件も制作者がCodexへ通常PRマージまで明示委任。全ゲートと禁止事項は#108同様。[技術計画と全地域台帳](SKY-AND-TRIAL-TRAVEL.md)を参照。

新ファイルは`landscape-sky.js`／`regional-detail.js`／`pilgrimage-landforms.js`／`energy-music.js`／`trial-travel.js`。試遊のカメラ・音楽同期は既存ディレクタの`arrive`で明示リセットする。普通の`update`は以前の待ち時間と処理を保つ。テストから主人公を移すAPIは追加せず、ブラウザ検査も実際の道標ボタンを使う。元の徒歩回帰はワープで置き換えない。

`sky-trial-energy.test.mjs`で旧106曲・安全な19候補・袋の繰り返し・リセット・全空セル・地形を検査。`sky-trial-browser.mjs`は三サイズで全候補、帰還、歩行再開、OFFと音量、Reduced Motion、実Canvasの空を検査する。新pulseは既存のPCM停止連続性試験へ加える。音楽の緩急は全長PCMの導入／山場のRMSでも測る。成果物はCIの`sky-trial/`、`western/`へ。

## #112 固定画面の開発・統合

制作者は本件をmain統合まで依頼し、より円滑な方法も許可した。本件は作業ブランチ→PR→最新head rules/browser→通常マージ→main CI／Pagesを選び、直push・auto-merge・Settings変更は行わない。[技術計画](FIXED-SCREEN-BRANCHES.md)を参照。

`fixed-screens.js`／`fixed-screen-art.js`／`fixed-screen-view.js`は独立領域だけに適用。元世界の保存・再生成をせず、メモリ上に保持して休止する。既存A*・再経路・描画素材・音を再利用。古い入力と経路は復帰させず、通常ディレクタは上書きしない。サンプルをテスト用の主人公座標変更APIとして使わない。

`fixed-screens.test.mjs`と`fixed-screens-browser.mjs`をcheck/browserへ追加。既存の全回帰を残し、画面内カメラ不動・全接続・分岐・連打・キー継続・回転・複数の復帰元・BGM native継続・旧モード不変を検査する。実施結果はPR、画像とJSONは`fixed-screens/`へ。実機・実耳・独立監査は別に記録する。

## #120 景観の広域移植

制作者から通常PRマージまで明示委任。`fixed-journey-data.js`/`fixed-journey-art.js`で33画面/21地域へ拡張。旧8画面の移動状態・遷移・入力処理を利用し、元solidと描画を同じ縮尺で配置。地図は寸法算出、音はcue/quietが変わる到着時のみ通知し同地域の再始動を防ぐ。`fixed-grand.test.mjs`/`fixed-grand-browser.mjs`を既存rules/browserへ追加、旧回帰は残す。4サイズで全33画面のフィールド歩行・18建築の調べ口、390縦でnative音楽bufferの往復切替を確認する。[技術計画・台帳](FIXED-GRAND-JOURNEY.md)。実機/実耳/独立監査は別検証。

## #122 100枚・多様な空の開発

`fixed-atlas-data.js`は作者配置の67枚と接続、`fixed-sky.js`は11種類の元々独自の空の描画を担当。既存のsource物体生成を共有し、複数物体/調べ口と一画面15×15を保つ。全100枚の物理的な床/橋/固体/NPC/着地を検査し、見た目だけの続きや道を塞ぐ小物を作らない。[台帳/技術計画](FIXED-HUNDRED-ATLAS.md)。

`npm run test:browser`は未指定なら全検査。CIでは`BROWSER_GROUP=core|landscapes|journey|fixed|atlas`の5実行へ分割し、既存全回帰＋新100枚を維持。`browser_checks`のmatrixが全成功した場合だけ、名前`browser`の集約ジョブが成功する。fail-fastはfalseで全グループの証跡を残す。artifactは`atlas-browser-evidence-<group>`。これはworkflowファイルの実行分割でありrepository Settingsの変更ではない。

## #124 連続地理の実装

`fixed-geography.js`が共有band/offsetと世界座標の裂け目、中央開始を定義。新地形だけ内側空地を最小限接続し、水/溝/裂け目/solidを救済床にしない。全レーンを実移動処理で往復し、描画/タップ/地図の中心も同じ定義を参照する。`fixed-geography.test.mjs`と`fixed-geography-browser.mjs`を追加。browser atlasグループへ新地理4サイズ検査を追加し、全100枚と旧8/33枚は保持。旧入口への前段も通常Canvas入力で歩く。[技術計画](FIXED-CONNECTED-GEOGRAPHY.md)。

#124のCI実行で`ubuntu-latest`がUbuntu26.04へ移り、Playwright1.57.0がChromiumインストール前に失敗することを確認。checksの実行OSを対応済みUbuntu24.04へ明示固定し、同じNode22/Playwright版・全5グループ・集約条件で再検査する。検査の省略やrepository Settings変更はしない。
