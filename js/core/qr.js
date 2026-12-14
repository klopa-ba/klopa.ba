'use strict';
/* Small QR code generator, so table codes work offline without a library.
   Byte mode, error correction M (about 15 % of the code may be damaged), versions 1-10: up to 213 characters.
   QR.svg(text) returns an SVG string. */

const QR = (() => {
  // Index = version. Error correction level M only.
  const EC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const ALIGN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const bit = (n, i) => (n >>> i & 1) === 1;

  /** Number of data + error correction bytes that fit in a version. */
  function rawBytes(ver) {
    let bits = (16 * ver + 128) * ver + 64;
    if (ver > 1) { const n = Math.floor(ver / 7) + 2; bits -= (25 * n - 10) * n - 55; if (ver > 6) bits -= 36; }
    return bits >> 3;
  }

  /* Reed-Solomon error correction over GF(256) */
  function mul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (y >>> i & 1) * x; } return z; }
  function divisor(degree) {
    const out = Array(degree).fill(0); out[degree - 1] = 1; let root = 1;
    for (let i = 0; i < degree; i++) { for (let j = 0; j < degree; j++) { out[j] = mul(out[j], root); if (j + 1 < degree) out[j] ^= out[j + 1]; } root = mul(root, 2); }
    return out;
  }
  function remainder(bytes, div) { const out = div.map(() => 0); for (const b of bytes) { const f = b ^ out.shift(); out.push(0); div.forEach((c, i) => { out[i] ^= mul(c, f); }); } return out; }

  function codewords(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let ver = 1, capacity = 0;
    for (; ver <= 10; ver++) { capacity = rawBytes(ver) - EC_PER_BLOCK[ver] * BLOCKS[ver]; if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= capacity * 8) break; }
    if (ver > 10) throw new Error('QR: text is too long');
    const bits = [], push = (value, n) => { for (let i = n - 1; i >= 0; i--) bits.push(value >>> i & 1); };
    push(4, 4); push(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => push(b, 8));
    push(0, Math.min(4, capacity * 8 - bits.length)); push(0, (8 - bits.length % 8) % 8);
    for (let pad = 0xEC; bits.length < capacity * 8; pad ^= 0xEC ^ 0x11) push(pad, 8);
    const data = Array.from({ length: bits.length / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((s, b) => s << 1 | b, 0));
    // Split into blocks, add error correction to each, then interleave.
    const n = BLOCKS[ver], ec = EC_PER_BLOCK[ver], raw = rawBytes(ver), short = n - raw % n, shortLen = Math.floor(raw / n), div = divisor(ec), blocks = [];
    for (let i = 0, k = 0; i < n; i++) { const len = shortLen - ec + (i < short ? 0 : 1), d = data.slice(k, k + len); k += len; const e = remainder(d, div); if (i < short) d.push(null); blocks.push([...d, ...e]); }
    const out = []; for (let i = 0; i < blocks[0].length; i++) for (const b of blocks) if (b[i] !== null) out.push(b[i]);
    return { ver, out };
  }

  function matrix(text) {
    const { ver, out } = codewords(text), size = ver * 4 + 17, m = Array.from({ length: size }, () => Array(size).fill(false)), fixed = m.map(r => r.map(() => false));
    const set = (x, y, dark) => { m[y][x] = dark; fixed[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const al = ALIGN[ver], last = al.length - 1;
    al.forEach((x, i) => al.forEach((y, j) => { if ((!i && !j) || (!i && j === last) || (i === last && !j)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = mask => { // level M has format bits 00
      let rem = mask; for (let i = 0; i < 10; i++) rem = rem << 1 ^ (rem >>> 9) * 0x537;
      const b = (mask << 10 | rem) ^ 0x5412;
      for (let i = 0; i <= 5; i++) set(8, i, bit(b, i));
      set(8, 7, bit(b, 6)); set(8, 8, bit(b, 7)); set(7, 8, bit(b, 8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(b, i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(b, i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(b, i));
      set(8, size - 8, true);
    };
    format(0);
    if (ver >= 7) { let rem = ver; for (let i = 0; i < 12; i++) rem = rem << 1 ^ (rem >>> 11) * 0x1F25; const b = ver << 12 | rem; for (let i = 0; i < 18; i++) { const x = size - 11 + i % 3, y = Math.floor(i / 3); set(x, y, bit(b, i)); set(y, x, bit(b, i)); } }
    // Data in two-column zigzags from the bottom right corner.
    let k = 0;
    for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) { const x = right - j, up = (right + 1 & 2) === 0, y = up ? size - 1 - v : v; if (!fixed[y][x] && k < out.length * 8) { m[y][x] = bit(out[k >>> 3], 7 - (k & 7)); k++; } } }
    const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
    const apply = n => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASKS[n](x, y) === 0) m[y][x] = !m[y][x]; };
    let best = 0, low = Infinity;
    for (let n = 0; n < 8; n++) { apply(n); format(n); const p = penalty(m, size); if (p < low) { low = p; best = n; } apply(n); }
    apply(best); format(best);
    return m;
  }

  /** Readability score from the standard; the mask with the lowest score wins. */
  function penalty(m, size) {
    let score = 0, dark = 0;
    for (const at of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < size; a++) {
      let run = 1, line = at(a, 0) ? '1' : '0';
      for (let b = 1; b < size; b++) { line += at(a, b) ? '1' : '0'; if (at(a, b) === at(a, b - 1)) { run++; if (run === 5) score += 3; else if (run > 5) score++; } else run = 1; }
      for (const p of ['10111010000', '00001011101']) for (let i = line.indexOf(p); i >= 0; i = line.indexOf(p, i + 1)) score += 40;
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { if (m[y][x]) dark++; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) score += 3; }
    return score + Math.floor(Math.abs(dark / size / size - .5) * 20) * 10;
  }

  return {
    matrix,
    svg(text, label = 'QR') {
      const m = matrix(text), n = m.length + 8; let d = ''; // 4 modules of quiet space on every side
      m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
      return `<svg class="qr" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="${label}"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
    },
  };
})();
