// 始まり：テープで閉じた段ボール箱を真上から。押すとテープがはがれ、上下のふたが開いて町が見える。
import { stencilImg, pawIcon } from './art.js';
import { play } from './audio.js';
const $ = document.getElementById('title');
const eyes = `<svg viewBox="0 0 160 54" class="hole"><defs><clipPath id="hc"><rect x="3" y="3" width="154" height="48" rx="24"/></clipPath></defs><rect x="3" y="3" width="154" height="48" rx="24" fill="#2b1a22" stroke="#8a5a2c" stroke-width="4"/><g clip-path="url(#hc)"><g class="eye"><ellipse cx="54" cy="30" rx="15" ry="14" fill="#ffce3a"/><ellipse cx="57" cy="30" rx="6" ry="11" fill="#2b1a22"/><circle cx="60" cy="24" r="3" fill="#fff"/></g><g class="eye"><ellipse cx="106" cy="30" rx="15" ry="14" fill="#ffce3a"/><ellipse cx="103" cy="30" rx="6" ry="11" fill="#2b1a22"/><circle cx="106" cy="24" r="3" fill="#fff"/></g></g></svg>`;
const print = (t) => t;
export function drawTitle({ cont, onOpen, info = '' }) {
  const a = stencilImg('箱ねこ便', 150, '#a3341f', { gap: 0.05, spacing: 10 });
  $.hidden = false; $.className = '';
  $.innerHTML = `<div class="lid top"><div class="lidface"><div class="stamp up">${print('▲ 天 ▲')}</div><div class="stamp care">なまもの<br>生きもの注意</div>${eyes}</div></div>
    <div class="lid bot"><div class="lidface"><div class="addr"><i>お届け先</i><b>大猫さま</b><i>品名</i><b>猫（たくさん）</b><i>重さ</i><b>${info || '？ もふ'}</b></div><div class="stamp paws">${pawIcon(64)}${pawIcon(64)}</div></div></div>
    <button class="bigtape" data-act="open" aria-label="テープをはがして始める"><img src="${a.src}" alt="箱ねこ便" draggable="false"><span class="sub">PURRING PARCELS</span><span class="seal">${cont ? 'つづきを<br>あける' : 'あける'}</span></button>
    <div class="titlebar"><button data-act="help" class="tag">遊び方</button><button data-act="settings" class="tag">設定</button></div>`;
  $.querySelector('.bigtape').addEventListener('click', () => { if ($.classList.contains('off')) return; $.classList.add('off'); play('peel'); onOpen(); setTimeout(() => $.classList.add('open'), 640); setTimeout(() => { $.hidden = true; $.innerHTML = ''; }, 1650); });
}
export const hideTitle = () => { $.hidden = true; $.innerHTML = ''; };
export const titleOn = () => !$.hidden;
