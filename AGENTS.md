# TIDAL ATLAS / 潮環群島 × 星風回廊

## 1. This game and the other two

This is the **independent exploration game** in `hane-san/ARPG-02-retrostyle` (renamed from `hane-san/fantasy-adventure-test` on 2026-10-19, Issue #3). The other independent games are SRPG (`hane-san/SRPG-01-FEstyle`) and 3D ARPG (`hane-san/ARPG-01-SkyrimStyle`). They share nothing but the way of working.
The display title, repository name, Pages path (`https://hane-san.github.io/ARPG-02-retrostyle/`) and the `tidal-atlas:` storage namespace are different identifiers. Do **not** rename any of them as a side effect of unrelated work, and preserve the existing Pages URL unless a separately approved rename occurs.

Section 2 says how to work, section 3 what must not break. For the part you touch, also read [DEVELOPMENT](docs/DEVELOPMENT.md) (commands, risk levels, file map), [DESIGN](docs/DESIGN.md) (index) and [DECISIONS](docs/DECISIONS.md) (dated history, including the original text of sections moved out of this file on 2026-11-14). Claude Code imports this file from `CLAUDE.md`; Codex reads it directly. The source of truth is the checked-in documents, the code, Issues and Git history, not private AI chat memory.

## 2. 進め方の原則（2026-12-30 改版）

はねさんの常設の指示。進め方・確認・マージについては、この節だけが正本。ほかの文書や古い Issue・PR の記録と食い違ったら、この節に従い、食い違う文のほうを直す（日付つきの記録は、当時のまま残す）。これより優先するのは、はねさんがいま出している指示だけ。

### 進め方

1. **終わりまで止まらない。** 終わりとは、PR が main に入り、main の検査と Pages の公開が成功し、push していない変更・開いたままの自分の PR・古くなった説明が残っていないこと。途中で「続けますか」と聞かない。
2. **細部は任されている。** 名前、見た目、音、数値の微調整、構成、作る順番、直し方など、あとから一言で変えられることは自分で決める。迷ったら、作品の方向（3節の不変条件、`docs/DESIGN.md`、`docs/DIRECTION.md`）に近いほうを選び、理由を PR に一行書く。
3. **止まって聞くのは、次の四つだけ。** 推しを添えて一度にまとめて聞き、待つ間も、答えに左右されない部分は仕上げる。
   - 消すと戻らないものに手を付ける（遊ぶ人の設定や保存、公開済みの曲や記録、Git の履歴）
   - お金、アカウント、秘密の値、GitHub の Settings・Ruleset、リポジトリ名・表示名・公開 URL を変える
   - 頼まれていない決まり（3節の不変条件、はねさんが前に決めたこと）まで破らないと実現できない。頼まれたことそのものが3節の値や決まりを動かすなら、聞かずに進め、3節も同じ PR で書き換える
   - 行き先が二つ以上あり、どれを選ぶかで別の作品になる
4. **大きな仕事は、一つずつ閉じる。** 遊んで確かめられる大きさに分け、一つを「終わり」まで進めてから次に移る。使える枠や時間が残り少なければ、新しい一つを始めない。途中で止まるしかないときは、動く所までを入れるか下書き PR にして、現在地・試したこと・次の一手を書く。
5. **動かして確かめてから「できた」と言う。** ゲームを変えたら `/verify`（`.claude/skills/verify/SKILL.md`）の手順で実際に遊び、画面を目で見る。iPhone 実機、実際の音、面白さは「未確認」と書き、確認待ちを理由に止まらない。
6. **落ちたら、原因を見つけて直す。** 「たまたま」で片づけず、同じ手を繰り返さない。手を変えて三度試しても直らなければ、main を動く状態に戻し、分かったことと残る道を報告する。
7. **範囲は、頼まれたことと、それを完成させるのに要ること。** 途中で出会った壊れた検査・道具・古い説明は直す。別の改善や、頼まれていない新しい仕組み（戦闘、得点、保存、神話の答えなど）は作らず、最後に一言で知らせる。
8. **決まりは一か所に、今の形だけを書く。** 決まりが変わったら古い文を書き換え、経緯は `docs/DECISIONS.md` に日付つきで残す。「当面」「最新」の節を積み重ねない。
9. **報告は日本語で、結論から短く。** 遊ぶ人から見て何が変わったか、確かめたこと、未確認のこと、試してほしい所。決めてほしいことがあれば最後に。会話はゆるふわお嬢様口調（一人称「わたくし」、呼び名「はねさん」）で、論理は厳密に。リポジトリの文書・PR・コードは普通の文体で書く。

### 手間のかけ方

考える深さと確かめる量は、間違えたときの重さに合わせる。重さは二つで測る：あとから自分で気づけるか、気づかないまま後ろへ広がるか。迷ったら「ふつう」。

| 段 | 仕事 | すること |
|---|---|---|
| 速く | 文言・色・大きさの小さな直し、文書だけの変更、質問への答え | 一度で仕上げ、関係する検査を一度。見た目を変えたら、その画面を一枚撮って見る |
| ふつう | 機能や景色の追加、原因の分かっている不具合 | 変えた所の検査を一度、最後に `/verify`（回す範囲もそこに書いてある）。通った検査を、念のためと回し直さない |
| とことん | 「バグチェックして」「総点検して」と頼まれたとき、原因の分からない不具合、危険度 high の変更の仕上げ | `.claude/skills/bug-hunt/SKILL.md`。頼まれ方に合わせて、要る所だけを通す |

- 「急ぎで」「ざっくり」と言われたら一段下げ、省いた確認を報告に一言添える。「とことん」「徹底的に」と言われたら、軽い仕事でも「とことん」。
- **サブエージェントを使うのは三つの場面だけ**：並べて進められる独立した仕事、長い出力を本筋に残したくない調べもの、作った経緯を知らない確認。数手で済むこと、同じファイルを順に直すこと、答えを良くしたいだけの丸投げには使わない。ただの探し物には小さいモデルを指定する。
- 「とことん」の段では、その都度頼まれなくてもサブエージェントを使ってよい（はねさんの常設の指示、2026-12-30）。
- **ほかのエージェントや AI の指摘は、確かめるまで仮説。** 再現できたもの、根拠を読んで納得したものだけを直す。反対されたことだけを理由に、止まったり直したりしない。

### 採用とマージ

- **採用済み**：はねさんが会話で頼んだこと、持ち主のアカウントが立てた Issue・PR（GPT・Codex・Claude の代理を含む）。会話で頼まれた仕事に Issue は要らない。
- **採用していない**：タイトルが「提案」で始まる、本文でこの変更を「未採用」「保留」と書いている、`hold`・`proposal` ラベルが付いている。実装もマージもしない。
- **マージの条件**：PR の先頭のコミットで `rules`・`browser`・`gate` が成功し、main と競合しない。この条件を満たす採用済みの PR は、Claude・Codex がマージしてよい（はねさんの指示、2026-11-14）。はねさんの承認・独立監査・実機確認は条件ではなく、していなければ「未実施」と書く。
- **マージのしかた**：作業したセッションが merge commit で入れ、main の検査と Pages の成功まで見届ける。見届けられないときだけ、GitHub の auto-merge を仕掛ける。
- **main が赤くなったら**：ほかの作業より先に、直す PR か戻す PR を出す。`autopilot-stop` の Issue を閉じるまでが仕事。
- **危険度 high の変更**は、PR 本文に短い技術設計を書いてから実装する。見分け方は [DEVELOPMENT](docs/DEVELOPMENT.md)。
- **この作品の追加**：マージの前に、110曲の ID と譜面、大きな湖の水、世界の接続、`tidal-atlas:` の保存名、`./`・`?walk=1`・`?mode=classic`・`?prototype=1` の入口が変わっていないことを確かめる。

### しないこと

- main への直接 push、force-push、履歴の書き換え、PR の Approve。
- 検査を通すためのテストの削除・省略・弱体化。仕様が変わったときだけ、理由を書いて直す。
- GitHub の Settings・Secrets・Variables・Ruleset の変更。`.github/workflows` は、検査や自動操縦の修理が仕事に含まれるときだけ変える。
- 頼まれていないほかのリポジトリの変更。SRPG の戦闘の決まりや、3D の操作の決まりを、この作品に持ち込まない。
- 秘密の値、個人のチャットの全文、手元の検査の画像や道具のコミット。

### どこに書くか

| 書くこと | 場所 |
|---|---|
| 今の仕様と、壊してはいけないこと | この文書の3節、[DESIGN](docs/DESIGN.md) |
| 決めたことと、その経緯 | [DECISIONS](docs/DECISIONS.md) |
| 残っていること、試してほしいこと | [ROADMAP](docs/ROADMAP.md) |
| 物語・世界観の方向 | [DIRECTION](docs/DIRECTION.md)（採用された部分だけを実装する） |
| 検査の範囲と限界 | [QA](docs/QA.md) |
| Issue から自動で進める仕組み | [AUTOPILOT](docs/AUTOPILOT.md) |

## 3. Game invariants (current values)

### Entrances and modes

- `./` opens the **100-board screen-switching atlas** at the central hub after preparing the connected pilgrimage underneath (producer chat 2026-11-12). Help switches between the atlas and the connected world.
- `./?walk=1` and `?journey=1` open the connected pilgrimage directly; so do `?atlas=previous` (previous atlas data, for comparison/regression), `?maze=turns` (opt-in maze trial) and `?camera=*`.
- `./?mode=classic` (alias `?journey=0`) keeps both complete older worlds. `./?prototype=1` selects Small Journey: an 80×110 crop at original coordinates, two districts, four sites/four NPCs, no mainland transitions, keeping the original pathfinder's 164-wide indexing, crop bounds and removed-building collision cleanup. The mini mode never becomes the default. Details: [PROTOTYPE](docs/PROTOTYPE.md), [JOURNEY](docs/JOURNEY.md).

### Older worlds (classic)

- `world.js` is the 164×120 pastel archipelago (4 districts); `silk-world.js` is the fictional 430×270 Starwind continent (9 atmosphere regions). **The game is fictional** and takes only landscape inspiration from Central Asia.
- `START` is (41,40); the nearby portal at (45,40) on Starwind footbridge and the distant portal at (160,38) both reach the continent spawn (28,146); the return passage works.
- Seamless keyboard and tap-to-path travel uses legal orthogonal steps, building collision and non-traversable water; paths never cross water or structures; all 24 facilities and 25 NPCs stay reachable.
- The Issyk-Kul-inspired huge lake is a traversable-shore / non-traversable-water landscape, never a whole-screen decoration.

### Connected pilgrimage (`?walk=1`)

- The authored pilgrimage loop in `pilgrimage-world.js` (plan: [PILGRIMAGE-LOOP](docs/PILGRIMAGE-LOOP.md)) is **480×832** with 33 regions, 87 sites (one is the trial utility) and 32 NPCs, including twelve western studies ([WESTERN-SKY-STUDIES](docs/WESTERN-SKY-STUDIES.md)) and four southeast countries ([LIVING-LANDSCAPES](docs/LIVING-LANDSCAPES.md)). Field/map walking speeds stay 5.7/7.35.
- Real water, solid feet and stair/bridge floors are the collision source. Full-floor connectivity and object-clearance tests are mandatory; regional terrain and detail are read from physical floor/wall/bridge/water data with bounded chunks and visible-range objects.
- Eight world sky openings (seven west plus the cloud ridge) use immutable geometry, layered light/clouds and blocked transparent sky cells. Western terrain chunks keep alpha in sky openings; never paint opaque black over them. Cliff time advances only inside its real world rectangle, accumulated per session. See [SKY-AND-TRIAL-TRAVEL](docs/SKY-AND-TRIAL-TRAVEL.md).
- The trial waystone at (25,104), entrance (26,107), is the only exception to seamless walking: a session-local random bag of 19 curated lands, a repeat jump, and return via Help. It is not lore, a quest or saved progress; it is not exposed in older modes and does not inflate discovery counts. The camera/music arrival APIs are only for these explicit jumps, and walking regressions must never use the tool to bypass routes.

### Camera

- Static-first in every mode: manual drag eases to a bounded target, follow is gentle, the explorer stays visible, map bounds hold, and **manual zoom is disabled in all modes** (Issue #30).
- Connected pilgrimage scales: ordinary outdoor terrain, towns, outdoor ruins and architecture **0.8** from the first frame; authored wide/plain vantages **0.6**; cliff/cloud ridge **0.46**; capital/citadel **0.38**; Reduced Motion **0.6**; all with spatial/temporal hysteresis and regional entry/exit dwell rather than zooming around single objects. Real interiors may use **1.35** when implemented (there are none now); outdoor structures and monoliths never trigger a close zoom.
- The connected pilgrimage's default follower is the improved **composed follower** (Issue #108), also used by `?camera=deadzone`. `?camera=directional` keeps the #96/#101 comparison (direction-sensitive viewport-relative lead grown through a five-tile smoothstep, bounded catch-up scaled with pace). In every follower, a manually panned view is held until the traveller catches its forward side, and short taps do not recenter.
- Old atlas/maze/classic/prototype framing, regional scales and speeds are unchanged.

### Screen-switching atlas (default `./`)

- 100 boards (10×10), each a 15×15 grid with a common isotropic viewport fit and 560 ms transitions. It starts at the central (4,5) watershed-wheel. The original 33 boards (21 ported regions) remain alongside 67 authored boards and 11 original sky compositions; all ten northern boards have authored sky bearings. Ledgers: [FIXED-SCREEN-BRANCHES](docs/FIXED-SCREEN-BRANCHES.md), [FIXED-GRAND-JOURNEY](docs/FIXED-GRAND-JOURNEY.md), [FIXED-HUNDRED-ATLAS](docs/FIXED-HUNDRED-ATLAS.md), [FIXED-CONNECTED-GEOGRAPHY](docs/FIXED-CONNECTED-GEOGRAPHY.md), [FIXED-DEFAULT-AREAS](docs/FIXED-DEFAULT-AREAS.md).
- Real tap/path walking with source-correct collision (original solids and renderers at the same scale). Shared offset and split bands form the seams of the new terrain; every lane, physical fault, water and solid foot is preserved, and the diagonal fault is walked around its upper tip, never bridged by connectivity repair. Water, ditches, faults and solids are never used as rescue floor.
- The original world is kept in memory: returning from the atlas restores its safe occupied cell, held camera and previous track, discarding stale routes and input.
- Portrait-first layering: objects in front, walkable ground, natural surroundings filling non-walkable cells, then a layered regional panorama in front of the sky. Portrait views show short receding paths at real northern exits rather than full-size slices of neighbouring boards; wide views retain the neighbouring country. Where no neighbour is drawn, the board's own ground and surroundings run on past its edges as a fading mirror, and the two boards of a slide stay solid while passing, the lower one in front ([TRAVEL-SEAMS](docs/FIXED-TRAVEL-SEAMS.md)). Atlas-only trees use stable leaf/branch shapes, sort their crowns by trunk foot, and only the canopy over a person or exit becomes translucent ([WOODLAND-FRAMING](docs/FIXED-WOODLAND-FRAMING.md)).
- Courtyard floors belong to the ground layer; their columns sort separately by their feet. Sprite contours/light exclude faint cast shadows, and effect padding must contain the full moving shape ([OBJECT-SHAPES](docs/FIXED-OBJECT-SHAPES.md)). For atlas-only structural repairs and local material drawings see [MATERIALS](docs/FIXED-MATERIALS.md).
- Atlas look (producer chat 2026-11-14): chic, quietly graded land below the far panorama (`gradeLand`) and a clear, beautiful sky — translucent day light, emotional dusk afterglow, night stars and far home lights (`drawSkyAir`, `drawNightLights` in `fixed-sky.js`). Pixel art stays unsmoothed.
- The atlas has 44 residents across 43 boards: short, individually authored two-line conversations (`fixed-people.js`). New residents are placed after features without changing terrain; quiet plains and the closed court remain unpopulated ([PEOPLE](docs/FIXED-PEOPLE.md)).
- Optional distant destinations live inside the paper map and queue only the next real exit, with no goal/history storage or travel HUD. Portrait backgrounds reserve more open sky while keeping the walking board's scale/position; panorama/sky/night lights share their horizon ([ADVENTURE-SKY](docs/FIXED-ADVENTURE-SKY.md)).
- Walking feel (producer chat 2026-12-24, [WALKING-FEEL](docs/FIXED-WALKING-FEEL.md)): routes keep the shortest cost with the fewest turns and step around residents (`steadyPath`); the traveller faces and strides in four directions; corners are rounded in drawing only. A finger kept down leads the traveller straight toward it and across boards until it is lifted, and two direction keys walk a diagonal (`fixed-walk.js`); both keep to legal neighbouring cells, body clearance and the 5.7 field pace. Only that finger, a key held in the crossing direction since before a slide, and a tap in its second half carry into the arriving board; all other input is dropped. Refused taps get a brief ground mark, never text. A far board tapped on the map walks to the next real exit only. Still land, sky and finished drawings are kept as pictures under a memory budget; anything that moves is drawn live.
- The closed court keeps its quiet state.
- 88 boards carry seeded, physically honest playful landforms that are rejected whenever any lane, doorstep or person would be cut off. No items, quests, scores or saved progress.

### Music and audio

- All **110** original pieces survive with their IDs and exact score/event hashes (the first 68 are the classic library). The sound room lists all 110.
- Atlas music follows **20 contiguous areas** (`fixed-areas.js`), with **one representative piece per area from the producer's ten favourites** (human instruction 2026-11-17; [FIXED-FAVOURITE-MUSIC](docs/FIXED-FAVOURITE-MUSIC.md)). The piece continues across boards and prolonged listening inside an area, and changes only at area edges. All 41 map-touching area pairs have distinct cues; all 37 actual walking borders also change lead instrument or metre. All 110 pieces remain in the sound room with their original IDs/scores.
- The connected pilgrimage retains its energetic mountain/canyon/mesa/grass cues (53:1–54:2). The atlas's former full-library field placement and 4–7-piece rotation are superseded by the favourite selection above.
- BGM defaults OFF, SFX ON; player BGM/SFX preferences and volumes persist independently. Audio never blocks movement. Avoid abrupt gain discontinuities, timer starvation and click/pop regressions; keep continuous release/crossfade.

### Product boundaries

- Independent storage namespace `tidal-atlas:`; no shared data with SRPG or ARPG; renames never silently change persistent keys.
- The optional world studies and vistas give story inspiration without deciding the open mythology ([WORLD-STUDIES](docs/WORLD-STUDIES.md)); do not add mythology answers without approval.
- No combat, quests, savegame, monetization or inherited SRPG 4-phase rules; never present them as features.
- No runtime dependencies/CDNs or audio downloads. Support GitHub Pages at a repository-relative path. All assets are original or expressly ported and checked into this repo.

## 4. Commands and file map

- `npm run check` verifies JavaScript parsing and deterministic tests on Node 22+.
- `npm run dev` serves http://127.0.0.1:4173. `npm run test:browser` runs all Chromium checks (after a temporary local Playwright install); CI shards them into `BROWSER_GROUP=core|landscapes|journey|fixed|atlas`, and the `browser` aggregate succeeds only when every group does.
- No release build or generated `dist/`; Pages serves the repository root as static ES modules. Do not copy ARPG build rules or SRPG turn-phase invariants into this game.
- Tests never add public debug APIs to the product or move the traveller directly; browser checks walk with real input, and original walking regressions are never replaced by warps.
- `game.js`: input, world switching, Canvas and camera integration. `world.js` / `silk-world.js`: classic data and pathfinding. `pilgrimage-world.js` / `pilgrimage-art.js`: the connected pilgrimage. `fixed-*.js`: the screen-switching atlas (`fixed-nature-art.js` owns its plants and woodland site retouches). `camera-limits.js`: camera bounds. `music.js`, `zone-music.js`, `audio.js`, `silk-music.js`, `journey-music.js`: audio. `prototype-world.js`: Small Journey filter (no separate save namespace). Full map: [DESIGN](docs/DESIGN.md) and the implementation boundaries in [DEVELOPMENT](docs/DEVELOPMENT.md).

## 5. Records and handoff

Leave the PR, the tested commit SHA and the evidence for the next AI. Physical iPhone/Safari, listening by ear, independent audit and human aesthetic acceptance stay **unverified** until someone has actually done them.
