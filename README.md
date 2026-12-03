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

## 公開状況

- 公開URL: https://yuonhirose417.github.io/typing-site/
- お問い合わせ: Googleフォーム（contact.html からリンク済み）
- 広告: 忍者AdMax の PC/SP切替タグ（PC=728x90、スマホ=300x250、アダルト・出会い系広告は非表示）を
  index.html（2か所）と column/ の各ページ（1か所）に設置済み。1ページ3つまでが公式の推奨
- 自分で広告をクリックしないこと（忍者AdMaxで禁止されている）

## 出題ワードの追加

- `js/words.js` の RAW に `表示,よみ` を1行足すだけ（よみは ひらがな・ー のみ。長さで自動的に短/中/長に振り分け）
- 注文文（例：豚骨つけ麺に味玉トッピング）は PARTS の組み合わせで毎回作る。部品を足すと組み合わせが増える
