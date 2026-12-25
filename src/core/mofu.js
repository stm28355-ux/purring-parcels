// もふの書き方。1万からは「○.○万」で、小数1けたより下は切り捨てる（四捨五入だと 19,840 が「2万」に見えて、2万にとどいたと思わせる）
export const mofuN = (n) => (n < 10000 ? Math.floor(n).toLocaleString('ja-JP') : `${(Math.floor(n / 1000) / 10).toLocaleString('ja-JP')}万`);
export const mofu = (n) => `${mofuN(n)}もふ`;
// あと何もふ足りないか。こちらは切り上げ（少なく見せない）
export const lack = (n) => mofu(n < 10000 ? Math.ceil(n) : Math.ceil(n / 1000) * 1000);
