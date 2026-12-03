(function () {
  'use strict';

  const COURSES = {
    // ticket = 食べ放題チケット代。出題リストで試算し、ミスなし毎秒4打でほぼ元が取れる金額にしている
    nami:     { name: '並',   time: 60,  ticket: 14000, pools: ['short', 'short', 'mid'],        speed: 0.50 },
    oomori:   { name: '大盛', time: 90,  ticket: 19000, pools: ['short', 'mid', 'mid', 'long'], speed: 0.44 },
    tokumori: { name: '特盛', time: 120, ticket: 23000, pools: ['mid', 'long', 'long'],          speed: 0.38 },
  };

  // 1杯の値段（言葉の長さで決まる）
  const PRICE = { short: 500, mid: 800, long: 1200 };

  // ミスなしで打ち続けたときのトッピングサービス（1杯ごとに加算）
  function topping(combo) {
    if (combo >= 50) return { name: 'チャーシュー増し', yen: 200 };
    if (combo >= 30) return { name: '味玉サービス', yen: 100 };
    if (combo >= 10) return { name: 'ねぎ増し', yen: 50 };
    return null;
  }

  // 称号：食べた金額 ÷ チケット代 で判定
  const RANKS = [
    [0, '見習い'], [0.3, '皿洗い'], [0.5, '麺上げ担当'], [0.75, '仕込み番'],
    [1.0, '常連さん'], [1.25, '店主も驚く客'], [1.5, '大食い名人'], [2.0, '麺神'],
  ];

  function yen(n) { return n.toLocaleString() + '円'; }

  const $ = function (id) { return document.getElementById(id); };
  const screens = { title: $('screen-title'), play: $('screen-play'), result: $('screen-result') };

  // ---------- 保存（使えない環境でも落ちないように） ----------
  const store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* noop */ } },
  };

  // ---------- 効果音（WebAudioで生成。音源ファイル不要） ----------
  let soundOn = store.get('ramenda-sound') !== 'off';
  let actx = null;
  function beep(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      g.gain.value = vol || 0.04;
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { /* noop */ }
  }
  const sfx = {
    key:  function () { beep(880, 0.04, 'square', 0.025); },
    miss: function () { beep(140, 0.12, 'sawtooth', 0.05); },
    clear: function () { beep(660, 0.08, 'triangle', 0.08); setTimeout(function () { beep(990, 0.12, 'triangle', 0.08); }, 70); },
    lost: function () { beep(220, 0.25, 'triangle', 0.06); },
    end:  function () { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { beep(f, 0.18, 'triangle', 0.08); }, i * 120); }); },
  };

  const soundBtn = $('sound-toggle');
  function renderSound() {
    soundBtn.textContent = soundOn ? '音 ON' : '音 OFF';
    soundBtn.setAttribute('aria-pressed', String(soundOn));
  }
  soundBtn.addEventListener('click', function () {
    soundOn = !soundOn;
    store.set('ramenda-sound', soundOn ? 'on' : 'off');
    renderSound();
  });
  renderSound();

  // ---------- 状態 ----------
  let state = null;
  let current = 'title';
  let lastCourse = 'oomori';

  function show(name) {
    Object.keys(screens).forEach(function (k) { screens[k].classList.toggle('is-active', k === name); });
    current = name;
  }

  function pickWord(course) {
    const key = course.pools[Math.floor(Math.random() * course.pools.length)];
    let w = null;
    // 4回に1回くらいは、組み合わせで作る「注文文」を出す（毎回ちがう文になる）
    if (key !== 'short' && Math.random() < 0.25) {
      for (let i = 0; i < 10 && !w; i++) {
        const o = WORDS.makeOrder();
        if (o.bucket === key && state.recent.indexOf(o.word[1]) === -1) w = o.word;
      }
    }
    if (!w) {
      const pool = WORDS[key];
      do { w = pool[Math.floor(Math.random() * pool.length)]; }
      while (state.recent.indexOf(w[1]) !== -1 && pool.length > 40);
    }
    state.recent.push(w[1]);
    if (state.recent.length > 40) state.recent.shift();
    state.wordPrice = PRICE[key];
    return w;
  }

  function nextBowl() {
    const w = pickWord(state.course);
    state.word = w;
    state.matcher = new Romaji.Matcher(w[1]);
    const len = Romaji.defaultRoma(w[1]).length;
    state.bowlDur = (2.2 + len * state.course.speed) * 1000;
    state.bowlStart = performance.now();
    $('word-disp').textContent = w[0];
    $('word-kana').textContent = w[1];
    $('price-tag').textContent = yen(state.wordPrice);
    renderRoma();
  }

  function renderRoma() {
    const el = $('word-roma');
    el.querySelector('.typed').textContent = state.matcher.typed;
    el.querySelector('.rest').textContent = state.matcher.rest();
  }

  function start(key) {
    const course = COURSES[key];
    lastCourse = key;
    state = {
      course: course, key: key, recent: [],
      eaten: 0, bowls: 0, lost: 0, keys: 0, miss: 0, combo: 0, maxCombo: 0,
      startAt: performance.now(), endAt: performance.now() + course.time * 1000,
      typingMs: 0, running: true,
    };
    $('hud-time').textContent = course.time;
    updateHud();
    show('play');
    nextBowl();
    requestAnimationFrame(loop);
  }

  function updateHud() {
    $('hud-bowls').textContent = state.bowls;
    $('hud-combo').textContent = state.combo;
    $('hud-score').textContent = yen(state.eaten);
  }

  function popGain(text) {
    const g = $('gain');
    g.textContent = text;
    g.classList.remove('go');
    void g.offsetWidth;
    g.classList.add('go');
  }

  function flash(cls) {
    const f = $('flash');
    f.className = 'flash ' + cls;
    void f.offsetWidth;
    f.classList.add('go');
  }

  function loop(now) {
    if (!state || !state.running) return;
    const left = Math.max(0, state.endAt - now);
    $('hud-time').textContent = Math.ceil(left / 1000);
    $('timebar').style.transform = 'scaleX(' + (left / (state.course.time * 1000)) + ')';

    const p = Math.min(1, (now - state.bowlStart) / state.bowlDur);
    const lane = $('lane');
    const bowl = $('bowl');
    const x = (1 - p) * (lane.clientWidth + bowl.clientWidth) - bowl.clientWidth;
    bowl.style.transform = 'translateX(' + x + 'px)';

    if (p >= 1) {
      state.lost++;
      state.combo = 0;
      sfx.lost();
      flash('lost');
      updateHud();
      nextBowl();
    }
    if (left <= 0) { finish(); return; }
    requestAnimationFrame(loop);
  }

  function onKey(e) {
    if (current === 'title') {
      if (e.key === '1') start('nami');
      else if (e.key === '2') start('oomori');
      else if (e.key === '3') start('tokumori');
      return;
    }
    if (current === 'result') {
      if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); start(lastCourse); }
      else if (e.key === 'Escape') show('title');
      return;
    }
    if (current !== 'play' || !state.running) return;

    if (e.key === 'Escape') { state.running = false; show('title'); return; }
    if (e.isComposing || e.key === 'Process' || e.keyCode === 229) {
      $('ime-warn').hidden = false;
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === ' ') { e.preventDefault(); return; }
    if (k.length !== 1 || !/[a-zA-Z\-]/.test(k)) return;
    e.preventDefault();
    $('ime-warn').hidden = true;

    const r = state.matcher.input(k);
    if (r === 'miss') {
      state.miss++;
      state.combo = 0;
      sfx.miss();
      flash('miss');
      updateHud();
      return;
    }
    state.keys++;
    state.combo++;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    sfx.key();
    if (r === 'done') {
      const t = topping(state.combo);
      const gain = state.wordPrice + (t ? t.yen : 0);
      state.eaten += gain;
      state.bowls++;
      popGain('+' + yen(gain) + (t ? '（' + t.name + '）' : ''));
      sfx.clear();
      flash('clear');
      updateHud();
      nextBowl();
      return;
    }
    renderRoma();
    updateHud();
  }

  function finish() {
    state.running = false;
    sfx.end();
    const s = state;
    const sec = s.course.time;
    const total = s.keys + s.miss;
    const acc = total ? (s.keys / total) * 100 : 0;
    const speed = s.keys / sec;
    const ratio = s.eaten / s.course.ticket;
    let rank = RANKS[0][1];
    RANKS.forEach(function (r) { if (ratio >= r[0]) rank = r[1]; });
    const diff = s.eaten - s.course.ticket;
    const verdict = diff >= 0 ? yen(diff) + ' お得！' : yen(-diff) + ' 損…';

    const bestKey = 'ramenda-yen-best-' + s.key;
    const prev = parseInt(store.get(bestKey) || '0', 10);
    const isNew = s.eaten > prev;
    if (isNew) store.set(bestKey, String(s.eaten));

    $('r-course').textContent = s.course.name;
    $('r-rank').textContent = '称号：' + rank;
    $('r-score').textContent = s.eaten.toLocaleString();
    $('r-ticket').textContent = 'チケット代 ' + yen(s.course.ticket) + ' → ';
    $('r-verdict').textContent = verdict;
    $('r-verdict').className = diff >= 0 ? 'is-plus' : 'is-minus';
    $('r-best').textContent = isNew ? '自己ベスト更新！' : '自己ベスト ' + yen(prev) + '分';
    $('r-best').classList.toggle('is-new', isNew);
    $('r-bowls').textContent = s.bowls + ' 杯';
    $('r-missed').textContent = s.lost + ' 杯';
    $('r-keys').textContent = s.keys + ' 回';
    $('r-miss').textContent = s.miss + ' 回';
    $('r-acc').textContent = acc.toFixed(1) + ' %';
    $('r-speed').textContent = speed.toFixed(1) + ' 回/秒';

    const text = 'ラーメン打【' + s.course.name + 'コース ' + yen(s.course.ticket) + '】で' + s.bowls + '杯・' +
      yen(s.eaten) + '分を完食！ ' + verdict + ' 称号「' + rank + '」';
    const url = location.origin + location.pathname;
    $('btn-share').href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) +
      '&url=' + encodeURIComponent(url) + '&hashtags=' + encodeURIComponent('ラーメン打');
    show('result');
  }

  document.querySelectorAll('.course').forEach(function (b) {
    b.addEventListener('click', function () { start(b.dataset.course); b.blur(); });
  });
  $('btn-retry').addEventListener('click', function (e) { e.currentTarget.blur(); start(lastCourse); });
  $('btn-menu').addEventListener('click', function () { show('title'); });
  document.addEventListener('keydown', onKey);
})();
