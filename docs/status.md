# 状況（12/25 09:50 ごろ）

できた：心臓部（src/core：cats・game・board・meta・hint・bot・audit）、舞台（src/gfx）、画面（src/ui：title・town・run・result・book・glossary・sounds・main）、テスト50件、押して通す確かめ37件、音21種と曲4つ。

道具：`node tools/career.mjs 16 人の名前`（通しのボット）、`node tools/dist.mjs 場所 連れの数`（重さの分布）、`node tools/pic.mjs 出力 幅x高さ "index.html?test=場面" "" 待ms`（1枚）、`node tools/seq.mjs 頭 幅x高さ 道 操作.json`（続き写真）、`node tools/sheet.mjs 出力 列 幅 写真…`（並べる）。画面なしのブラウザは同時に4つまで（6つでつながらない事があった）。場面は main.js の scene(...)。

残り：
1. 小さい画面（812×375・375×812）と終わりの絵の見直し
2. 下請けの確かめ1回目（初見で「何をするゲームか」「分かりにくい所」）→ 直す
3. 人のまねのボット7人・書いてある得・単調さの測り → docs/plan.md の表
4. game-ui の採点、npm run shots / check / monkey / sound、続き写真、下請け2回目
5. gallery.html・stage.html を消す（tools だけにする）、README、版を 1.0.0 に
6. GitHub に公開（stm28355-ux/purring-parcels、Pages は main の /）、CI と Pages を見る
7. ふり返り（docs/retrospective.md）・成績表・手順書・顔の一覧・記憶
