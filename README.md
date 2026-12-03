# ラーメン打（らーめんだ）

流れてくるラーメンをローマ字タイピングで完食していく、無料のタイピングゲームサイト。
素の HTML / CSS / JavaScript だけで動くので、ビルド不要・サーバー代0円。

## フォルダ構成

```
index.html          ゲーム本体＋遊び方
about.html          運営者情報
privacy.html        プライバシーポリシー・免責事項
contact.html        お問い合わせ（Googleフォームへのリンク）
column/             タイピング上達コラム（3本）
css/style.css
js/romaji.js        ローマ字判定（shi/si, tsu/tu, n/nn, っ の重ね打ちなど）
js/words.js         出題ワード（short / mid / long）
js/game.js          ゲーム進行・スコア・効果音
img/favicon.svg
```

## ローカルで確認

`index.html` をブラウザで開くだけで遊べる。

## 公開（GitHub Pages・無料）

1. GitHub で新しいリポジトリ `typing-site` を作る（Public）
2. このフォルダで
   ```
   git init
   git add .
   git commit -m "first commit"
   git branch -M main
   git remote add origin https://github.com/YuonHirose417/typing-site.git
   git push -u origin main
   ```
3. リポジトリの Settings → Pages → Branch を `main` / `/(root)` にして Save
4. 数分後に `https://yuonhirose417.github.io/typing-site/` で公開される

## 公開後にやること

- [ ] **お問い合わせフォーム**：Googleフォームを作り、`contact.html` の `FORM_URL` を置き換える
- [ ] **忍者AdMax**：忍者ツールズに登録 → AdMax で広告枠を作成 → 発行された広告コードを、各ページの
      `<!-- ここに忍者AdMaxの広告コードを貼る -->` のところに貼る
      - 広告枠は「ゲーム画面の外」にだけ置いてある。プレイ中の誤クリックを誘う位置には置かない
- [ ] 出題ワードは `js/words.js` の RAW に `表示,よみ` を1行足すだけ（よみは ひらがな・ー のみ。長さで自動的に短/中/長に振り分け）
- 注文文（例：豚骨つけ麺に味玉トッピング）は PARTS の組み合わせで毎回作る。部品を足すと組み合わせが増える
