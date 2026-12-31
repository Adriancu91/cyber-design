/* Cyber Design: din desen in interfata. Recunoaste ce tragi cu degetul si gaseste casetele dintr-o poza cu o schita. */
(function () {
  const CD = window.CD, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const box = P => { const x = P.map(p => p[0]), y = P.map(p => p[1]), a = Math.min(...x), b = Math.min(...y); return { x: a, y: b, w: Math.max(...x) - a, h: Math.max(...y) - b }; };
  const rdp = (P, e) => { if (P.length < 3) return P; const a = P[0], b = P[P.length - 1], L = D(a, b); let m = 0, k = 0; for (let i = 1; i < P.length - 1; i++) { const d = L < 1e-6 ? D(P[i], a) : Math.abs((b[0] - a[0]) * (a[1] - P[i][1]) - (a[0] - P[i][0]) * (b[1] - a[1])) / L; if (d > m) { m = d; k = i; } } return m > e ? [...rdp(P.slice(0, k + 1), e).slice(0, -1), ...rdp(P.slice(k), e)] : [a, b]; };
  const R = v => Math.round(v);

  /* o caseta devine elementul potrivit dupa marime si loc */
  CD.guess = (b, page, o = {}) => {
    const k = CD.kOf(page), E = CD.E, it = CD.it, W = page.w, V = page.vh || page.h, x = R(b.x), y = R(b.y), w = R(b.w), h = R(b.h), wide = w > W * .8, sz = Math.max(10, Math.min(h * .36, 17 * k));
    if (wide && y < V * .1 && h < V * .14) return E('nav', 0, 0, W, Math.max(R(y + h), 56 * k), { text: 'Titlu', icon: 'menu', size: 16 * k, fix: 'top', items: [it('', 'search')] });
    if (wide && y + h > page.h * .91 && h < V * .16) { const H = Math.max(h, 64 * k); return E('tabs', 0, page.h - H, W, H, { size: 11 * k, fix: 'bottom', items: [it('Acasă', 'house'), it('Caută', 'search'), it('Profil', 'user')] }); }
    if (h < 26 * k && w < 34 * k) return E('check', x, y, Math.max(w, 180 * k), Math.max(h, 28 * k), { text: 'Opțiune', on: true, size: 15 * k });
    if (h < 78 * k && w / h > 2) return w > W * .62 && !o.solid ? E('input', x, y, w, Math.max(h, 44 * k), { text: 'Scrie aici', size: sz }) : E('button', x, y, w, Math.max(h, 40 * k), { text: 'Buton', size: sz });
    if (Math.max(w, h) < 76 * k) return E('icon', x, y, Math.max(w, h), Math.max(w, h), { icon: 'star', fill: '@surface', color: '@accent' });
    return E('rect', x, y, w, h, {});
  };

  CD.recognize = (P, page) => {
    const k = CD.kOf(page), b = box(P), diag = Math.hypot(b.w, b.h) || 1; let len = 0; for (let i = 1; i < P.length; i++) len += D(P[i], P[i - 1]); if (diag < 9 * k) return null;
    const gap = D(P[0], P[P.length - 1]), straight = gap / len;
    if (straight > .93) { const hor = Math.abs(P[0][1] - P[P.length - 1][1]) < diag * .14, ver = Math.abs(P[0][0] - P[P.length - 1][0]) < diag * .14, a = Math.atan2(P[P.length - 1][1] - P[0][1], P[P.length - 1][0] - P[0][0]) * 180 / Math.PI, h = 12 * k, cx = b.x + b.w / 2, cy = b.y + b.h / 2, L = hor ? b.w : ver ? b.h : diag; return CD.E('line', R(cx - L / 2), R(cy - h / 2), R(L), h, { stroke: '@dim', sw: 2 * k, ...(!hor && { rot: ver ? 90 : R(a) }) }); }
    let turns = 0, dir = 0, last = P[0]; for (const p of P) { const d = p[1] - last[1]; if (Math.abs(d) > Math.max(3 * k, b.h * .22)) { const s = Math.sign(d); if (s !== dir) { turns++; dir = s; } last = p; } else if (Math.sign(d) === dir) last = p; }
    if (turns >= 4 && b.w > b.h * 1.4 && gap > b.w * .5) { const s = Math.max(12 * k, Math.min(b.h * .95, 64 * k)), big = s > 24 * k; return CD.E('text', R(b.x), R(b.y), R(Math.max(b.w, s * 4)), R(s * 1.25), { text: big ? 'Titlu' : 'Scrie textul', size: R(s), lh: 1.25, ...(big && { font: '@title', weight: 700 }) }); }
    if (gap < diag * .3 || gap < len * .12) {
      let A = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; } const fill = Math.abs(A) / 2 / (b.w * b.h || 1);
      let far = 0; P.forEach((p, i) => D(p, P[0]) > D(P[far], P[0]) && (far = i)); const c = [...rdp(P.slice(0, far + 1), diag * .09).slice(0, -1), ...rdp(P.slice(far), diag * .09).slice(0, -1)].length;
      if (fill < .63 && c <= 4) return CD.E('poly', R(b.x), R(b.y), R(b.w), R(b.h), { kind: 'triunghi' });
      if (fill > .855 || (c === 4 && fill > .8)) return CD.guess(b, page);
      if (fill > .62) { const e = b.w / b.h, r = e > .75 && e < 1.33, s = r ? (b.w + b.h) / 2 : 0; if (r && s < 90 * k) return CD.E('avatar', R(b.x), R(b.y), R(s), R(s), {}); return CD.E('ellipse', R(b.x), R(b.y), R(r ? s : b.w), R(r ? s : b.h), {}); }
    }
    return null;
  };
  CD.strokeEl = (P, o) => { const b = box(P), w = Math.max(b.w, 1), h = Math.max(b.h, 1); const S = P.filter((p, i) => !i || i === P.length - 1 || i % Math.ceil(P.length / 400) === 0); return CD.E('path', b.x, b.y, w, h, { pts: S.map(p => [+((p[0] - b.x) / w).toFixed(4), +((p[1] - b.y) / h).toFixed(4)]), ...o }); };

  /* poza cu schita: cerneala, bucati legate, casete */
  CD.findBoxes = img => {
    const s = Math.min(1, 640 / Math.max(img.width, img.height)), W = R(img.width * s), H = R(img.height * s), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, L = new Float32Array(W * H); let mean = 0; for (let i = 0; i < W * H; i++) { L[i] = .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]; mean += L[i]; } if (mean / (W * H) < 110) for (let i = 0; i < W * H; i++) L[i] = 255 - L[i];
    const I = new Float64Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) { let r = 0; for (let x = 0; x < W; x++) { r += L[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + r; } }
    const q = 14, M = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = Math.max(0, x - q), b = Math.max(0, y - q), e = Math.min(W, x + q + 1), f = Math.min(H, y + q + 1), m = (I[f * (W + 1) + e] - I[b * (W + 1) + e] - I[f * (W + 1) + a] + I[b * (W + 1) + a]) / ((e - a) * (f - b)); if (L[y * W + x] < m - 14) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if (x + i < W && y + j < H) M[(y + j) * W + x + i] = 1; }
    const boxes = [], bits = [], st = []; for (let i = 0; i < W * H; i++) if (M[i] === 1) { let a = W, b = 0, u = H, v = 0, n = 0; const px = []; st.push(i); M[i] = 2; while (st.length) { const p = st.pop(), x = p % W, y = p / W | 0; px.push(p); n++; a = Math.min(a, x); b = Math.max(b, x); u = Math.min(u, y); v = Math.max(v, y); for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const X = x + k, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H && M[Y * W + X] === 1) { M[Y * W + X] = 2; st.push(Y * W + X); } } }
      const w = b - a + 1, h = v - u + 1; if (n < 14 || (w < 6 && h < 6)) continue; const bw = Math.max(3, Math.min(w, h) * .14), hit = [new Set, new Set, new Set, new Set]; for (const p of px) { const x = p % W - a, y = (p / W | 0) - u; if (y < bw) hit[0].add(x); if (y >= h - bw) hit[1].add(x); if (x < bw) hit[2].add(y); if (x >= w - bw) hit[3].add(y); }
      const cov = [hit[0].size / w, hit[1].size / w, hit[2].size / h, hit[3].size / h], round = Math.abs(w / h - 1) < .3 && cov.every(z => z > .2 && z < .82);
      if (w > 20 && h > 14 && cov.every(z => z > .72)) boxes.push({ x: a, y: u, w, h, solid: n > w * h * .5 }); else if (w > 18 && round && n < w * h * .45) boxes.push({ x: a, y: u, w, h, round: 1 }); else if (w > W * .2 && h < 9) bits.push({ x: a, y: u, w, h, line: 1 }); else if (h < H * .12) bits.push({ x: a, y: u, w, h }); }
    const T = []; bits.filter(b => !b.line).sort((a, b) => a.x - b.x).forEach(b => { const t = T.find(t => b.x - (t.x + t.w) < Math.max(t.h, b.h) * 1.3 && b.y < t.y + t.h && b.y + b.h > t.y); if (t) { const X = Math.max(t.x + t.w, b.x + b.w), Y = Math.max(t.y + t.h, b.y + b.h); t.y = Math.min(t.y, b.y); t.w = X - t.x; t.h = Y - t.y; } else T.push({ ...b, text: 1 }); });
    return { W, H, boxes: [...boxes.sort((a, b) => b.w * b.h - a.w * a.h), ...T.filter(t => t.w > 9 && t.h > 5), ...bits.filter(b => b.line)] };
  };
  CD.fromPhoto = (img, page) => {
    const r = CD.findBoxes(img), out = []; let B = r.boxes; const outer = B.find(b => !b.text && b.w > r.W * .5 && b.h > r.H * .5 && B.filter(c => c !== b && c.x >= b.x && c.y >= b.y && c.x + c.w <= b.x + b.w && c.y + c.h <= b.y + b.h).length > 1); /* rama telefonului desenat = pagina */
    const f = outer || { x: 0, y: 0, w: r.W, h: r.H }; B = B.filter(b => b !== outer && (!outer || (b.x >= f.x - 4 && b.y >= f.y - 4 && b.x + b.w <= f.x + f.w + 4 && b.y + b.h <= f.y + f.h + 4)));
    const sc = outer ? [page.w / f.w, page.h / f.h] : (z => [z, z])(Math.min(page.w / f.w, page.h / f.h)), ox = outer ? 0 : (page.w - f.w * sc[0]) / 2, oy = outer ? 0 : (page.h - f.h * sc[1]) / 2, k = CD.kOf(page);
    const map = b => ({ x: (b.x - f.x) * sc[0] + ox, y: (b.y - f.y) * sc[1] + oy, w: b.w * sc[0], h: b.h * sc[1] }), inside = (a, b) => a.x > b.x && a.y > b.y && a.x + a.w < b.x + b.w && a.y + a.h < b.y + b.h, used = new Set;
    B.filter(b => !b.text && !b.line).forEach(b => { const m = map(b); if (b.round) { const s = (m.w + m.h) / 2; out.push(s < 90 * k ? CD.E('avatar', R(m.x), R(m.y), R(s), R(s)) : CD.E('ellipse', R(m.x), R(m.y), R(s), R(s), { fill: '@surface' })); return; } const e = CD.guess(m, page, b); if (e.t !== 'rect') B.forEach(c => c.text && inside(c, b) && used.add(c)); out.push(e); });
    B.filter(b => b.line).forEach(b => { const m = map(b); out.push(CD.E('line', R(m.x), R(m.y), R(m.w), 12 * k, { stroke: '@dim', sw: 2 * k })); });
    B.filter(b => b.text && !used.has(b)).forEach(b => { const m = map(b), s = Math.max(13 * k, Math.min(m.h * .8, 48 * k)), big = s > 24 * k; out.push(CD.E('text', R(m.x), R(m.y), R(Math.max(m.w * 1.15, s * 5)), R(s * 1.3), { text: big ? 'Titlu' : 'Text', size: R(s), ...(big && { font: '@title', weight: 700 }) })); });
    return out.slice(0, 80);
  };
})();
