// ローマ字入力判定エンジン
// ひらがな文字列に対して、複数のローマ字表記（shi/si, tsu/tu, n/nn など）を受け付ける。
(function (global) {
  'use strict';

  // 1文字のかな → ローマ字候補（先頭がガイド表示に使われる）
  const SINGLE = {
    'あ': ['a'], 'い': ['i', 'yi'], 'う': ['u', 'wu', 'whu'], 'え': ['e'], 'お': ['o'],
    'か': ['ka', 'ca'], 'き': ['ki'], 'く': ['ku', 'cu', 'qu'], 'け': ['ke'], 'こ': ['ko', 'co'],
    'さ': ['sa'], 'し': ['shi', 'si', 'ci'], 'す': ['su'], 'せ': ['se', 'ce'], 'そ': ['so'],
    'た': ['ta'], 'ち': ['chi', 'ti'], 'つ': ['tsu', 'tu'], 'て': ['te'], 'と': ['to'],
    'な': ['na'], 'に': ['ni'], 'ぬ': ['nu'], 'ね': ['ne'], 'の': ['no'],
    'は': ['ha'], 'ひ': ['hi'], 'ふ': ['fu', 'hu'], 'へ': ['he'], 'ほ': ['ho'],
    'ま': ['ma'], 'み': ['mi'], 'む': ['mu'], 'め': ['me'], 'も': ['mo'],
    'や': ['ya'], 'ゆ': ['yu'], 'よ': ['yo'],
    'ら': ['ra'], 'り': ['ri'], 'る': ['ru'], 'れ': ['re'], 'ろ': ['ro'],
    'わ': ['wa'], 'を': ['wo'],
    'が': ['ga'], 'ぎ': ['gi'], 'ぐ': ['gu'], 'げ': ['ge'], 'ご': ['go'],
    'ざ': ['za'], 'じ': ['ji', 'zi'], 'ず': ['zu'], 'ぜ': ['ze'], 'ぞ': ['zo'],
    'だ': ['da'], 'ぢ': ['di'], 'づ': ['du'], 'で': ['de'], 'ど': ['do'],
    'ば': ['ba'], 'び': ['bi'], 'ぶ': ['bu'], 'べ': ['be'], 'ぼ': ['bo'],
    'ぱ': ['pa'], 'ぴ': ['pi'], 'ぷ': ['pu'], 'ぺ': ['pe'], 'ぽ': ['po'],
    'ゔ': ['vu'],
    'ぁ': ['xa', 'la'], 'ぃ': ['xi', 'li', 'xyi', 'lyi'], 'ぅ': ['xu', 'lu'],
    'ぇ': ['xe', 'le', 'xye', 'lye'], 'ぉ': ['xo', 'lo'],
    'ゃ': ['xya', 'lya'], 'ゅ': ['xyu', 'lyu'], 'ょ': ['xyo', 'lyo'],
    'ゎ': ['xwa', 'lwa'],
    'っ': ['xtu', 'ltu', 'xtsu', 'ltsu'],
    'ー': ['-'],
  };

  // 2文字のかな（拗音など）→ ローマ字候補
  const DOUBLE = {};
  const yoon = {
    'き': 'ky', 'ぎ': 'gy', 'に': 'ny', 'ひ': 'hy', 'び': 'by', 'ぴ': 'py',
    'み': 'my', 'り': 'ry', 'ぢ': 'dy',
  };
  Object.keys(yoon).forEach(function (k) {
    const p = yoon[k];
    DOUBLE[k + 'ゃ'] = [p + 'a'];
    DOUBLE[k + 'ぃ'] = [p + 'i'];
    DOUBLE[k + 'ゅ'] = [p + 'u'];
    DOUBLE[k + 'ぇ'] = [p + 'e'];
    DOUBLE[k + 'ょ'] = [p + 'o'];
  });
  Object.assign(DOUBLE, {
    'しゃ': ['sha', 'sya'], 'しぃ': ['syi'], 'しゅ': ['shu', 'syu'], 'しぇ': ['she', 'sye'], 'しょ': ['sho', 'syo'],
    'じゃ': ['ja', 'jya', 'zya'], 'じぃ': ['jyi', 'zyi'], 'じゅ': ['ju', 'jyu', 'zyu'], 'じぇ': ['je', 'jye', 'zye'], 'じょ': ['jo', 'jyo', 'zyo'],
    'ちゃ': ['cha', 'tya', 'cya'], 'ちぃ': ['tyi', 'cyi'], 'ちゅ': ['chu', 'tyu', 'cyu'], 'ちぇ': ['che', 'tye', 'cye'], 'ちょ': ['cho', 'tyo', 'cyo'],
    'てぃ': ['thi'], 'てゅ': ['thu'], 'でぃ': ['dhi'], 'でゅ': ['dhu'],
    'とぅ': ['twu'], 'どぅ': ['dwu'],
    'ふぁ': ['fa', 'fwa'], 'ふぃ': ['fi', 'fyi'], 'ふぇ': ['fe', 'fye'], 'ふぉ': ['fo', 'fwo'], 'ふゅ': ['fyu'],
    'うぃ': ['wi', 'whi'], 'うぇ': ['we', 'whe'], 'うぉ': ['who'],
    'ゔぁ': ['va'], 'ゔぃ': ['vi'], 'ゔぇ': ['ve'], 'ゔぉ': ['vo'],
    'つぁ': ['tsa'], 'つぃ': ['tsi'], 'つぇ': ['tse'], 'つぉ': ['tso'],
    'くぁ': ['qa', 'kwa'], 'くぃ': ['qi'], 'くぇ': ['qe'], 'くぉ': ['qo'],
    'ぐぁ': ['gwa'],
  });

  const VOWEL_LIKE = 'aiueony';

  // pos 位置から始まるチャンク候補を返す: [{len, roma}]（長いチャンク優先）
  function chunksAt(kana, pos) {
    const out = [];
    if (pos >= kana.length) return out;
    const c = kana[pos];

    if (c === 'っ') {
      // 次のチャンクの子音を重ねる（例: っか → kka）
      const next = chunksAt(kana, pos + 1);
      next.forEach(function (n) {
        const f = n.roma[0];
        if (VOWEL_LIKE.indexOf(f) === -1 && f !== '-' && kana[pos + 1] !== 'っ') {
          out.push({ len: n.len + 1, roma: f + n.roma });
        }
      });
      SINGLE['っ'].forEach(function (r) { out.push({ len: 1, roma: r }); });
      return dedupe(out);
    }

    if (c === 'ん') {
      const next = chunksAt(kana, pos + 1);
      const nOk = next.length > 0 && next.every(function (n) {
        return VOWEL_LIKE.indexOf(n.roma[0]) === -1;
      });
      if (nOk) out.push({ len: 1, roma: 'n' });
      out.push({ len: 1, roma: 'nn' });
      out.push({ len: 1, roma: 'xn' });
      return out;
    }

    const two = kana.substr(pos, 2);
    if (DOUBLE[two]) DOUBLE[two].forEach(function (r) { out.push({ len: 2, roma: r }); });
    if (SINGLE[c]) SINGLE[c].forEach(function (r) { out.push({ len: 1, roma: r }); });
    return out;
  }

  function dedupe(list) {
    const seen = {};
    return list.filter(function (x) {
      const k = x.len + ':' + x.roma;
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  // 標準のローマ字（ガイド表示用）
  function defaultRoma(kana, pos) {
    let s = '';
    let p = pos || 0;
    while (p < kana.length) {
      const cs = chunksAt(kana, p);
      if (!cs.length) { p++; continue; }
      s += cs[0].roma;
      p += cs[0].len;
    }
    return s;
  }

  function Matcher(kana) {
    this.kana = kana;
    this.pos = 0;      // 確定済みかな位置
    this.buf = '';     // 入力中チャンクのローマ字
    this.typed = '';   // これまでに打った正しいローマ字
  }

  // 1キー入力。戻り値: 'ok' | 'miss' | 'done'
  Matcher.prototype.input = function (ch) {
    ch = ch.toLowerCase();
    const self = this;
    let cands = chunksAt(this.kana, this.pos).filter(function (c) {
      return c.roma.indexOf(self.buf + ch) === 0;
    });

    if (cands.length === 0 && this.buf) {
      // 「n」のように、短い候補で確定できる場合は確定してから打ち直す
      const exact = chunksAt(this.kana, this.pos).filter(function (c) { return c.roma === self.buf; })[0];
      if (exact) {
        const np = this.pos + exact.len;
        const next = chunksAt(this.kana, np).filter(function (c) { return c.roma.indexOf(ch) === 0; });
        if (next.length) {
          this.pos = np;
          this.buf = '';
          cands = next;
        }
      }
    }

    if (cands.length === 0) return 'miss';

    this.buf += ch;
    this.typed += ch;
    const buf = this.buf;
    const exact = cands.filter(function (c) { return c.roma === buf; })[0];
    const longer = cands.some(function (c) { return c.roma.length > buf.length; });
    if (exact && !longer) {
      this.pos += exact.len;
      this.buf = '';
    }
    return this.pos >= this.kana.length ? 'done' : 'ok';
  };

  // 残りのガイド表示用ローマ字
  Matcher.prototype.rest = function () {
    if (this.pos >= this.kana.length) return '';
    const self = this;
    const cs = chunksAt(this.kana, this.pos);
    const cur = cs.filter(function (c) { return c.roma.indexOf(self.buf) === 0; })[0] || cs[0];
    return cur.roma.slice(this.buf.length) + defaultRoma(this.kana, this.pos + cur.len);
  };

  // 打ち終わったかな数
  Matcher.prototype.doneKana = function () { return this.pos; };

  global.Romaji = { Matcher: Matcher, defaultRoma: defaultRoma, chunksAt: chunksAt };
  if (typeof module !== 'undefined') module.exports = global.Romaji;
})(typeof window !== 'undefined' ? window : globalThis);
