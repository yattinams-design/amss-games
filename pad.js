/**
 * Amss 画面コントローラー（外部ライブラリなし）
 * 十字キー・A・B・スタート・セレクト。タッチ・キーボード・ゲームパッド対応。
 * 特定メーカーの名称・ロゴ・刻印は使いません。
 */
(function (root) {
  'use strict';

  var Amss = root.Amss || (root.Amss = {});
  var BUTTONS = ['UP', 'DOWN', 'LEFT', 'RIGHT', 'A', 'B', 'START', 'SELECT'];
  var STYLE_ID = 'amss-pad-style';

  var KEY_MAP = {
    ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
    w: 'UP', W: 'UP', a: 'LEFT', A: 'LEFT', s: 'DOWN', S: 'DOWN', d: 'RIGHT', D: 'RIGHT',
    z: 'A', Z: 'A', x: 'B', X: 'B',
    Enter: 'START', Shift: 'SELECT', ShiftLeft: 'SELECT', ShiftRight: 'SELECT'
  };

  function injectStyle() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      /* 操作盤の土台：画面下に固定。親指で押しやすい大きさ・間隔にそろえる */
      '.amss-pad{position:fixed;left:0;right:0;bottom:0;z-index:1000;',
      'touch-action:none;user-select:none;-webkit-user-select:none;',
      '-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:none;}',
      '.amss-pad button{-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;',
      'user-select:none;-webkit-user-select:none;touch-action:none;font-family:system-ui,sans-serif;}',
      '.amss-pad-body{background:#6E2C33;color:#f0e6d8;',
      'border-radius:14px 14px 0 0;margin:0 auto;max-width:720px;',
      'padding:10px 14px calc(14px + env(safe-area-inset-bottom,0px));',
      'display:grid;grid-template-columns:auto 1fr auto;',
      'grid-template-areas:"sys sys sys" "dpad . ab";row-gap:12px;align-items:center;',
      'box-shadow:inset 0 2px 0 rgba(255,255,255,.14),0 -6px 18px rgba(0,0,0,.35);',
      'box-sizing:border-box;}',
      /* 十字キー 140px */
      '.amss-pad-dpad{grid-area:dpad;position:relative;width:140px;height:140px;touch-action:none;}',
      '.amss-pad-well{position:absolute;inset:0;border-radius:50%;',
      'background:#2a2424;box-shadow:inset 0 3px 8px rgba(0,0,0,.55);}',
      '.amss-pad-plus{position:absolute;left:50%;top:50%;width:54px;height:140px;',
      'margin-left:-27px;margin-top:-70px;background:#1a1a1a;border-radius:8px;}',
      '.amss-pad-plus:after{content:"";position:absolute;left:50%;top:50%;',
      'width:140px;height:54px;margin-left:-70px;margin-top:-27px;',
      'background:#1a1a1a;border-radius:8px;}',
      '.amss-pad-nub{position:absolute;left:50%;top:50%;width:32px;height:32px;',
      'margin-left:-16px;margin-top:-16px;border-radius:50%;',
      'background:#111;box-shadow:inset 0 1px 2px rgba(255,255,255,.15);z-index:1;}',
      /* スタート／セレクトは上の段へ。A・B から離して押し間違いを防ぐ */
      '.amss-pad-mid{grid-area:sys;display:flex;justify-content:center;gap:16px;}',
      '.amss-pad-rect{min-width:104px;min-height:48px;padding:0 14px;',
      'border:0;border-radius:10px;background:#2b2b2b;color:#e4dccf;',
      'font:700 14px/1 system-ui,sans-serif;letter-spacing:.04em;',
      'box-shadow:inset 0 -2px 0 rgba(0,0,0,.4),0 1px 0 rgba(255,255,255,.12);',
      'cursor:pointer;}',
      '.amss-pad-rect[data-down="1"]{transform:translateY(2px);background:#111;color:#fff;box-shadow:inset 0 2px 5px rgba(0,0,0,.6);}',
      /* A・B：直径76px、横の間隔20px、Aを上・Bを下に段差。親指の弧に沿う並び */
      '.amss-pad-ab{grid-area:ab;position:relative;width:172px;height:128px;}',
      '.amss-pad-round{position:absolute;width:76px;height:76px;',
      'border:0;border-radius:50%;color:#fff;cursor:pointer;padding:0;',
      'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;',
      'transition:transform .04s,box-shadow .04s,filter .04s;}',
      '.amss-pad-round:after{content:"";position:absolute;inset:-4px;border-radius:50%;}',
      '.amss-pad-letter{font-size:28px;font-weight:800;line-height:1;text-shadow:0 1px 0 rgba(0,0,0,.35);pointer-events:none;}',
      '.amss-pad-cap{font-size:12px;font-weight:700;line-height:1;letter-spacing:0;pointer-events:none;min-height:12px;}',
      '.amss-pad-a{left:96px;top:0;background:radial-gradient(circle at 35% 30%,#f07a52,#d4472b 58%,#9c2f1c);',
      'box-shadow:inset 0 3px 0 rgba(255,255,255,.28),0 4px 0 #5e170c;}',
      '.amss-pad-b{left:0;top:52px;background:radial-gradient(circle at 35% 30%,#5f93ee,#2f66cf 58%,#1d428f);',
      'box-shadow:inset 0 3px 0 rgba(255,255,255,.28),0 4px 0 #112a5e;}',
      '.amss-pad-round[data-down="1"]{transform:translateY(4px) scale(.94);filter:brightness(1.25);',
      'box-shadow:inset 0 3px 8px rgba(0,0,0,.45),0 0 0 4px rgba(255,255,255,.85);}',
      '.amss-pad-unused{opacity:.38;filter:saturate(.5);}',
      '@media (max-width:359px){',
      '.amss-pad-body{padding-left:10px;padding-right:10px;}',
      '.amss-pad-dpad{width:116px;height:116px;}',
      '.amss-pad-plus{width:46px;height:116px;margin-left:-23px;margin-top:-58px;}',
      '.amss-pad-plus:after{width:116px;height:46px;margin-left:-58px;margin-top:-23px;}',
      '.amss-pad-ab{width:156px;height:116px;}',
      '.amss-pad-round{width:68px;height:68px;}',
      '.amss-pad-a{left:88px;}.amss-pad-b{top:48px;}',
      '}',
      '@media (orientation:landscape) and (max-height:500px){',
      '.amss-pad-body{grid-template-columns:auto 1fr auto;grid-template-areas:"dpad sys ab";row-gap:0;',
      'padding:8px 16px calc(8px + env(safe-area-inset-bottom,0px));}',
      '.amss-pad-mid{flex-direction:column;align-items:center;gap:12px;}',
      '.amss-pad-dpad{width:124px;height:124px;}',
      '.amss-pad-plus{width:48px;height:124px;margin-left:-24px;margin-top:-62px;}',
      '.amss-pad-plus:after{width:124px;height:48px;margin-left:-62px;margin-top:-24px;}',
      '.amss-pad-ab{width:164px;height:116px;}',
      '.amss-pad-round{width:68px;height:68px;}',
      '.amss-pad-a{left:96px;}.amss-pad-b{top:48px;}',
      '}'
    ].join('');
    var el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = css;
    document.head.appendChild(el);
  }

  function emptyState() {
    var s = {};
    for (var i = 0; i < BUTTONS.length; i++) s[BUTTONS[i]] = false;
    return s;
  }

  function norm(name) {
    if (!name) return '';
    return String(name).toUpperCase();
  }

  function vibrate() {
    try {
      if (root.navigator && typeof root.navigator.vibrate === 'function') {
        root.navigator.vibrate(12);
      }
    } catch (e) { /* 非対応端末では何もしない */ }
  }

  function dirsFromPoint(clientX, clientY, rect) {
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var dx = clientX - cx;
    var dy = clientY - cy;
    var dead = Math.min(rect.width, rect.height) * 0.16;
    var out = { UP: false, DOWN: false, LEFT: false, RIGHT: false };
    if (dx * dx + dy * dy < dead * dead) return out;
    if (Math.abs(dx) >= Math.abs(dy) * 0.38) {
      if (dx > 0) out.RIGHT = true;
      if (dx < 0) out.LEFT = true;
    }
    if (Math.abs(dy) >= Math.abs(dx) * 0.38) {
      if (dy > 0) out.DOWN = true;
      if (dy < 0) out.UP = true;
    }
    return out;
  }

  /**
   * コントローラーを取り付ける。
   * @param {Element|string} [target] 親要素、またはセレクタ。省略時は document.body
   * @param {object} [opts]
   * @returns {object} pad API
   */
  Amss.pad = function (target, opts) {
    opts = opts || {};
    injectStyle();

    var parent = target;
    if (typeof target === 'string') parent = document.querySelector(target);
    if (!parent) parent = document.body;

    var state = emptyState();
    var sources = { key: emptyState(), pointer: emptyState(), gamepad: emptyState() };
    var listeners = { press: [], release: [] };
    var pointers = {}; // pointerId -> { kind:'btn'|'dpad', btn?, dirs? }
    var keyHeld = {};
    var destroyed = false;
    var raf = 0;

    var rootEl = document.createElement('div');
    rootEl.className = 'amss-pad';
    rootEl.setAttribute('role', 'group');
    rootEl.setAttribute('aria-label', 'ゲーム用コントローラー');
    rootEl.innerHTML =
      '<div class="amss-pad-body">' +
        '<div class="amss-pad-mid">' +
          '<button type="button" class="amss-pad-rect" data-btn="SELECT">セレクト</button>' +
          '<button type="button" class="amss-pad-rect" data-btn="START">スタート</button>' +
        '</div>' +
        '<div class="amss-pad-dpad" data-dpad="1" aria-label="方向">' +
          '<div class="amss-pad-well"></div>' +
          '<div class="amss-pad-plus"></div>' +
          '<div class="amss-pad-nub"></div>' +
        '</div>' +
        '<div class="amss-pad-ab">' +
          '<button type="button" class="amss-pad-round amss-pad-b" data-btn="B"><span class="amss-pad-letter">B</span><span class="amss-pad-cap"></span></button>' +
          '<button type="button" class="amss-pad-round amss-pad-a" data-btn="A"><span class="amss-pad-letter">A</span><span class="amss-pad-cap"></span></button>' +
        '</div>' +
      '</div>';
    /* 役割名（A=ジャンプ など）と、使わないボタンの薄表示 */
    var labels = opts.labels || {};
    var unused = {};
    (opts.unused || []).forEach(function (n) { unused[norm(n)] = true; });
    ['A', 'B'].forEach(function (n) {
      var b = rootEl.querySelector('[data-btn="' + n + '"]');
      if (!b) return;
      var cap = b.querySelector('.amss-pad-cap');
      if (labels[n]) {
        cap.textContent = String(labels[n]);
        b.setAttribute('aria-label', n + ' ' + labels[n]);
      }
      if (unused[n]) {
        b.classList.add('amss-pad-unused');
        b.setAttribute('aria-disabled', 'true');
      }
    });
    parent.appendChild(rootEl);

    var dpadEl = rootEl.querySelector('[data-dpad]');

    function emit(type, btn) {
      var list = listeners[type] || [];
      for (var i = 0; i < list.length; i++) {
        try { list[i](btn); } catch (e) { /* 呼び出し側の例外はコントローラーを止めない */ }
      }
    }

    function recompute(btn) {
      var down = !!(sources.key[btn] || sources.pointer[btn] || sources.gamepad[btn]);
      if (down === state[btn]) return;
      state[btn] = down;
      var vis = rootEl.querySelector('[data-btn="' + btn + '"]');
      if (vis) vis.setAttribute('data-down', down ? '1' : '0');
      if (down) emit('press', btn);
      else emit('release', btn);
    }

    function setSource(src, btn, down) {
      btn = norm(btn);
      if (BUTTONS.indexOf(btn) < 0) return;
      if (sources[src][btn] === down) return;
      sources[src][btn] = down;
      recompute(btn);
    }


    function applyPointerDirs() {
      var merged = { UP: false, DOWN: false, LEFT: false, RIGHT: false };
      Object.keys(pointers).forEach(function (id) {
        var p = pointers[id];
        if (p.kind === 'dpad' && p.dirs) {
          ['UP', 'DOWN', 'LEFT', 'RIGHT'].forEach(function (d) {
            if (p.dirs[d]) merged[d] = true;
          });
        }
      });
      ['UP', 'DOWN', 'LEFT', 'RIGHT'].forEach(function (d) {
        setSource('pointer', d, merged[d]);
      });
    }

    function pointerDownBtn(id, btn) {
      if (pointers[id] && pointers[id].kind === 'btn') {
        setSource('pointer', pointers[id].btn, false);
      }
      pointers[id] = { kind: 'btn', btn: btn };
      var already = false;
      Object.keys(pointers).forEach(function (k) {
        if (k !== String(id) && pointers[k].kind === 'btn' && pointers[k].btn === btn) already = true;
      });
      if (!sources.pointer[btn]) vibrate();
      if (!already) setSource('pointer', btn, true);
    }

    function pointerUp(id) {
      var p = pointers[id];
      if (!p) return;
      delete pointers[id];
      if (p.kind === 'btn') {
        var still = false;
        Object.keys(pointers).forEach(function (k) {
          if (pointers[k].kind === 'btn' && pointers[k].btn === p.btn) still = true;
        });
        if (!still) setSource('pointer', p.btn, false);
      } else if (p.kind === 'dpad') {
        applyPointerDirs();
      }
    }

    function onPointerDown(ev) {
      if (destroyed) return;
      if (ev.button != null && ev.button !== 0) return;
      var t = ev.target && ev.target.closest ? ev.target.closest('[data-btn],[data-dpad]') : null;
      if (!t || !rootEl.contains(t)) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (rootEl.setPointerCapture && ev.pointerId != null) {
        try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (e) { /* 古い環境 */ }
      }
      if (t.getAttribute('data-dpad')) {
        var wasEmpty = Object.keys(pointers).every(function (k) { return pointers[k].kind !== 'dpad'; });
        pointers[ev.pointerId] = {
          kind: 'dpad',
          dirs: dirsFromPoint(ev.clientX, ev.clientY, dpadEl.getBoundingClientRect())
        };
        if (wasEmpty) vibrate();
        applyPointerDirs();
      } else {
        var bn = norm(t.getAttribute('data-btn'));
        if (unused[bn]) return; /* 使わないボタンは反応させない */
        pointerDownBtn(ev.pointerId, bn);
      }
    }

    function onPointerMove(ev) {
      if (destroyed) return;
      var p = pointers[ev.pointerId];
      if (!p) return;
      ev.preventDefault();
      if (p.kind === 'dpad') {
        p.dirs = dirsFromPoint(ev.clientX, ev.clientY, dpadEl.getBoundingClientRect());
        applyPointerDirs();
      }
    }

    function onPointerUp(ev) {
      if (destroyed) return;
      if (pointers[ev.pointerId]) ev.preventDefault();
      pointerUp(ev.pointerId);
    }

    function isTypingTarget(el) {
      if (!el) return false;
      var tag = (el.tagName || '').toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
    }

    function keyName(ev) {
      if (ev.key === 'Shift' || ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') return 'SELECT';
      return KEY_MAP[ev.key] || KEY_MAP[ev.code] || null;
    }

    function onKeyDown(ev) {
      if (destroyed || isTypingTarget(ev.target)) return;
      var btn = keyName(ev);
      if (!btn) return;
      ev.preventDefault();
      if (keyHeld[btn]) {
        setSource('key', btn, true);
        return;
      }
      keyHeld[btn] = true;
      setSource('key', btn, true);
    }

    function onKeyUp(ev) {
      if (destroyed) return;
      var btn = keyName(ev);
      if (!btn) return;
      ev.preventDefault();
      // 左右 Shift のどちらかが残っていればセレクトは離さない
      if (btn === 'SELECT' && ev.type === 'keyup') {
        // もう一方の Shift が押されていれば維持
      }
      keyHeld[btn] = false;
      setSource('key', btn, false);
    }

    function pollGamepad() {
      if (destroyed) return;
      raf = root.requestAnimationFrame(pollGamepad);
      var pads = (root.navigator && root.navigator.getGamepads) ? root.navigator.getGamepads() : [];
      var g = null;
      for (var i = 0; i < pads.length; i++) {
        if (pads[i]) { g = pads[i]; break; }
      }
      var next = emptyState();
      if (g) {
        var b = g.buttons || [];
        var ax = g.axes || [];
        function pressed(idx) { return b[idx] && (b[idx].pressed || b[idx].value > 0.5); }
        if (pressed(0) || pressed(2)) next.A = true; // 南 / 西
        if (pressed(1) || pressed(3)) next.B = true; // 東 / 北
        if (pressed(8) || pressed(6)) next.SELECT = true;
        if (pressed(9) || pressed(7)) next.START = true;
        if (pressed(12) || ax[1] < -0.5 || ax[3] < -0.5) next.UP = true;
        if (pressed(13) || ax[1] > 0.5 || ax[3] > 0.5) next.DOWN = true;
        if (pressed(14) || ax[0] < -0.5 || ax[2] < -0.5) next.LEFT = true;
        if (pressed(15) || ax[0] > 0.5 || ax[2] > 0.5) next.RIGHT = true;
      }
      BUTTONS.forEach(function (btn) {
        setSource('gamepad', btn, next[btn]);
      });
    }

    function onGesture(ev) { ev.preventDefault(); }

    var eventOpts = { passive: false };
    rootEl.addEventListener('pointerdown', onPointerDown, eventOpts);
    rootEl.addEventListener('pointermove', onPointerMove, eventOpts);
    rootEl.addEventListener('pointerup', onPointerUp, eventOpts);
    rootEl.addEventListener('pointercancel', onPointerUp, eventOpts);
    rootEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('keydown', onKeyDown, eventOpts);
    document.addEventListener('keyup', onKeyUp, eventOpts);
    document.addEventListener('gesturestart', onGesture, eventOpts);
    raf = root.requestAnimationFrame(pollGamepad);

    var api = {
      isDown: function (btn) {
        return !!state[norm(btn)];
      },
      on: function (type, fn) {
        if (!listeners[type]) listeners[type] = [];
        if (typeof fn === 'function') listeners[type].push(fn);
        return api;
      },
      off: function (type, fn) {
        if (!listeners[type]) return api;
        listeners[type] = listeners[type].filter(function (f) { return f !== fn; });
        return api;
      },
      state: function () {
        var copy = {};
        BUTTONS.forEach(function (b) { copy[b] = !!state[b]; });
        return copy;
      },
      element: rootEl,
      buttons: BUTTONS.slice(),
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        rootEl.removeEventListener('pointerdown', onPointerDown, eventOpts);
        rootEl.removeEventListener('pointermove', onPointerMove, eventOpts);
        rootEl.removeEventListener('pointerup', onPointerUp, eventOpts);
        rootEl.removeEventListener('pointercancel', onPointerUp, eventOpts);
        document.removeEventListener('keydown', onKeyDown, eventOpts);
        document.removeEventListener('keyup', onKeyUp, eventOpts);
        document.removeEventListener('gesturestart', onGesture, eventOpts);
        if (raf) root.cancelAnimationFrame(raf);
        if (rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
      }
    };

    return api;
  };
})(typeof window !== 'undefined' ? window : globalThis);
