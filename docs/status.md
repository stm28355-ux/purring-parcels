# 状況（12/25 09:55）

できた：心臓部（src/core：cats・game・board・meta・hint・bot・audit）、舞台（src/gfx）、画面（src/ui：title・town・run・result・book・glossary・sounds・main）、テスト50件、押して通す確かめ37件、音21種と曲4つ。

道具：`node tools/career.mjs 16 人の名前`（通しのボット）、`node tools/dist.mjs 場所 連れの数`（重さの分布）、`node tools/pic.mjs 出力 幅x高さ "index.html?test=場面" "" 待ms`（1枚）、`node tools/seq.mjs 頭 幅x高さ 道 操作.json`（続き写真）、`node tools/sheet.mjs 出力 列 幅 写真…`（並べる）。画面なしのブラウザは同時に4つまで（6つでつながらない事があった）。場面は main.js の scene(...)。

済んだ：小さい画面の直し、下請け1回目の指摘の直し（猫が帰る・言い当てる・閉める・とどいた札）、ボット9人・得・単調さの測り直し。

残り：
1. 遊び始めの続き写真、game-ui の採点、5つの大きさの撮り直し、check / monkey / sound
2. 下請け2回目 → 直す → 版を 1.0.0 に
3. GitHub に公開（stm28355-ux/purring-parcels、Pages は main の /）、CI と Pages を見る
4. ふり返り（docs/retrospective.md）・成績表・手順書・顔の一覧・記憶
