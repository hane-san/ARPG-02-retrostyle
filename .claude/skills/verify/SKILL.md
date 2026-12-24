---
name: verify
description: ARPG-02-retrostyle（潮環）の変更を、実際に歩いて確かめる手順。画面の絵・地形・出口・人・会話・音楽・地図・カメラを変えたあと、コミットの前、「動作確認して」「スマホで見て」「スクショ見せて」と言われたときに使う。PRの監督は steward。
---

# 歩いて確かめる

検査が通ることと、旅として気持ちよいことは別である。変えた画面まで実際に行き、スマートフォンの幅で見るところまで行う。

## 準備

Projects のスレッドなど、リポジトリのフックが動かない場所もあるので、変数が空なら自分で入れる。

```bash
[ -d node_modules/playwright ] || npm install --no-save --package-lock=false playwright@1.57.0
export CHROMIUM_EXECUTABLE=${CHROMIUM_EXECUTABLE:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome | sort -V | tail -1)}
```

## 変えたものに合う確かめ方

まず `npm run check`（約1分）。続けて、関係するまとまりだけを `BROWSER_GROUP=<名前> npm run test:browser` で実行する。サーバーは検査が自分で立てる（4173番。`npm run dev` と同時に動かさない）。

| 変えたもの | まとまり |
|---|---|
| 入口・画面の配置・指のカメラ・音の負荷・以前の世界 | `core` |
| 空・西と南東の景観・巡礼 | `landscapes` |
| 小さな旅・タップでの移動・迷路 | `journey` |
| 固定画面の絵・人・物・道 | `fixed` |
| 100枚の地図・つながり・地理 | `atlas` |

まとまりは CI でも並んで走る。手元では関係する一つに絞り、全部を回すのは CI に任せる。

## 触る

使い捨てのスクリプトを `/tmp/look.mjs` に置く。

```js
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
const root = '<リポジトリ>', {chromium} = createRequire(root + '/')('playwright');
const {walkFixedBrowser} = await import(root + '/tests/fixed-route.mjs');
const server = spawn('python3', ['-m', 'http.server', '4290', '--bind', '127.0.0.1'], {cwd: root, stdio: 'ignore'});
await new Promise(ok => setTimeout(ok, 1000));
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE, args: ['--no-sandbox', '--disable-dev-shm-usage']});
const page = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.clock.install(); await page.goto('http://127.0.0.1:4290/');
await page.locator('#fixedCanvas').waitFor({state: 'visible'}); await page.clock.runFor(4000);
await walkFixedBrowser(page, 'hearth');                        // 画面の id。出口を順にタップして歩いて行く
await page.clock.runFor(1500); await page.screenshot({path: '/tmp/look.png'});         // 必ず目で見る
console.log(await page.locator('#zoneName').textContent(), errors);
await browser.close(); server.kill();
```

## 壊しにいく

変えた所について、うまくいく歩き方のほかに、困る歩き方を二つ三つ試す。

- 出口・水・裂け目・物の上を続けてタップする、歩いている途中で行き先を変える
- 画面が切り替わる最中のタップ、地図を開いたままの移動、行ってすぐ戻る
- 幅320と横向き（844×390）
- 音を入れて同じ地域の中を歩く：曲が頭から鳴り直さないか。違う地域では変わるか

## 報告

実行したことと見えた結果をPRに書く。落ちたら、直す前にエラーをそのまま示し、検査を緩めない。iPhone 実機・実際の音・旅の気分は確かめられないので、未検証と書く。
