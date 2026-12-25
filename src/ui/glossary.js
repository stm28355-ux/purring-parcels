// 遊び方：箱の側面に刷った説明書き1枚。絵と短い文が全部見えていて、選ばせない。
import { GLOSSARY } from './glossary-data.js';
import { openDialog } from './dialog.js';
export const items = () => GLOSSARY.flatMap((g) => g.items);
export function openGlossary(first = 'cycle', onClose) {
  return openDialog({ title: '遊び方', kind: 'manual', onClose, body: GLOSSARY.map((g) => `<section><h3>${g.cat}</h3><div class="pics">${g.items.map((it) => `<figure id="gl-${it.id}"><div class="pic">${it.fig()}</div><figcaption><b>${it.name}</b>${it.text.map((t) => `<span>${t}</span>`).join('')}</figcaption></figure>`).join('')}</div></section>`).join('') });
}
