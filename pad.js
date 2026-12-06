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
      '.amss-pad{position:fixed;left:0;right:0;bottom:0;z-index:1000;',
      'touch-action:none;user-select:none;-webkit-user-select:none;',
      '-webkit-touch-callout:none;overscroll-behavior:none;}',
      '.amss-pad-body{background:#6E2C33;color:#f0e6d8;',
      'border-radius:14px 14px 0 0;margin:0 auto;max-width:720px;',
      'padding:12px 14px calc(12px + env(safe-area-inset-bottom,0px));',
      'display:flex;align-items:center;justify-content:space-between;gap:10px;',
      'box-shadow:inset 0 2px 0 rgba(255,255,255,.14),0 -6px 18px rgba(0,0,0,.35);',
      'min-height:168px;box-sizing:border-box;}',
      '.amss-pad-dpad{position:relative;width:132px;height:132px;flex:0 0 132px;',
      'touch-action:none;}',
      '.amss-pad-well{position:absolute;inset:0;border-radius:50%;',
      'background:#2a2424;box-shadow:inset 0 3px 8px rgba(0,0,0,.55);}',
      '.amss-pad-plus{position:absolute;left:50%;top:50%;width:44px;height:132px;',
      'margin-left:-22px;margin-top:-66px;background:#1a1a1a;border-radius:6px;}',
      '.amss-pad-plus:after{content:"";position:absolute;left:50%;top:50%;',
      'width:132px;height:44px;margin-left:-66px;margin-top:-22px;',
      'background:#1a1a1a;border-radius:6px;}',
      '.amss-pad-nub{position:absolute;left:50%;top:50%;width:28px;height:28px;',
      'margin-left:-14px;margin-top:-14px;border-radius:50%;',
      'background:#111;box-shadow:inset 0 1px 2px rgba(255,255,255,.15);z-index:1;}',
      '.amss-pad-mid{display:flex;flex-direction:column;align-items:center;gap:10px;',
      'flex:1 1 auto;min-width:0;}',
      '.amss-pad-rect{min-width:72px;min-height:44px;padding:0 12px;',
      'border:0;border-radius:8px;background:#2b2b2b;color:#cfc6b8;',
      'font:700 11px/1 system-ui,sans-serif;letter-spacing:.04em;',
      'box-shadow:inset 0 -2px 0 rgba(0,0,0,.4),0 1px 0 rgba(255,255,255,.12);',
      'touch-action:none;cursor:pointer;}',
      '.amss-pad-rect[data-down="1"]{transform:translateY(1px);background:#1a1a1a;}',
      '.amss-pad-ab{display:flex;align-items:center;gap:12px;flex:0 0 auto;',
      'padding-right:4px;}',
      '.amss-pad-round{width:56px;height:56px;min-width:44px;min-height:44px;',
      'border:0;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e8786a,#c4473a 58%,#8e2e28);',
      'color:#4a1410;font:700 16px/56px system-ui,sans-serif;text-align:center;',
      'box-shadow:inset 0 3px 0 rgba(255,255,255,.25),0 3px 0 #6a1f1a;',
      'touch-action:none;cursor:pointer;padding:0;}',
      '.amss-pad-round[data-down="1"]{transform:translateY(2px);box-shadow:inset 0 2px 4px rgba(0,0,0,.4);}',
      '.amss-pad-b{order:0;}',
      '.amss-pad-a{order:1;}',
      '@media (orientation:landscape) and (max-height:500px){',
      '.amss-pad-body{min-height:140px;padding:8px 16px calc(8px + env(safe-area-inset-bottom,0px));}',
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
        '<div class="amss-pad-dpad" data-dpad="1" aria-label="方向">' +
          '<div class="amss-pad-well"></div>' +
          '<div class="amss-pad-plus"></div>' +
          '<div class="amss-pad-nub"></div>' +
        '</div>' +
        '<div class="amss-pad-mid">' +
          '<button type="button" class="amss-pad-rect" data-btn="SELECT">セレクト</button>' +
          '<button type="button" class="amss-pad-rect" data-btn="START">スタート</button>' +
        '</div>' +
        '<div class="amss-pad-ab">' +
          '<button type="button" class="amss-pad-round amss-pad-b" data-btn="B">B</button>' +
          '<button type="button" class="amss-pad-round amss-pad-a" data-btn="A">A</button>' +
        '</div>' +
      '</div>';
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
        pointerDownBtn(ev.pointerId, norm(t.getAttribute('data-btn')));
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
