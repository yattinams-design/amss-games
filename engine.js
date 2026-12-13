/**
 * Amss ゲーム土台（外部ライブラリなし）
 * 拡大（pixel=整数倍 / fit=画面いっぱい・比は保つ）、固定 60fps、シーン、点数、一時停止、当たり判定、効果音。
 */
(function (root) {
  'use strict';

  var Amss = root.Amss || (root.Amss = {});
  var DT = 1 / 60;
  var STYLE_ID = 'amss-game-style';

  function injectStyle() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    var el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = [
      '.amss-game-root{position:fixed;inset:0;background:#141414;display:flex;',
      'flex-direction:column;overflow:hidden;}',
      '.amss-game-back{flex:0 0 auto;display:flex;align-items:center;min-height:48px;background:#141414;}',
      '.amss-game-back a{display:inline-flex;align-items:center;min-height:48px;padding:0 16px;',
      'color:#f0e6d8;font:700 15px/1 system-ui,sans-serif;text-decoration:none;border-radius:8px;}',
      '.amss-game-back a:focus-visible{outline:3px solid #f0d77a;outline-offset:-3px;}',
      '.amss-game-stage{flex:1 1 auto;min-height:0;display:flex;align-items:center;',
      'justify-content:center;background:#0d0d0d;}',
      '.amss-game-stage canvas{image-rendering:pixelated;image-rendering:crisp-edges;',
      'display:block;background:#000;}',
      '.amss-sound-toggle{display:inline-flex;align-items:center;justify-content:center;',
      'min-width:48px;min-height:44px;margin:2px 8px 2px auto;padding:0 14px;border:2px solid #f0e6d8;',
      'border-radius:8px;background:rgba(255,255,255,.08);color:#f0e6d8;font:700 15px/1 system-ui,sans-serif;',
      'cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;}',
      '.amss-sound-toggle[aria-pressed="true"]{border-style:dashed;opacity:.85;}',
      '.amss-sound-toggle:focus-visible{outline:3px solid #f0d77a;outline-offset:-3px;}'
    ].join('');
    document.head.appendChild(el);
  }

  function hit(a, b) {
    if (!a || !b) return false;
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  Amss.hit = hit;

  function isPhone(root) {
    var n = root.navigator || {};
    if ((n.maxTouchPoints || 0) > 0) return true;
    try {
      if (root.matchMedia && root.matchMedia('(pointer: coarse)').matches) return true;
    } catch (e) { /* 未対応 */ }
    if ((root.innerWidth || 0) <= 600) return true;
    return false;
  }

  function resolveScaleMode(opts, root) {
    if (opts && (opts.scale === 'pixel' || opts.scale === 'fit')) return opts.scale;
    return isPhone(root) ? 'fit' : 'pixel';
  }

  function getAudio(game) {
    if (!game._ac) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      game._ac = new AC();
    }
    if (game._ac.state === 'suspended') {
      game._ac.resume().catch(function () {});
    }
    return game._ac;
  }

  /* 効果音の ON / OFF（localStorage に保存。読めなくても落ちない） */
  var SOUND_KEY = 'amss-games-sound';
  var soundMemory = null; // 保存できない環境でも、そのページの間は覚えておく
  function soundMuted() {
    if (soundMemory !== null) return soundMemory;
    try { return root.localStorage.getItem(SOUND_KEY) === 'off'; } catch (e) { return false; }
  }
  function setSoundMuted(v) {
    soundMemory = !!v;
    try { root.localStorage.setItem(SOUND_KEY, v ? 'off' : 'on'); soundMemory = null; } catch (e) { /* 保存できなくても動く */ }
  }

  function sfx(game, name) {
    if (soundMuted()) return;
    var ac = getAudio(game);
    if (!ac) return;
    var o = ac.createOscillator();
    var g = ac.createGain();
    o.connect(g);
    g.connect(ac.destination);
    var now = ac.currentTime;
    var type = 'square';
    var freq = 880;
    var dur = 0.09;
    var vol = 0.12;
    if (name === 'bon') { type = 'triangle'; freq = 140; dur = 0.16; vol = 0.18; }
    else if (name === 'paa') { type = 'square'; freq = 523; dur = 0.22; vol = 0.14; }
    else if (name === 'pon') { type = 'square'; freq = 330; dur = 0.12; vol = 0.12; }
    else { name = 'pip'; type = 'square'; freq = 880; dur = 0.08; vol = 0.12; }
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    if (name === 'paa') {
      o.frequency.setValueAtTime(523, now);
      o.frequency.setValueAtTime(659, now + 0.08);
      o.frequency.setValueAtTime(784, now + 0.15);
    }
    if (name === 'bon') {
      o.frequency.exponentialRampToValueAtTime(60, now + dur);
    }
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.start(now);
    o.stop(now + dur + 0.01);
  }

  /**
   * ゲームを始める。
   * 使い方: Amss.game({ init, update, draw, width, height })
   */
  Amss.game = function (opts) {
    opts = opts || {};
    injectStyle();

    var width = opts.width || 256;
    var height = opts.height || 240;
    var storageKey = opts.storageKey || 'amss-game-hiscore';
    var mountPad = opts.pad !== false;

    var rootEl = document.createElement('div');
    rootEl.className = 'amss-game-root';
    var stage = document.createElement('div');
    stage.className = 'amss-game-stage';
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.setAttribute('aria-label', opts.title || 'ゲーム画面');
    stage.appendChild(canvas);
    if (opts.back !== false) {
      var back = document.createElement('div');
      back.className = 'amss-game-back';
      var backLink = document.createElement('a');
      backLink.setAttribute('href', opts.backHref || 'index.html');
      backLink.textContent = '← ゲーム一覧へ';
      back.appendChild(backLink);
      var soundBtn = document.createElement('button');
      soundBtn.type = 'button';
      soundBtn.className = 'amss-sound-toggle';
      var labelSound = function () {
        var m = soundMuted();
        soundBtn.textContent = m ? '🔇 音 OFF' : '🔊 音 ON';
        soundBtn.setAttribute('aria-pressed', m ? 'true' : 'false');
        soundBtn.setAttribute('aria-label', m ? '音 OFF（押すと音を出します）' : '音 ON（押すと音を消します）');
      };
      labelSound();
      soundBtn.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
      soundBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var was = soundMuted();
        setSoundMuted(!was);
        labelSound();
        if (was) sfx(game, 'pon'); // 音を戻したときは短い音で知らせる
      });
      back.appendChild(soundBtn);
      rootEl.appendChild(back);
    }
    rootEl.appendChild(stage);
    (opts.parent ? (typeof opts.parent === 'string' ? document.querySelector(opts.parent) : opts.parent) : document.body)
      .appendChild(rootEl);

    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    var pad = null;
    if (mountPad && typeof Amss.pad === 'function') {
      pad = Amss.pad(rootEl, opts.padOptions || {});
    }

    function loadHi() {
      try {
        var n = parseInt(root.localStorage.getItem(storageKey) || '0', 10);
        return isNaN(n) ? 0 : n;
      } catch (e) { return 0; }
    }

    function saveHi(n) {
      try { root.localStorage.setItem(storageKey, String(n)); } catch (e) { /* プライベートモードなど */ }
    }

    var justPressed = {};
    var justReleased = {};
    var justTaps = [];

    if (pad) {
      pad.on('press', function (btn) { justPressed[btn] = true; });
      pad.on('release', function (btn) { justReleased[btn] = true; });
    }

    var game = {
      width: width,
      height: height,
      canvas: canvas,
      ctx: ctx,
      pad: pad,
      scene: 'title',
      score: 0,
      hiScore: loadHi(),
      paused: false,
      scale: 1,
      scaleMode: resolveScaleMode(opts, root),
      cssWidth: width,
      cssHeight: height,
      taps: [],
      time: 0,
      hit: hit,
      sfx: function (name) { sfx(game, name); },
      isDown: function (btn) { return !!(pad && pad.isDown(btn)); },
      pressed: function (btn) { return !!justPressed[String(btn).toUpperCase()]; },
      released: function (btn) { return !!justReleased[String(btn).toUpperCase()]; },
      addScore: function (n) {
        game.score += n;
        if (game.score > game.hiScore) {
          game.hiScore = game.score;
          saveHi(game.hiScore);
        }
      },
      resetScore: function () { game.score = 0; },
      goto: function (name) {
        game.scene = name;
        if (name === 'play') game.paused = false;
        if (typeof opts.onScene === 'function') opts.onScene(name, game);
      },
      resize: resize,
      advance: advance,
      setManual: setManual,
      setScaleMode: setScaleMode,
      destroy: destroy
    };

    function padHeight() {
      if (!pad || !pad.element) return 0;
      return pad.element.getBoundingClientRect().height || 0;
    }

    function resize() {
      /* 操作盤の高さぶんだけゲーム画面を上にずらし、ボタンに隠れないようにする */
      if (pad && pad.element) rootEl.style.bottom = padHeight() + 'px';
      var maxW = stage.clientWidth || root.innerWidth || width;
      var maxH = stage.clientHeight || (root.innerHeight - padHeight()) || height;
      var raw = Math.min(maxW / width, maxH / height);
      var scale = game.scaleMode === 'fit'
        ? Math.max(0.1, raw)
        : Math.max(1, Math.floor(raw));
      game.scale = scale;
      game.cssWidth = width * scale;
      game.cssHeight = height * scale;
      canvas.style.width = game.cssWidth + 'px';
      canvas.style.height = game.cssHeight + 'px';
      canvas.style.imageRendering = 'pixelated';
      ctx.imageSmoothingEnabled = false;
    }

    function beginFrameInputs() {
      // justPressed は前フレームの入力イベントで溜まっている
    }

    function endFrameInputs() {
      justPressed = {};
      justReleased = {};
      justTaps = [];
      game.taps = [];
    }

    function updateFrame(dt) {
      game.taps = justTaps;
      if (game.scene === 'play' && game.pressed('START') && opts.pauseOnStart !== false) {
        game.paused = !game.paused;
        if (game.paused) game.sfx('pon');
        else game.sfx('pip');
      }
      if (!(game.paused && game.scene === 'play')) {
        game.time += dt;
        if (typeof opts.update === 'function') opts.update(dt, game);
      }
    }

    function drawFrame() {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, width, height);
      if (typeof opts.draw === 'function') opts.draw(ctx, game);
      if (game.paused && game.scene === 'play') {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#fff';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('一時停止', width / 2, height / 2);
        ctx.font = '8px sans-serif';
        ctx.fillText('スタートで再開', width / 2, height / 2 + 14);
        ctx.textAlign = 'left';
      }
    }

    var acc = 0;
    var last = (root.performance && performance.now()) || 0;
    var running = true;
    var raf = 0;

    function frame(now) {
      if (!running) return;
      raf = root.requestAnimationFrame(frame);
      var t = now || ((root.performance && performance.now()) || last);
      var delta = (t - last) / 1000;
      last = t;
      if (game.manual) { drawFrame(); return; }
      if (delta > 0.25) delta = 0.25;
      acc += delta;
      var steps = 0;
      while (acc >= DT && steps < 5) {
        updateFrame(DT);
        endFrameInputs();
        acc -= DT;
        steps++;
      }
      drawFrame();
    }

    function advance(n) {
      n = n == null ? 1 : n;
      for (var i = 0; i < n; i++) {
        updateFrame(DT);
        endFrameInputs();
      }
      drawFrame();
    }

    function onFirstInput() { if (!soundMuted()) getAudio(game); }
    function onResize() { resize(); }

    function setManual(on) {
      game.manual = !!on;
    }

    function setScaleMode(mode) {
      game.scaleMode = mode === 'pixel' ? 'pixel' : 'fit';
      resize();
    }

    function onCanvasPointer(ev) {
      if (ev.button != null && ev.button !== 0) return;
      var r = canvas.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      var x = (ev.clientX - r.left) / r.width * width;
      var y = (ev.clientY - r.top) / r.height * height;
      if (x < 0 || y < 0 || x > width || y > height) return;
      ev.preventDefault();
      justTaps.push({ x: x, y: y });
      if (!soundMuted()) getAudio(game);
    }

    function destroy() {
      running = false;
      if (raf) root.cancelAnimationFrame(raf);
      root.removeEventListener('resize', onResize);
      rootEl.removeEventListener('pointerdown', onFirstInput);
      document.removeEventListener('keydown', onFirstInput);
      canvas.removeEventListener('pointerdown', onCanvasPointer);
      if (pad && pad.destroy) pad.destroy();
      if (rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
    }

    void beginFrameInputs;

    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', onCanvasPointer);
    root.addEventListener('resize', onResize);
    rootEl.addEventListener('pointerdown', onFirstInput);
    document.addEventListener('keydown', onFirstInput);

    if (typeof opts.init === 'function') opts.init(game);
    resize();
    last = (root.performance && performance.now()) || 0;
    raf = root.requestAnimationFrame(frame);

    root.__game = game;
    return game;
  };
})(typeof window !== 'undefined' ? window : globalThis);
