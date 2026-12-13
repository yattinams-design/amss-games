/**
 * Amss 共通効果音（sound.js）
 * - Web Audio API だけで鳴らす。音声ファイルは使わないので、オフラインでも鳴る。
 * - 音色はやわらかい正弦波を中心に、こもった三角波・軽い雑音を少し混ぜた「丸い」音。音量は控えめ。
 * - 効果音の種類: tap（タップ・移動）/ select（選ぶ）/ ok（正解・得点）/ star（集めた）/
 *   miss（ミス・進めない）/ undo（戻す・やり直す）/ start（開始・次へ）/ clear（クリア・ファンファーレ）/ end（終了）
 * - 設計: 音色の表（RECIPES）と再生（play）を分け、種類を足すときは表に1行足すだけ（Strategy）。
 *   音の出口は master 1本にまとめ、ミュートは master の音量で一括して切り替える（Facade）。
 *   AudioContext は1つだけ作る（Singleton）。
 * - ミュート設定は localStorage（amss-games-sound）に保存。読めなくても落ちない。
 * - 「音 ON / 音 OFF」ボタンを「← ゲーム一覧へ」の並びに自動で置く（48px 以上）。
 */
(function (root) {
  'use strict';
  if (root.AmssSound) return;

  var KEY = 'amss-games-sound';
  var MASTER = 0.5; // 全体の音量（控えめ）
  var ac = null, master = null, noiseBuf = null;
  var muted = false;
  try { muted = root.localStorage.getItem(KEY) === 'off'; } catch (e) { muted = false; }

  // 音色の表。notes: [開始(秒), 周波数(Hz), 長さ(秒), 波形, 音量, 終わりの周波数(任意)]
  var RECIPES = {
    tap:    { notes: [[0, 660, 0.08, 'sine', 0.22]] },
    select: { notes: [[0, 523, 0.07, 'sine', 0.2], [0.05, 784, 0.09, 'sine', 0.18]] },
    ok:     { notes: [[0, 659, 0.1, 'sine', 0.22], [0.08, 988, 0.16, 'sine', 0.2]] },
    star:   { notes: [[0, 1047, 0.07, 'sine', 0.16], [0.06, 1319, 0.18, 'sine', 0.16]] },
    miss:   { notes: [[0, 294, 0.16, 'triangle', 0.26, 233]] },
    undo:   { notes: [[0, 440, 0.12, 'sine', 0.2, 330]] },
    start:  { notes: [[0, 392, 0.09, 'sine', 0.2], [0.08, 587, 0.14, 'sine', 0.2]] },
    clear:  { notes: [[0, 523, 0.14, 'sine', 0.22], [0.12, 659, 0.14, 'sine', 0.22],
                      [0.24, 784, 0.14, 'sine', 0.22], [0.36, 1047, 0.42, 'sine', 0.24],
                      [0.36, 659, 0.42, 'triangle', 0.1]] },
    end:    { notes: [[0, 440, 0.16, 'sine', 0.2], [0.14, 349, 0.3, 'sine', 0.2]] },
    // 灯台通信など、番号ごとに高さを変える音（option = 1〜4）
    lamp:   { notes: [[0, 0, 0.32, 'sine', 0.24]], scale: [392, 494, 587, 659] }
  };

  var log = []; // 試験用：呼ばれた効果音の記録（最大50件）

  function context() {
    if (!ac) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try {
        ac = new AC();
        master = ac.createGain();
        master.gain.value = muted ? 0 : MASTER;
        // 高い音を少し丸める
        var tone = ac.createBiquadFilter();
        tone.type = 'lowpass';
        tone.frequency.value = 3200;
        tone.Q.value = 0.5;
        master.connect(tone);
        tone.connect(ac.destination);
      } catch (e) { ac = null; return null; }
    }
    if (ac.state === 'suspended' || ac.state === 'interrupted') {
      try { var p = ac.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* 無視 */ }
    }
    return ac;
  }

  function note(freq, start, dur, type, vol, endFreq) {
    var o = ac.createOscillator();
    var g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, start);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    // 立ち上がりをゆるやかにして「プツッ」という雑音を出さない
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g);
    g.connect(master);
    o.start(start);
    o.stop(start + dur + 0.03);
  }

  function play(name, option) {
    name = RECIPES[name] ? name : 'tap';
    var entry = { name: name, option: option == null ? null : option, muted: muted, played: false };
    log.push(entry);
    if (log.length > 50) log.shift();
    if (muted) return false;
    var c = context();
    if (!c) return false;
    try {
      var r = RECIPES[name];
      var now = c.currentTime + 0.005;
      for (var i = 0; i < r.notes.length; i++) {
        var n = r.notes[i];
        var f = n[1];
        if (r.scale) {
          var k = Math.max(1, Math.min(r.scale.length, Number(option) || 1));
          f = r.scale[k - 1];
        }
        note(f, now + n[0], n[2], n[3], n[4], n[5]);
      }
      entry.played = true;
      return true;
    } catch (e) { return false; }
  }

  function setMuted(v) {
    muted = !!v;
    try { root.localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (e) { /* 保存できなくても動く */ }
    if (master) { try { master.gain.value = muted ? 0 : MASTER; } catch (e) { /* 無視 */ } }
    updateButtons();
    try {
      root.dispatchEvent(new CustomEvent('amsssoundchange', { detail: { muted: muted } }));
    } catch (e) { /* 古い環境 */ }
  }

  // ---- 音 ON / 音 OFF ボタン ----
  var STYLE_ID = 'amss-sound-style';
  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      /* 並びの高さに影響しないよう、どのページでも絶対配置で「← ゲーム一覧へ」と同じ行の右端に置く */
      '.amss-sound-toggle{position:absolute;z-index:6;display:inline-flex;align-items:center;justify-content:center;gap:.3em;',
      'min-width:48px;min-height:48px;padding:0 14px;margin:0;border:2px solid currentColor;',
      'border-radius:.6rem;background:rgba(127,127,127,.16);color:inherit;font:700 1rem/1 system-ui,sans-serif;',
      'cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;}',
      '.amss-sound-toggle[aria-pressed="true"]{opacity:.85;border-style:dashed;}',
      '.amss-sound-toggle:focus-visible{outline:3px solid #f0b84a;outline-offset:2px;}',
    ].join('');
    document.head.appendChild(st);
  }

  function label(btn) {
    btn.textContent = muted ? '🔇 音 OFF' : '🔊 音 ON';
    btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    btn.setAttribute('aria-label', muted ? '音 OFF（押すと音を出します）' : '音 ON（押すと音を消します）');
    btn.title = muted ? '音を出す' : '音を消す';
  }
  function updateButtons() {
    var list = document.querySelectorAll('.amss-sound-toggle');
    for (var i = 0; i < list.length; i++) label(list[i]);
  }

  function mountButton() {
    if (document.querySelector('.amss-sound-toggle')) return;
    injectStyle();
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'amss-sound-toggle';
    label(btn);
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var wasMuted = muted;
      setMuted(!muted);
      if (wasMuted) play('select'); // 音を戻したときは短い音で知らせる
    });
    // ボタンを押した指でも音の準備をする
    btn.addEventListener('pointerdown', function () { if (!muted) context(); });

    function placeBy(anchor, container) {
      // anchor と同じ行の右端へ。container を基準にする
      var cs = root.getComputedStyle(container);
      if (cs.position === 'static') container.style.position = 'relative';
      container.appendChild(btn);
      var ar = anchor.getBoundingClientRect();
      var cr = container.getBoundingClientRect();
      var top = ar.top - cr.top - container.clientTop + (ar.height - btn.getBoundingClientRect().height) / 2;
      btn.style.top = Math.max(0, Math.round(top)) + 'px';
      var rightEdge = cr.right - container.clientLeft;
      var padRight = parseFloat(cs.paddingRight) || 0;
      btn.style.right = Math.max(0, Math.round(cr.right - (cr.left + container.clientLeft + container.clientWidth - padRight))) + 'px';
    }
    var back = document.querySelector('.amss-game-back');
    if (back) {
      btn.style.position = 'static';
      btn.style.margin = '2px 8px 2px auto';
      btn.style.minHeight = '44px';
      btn.style.color = '#f0e6d8';
      back.appendChild(btn);
      return;
    }
    var link = document.querySelector('a.amss-back');
    if (link) {
      var anchor = link;
      var container;
      if (root.getComputedStyle(link).position === 'absolute' || root.getComputedStyle(link).position === 'fixed') {
        container = document.body;
      } else {
        container = link.parentNode;
      }
      placeBy(anchor, container);
      var redo = function () { placeBy(anchor, container); };
      root.addEventListener('resize', redo);
      root.addEventListener('load', redo);
      return;
    }
    btn.style.top = '4px';
    btn.style.right = '8px';
    document.body.appendChild(btn);
  }

  // ---- 最初の操作で AudioContext を使えるようにする（iOS / Android / PC） ----
  function unlock() {
    if (!muted) context();
    else if (!ac) { /* ミュート中は作らない */ }
  }
  ['pointerdown', 'touchend', 'mousedown', 'keydown'].forEach(function (t) {
    document.addEventListener(t, unlock, { capture: true, passive: true });
  });

  root.AmssSound = {
    play: play,
    isMuted: function () { return muted; },
    setMuted: setMuted,
    toggle: function () { setMuted(!muted); return muted; },
    unlock: unlock,
    names: Object.keys(RECIPES),
    _log: log,
    _context: function () { return ac; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountButton);
  else mountButton();
})(typeof window !== 'undefined' ? window : globalThis);
