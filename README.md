# Amss ゲーム部品（画面コントローラーと土台）

簡単なゲームを作るときに使い回す、画面上のコントローラーと、ゲームの土台です。外部ライブラリは使いません。見た目は1980年代の据え置き機を参考にした色と形だけです。特定のメーカーの名称・ロゴ・刻印は使っていません。

## 入っているもの

- `pad.js` … 十字キー（斜めも可）、A、B、スタート、セレクト
- `engine.js` … 画面の拡大（`scale:'pixel'` は整数倍、`scale:'fit'` は画面いっぱい・縦横の比は保つ）、60fps のループ、シーン、点数、一時停止、当たり判定、効果音、画面タップ
- `index.html` … 試し画面・ひとっとび・もぐたたを選ぶ入り口
- `site-config.js` … 一覧ページのお問い合わせ窓口（URL と表示の ON/OFF）
- `demo.html` … コントローラーの試し画面（四角が動く）
- `jump.html` … 「ひとっとび」。穴を跳んで越える横スクロール、1ステージ
- `mogura.html` … 「もぐたた」。3×3 の穴の、もぐらたたき。制限時間 30 秒

このリポジトリは公開されています。GitHub Pages（https://yattinams-design.github.io/amss-games/）で遊べます。

一覧ページのフッターに「ご意見・お問い合わせ」があります。送り先の URL と表示の ON/OFF は `site-config.js` の `AmssSite.contact` で切り替えます。

## 操作

| ボタン | キーボード | ゲームパッド（標準） |
| --- | --- | --- |
| 上下左右 | 矢印キー、または WASD | 十字ボタン、または左スティック |
| A | Z | 南ボタン（0）または西（2） |
| B | X | 東ボタン（1）または北（3） |
| スタート | Enter | Start（9） |
| セレクト | Shift | Select / Back（8） |

携帯では、画面の下にコントローラーが付きます。親指で押せる大きさ（48px 以上）にしてあり、縦持ちでも横持ちでも収まるようにしています。複数の指で同時に押せます（右を押しながら A、など）。十字キーの上で指を滑らせると、方向が変わります。対応している端末では、押したときに短く振動します。ゲーム画面の上では、指でなぞっても画面が動かないようにしてあります（ページ全体の拡大は、ブラウザの設定で使えます）。

## コントローラーの組み込み方

HTML に `pad.js` を読み、取り付けるだけです。

```html
<script src="pad.js"></script>
<script>
  const pad = Amss.pad(); // 省略すると文書の本体に付く

  // いま押されているか
  if (pad.isDown('A')) { /* ジャンプなど */ }

  // 押したとき・離したとき
  pad.on('press', (btn) => { console.log('押した', btn); });
  pad.on('release', (btn) => { console.log('離した', btn); });

  // 全部の状態
  const s = pad.state();
  // { UP, DOWN, LEFT, RIGHT, A, B, START, SELECT }
</script>
```

試し方は、同じフォルダの `index.html` をブラウザで開いて、遊んでみたいものを選んでください。`demo.html` では、十字キーで四角が動き、A で跳び、B で色が変わり、スタートで一時停止します。

## ソフトの作り方

`pad.js` のあとに `engine.js` を読み、`Amss.game({ init, update, draw })` で1枚のファイルに書けます。論理解像度（既定は 256×240）を拡大して描きます。`scale:'pixel'` は整数倍、`scale:'fit'` は画面いっぱいに合わせます（縦横の比は保ち、`image-rendering` は pixelated なので、ドット絵はぼけにくいままです）。携帯では `fit` が既定です。パソコンの広い画面では、指定が無ければ `pixel` です。更新は固定 60fps です。スタートを押すと、遊ぶ画面では一時停止します。画面を直接タップした位置は、そのフレームの `g.taps` に入ります。

```html
<script src="pad.js"></script>
<script src="engine.js"></script>
<script>
  Amss.game({
    width: 256,
    height: 240,
    scale: 'fit', // または 'pixel'
    storageKey: 'my-game-hi',
    init(g) { g.player = { x: 20, y: 100, w: 12, h: 16 }; g.goto('play'); },
    update(dt, g) {
      if (g.isDown('RIGHT')) g.player.x += 80 * dt;
      if (g.pressed('A')) { g.player.vy = -200; g.sfx('pip'); }
      if (g.hit(g.player, g.goal)) { g.addScore(100); g.goto('clear'); g.sfx('paa'); }
    },
    draw(ctx, g) {
      ctx.fillStyle = '#7BA3C9';
      ctx.fillRect(0, 0, g.width, g.height);
      ctx.fillStyle = '#2A9D8F';
      ctx.fillRect(g.player.x, g.player.y, g.player.w, g.player.h);
    }
  });
</script>
```

土台が用意している主な道具:

- `g.goto('title'|'play'|'clear'|…)` … シーンの切り替え
- `g.isDown('A')` / `g.pressed('A')` … 押しっぱなし / そのフレームで押した
- `g.hit(a, b)` … 四角同士の当たり判定（`x, y, w, h`）
- `g.score` / `g.addScore(n)` / `g.hiScore` … 点数と、最高点の保存（localStorage）
- `g.sfx('pip'|'bon'|'paa'|'pon')` … 短い効果音（音のファイルは使いません）
- `g.paused` … スタートでの一時停止（遊ぶ画面のとき）
- `g.taps` … そのフレームに画面をタップした位置（論理座標 `{x, y}` の配列）
- `g.setScaleMode('fit'|'pixel')` … 拡大の仕方を途中で変える

実物の短い例が `jump.html`（およそ 132 行）と `mogura.html`（およそ 132 行）です。キャラクターはどちらもオリジナルです。「ひとっとび」は穴に落ちたらやり直し、はたに着いたらクリアします。「もぐたた」は十字キーで狙い、A または穴のタップでたたき、30 秒で時間切れです。だんだん速くなります。

## 新しいソフトを頭で頼むときの言い方の例

何を作るか・誰がどこで遊ぶか・どこまでで完成かを、一言ずつ入れると伝わりやすいです。

1. 「スマホのブラウザで遊べる、もぐらたたきを作って。穴は3×3で、30秒で何匹たたけたかを数えて、最後に点数を出す。だんだん速くして。まず1画面だけ動く物を見せて」
2. 「横に進むジャンプゲームを、自分たちで考えたキャラで、1ステージだけ作って。携帯のブラウザで遊べて、穴に落ちたらやり直し、はたに着いたらクリア。ログインなし、広告なし。まず動く物を見せて」
3. 「上から落ちてくる果物を左右に動かして受け取るゲームを作って。取りこぼしたら終わり、同じ種類を続けて取ると点が多い。パソコンとスマホのブラウザで、保存は最高点だけ。まず動く最小版を見せて」

## 試験の走らせ方

このフォルダで次を実行します。

```
npm install
npx playwright install chromium
npm test
```

既存の操作に加え、拡大の `fit` と `pixel` の大きさ、もぐたたの起動・たたくと点が入ること・時間切れ・タップでたたけることを確かめます。携帯の大きさ（390×844）のスクリーンショットは `screenshots/` に保存されます。

## 作者

Amss Team
