// LZ string packing, carried over from Uptown Downtown '95 ("Compressed copies").
// Saves are stored packed; every read unpacks them, so nothing else needs to know.
const f = String.fromCharCode;
function compress(u, bits, getChar) {
  if (u == null) return '';
  let value, dict = {}, toCreate = {}, c = '', wc = '', w = '', enlargeIn = 2, dictSize = 3, numBits = 2, data = [], val = 0, pos = 0;
  const put = b => { val = (val << 1) | b; if (pos === bits - 1) { pos = 0; data.push(getChar(val)); val = 0; } else pos++; };
  const putN = (v, n) => { for (let k = 0; k < n; k++) { put(v & 1); v >>= 1; } };
  const emitW = () => {
    if (Object.prototype.hasOwnProperty.call(toCreate, w)) {
      const cc = w.charCodeAt(0);
      if (cc < 256) { putN(0, numBits); putN(cc, 8); } else { putN(1, numBits); putN(cc, 16); }
      enlargeIn--; if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
      delete toCreate[w];
    } else { value = dict[w]; putN(value, numBits); }
    enlargeIn--; if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
  };
  for (let ii = 0; ii < u.length; ii++) {
    c = u.charAt(ii);
    if (!Object.prototype.hasOwnProperty.call(dict, c)) { dict[c] = dictSize++; toCreate[c] = true; }
    wc = w + c;
    if (Object.prototype.hasOwnProperty.call(dict, wc)) w = wc; else { emitW(); dict[wc] = dictSize++; w = String(c); }
  }
  if (w !== '') emitW();
  putN(2, numBits);
  while (true) { val = val << 1; if (pos === bits - 1) { data.push(getChar(val)); break; } else pos++; }
  return data.join('');
}
function decompress(length, resetValue, getNext) {
  const dict = [], data = { val: getNext(0), position: resetValue, index: 1 };
  let enlargeIn = 4, dictSize = 4, numBits = 3, entry = '', result = [], w, c;
  const read = n => { let bits = 0, p = 1; while (p !== 1 << n) { const r = data.val & data.position; data.position >>= 1; if (data.position === 0) { data.position = resetValue; data.val = getNext(data.index++); } bits |= (r > 0 ? 1 : 0) * p; p <<= 1; } return bits; };
  for (let i = 0; i < 3; i++) dict[i] = i;
  switch (read(2)) { case 0: c = f(read(8)); break; case 1: c = f(read(16)); break; case 2: return ''; }
  dict[3] = c; w = c; result.push(c);
  while (true) {
    if (data.index > length) return '';
    let cc = read(numBits);
    switch (cc) {
      case 0: dict[dictSize++] = f(read(8)); cc = dictSize - 1; enlargeIn--; break;
      case 1: dict[dictSize++] = f(read(16)); cc = dictSize - 1; enlargeIn--; break;
      case 2: return result.join('');
    }
    if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
    if (dict[cc]) entry = dict[cc]; else if (cc === dictSize) entry = w + w.charAt(0); else return null;
    result.push(entry); dict[dictSize++] = w + entry.charAt(0); enlargeIn--; w = entry;
    if (enlargeIn === 0) { enlargeIn = Math.pow(2, numBits); numBits++; }
  }
}
export const pack = s => compress(s, 15, a => f(a + 32)) + ' ';
export const unpack = s => (s == null ? '' : s === '' ? null : decompress(s.length, 16384, i => s.charCodeAt(i) - 32));
