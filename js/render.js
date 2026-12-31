/* Cyber Design: motorul de desen.
   Orice element din design devine SVG aici. Acelasi motor deseneaza in editor, in „Vezi”, in PDF si in pagina exportata. */
window.CD = window.CD || {};
(function () {
  const CD = window.CD;
  const esc = CD.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n1 = v => Math.round(v * 100) / 100;
  CD.uid = () => Math.random().toString(36).slice(2, 9);
  CD.tokens = { bg: 'Fundal', surface: 'Suprafață', text: 'Text', dim: 'Text secundar', accent: 'Accent', onAccent: 'Text pe accent', highlight: 'Evidențiere', line: 'Linii' };

  /* ---------- culori ---------- */
  const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  const full = h => h.length === 4 ? '#' + [...h.slice(1)].map(c => c + c).join('') : h;
  const rgb = CD.rgb = h => { h = full(h); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const hex = CD.hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = CD.mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const lum = CD.lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  CD.contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const on = CD.on = h => lum(h) > .36 ? '#0b1220' : '#ffffff';
  const alpha = (h, a) => full(h).slice(0, 7) + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
  /* „@accent” = culoare din stil, „@accent/20” = aceeasi culoare la 20% */
  const color = CD.color = (c, th, fb = 'none') => {
    if (typeof c !== 'string') return fb;
    if (c === 'none') return 'none';
    if (c[0] === '@') { const [k, a] = c.slice(1).split('/'); const v = th.colors[k]; return HEX.test(v || '') ? (a ? alpha(v, a / 100) : v) : fb; }
    return HEX.test(c) ? c : fb;
  };
  CD.okPaint = c => (typeof c === 'string' && (c === 'none' || HEX.test(c) || /^@[a-zA-Z]+(\/\d{1,3})?$/.test(c))) || (c && Array.isArray(c.g) && c.g.length === 2 && c.g.every(x => typeof x === 'string' && CD.okPaint(x)));

  /* ---------- scris ---------- */
  const mc = document.createElement('canvas').getContext('2d');
  const fam = CD.fam = (f, th) => { if (f === '@title') f = th.title; else if (!f || f === '@body') f = th.body; return CD.fonts[f] ? f : 'Manrope'; };
  const measure = CD.measure = (s, f, size, w = 400, ls = 0) => { mc.font = `${w} ${size}px "${f}", sans-serif`; return mc.measureText(s).width + ls * s.length; };
  const wrap = CD.wrap = (s, f, size, w, max, ls = 0) => {
    const out = [];
    for (const para of String(s ?? '').split('\n')) {
      let cur = '';
      for (let word of para.split(' ')) {
        const t = cur ? cur + ' ' + word : word;
        if (measure(t, f, size, w, ls) <= max || !cur) {
          cur = t;
          while (cur.length > 1 && measure(cur, f, size, w, ls) > max && !cur.includes(' ')) { let k = cur.length - 1; while (k > 1 && measure(cur.slice(0, k), f, size, w, ls) > max) k--; out.push(cur.slice(0, k)); cur = cur.slice(k); }
        } else { out.push(cur); cur = word; }
      }
      out.push(cur);
    }
    return out;
  };
  const cut = (s, f, size, w, max) => { s = String(s ?? ''); if (measure(s, f, size, w) <= max) return s; while (s.length > 1 && measure(s + '…', f, size, w) > max) s = s.slice(0, -1); return s.trimEnd() + '…'; };

  /* ---------- context ---------- */
  let seq = 0;
  class Ctx {
    constructor(doc, o = {}) { this.doc = doc; this.th = doc.theme; this.o = o; this.defs = ''; }
    id() { return 'cd' + (++seq); }
    c(v, fb) { return color(v, this.th, fb); }
    paint(p, fb = 'none') {
      if (p && p.g) {
        const id = this.id(), a = ((+p.a || 0) - 90) * Math.PI / 180, x = Math.cos(a) / 2, y = Math.sin(a) / 2;
        this.defs += `<linearGradient id="${id}" x1="${n1(.5 - x)}" y1="${n1(.5 - y)}" x2="${n1(.5 + x)}" y2="${n1(.5 + y)}">${p.g.map((c, i) => `<stop offset="${i}" stop-color="${this.c(c, '#888888')}"/>`).join('')}</linearGradient>`;
        return `url(#${id})`;
      }
      return this.c(p, fb);
    }
    shadow(k, col) {
      if (!k) return '';
      const id = this.id(), glow = k === 'glow', m = { 1: [2, 5, .16], 2: [8, 16, .2], 3: [18, 34, .28] }[k] || [0, 12, .75], z = this.o.k || 1;
      const c = glow ? (HEX.test(col || '') ? full(col).slice(0, 7) : this.th.colors.accent) : '#000000';
      this.defs += `<filter id="${id}" x="-60%" y="-60%" width="220%" height="240%"><feDropShadow dx="0" dy="${m[0] * z}" stdDeviation="${m[1] * z / 2}" flood-color="${c}" flood-opacity="${m[2]}"/></filter>`;
      return ` filter="url(#${id})"`;
    }
    clip(shape) { const id = this.id(); this.defs += `<clipPath id="${id}">${shape}</clipPath>`; return ` clip-path="url(#${id})"`; }
    t(s, x, y, o = {}) { /* un rand de scris, centrat vertical pe y */
      const f = fam(o.font, this.th), sz = o.size || 15, w = o.w || 400;
      if (o.max) s = cut(s, f, sz, w, o.max);
      return `<text x="${n1(x)}" y="${n1(y + sz * .355)}" font-family="'${f}',sans-serif" font-size="${n1(sz)}" font-weight="${w}" fill="${o.fill || this.th.colors.text}"${o.a ? ` text-anchor="${o.a}"` : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${esc(s)}</text>`;
    }
    icon(name, x, y, s, c, sw = 2) { const p = CD.icons[name]; return p ? `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s / 24 * 100) / 100})" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</g>` : ''; }
    img(key) { const s = typeof key === 'string' ? (this.doc.images || {})[key] : null; return s && /^(data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,|blob:|\/_blob\/)/.test(s) ? s : null; }
  }
  const rr = (w, h, r, a = '') => `<rect width="${n1(w)}" height="${n1(h)}" rx="${n1(Math.min(r, w / 2, h / 2))}" ${a}/>`;
  const at = (x, y, s) => `<g transform="translate(${n1(x)} ${n1(y)})">${s}</g>`;
  const cutPath = (w, h, r) => { r = Math.min(r, w / 2, h / 2); return `M${n1(r)} 0H${n1(w)}V${n1(h - r)}L${n1(w - r)} ${n1(h)}H0V${n1(r)}Z`; };
  const shape = (w, h, r, cutc, a) => cutc ? `<path d="${cutPath(w, h, r)}" ${a}/>` : rr(w, h, r, a);
  const rad = (c, el, k = 1) => el.r ?? c.th.r * k;
  const sel = (el, n) => Math.max(0, Math.min(n - 1, el.sel | 0));

  /* ---------- fundaluri desenate ---------- */
  const rng = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  const dk = (p, t = .3) => lum(p[0]) > .35 ? mix(p[1], '#000000', .3 + t * .5) : mix(p[0], '#000000', t);
  const ART = CD.art = {
    munti: ['Munți', (c, w, h, p, r) => {
      const ridge = (base, amp, st) => { let d = `M0 ${h}`, n = st; for (let i = 0; i <= n; i++) d += `L${n1(w * i / n)} ${n1(h * base - (i % 2 ? amp : amp * .25) * h * (.5 + r() * .7))}`; return d + `L${w} ${h}Z`; };
      return `<rect width="${w}" height="${h}" fill="${c.paint({ g: [p[0], mix(p[0], p[1], .55)], a: 180 })}"/><circle cx="${n1(w * .68)}" cy="${n1(h * .36)}" r="${n1(Math.min(w, h) * .13)}" fill="${p[2]}"/>` +
        [[.62, .26, 6, .5], [.76, .24, 8, .28], [.92, .2, 7, .08]].map(([b, a, s, t]) => `<path d="${ridge(b, a, s)}" fill="${mix(dk(p, .25), p[1], t)}"/>`).join('');
    }],
    planeta: ['Planetă', (c, w, h, p, r) => {
      const R = Math.min(w, h) * .36, x = w * .6, y = h * .54, k = c.clip(`<circle cx="${x}" cy="${y}" r="${R}"/>`); let s = '';
      for (let i = 0; i < 70; i++) s += `<circle cx="${n1(r() * w)}" cy="${n1(r() * h)}" r="${n1(Math.min(w, h) * (.0012 + r() * .003))}" fill="#ffffff" opacity="${n1(.25 + r() * .6)}"/>`;
      return `<rect width="${w}" height="${h}" fill="${p[0]}"/>${s}<circle cx="${x}" cy="${y}" r="${R}" fill="${c.paint({ g: [p[1], mix(p[1], p[0], .85)], a: 140 })}"/><g${k}>` + [.2, .42, .5, .72].map((t, i) => `<ellipse cx="${x}" cy="${n1(y - R + 2 * R * t)}" rx="${R * 1.1}" ry="${n1(R * [.05, .1, .03, .07][i])}" fill="${p[0]}" opacity=".22"/>`).join('') +
        `</g><g transform="rotate(-18 ${x} ${y})" fill="none" stroke="${p[2]}"><path d="M${n1(x - R * 1.55)} ${y}a${n1(R * 1.55)} ${n1(R * .36)} 0 0 0 ${n1(R * 3.1)} 0" stroke-width="${n1(R * .07)}"/><path d="M${n1(x - R * 1.8)} ${y}a${n1(R * 1.8)} ${n1(R * .45)} 0 0 0 ${n1(R * 3.6)} 0" stroke-width="${n1(R * .02)}" opacity=".7"/></g>`;
    }],
    valuri: ['Valuri', (c, w, h, p) => `<rect width="${w}" height="${h}" fill="${p[0]}"/>` + [0, 1, 2, 3, 4].map(i => { const y = h * (.3 + i * .15), a = h * .09; return `<path d="M0 ${n1(y)}C${n1(w * .25)} ${n1(y - a * (i % 2 ? 1 : -1) * 2)} ${n1(w * .45)} ${n1(y + a * (i % 2 ? 1 : -1) * 2)} ${n1(w * .62)} ${n1(y)}S${n1(w * .9)} ${n1(y - a)} ${w} ${n1(y + a * .4)}V${h}H0Z" fill="${mix(p[0], i > 3 ? p[2] : p[1], [.2, .4, .62, .85, .9][i])}"/>`; }).join('')],
    grila: ['Grilă cu orizont', (c, w, h, p) => {
      const y = h * .6; let s = `<rect width="${w}" height="${h}" fill="${c.paint({ g: [p[0], mix(p[0], p[1], .22)], a: 180 })}"/>`;
      const R = Math.min(w, h) * .2; s += `<g${c.clip(`<rect width="${w}" height="${y}"/>`)}><circle cx="${w / 2}" cy="${y - R * .35}" r="${R}" fill="${c.paint({ g: [p[2], mix(p[2], p[1], .5)], a: 180 })}"/></g><rect y="${n1(y)}" width="${w}" height="${n1(h - y)}" fill="${dk(p)}"/><g stroke="${p[1]}" stroke-width="${n1(Math.max(1, w / 700))}" opacity=".7"${c.clip(`<rect y="${n1(y)}" width="${w}" height="${n1(h - y)}"/>`)}>`;
      for (let i = -12; i <= 12; i++) s += `<path d="M${n1(w / 2 + i * w * .03)} ${n1(y)}L${n1(w / 2 + i * w * .22)} ${h}"/>`;
      for (let i = 0; i < 9; i++) s += `<path d="M0 ${n1(y + (h - y) * (i / 8) ** 2)}H${w}"/>`;
      return s + '</g>';
    }],
    oras: ['Oraș noaptea', (c, w, h, p, r) => {
      let s = `<rect width="${w}" height="${h}" fill="${c.paint({ g: [p[0], mix(p[0], p[1], .5)], a: 180 })}"/><circle cx="${n1(w * .85)}" cy="${n1(h * .15)}" r="${n1(Math.min(w, h) * .07)}" fill="${p[2]}"/>`;
      for (const [t, m, k] of [[.32, .5, 11], [.06, .3, 9]]) { let x = -w * .02; while (x < w) { const bw = w / k * (.6 + r() * .7), bh = h * (m * (.45 + r() * .8)), f = mix(dk(p), p[1], t); s += `<rect x="${n1(x)}" y="${n1(h - bh)}" width="${n1(bw)}" height="${n1(bh)}" fill="${f}"/>`; if (t < .1) { const u = bw / 7; for (let a = 1; a < 6; a += 2) for (let b = u; b < bh - u; b += u * 2) if (r() > .5) s += `<rect x="${n1(x + a * u)}" y="${n1(h - bh + b)}" width="${n1(u)}" height="${n1(u)}" fill="${p[2]}" opacity="${n1(.4 + r() * .6)}"/>`; } x += bw + w * .006; } }
      return s;
    }],
    orbite: ['Orbite', (c, w, h, p, r) => { const m = Math.min(w, h), x = w / 2, y = h / 2; let s = `<rect width="${w}" height="${h}" fill="${p[0]}"/><circle cx="${x}" cy="${y}" r="${n1(m * .09)}" fill="${p[2]}"/>`; for (let i = 1; i < 6; i++) { const R = m * (.09 + i * .085), a = r() * 6.28; s += `<circle cx="${x}" cy="${y}" r="${n1(R)}" fill="none" stroke="${p[1]}" stroke-width="${n1(m * .003)}" opacity="${n1(1 - i * .14)}"/><circle cx="${n1(x + R * Math.cos(a))}" cy="${n1(y + R * Math.sin(a))}" r="${n1(m * (.012 + r() * .016))}" fill="${i % 2 ? p[1] : p[2]}"/>`; } return s; }],
    topo: ['Hartă de relief', (c, w, h, p, r) => { let s = `<rect width="${w}" height="${h}" fill="${p[0]}"/>`; const pt = [0, 1, 2, 3, 4, 5, 6, 7].map(() => .7 + r() * .55); for (let k = 1; k < 13; k++) { const R = Math.max(w, h) * .062 * k; const P = pt.map((q, i) => { const a = i / 8 * 6.283; return [w * .62 + Math.cos(a) * R * (q + (1 - q) * k / 16), h * .45 + Math.sin(a) * R * (q + (1 - q) * k / 16)]; }); let d = ''; P.forEach((a, i) => { const b = P[(i + 1) % 8], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!i) { const z = P[7]; d = `M${n1((z[0] + a[0]) / 2)} ${n1((z[1] + a[1]) / 2)}`; } d += `Q${n1(a[0])} ${n1(a[1])} ${n1(mx)} ${n1(my)}`; }); s += `<path d="${d}Z" fill="none" stroke="${k % 4 ? p[1] : p[2]}" stroke-width="${n1(Math.max(w, h) * (k % 4 ? .0018 : .0035))}" opacity="${k % 4 ? .55 : .9}"/>`; } return s; }],
    raze: ['Raze', (c, w, h, p) => { let s = `<rect width="${w}" height="${h}" fill="${p[0]}"/>`; const R = w + h; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI, b = a + Math.PI / 24; s += `<path d="M${w / 2} ${h}L${n1(w / 2 - R * Math.cos(a))} ${n1(h - R * Math.sin(a))}L${n1(w / 2 - R * Math.cos(b))} ${n1(h - R * Math.sin(b))}Z" fill="${p[1]}" opacity=".5"/>`; } return s + `<circle cx="${w / 2}" cy="${h}" r="${n1(Math.min(w, h) * .3)}" fill="${p[2]}"/>`; }],
    forme: ['Forme geometrice', (c, w, h, p, r) => { const n = Math.max(2, Math.round(w / Math.min(w, h) * 3)), u = w / n, m = Math.ceil(h / u); let s = `<rect width="${w}" height="${h}" fill="${p[0]}"/>`; const C = [p[1], p[2], mix(p[0], p[1], .35), mix(p[1], p[2], .5)]; for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const a = C[r() * 4 | 0], b = C[r() * 4 | 0], X = n1(x * u), Y = n1(y * u), U = n1(u), k = r() * 5 | 0; s += [`<circle cx="${n1(X + u / 2)}" cy="${n1(Y + u / 2)}" r="${n1(u / 2)}" fill="${a}"/>`, `<path d="M${X} ${Y}h${U}a${U} ${U} 0 0 1 -${U} ${U}z" fill="${a}"/>`, `<rect x="${X}" y="${Y}" width="${U}" height="${U}" fill="${b}"/><circle cx="${n1(X + u / 2)}" cy="${n1(Y + u / 2)}" r="${n1(u / 4)}" fill="${p[0]}"/>`, `<path d="M${X} ${n1(Y + u)}V${Y}L${n1(X + u)} ${n1(Y + u)}Z" fill="${a}"/>`, `<path d="M${X} ${n1(Y + u / 2)}a${n1(u / 2)} ${n1(u / 2)} 0 0 1 ${U} 0z" fill="${b}"/>`][k]; } return `<g${c.clip(`<rect width="${w}" height="${h}"/>`)}>${s}</g>`; }],
    disc: ['Disc', (c, w, h, p) => { const R = Math.max(w, h) * .55, x = w * .5, y = h * .5; let s = `<rect width="${w}" height="${h}" fill="${c.paint({ g: [p[1], p[2]], a: 150 })}"/><circle cx="${x}" cy="${y}" r="${n1(R * .78)}" fill="${dk(p, .4)}"/>`; for (let i = 0; i < 9; i++) s += `<circle cx="${x}" cy="${y}" r="${n1(R * (.36 + i * .045))}" fill="none" stroke="#ffffff" opacity=".1" stroke-width="${n1(R * .008)}"/>`; return s + `<circle cx="${x}" cy="${y}" r="${n1(R * .28)}" fill="${p[2]}"/><circle cx="${x}" cy="${y}" r="${n1(R * .04)}" fill="${p[0]}"/>`; }],
    puncte: ['Puncte', (c, w, h, p) => { const u = Math.min(w, h) / 14; let s = `<rect width="${w}" height="${h}" fill="${p[0]}"/>`; for (let y = u / 2; y < h; y += u) for (let x = u / 2; x < w; x += u) { const t = (x / w + 1 - y / h) / 2; s += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(u * .42 * t)}" fill="${t > .75 ? p[2] : p[1]}"/>`; } return s; }],
    caroiaj: ['Caroiaj de sistem', (c, w, h, p) => { const id = c.id(), u = 40; c.defs += `<pattern id="${id}" width="${u}" height="${u}" patternUnits="userSpaceOnUse"><path d="M${u} 0H0V${u}" fill="none" stroke="${p[1]}" stroke-opacity=".14"/></pattern>`; return `<rect width="${w}" height="${h}" fill="${p[0]}"/><rect width="${w}" height="${h}" fill="url(#${id})"/>`; }]
  };

  /* ---------- elementele ---------- */
  const POLY = CD.poly = { triunghi: [[50, 0], [100, 100], [0, 100]], romb: [[50, 0], [100, 50], [50, 100], [0, 50]], hexagon: [[25, 0], [75, 0], [100, 50], [75, 100], [25, 100], [0, 50]], stea: [...Array(10)].map((_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 21 : 52; return [50 + r * Math.cos(a), 53 + r * Math.sin(a)]; }), sageata: [[0, 30], [58, 30], [58, 0], [100, 50], [58, 100], [58, 70], [0, 70]], paralelogram: [[22, 0], [100, 0], [78, 100], [0, 100]], insigna: [[0, 0], [100, 0], [100, 70], [50, 100], [0, 70]] };
  const holder = (c, w, h, r, ic = 'image') => { const s = Math.min(w, h, 160) * .32; return rr(w, h, r, `fill="${mix(c.th.colors.surface, c.th.colors.text, .1)}"`) + c.icon(ic, (w - s) / 2, (h - s) / 2, s, mix(c.th.colors.surface, c.th.colors.text, .45), 1.5); };
  const T = CD.draw = {
    text(c, e) {
      const f = fam(e.font, c.th), sz = e.size || 16, w = e.weight || 400, lh = (e.lh || 1.3) * sz, L = wrap(e.text, f, sz, w, e.w, e.ls || 0), a = e.align || 'start';
      const x = a === 'middle' ? e.w / 2 : a === 'end' ? e.w : 0;
      return `<text font-family="'${f}',sans-serif" font-size="${sz}" font-weight="${w}" fill="${c.paint(e.color || '@text')}" text-anchor="${a}"${e.italic ? ' font-style="italic"' : ''}${e.under ? ' text-decoration="underline"' : ''}${e.ls ? ` letter-spacing="${e.ls}"` : ''}>${L.map((l, i) => `<tspan x="${n1(x)}" y="${n1(lh * i + lh / 2 + sz * .355)}">${esc(l) || ' '}</tspan>`).join('')}</text>`;
    },
    rect: (c, e) => shape(e.w, e.h, rad(c, e), e.cut, `fill="${c.paint(e.fill ?? '@surface')}"${e.stroke ? ` stroke="${c.c(e.stroke)}" stroke-width="${e.sw || 1}"` : ''}${c.shadow(e.shadow, c.c(e.fill))}`),
    ellipse: (c, e) => `<ellipse cx="${e.w / 2}" cy="${e.h / 2}" rx="${e.w / 2}" ry="${e.h / 2}" fill="${c.paint(e.fill ?? '@accent')}"${e.stroke ? ` stroke="${c.c(e.stroke)}" stroke-width="${e.sw || 1}"` : ''}${c.shadow(e.shadow, c.c(e.fill))}/>`,
    poly: (c, e) => `<path d="M${(POLY[e.kind] || POLY.triunghi).map(p => n1(p[0] * e.w / 100) + ' ' + n1(p[1] * e.h / 100)).join('L')}Z" stroke-linejoin="round" fill="${c.paint(e.fill ?? '@highlight')}"${e.stroke ? ` stroke="${c.c(e.stroke)}" stroke-width="${e.sw || 1}"` : ''}${c.shadow(e.shadow, c.c(e.fill))}/>`,
    line(c, e) { const s = e.sw || 2, y = e.h / 2, col = c.c(e.stroke || '@line', '#888888'); return `<path d="M0 ${y}H${e.w}${e.arrow ? `M${n1(e.w - s * 4)} ${n1(y - s * 3)}L${e.w} ${y}L${n1(e.w - s * 4)} ${n1(y + s * 3)}` : ''}" fill="none" stroke="${col}" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round"${e.dash ? ` stroke-dasharray="${s * 3} ${s * 3}"` : ''}/>`; },
    path(c, e) { const P = e.pts || [], X = p => n1(p[0] * e.w), Y = p => n1(p[1] * e.h); if (!P.length) return ''; let d = `M${X(P[0])} ${Y(P[0])}`; for (let i = 1; i < P.length - 1; i++) d += `Q${X(P[i])} ${Y(P[i])} ${n1((X(P[i]) + X(P[i + 1])) / 2)} ${n1((Y(P[i]) + Y(P[i + 1])) / 2)}`; const z = P[P.length - 1]; d += `L${X(z)} ${Y(z)}${e.close ? 'Z' : ''}`; return `<path d="${d}" fill="${e.close ? c.paint(e.fill ?? 'none') : 'none'}" stroke="${c.c(e.stroke || '@accent')}" stroke-width="${e.sw || 4}" stroke-linecap="round" stroke-linejoin="round"${c.shadow(e.shadow, c.c(e.stroke || '@accent'))}/>`; },
    image(c, e) {
      const s = c.img(e.src), r = e.round ? 9999 : rad(c, e); if (!s) return holder(c, e.w, e.h, r);
      const f = e.fit === 'contain' ? 'meet' : 'slice';
      return `<g${c.shadow(e.shadow)}><g${c.clip(rr(e.w, e.h, r))}><image href="${esc(s)}" width="${n1(e.w)}" height="${n1(e.h)}" preserveAspectRatio="xMidYMid ${f}"/></g></g>${e.stroke ? rr(e.w, e.h, r, `fill="none" stroke="${c.c(e.stroke)}" stroke-width="${e.sw || 1}"`) : ''}`;
    },
    art(c, e) { const p = (e.c || ['@bg', '@accent', '@highlight']).map(x => { const v = c.c(x, '#888888'); return v === 'none' ? '#888888' : full(v).slice(0, 7); }), a = ART[e.kind] || ART.valuri; return `<g${c.clip(rr(e.w, e.h, e.r ?? 0))}>${a[1](c, e.w, e.h, p, rng((e.seed || 7) * 7919))}</g>`; },
    icon(c, e) { const s = Math.min(e.w, e.h); return (e.fill && e.fill !== 'none' ? rr(e.w, e.h, e.round ? 9999 : rad(c, e), `fill="${c.paint(e.fill)}"${c.shadow(e.shadow, c.c(e.fill))}`) + c.icon(e.icon, (e.w - s * .5) / 2, (e.h - s * .5) / 2, s * .5, c.c(e.color || '@onAccent'), e.sw || 2) : c.icon(e.icon, (e.w - s) / 2, (e.h - s) / 2, s, c.c(e.color || '@accent'), e.sw || 2)); },
    button(c, e) {
      const look = e.look || c.th.btn.look, sh = e.shape || c.th.btn.shape, sz = e.size || 16, C = c.th.colors, w = e.w; let h = e.h;
      const base = c.c(e.fill || '@accent', C.accent), solid = HEX.test(base) ? full(base).slice(0, 7) : C.accent;
      const r = { pill: h / 2, square: 0, cut: h * .3, round: Math.min(rad(c, e), h / 2) }[sh] ?? 12, ct = sh === 'cut', d = Math.max(3, h * .1);
      let fg = e.color ? c.c(e.color) : (e.fill ? on(solid) : C.onAccent), b = '';
      if (look === 'outline') { fg = e.color ? fg : solid; b = at(1, 1, shape(w - 2, h - 2, r, ct, `fill="none" stroke="${solid}" stroke-width="2"`)); }
      else if (look === 'soft') { fg = e.color ? fg : solid; b = shape(w, h, r, ct, `fill="${alpha(solid, .16)}"`); }
      else if (look === 'text') { fg = e.color ? fg : solid; b = `<rect width="${w}" height="${h}" fill="transparent"/>`; }
      else if (look === 'glass') { fg = e.color ? fg : C.text; b = at(.75, .75, shape(w - 1.5, h - 1.5, r, ct, `fill="${alpha(C.text, .12)}" stroke="${alpha(C.text, .35)}" stroke-width="1.5"`)); }
      else if (look === 'grad') b = shape(w, h, r, ct, `fill="${c.paint({ g: [solid, mix(solid, C.highlight, .75)], a: 100 })}"${c.shadow(e.shadow)}`);
      else if (look === '3d') { b = at(0, d, shape(w, h - d, r, ct, `fill="${mix(solid, '#000000', .38)}"`)) + shape(w, h - d, r, ct, `fill="${solid}"`) + `<path d="M${n1(r)} 1.5H${n1(w - r)}" stroke="#ffffff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>`; h -= d; }
      else b = shape(w, h, r, ct, `fill="${solid}"${c.shadow(look === 'glow' ? 'glow' : e.shadow, solid)}`);
      const f = fam(e.font, c.th), tw = e.text ? Math.min(measure(e.text, f, sz, 650), w - 16) : 0, is = sz * 1.25, gap = e.text && e.icon ? sz * .5 : 0, tot = tw + gap + (e.icon ? is : 0);
      let x = (w - tot) / 2; if (e.icon && !e.end) { b += c.icon(e.icon, x, h / 2 - is / 2, is, fg); x += is + gap; }
      b += c.t(e.text || '', x, h / 2, { size: sz, w: 650, fill: fg, font: e.font, max: w - 12 }); if (e.icon && e.end) b += c.icon(e.icon, x + tw + gap, h / 2 - is / 2, is, fg);
      return b;
    },
    input(c, e) {
      const sz = e.size || 15, C = c.th.colors, lab = e.label ? sz * 1.75 : 0, h = e.h - lab, r = Math.min(rad(c, e), h / 2), p = sz * .95; let x = p;
      let s = (e.label ? c.t(e.label, 0, sz * .6, { size: sz * .87, w: 550, max: e.w }) : '') + `<g transform="translate(0 ${n1(lab)})">` + at(.75, .75, rr(e.w - 1.5, h - 1.5, r, `fill="${c.paint(e.fill ?? '@surface')}" stroke="${c.c(e.stroke || '@line')}" stroke-width="1.5"`));
      if (e.icon) { s += c.icon(e.icon, p, h / 2 - sz * .6, sz * 1.2, C.dim); x += sz * 1.75; }
      const v = e.val || ''; return s + c.t(e.secret && v ? '•'.repeat(v.length) : v || e.text || '', x, h / 2, { size: sz, fill: v ? C.text : C.dim, max: e.w - x - p }) + '</g>';
    },
    toggle(c, e) { const h = e.h, w = e.w, C = c.th.colors, k = h * .12; return rr(w, h, h / 2, `fill="${e.on ? c.c(e.fill || '@accent') : mix(C.surface, C.text, .28)}"`) + `<circle cx="${n1(e.on ? w - h / 2 : h / 2)}" cy="${h / 2}" r="${n1(h / 2 - k)}" fill="#ffffff"/>`; },
    check(c, e) { const sz = e.size || 15, s = sz * 1.45, C = c.th.colors, y = (e.h - s) / 2, a = c.c(e.fill || '@accent'); return at(0, y, e.on ? rr(s, s, e.round ? s : s * .28, `fill="${a}"`) + (e.round ? `<circle cx="${n1(s / 2)}" cy="${n1(s / 2)}" r="${n1(s * .2)}" fill="${C.onAccent}"/>` : c.icon('check', s * .15, s * .15, s * .7, C.onAccent, 3.4)) : at(1, 1, rr(s - 2, s - 2, e.round ? s : s * .28, `fill="none" stroke="${C.dim}" stroke-width="2"`))) + c.t(e.text || '', s + sz * .65, e.h / 2, { size: sz, max: e.w - s - sz * .65 }); },
    slider(c, e) { const v = Math.max(0, Math.min(100, e.val ?? 50)) / 100, t = Math.max(3, e.h * .2), r = e.h * .38, x = r + (e.w - 2 * r) * v, a = c.c(e.fill || '@accent'); return at(0, (e.h - t) / 2, rr(e.w, t, t, `fill="${mix(c.th.colors.surface, c.th.colors.text, .2)}"`) + rr(Math.max(t, x), t, t, `fill="${a}"`)) + `<circle cx="${n1(x)}" cy="${e.h / 2}" r="${n1(r)}" fill="#ffffff" stroke="${a}" stroke-width="${n1(r * .3)}"/>`; },
    progress(c, e) {
      const v = Math.max(0, Math.min(100, e.val ?? 60)), a = c.c(e.fill || '@accent'), tr = mix(c.th.colors.surface, c.th.colors.text, .16);
      if (e.kind === 'inel') { const s = Math.min(e.w, e.h), q = s * .11, R = (s - q) / 2, L = 2 * Math.PI * R; return `<g fill="none" stroke-width="${n1(q)}" stroke-linecap="round" transform="rotate(-90 ${e.w / 2} ${e.h / 2})"><circle cx="${e.w / 2}" cy="${e.h / 2}" r="${n1(R)}" stroke="${tr}"/><circle class="gr" cx="${e.w / 2}" cy="${e.h / 2}" r="${n1(R)}" stroke="${a}" stroke-dasharray="${n1(L * v / 100)} ${n1(L)}"/></g>` + c.t(v + '%', e.w / 2, e.h / 2, { size: s * .24, w: 700, a: 'middle', font: '@title' }); }
      return rr(e.w, e.h, e.h, `fill="${tr}"`) + rr(Math.max(e.h, e.w * v / 100), e.h, e.h, `fill="${a}"`);
    },
    stars(c, e) { const s = e.h, g = (e.w - 5 * s) / 4; return [0, 1, 2, 3, 4].map(i => `<path data-i="${i}" transform="translate(${n1(i * (s + g))} 0) scale(${n1(s / 24 * 100) / 100})" d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.900-1z" fill="${i < Math.round(e.val ?? 4) ? c.c(e.fill || '@highlight') : mix(c.th.colors.surface, c.th.colors.text, .2)}"/>`).join(''); },
    badge(c, e) { const sz = e.size || 13, a = c.c(e.fill || '@accent'), S = full(HEX.test(a) ? a : c.th.colors.accent).slice(0, 7), so = e.look === 'solid', fg = e.color ? c.c(e.color) : so ? (e.fill ? on(S) : c.th.colors.onAccent) : S, is = sz * 1.15, tw = measure(e.text || '', fam(e.font, c.th), sz, 650), x = (e.w - tw - (e.icon ? is + sz * .4 : 0)) / 2; return rr(e.w, e.h, e.r ?? e.h, `fill="${so ? S : alpha(S, .16)}"`) + (e.icon ? c.icon(e.icon, x, e.h / 2 - is / 2, is, fg, 2.2) : '') + c.t(e.text || '', x + (e.icon ? is + sz * .4 : 0), e.h / 2, { size: sz, w: 650, fill: fg, font: e.font, max: e.w - 8 }); },
    avatar(c, e) { const s = c.img(e.src), r = e.round === false ? rad(c, e) : 9999, f = c.paint(e.fill || '@accent'); return (s ? `<g${c.clip(rr(e.w, e.h, r))}><image href="${esc(s)}" width="${e.w}" height="${e.h}" preserveAspectRatio="xMidYMid slice"/></g>` : rr(e.w, e.h, r, `fill="${f}"`) + (e.text ? c.t(e.text, e.w / 2, e.h / 2, { size: e.h * .38, w: 700, a: 'middle', fill: e.color ? c.c(e.color) : e.fill ? on(HEX.test(f) ? f : '#444444') : c.th.colors.onAccent, font: '@title' }) : c.icon('user', e.w * .25, e.h * .25, e.w * .5, c.th.colors.onAccent))) + (e.dot ? `<circle cx="${n1(e.w * .85)}" cy="${n1(e.h * .85)}" r="${n1(e.w * .13)}" fill="#2fbf71" stroke="${c.th.colors.bg}" stroke-width="${n1(e.w * .05)}"/>` : ''); },
    bubble(c, e) { const sz = e.size || 15, C = c.th.colors, p = sz * .9, me = e.me, r = Math.min(sz * 1.2, rad(c, e) * 1.3 + 2, e.h / 2), q = Math.min(r, 4), w = e.w, h = e.h, R = me ? [r, r, q, r] : [r, r, r, q], f = me ? c.c(e.fill || '@accent') : c.c(e.fill || '@surface'), F = fam(e.font, c.th); return `<path d="M${R[0]} 0H${w - R[1]}a${R[1]} ${R[1]} 0 0 1 ${R[1]} ${R[1]}V${h - R[2]}a${R[2]} ${R[2]} 0 0 1 -${R[2]} ${R[2]}H${R[3]}a${R[3]} ${R[3]} 0 0 1 -${R[3]} -${R[3]}V${R[0]}a${R[0]} ${R[0]} 0 0 1 ${R[0]} -${R[0]}Z" fill="${f}"/>` + wrap(e.text, F, sz, 450, w - 2 * p).map((l, i) => c.t(l, p, p + sz * .62 + i * sz * 1.38, { size: sz, w: 450, fill: me ? C.onAccent : C.text, font: e.font })).join(''); },
    list(c, e) {
      const I = e.items || [], n = I.length || 1, g = e.kind === 'carduri' ? Math.min(12, e.h * .03) : 0, rh = (e.h - g * (n - 1)) / n, sz = e.size || 15, C = c.th.colors, p = sz * .95, R = rad(c, e);
      let s = e.kind === 'carduri' || e.kind === 'simplu' ? '' : rr(e.w, e.h, R, `fill="${c.paint(e.fill ?? '@surface')}"${c.shadow(e.shadow)}`);
      I.forEach((it, i) => {
        const y = i * (rh + g), is = Math.min(rh * .62, sz * 2.6); let x = p, b = e.kind === 'carduri' ? rr(e.w, rh, R, `fill="${c.paint(e.fill ?? '@surface')}"${c.shadow(e.shadow)}`) : `<rect width="${e.w}" height="${n1(rh)}" fill="transparent"/>`;
        if (it.i) { b += at(x, (rh - is) / 2, rr(is, is, Math.min(R * .7, is * .5), `fill="${alpha(C.accent, .16)}"`) + c.icon(it.i, is * .24, is * .24, is * .52, C.accent)); x += is + sz * .85; }
        const v = it.v ? String(it.v) : '', vw = v ? measure(v, fam('', c.th), sz * .95, 600) + sz * .5 : 0, end = e.w - p - (e.chev === false ? 0 : sz * 1.2), mx = end - vw - x;
        b += it.d ? c.t(it.t, x, rh / 2 - sz * .62, { size: sz, w: 600, max: mx }) + c.t(it.d, x, rh / 2 + sz * .68, { size: sz * .85, fill: C.dim, max: mx }) : c.t(it.t, x, rh / 2, { size: sz, w: 550, max: mx });
        if (v) b += c.t(v, end, rh / 2, { size: sz * .95, w: 600, a: 'end', fill: v[0] === '+' ? C.accent : C.text });
        if (e.chev !== false) b += c.icon('chevron-right', e.w - p - sz * .9, rh / 2 - sz * .55, sz * 1.1, C.dim);
        if (!g && i) b += `<path d="M${n1(it.i ? x : p)} 0H${n1(e.w - (e.kind === 'simplu' ? 0 : p))}" stroke="${C.line}"/>`;
        s += `<g data-i="${i}" transform="translate(0 ${n1(y)})">${b}</g>`;
      }); return s;
    },
    menu(c, e) { /* meniu vertical */
      const I = e.items || [], n = I.length || 1, sz = e.size || 15, C = c.th.colors, k = e.flat ? 0 : sz * .5, rh = (e.h - 2 * k) / n, a = sel(e, n), R = Math.min(rad(c, e) * .7, rh * .4);
      return (e.flat ? '' : rr(e.w, e.h, rad(c, e), `fill="${c.paint(e.fill ?? '@surface')}" stroke="${C.line}"${c.shadow(e.shadow)}`)) + I.map((it, i) => { const A = i === a && e.sel !== -1, f = A ? C.onAccent : C.text; return `<g data-i="${i}" transform="translate(${n1(k)} ${n1(k + i * rh)})">${at(0, rh * .06, rr(e.w - 2 * k, rh * .88, R, `fill="${A ? C.accent : 'transparent'}"`))}${it.i ? c.icon(it.i, sz * .75, rh / 2 - sz * .62, sz * 1.24, A ? f : C.dim) : ''}${c.t(it.t, it.i ? sz * 2.6 : sz * .75, rh / 2, { size: sz, w: A ? 650 : 480, fill: f, max: e.w - 2 * k - sz * 3.2 })}</g>`; }).join('');
    },
    nav(c, e) { /* bara de sus */
      const sz = e.size || 16, C = c.th.colors, I = e.items || [], y = e.h - Math.min(e.h, 64 * sz / 16) / 2, p = sz * 1.1, wide = e.w > 640; let x = p, s = `<rect width="${e.w}" height="${e.h}" fill="${c.paint(e.fill ?? '@surface')}"${c.shadow(e.shadow)}/>${e.line === false ? '' : `<path d="M0 ${e.h - .5}H${e.w}" stroke="${C.line}"/>`}`;
      if (e.icon) { s += `<g data-i="-1"><rect x="${n1(x - 8)}" y="${n1(y - 20)}" width="44" height="40" fill="transparent"/>${c.icon(e.icon, x, y - sz * .72, sz * 1.44, wide ? C.accent : C.text)}</g>`; x += sz * 2.1; }
      if (e.mid) s += c.t(e.text || '', e.w / 2, y, { size: sz * 1.1, w: 700, a: 'middle', font: '@title', max: e.w - sz * 9 }); else s += c.t(e.text || '', x, y, { size: sz * 1.2, w: 700, font: '@title', max: e.w - x - p - (wide ? 0 : I.length * sz * 2.4) });
      let r = e.w - p; [...I].reverse().forEach((it, j) => { const i = I.length - 1 - j, A = i === (e.sel ?? -1); if (wide && it.t) { const w = measure(it.t, fam('', c.th), sz * .95, 550); r -= w; s += `<g data-i="${i}"><rect x="${n1(r - 8)}" y="${n1(y - 20)}" width="${n1(w + 16)}" height="40" fill="transparent"/>${c.t(it.t, r, y, { size: sz * .95, w: 550, fill: A ? C.accent : C.text })}</g>`; r -= sz * 1.9; } else { const q = sz * 1.36; r -= q; s += `<g data-i="${i}"><rect x="${n1(r - 8)}" y="${n1(y - 20)}" width="${n1(q + 16)}" height="40" fill="transparent"/>${c.icon(it.i || 'circle', r, y - q / 2, q, A ? C.accent : C.text)}</g>`; r -= sz * 1.1; } });
      return s;
    },
    tabs(c, e) { /* bara de jos */
      const I = e.items || [], n = I.length || 1, w = e.w / n, a = sel(e, n), sz = e.size || 11, C = c.th.colors, q = sz * 2.05, H = Math.min(e.h, sz * 5.4), fl = e.kind === 'pluteste';
      return (fl ? rr(e.w, e.h, e.h / 2, `fill="${c.paint(e.fill ?? '@surface')}"${c.shadow(e.shadow ?? 2)}`) : `<rect width="${e.w}" height="${e.h}" fill="${c.paint(e.fill ?? '@surface')}"/><path d="M0 .5H${e.w}" stroke="${C.line}"/>`) + I.map((it, i) => { const A = i === a, x = i * w, cl = A ? C.accent : C.dim, y = fl ? e.h / 2 : H / 2; return `<g data-i="${i}"><rect x="${n1(x)}" width="${n1(w)}" height="${e.h}" fill="transparent"/>${fl ? (A ? `<circle cx="${n1(x + w / 2)}" cy="${n1(y)}" r="${n1(Math.min(w, e.h) * .4)}" fill="${C.accent}"/>` : '') + c.icon(it.i || 'circle', x + w / 2 - q / 2, y - q / 2, q, A ? C.onAccent : C.dim) : c.icon(it.i || 'circle', x + w / 2 - q / 2, y - q * (it.t ? .86 : .5), q, cl, A ? 2.3 : 1.9) + (it.t ? c.t(it.t, x + w / 2, y + q * .55, { size: sz, w: A ? 700 : 500, a: 'middle', fill: cl, max: w - 4 }) : '')}</g>`; }).join('');
    },
    seg(c, e) { const I = e.items || [], n = I.length || 1, k = e.h * .09, w = (e.w - 2 * k) / n, a = sel(e, n), sz = e.size || 14, C = c.th.colors, R = Math.min(c.th.btn.shape === 'pill' ? 999 : rad(c, e), e.h / 2); return rr(e.w, e.h, R, `fill="${mix(C.surface, C.text, .1)}"`) + I.map((it, i) => `<g data-i="${i}" transform="translate(${n1(k + i * w)} ${n1(k)})">${rr(w, e.h - 2 * k, Math.max(0, R - k), `fill="${i === a ? C.accent : 'transparent'}"`)}${c.t(it.t, w / 2, e.h / 2 - k, { size: sz, w: 600, a: 'middle', fill: i === a ? C.onAccent : C.dim, max: w - 8 })}</g>`).join(''); },
    chips(c, e) { const sz = e.size || 14, C = c.th.colors, a = e.sel ?? 0; let x = 0; return `<g${c.clip(`<rect width="${e.w}" height="${e.h}"/>`)}><g class="cr">${(e.items || []).map((it, i) => { const w = measure(it.t, fam('', c.th), sz, 600) + sz * 2 + (it.i ? sz * 1.6 : 0), A = i === a, s = `<g data-i="${i}" transform="translate(${n1(x)} 0)">${at(.75, .75, rr(w - 1.5, e.h - 1.5, c.th.btn.shape === 'square' ? 0 : c.th.btn.shape === 'pill' ? 99 : Math.min(c.th.r, e.h / 2), `fill="${A ? C.accent : 'transparent'}" stroke="${A ? C.accent : C.line}" stroke-width="1.5"`))}${it.i ? c.icon(it.i, sz * .8, e.h / 2 - sz * .6, sz * 1.2, A ? C.onAccent : C.dim) : ''}${c.t(it.t, sz + (it.i ? sz * 1.5 : 0), e.h / 2, { size: sz, w: 600, fill: A ? C.onAccent : C.text })}</g>`; x += w + sz * .6; e._max = x - sz * .6; return s; }).join('')}</g></g>`; },
    drop(c, e) { /* lista derulanta */
      const I = e.items || [], sz = e.size || 15, C = c.th.colors, r = Math.min(rad(c, e), e.h / 2), a = sel(e, I.length || 1), p = sz * .95, it = I[a] || {};
      let s = at(.75, .75, rr(e.w - 1.5, e.h - 1.5, r, `fill="${c.paint(e.fill ?? '@surface')}" stroke="${e.open ? C.accent : C.line}" stroke-width="1.5"`)) + (it.i ? c.icon(it.i, p, e.h / 2 - sz * .62, sz * 1.24, C.accent) : '') + c.t(it.t || '', it.i ? p + sz * 1.8 : p, e.h / 2, { size: sz, w: 550, max: e.w - sz * 5 }) + c.icon(e.open ? 'chevron-up' : 'chevron-down', e.w - p - sz * 1.2, e.h / 2 - sz * .6, sz * 1.2, C.dim);
      if (e.open) { const rh = Math.max(e.h * .92, sz * 2.4), H = rh * I.length + sz * .8; s += `<g transform="translate(0 ${n1(e.h + 6)})">${rr(e.w, H, Math.min(rad(c, e), 20), `fill="${c.paint(e.fill ?? '@surface')}" stroke="${C.line}"${c.shadow(3)}`)}${I.map((q, i) => `<g data-i="${i}" transform="translate(${n1(sz * .4)} ${n1(sz * .4 + i * rh)})">${rr(e.w - sz * .8, rh, Math.min(r * .7, 12), `fill="${i === a ? alpha(C.accent, .16) : 'transparent'}"`)}${q.i ? c.icon(q.i, sz * .6, rh / 2 - sz * .62, sz * 1.24, i === a ? C.accent : C.dim) : ''}${c.t(q.t, q.i ? sz * 2.4 : sz * .6, rh / 2, { size: sz, w: i === a ? 650 : 450, fill: i === a ? C.accent : C.text, max: e.w - sz * 5 })}${i === a ? c.icon('check', e.w - sz * 2.4, rh / 2 - sz * .55, sz * 1.1, C.accent) : ''}</g>`).join('')}</g>`; }
      return s;
    },
    accord(c, e) { /* sectiuni care se deschid */
      const I = e.items || [], n = I.length || 1, sz = e.size || 15, C = c.th.colors, p = sz, o = e.sel ?? 0, hd = o >= 0 ? Math.min(sz * 3.3, e.h / (n + 1)) : e.h / n; let y = 0;
      return rr(e.w, e.h, rad(c, e), `fill="${c.paint(e.fill ?? '@surface')}"${c.shadow(e.shadow)}`) + I.map((it, i) => { const O = i === o, H = O ? e.h - hd * (n - 1) : hd, L = O ? wrap(it.d || '', fam('', c.th), sz * .93, 400, e.w - 2 * p).slice(0, Math.max(1, Math.floor((H - hd) / (sz * 1.35)))) : [], s = `<g data-i="${i}" transform="translate(0 ${n1(y)})"><rect width="${e.w}" height="${n1(H)}" fill="transparent"/>${i ? `<path d="M${n1(p)} 0H${n1(e.w - p)}" stroke="${C.line}"/>` : ''}${c.t(it.t, p, hd / 2, { size: sz, w: 650, fill: O ? C.accent : C.text, max: e.w - sz * 4 })}${c.icon(O ? 'minus' : 'plus', e.w - p - sz * 1.1, hd / 2 - sz * .55, sz * 1.1, O ? C.accent : C.dim)}${L.map((l, j) => c.t(l, p, hd + sz * .3 + j * sz * 1.35, { size: sz * .93, fill: C.dim })).join('')}</g>`; y += H; return s; }).join('');
    },
    scroll(c, e) { /* zona cu text care se deruleaza */
      const sz = e.size || 14, C = c.th.colors, p = sz, L = wrap(e.text, fam(e.font, c.th), sz, 400, e.w - 2.8 * p), H = L.length * sz * 1.5 + 2 * p; e._max = Math.max(0, H - e.h); const o = Math.min(e._off || 0, e._max), bh = Math.max(24, e.h * Math.min(1, e.h / H) - 12);
      return rr(e.w, e.h, rad(c, e), `fill="${c.paint(e.fill ?? '@surface')}" stroke="${C.line}"`) + `<g${c.clip(rr(e.w, e.h, rad(c, e)))}><g transform="translate(0 ${n1(-o)})">${L.map((l, i) => c.t(l, p, p + sz * .7 + i * sz * 1.5, { size: sz, font: e.font })).join('')}</g></g>` + (e._max ? at(e.w - sz * .75, 6 + (e.h - 12 - bh) * (o / e._max), rr(sz * .32, bh, 9, `fill="${alpha(C.accent, .8)}"`)) : '');
    },
    carousel(c, e) { /* carduri care se deruleaza in lateral */
      const I = e.items || [], n = I.length || 1, g = Math.min(16, e.w * .035), cw = e.cw || Math.min(e.w * .74, e.h * 1.15), sz = e.size || 15, C = c.th.colors, R = rad(c, e), K = Object.keys(ART); e._max = Math.max(0, n * (cw + g) - g - e.w); e._step = cw + g;
      return `<g${c.clip(`<rect width="${e.w}" height="${e.h}"/>`)}><g class="cr" transform="translate(${n1(-Math.min(e._off || 0, e._max))} 0)">${I.map((it, i) => { const ih = it.t ? e.h - sz * (it.d ? 3.9 : 2.7) : e.h, s = c.img(it.img); return `<g data-i="${i}" transform="translate(${n1(i * (cw + g))} 0)">${rr(cw, e.h, R, `fill="${c.paint(e.fill ?? '@surface')}"`)}<g${c.clip(`<path d="M0 ${n1(ih)}V${n1(Math.min(R, ih))}a${n1(Math.min(R, ih))} ${n1(Math.min(R, ih))} 0 0 1 ${n1(Math.min(R, ih))} -${n1(Math.min(R, ih))}H${n1(cw - Math.min(R, ih))}a${n1(Math.min(R, ih))} ${n1(Math.min(R, ih))} 0 0 1 ${n1(Math.min(R, ih))} ${n1(Math.min(R, ih))}V${n1(ih)}Z"/>`)}>${s ? `<image href="${esc(s)}" width="${n1(cw)}" height="${n1(ih)}" preserveAspectRatio="xMidYMid slice"/>` : T.art(c, { w: cw, h: ih, kind: it.a || K[(i * 3 + 1) % K.length], seed: i + 3, r: 0 })}</g>${it.t ? c.t(it.t, sz * .8, ih + sz * (it.d ? 1.2 : 1.35), { size: sz, w: 650, max: cw - sz * 1.6 }) : ''}${it.d ? c.t(it.d, sz * .8, ih + sz * 2.55, { size: sz * .85, fill: C.dim, max: cw - sz * 1.6 }) : ''}</g>`; }).join('')}</g></g>`;
    },
    table(c, e) { const R = (e.text || '').split('\n').map(l => l.split('|').map(x => x.trim())), n = R.length, m = Math.max(...R.map(r => r.length)), rh = e.h / n, sz = e.size || 14, C = c.th.colors, p = sz * .9, cw = m > 1 ? (e.w - 2 * p) / (m + .5) : e.w; return rr(e.w, e.h, rad(c, e), `fill="${c.paint(e.fill ?? '@surface')}"`) + R.map((r, i) => (i ? `<path d="M${n1(p)} ${n1(i * rh)}H${n1(e.w - p)}" stroke="${C.line}"/>` : '') + r.map((v, j) => c.t(v, j ? p + cw * (j + 1.5) : p, rh * (i + .5), { size: i ? sz : sz * .9, w: i ? (j ? 450 : 600) : 600, fill: i ? C.text : C.dim, a: j ? 'end' : '', max: j ? cw - 6 : cw * 1.5 - 6 })).join('')).join(''); },
    chart(c, e) {
      const I = (e.items || []).map(i => ({ t: i.t, v: Math.max(0, parseFloat(String(i.v).replace(',', '.')) || 0) })), n = I.length || 1, mx = Math.max(1, ...I.map(i => i.v)), sz = e.size || 12, C = c.th.colors, a = c.c(e.fill || '@accent'), lab = I.some(i => i.t) ? sz * 1.9 : 0, H = e.h - lab, top = sz * 1.5;
      if (e.kind === 'inel') { const s = Math.min(e.h, e.w * .5), q = s * .17, R = (s - q) / 2, L = 2 * Math.PI * R, tot = I.reduce((x, i) => x + i.v, 0) || 1, P = [a, C.highlight, mix(a, C.surface, .5), mix(C.highlight, C.surface, .5), C.dim]; let o = 0; return `<g fill="none" stroke-width="${n1(q)}" transform="rotate(-90 ${s / 2} ${s / 2})">${I.map((i, k) => { const l = L * i.v / tot, r = `<circle cx="${s / 2}" cy="${s / 2}" r="${n1(R)}" stroke="${P[k % 5]}" stroke-dasharray="${n1(Math.max(0, l - 2))} ${n1(L - l + 2)}" stroke-dashoffset="${n1(-o)}"/>`; o += l; return r; }).join('')}</g>` + I.map((i, k) => { const y = e.h / 2 + (k - (n - 1) / 2) * sz * 2.1; return at(s + sz * 1.4, y - sz * .4, rr(sz * .8, sz * .8, 3, `fill="${P[k % 5]}"`)) + c.t(i.t, s + sz * 2.7, y, { size: sz * 1.05, max: e.w - s - sz * 6 }) + c.t(Math.round(i.v / tot * 100) + '%', e.w, y, { size: sz * 1.05, w: 650, a: 'end' }); }).join(''); }
      const X = i => e.kind === 'linie' ? (n > 1 ? sz + (e.w - 2 * sz) * i / (n - 1) : e.w / 2) : e.w * (i + .5) / n, Y = v => H - (H - top) * v / mx; let s = [0, .5, 1].map(t => `<path d="M0 ${n1(H - (H - top) * t)}H${e.w}" stroke="${C.line}"/>`).join('');
      if (e.kind === 'linie') { let d = I.map((i, k) => { if (!k) return `M${n1(X(0))} ${n1(Y(i.v))}`; const m = (X(k) + X(k - 1)) / 2; return `C${n1(m)} ${n1(Y(I[k - 1].v))} ${n1(m)} ${n1(Y(i.v))} ${n1(X(k))} ${n1(Y(i.v))}`; }).join(''); const A = HEX.test(a) ? full(a).slice(0, 7) : C.accent; s += `<path d="${d}L${n1(X(n - 1))} ${H}L${n1(X(0))} ${H}Z" fill="${c.paint({ g: [alpha(A, .38), alpha(A, 0)], a: 180 })}"/><path d="${d}" fill="none" stroke="${a}" stroke-width="${n1(sz * .24)}" stroke-linecap="round"/>`; if (I.length) s += `<circle cx="${n1(X(n - 1))}" cy="${n1(Y(I[n - 1].v))}" r="${n1(sz * .42)}" fill="${C.highlight}"/>`; }
      else { const w = Math.min(e.w / n * .62, sz * 5); s += I.map((i, k) => { const y = Y(i.v), r = Math.min(w * .25, 8, (H - y)); return `<path d="M${n1(X(k) - w / 2)} ${H}V${n1(y + r)}a${n1(r)} ${n1(r)} 0 0 1 ${n1(r)} -${n1(r)}h${n1(w - 2 * r)}a${n1(r)} ${n1(r)} 0 0 1 ${n1(r)} ${n1(r)}V${H}Z" fill="${i.v === mx ? a : mix(HEX.test(a) ? a : C.accent, C.surface, .55)}"/>` + (e.vals === false ? '' : c.t(String(e.items[k].v), X(k), y - sz * .75, { size: sz, w: 650, a: 'middle', max: e.w / n })); }).join(''); }
      return s + (lab ? I.map((i, k) => c.t(i.t || '', X(k), e.h - sz * .65, { size: sz, a: e.kind === 'linie' && !k ? 'start' : e.kind === 'linie' && k === n - 1 ? 'end' : 'middle', fill: C.dim, max: e.w / n * (e.kind === 'linie' ? 1.7 : 1) })).join('') : '');
    },
    window(c, e) { /* fereastra de sistem */
      const sz = e.size || 14, C = c.th.colors, r = rad(c, e, .6), b = sz * 2.5, q = sz * 1.15, m = e.w - sz * .8;
      return shape(e.w, e.h, r, e.cut, `fill="${c.paint(e.fill ?? '@bg')}" stroke="${C.line}"${c.shadow(e.shadow ?? 3)}`) + `<g${c.clip(shape(e.w, e.h, r, e.cut, ''))}><rect width="${e.w}" height="${n1(b)}" fill="${C.surface}"/><rect width="${e.w}" height="2" fill="${C.accent}"/></g>` + (e.icon ? c.icon(e.icon, sz * .8, b / 2 - sz * .6, sz * 1.2, C.highlight) : '') + c.t(e.text || '', e.icon ? sz * 2.6 : sz, b / 2, { size: sz, w: 650, max: e.w - sz * 9 }) + [['minus', C.dim], ['square', C.dim], ['x', C.highlight]].map(([i, k], j) => c.icon(i, m - (3 - j) * q * 1.65 + q * .55, b / 2 - q * .42, q * .84, k, 2.2)).join('');
    },
    taskbar(c, e) { /* bara desktopului */
      const sz = e.size || 14, C = c.th.colors, I = e.items || [], a = e.sel ?? 0, k = e.h * .14; let x = k; const bh = e.h - 2 * k, r = Math.min(c.th.r * .5, bh / 2), sw = measure(e.text || 'Start', fam('', c.th), sz, 700) + sz * 1.8;
      let s = `<rect width="${e.w}" height="${e.h}" fill="${c.paint(e.fill ?? '@surface')}"/><path d="M0 .5H${e.w}" stroke="${C.line}"/><g data-i="-1">${at(x, k, rr(sw, bh, r, `fill="${C.highlight}"`))}${c.t(e.text || 'Start', x + sw / 2, e.h / 2, { size: sz, w: 700, a: 'middle', fill: on(C.highlight) })}</g>`; x += sw + k * 1.5;
      I.forEach((it, i) => { const w = (it.t ? measure(it.t, fam('', c.th), sz, 500) + sz * .6 : 0) + (it.i ? sz * 1.7 : 0) + sz * .8; s += `<g data-i="${i}">${at(x, k, rr(w, bh, r, `fill="${i === a ? alpha(C.accent, .2) : 'transparent'}"`))}${i === a ? at(x, e.h - k - 2, rr(w, 2, 0, `fill="${C.accent}"`)) : ''}${it.i ? c.icon(it.i, x + sz * .6, e.h / 2 - sz * .6, sz * 1.2, i === a ? C.accent : C.dim) : ''}${it.t ? c.t(it.t, x + sz * .6 + (it.i ? sz * 1.7 : 0), e.h / 2, { size: sz, w: 500 }) : ''}</g>`; x += w + k; });
      const cl = e.clock || '15:56', cw = measure(cl, fam('@title', c.th), sz * 1.15, 650); return s + c.t(cl, e.w - k * 2, e.h / 2, { size: sz * 1.15, w: 650, a: 'end', font: '@title' }) + c.icon('wifi', e.w - k * 2 - cw - sz * 2, e.h / 2 - sz * .6, sz * 1.2, C.dim) + c.icon('volume-2', e.w - k * 2 - cw - sz * 3.8, e.h / 2 - sz * .6, sz * 1.2, C.dim);
    }
  };

  CD.textHeight = (doc, e) => { const f = fam(e.font, doc.theme); return Math.ceil(wrap(e.text, f, e.size || 16, e.weight || 400, e.w, e.ls || 0).length * (e.lh || 1.3) * (e.size || 16)); };
  CD.bubbleHeight = (doc, e) => { const s = e.size || 15; return Math.ceil(wrap(e.text, fam(e.font, doc.theme), s, 450, e.w - 1.8 * s).length * s * 1.38 + s * 1.65); };

  CD.renderEl = (doc, e, o = {}) => {
    const c = new Ctx(doc, o); let s;
    try { s = (T[e.t] || T.rect)(c, e); } catch (x) { console.warn('element', e.t, x); s = ''; }
    const op = (e.op ?? 1) * (o.edit && e.hid ? (o.sel && o.sel.has(e.id) ? .75 : 0) : 1), an = o.play && e.anim && e.anim.k && !e.anim.off;
    return `<g data-id="${esc(e.id)}" transform="translate(${n1(e.x)} ${n1(e.y)})${e.rot ? ` rotate(${n1(e.rot)} ${n1(e.w / 2)} ${n1(e.h / 2)})` : ''}"${op < 1 ? ` opacity="${n1(op)}"` : ''}>${c.defs ? `<defs>${c.defs}</defs>` : ''}<g class="an${an ? ' a-' + esc(e.anim.k) : ''}"${an ? ` style="--d:${+e.anim.d || .6}s;--w:${+e.anim.w || 0}s"` : ''}>${s}</g></g>`;
  };
  CD.pageInner = (doc, p, o = {}) => { const c = new Ctx(doc, o), f = c.paint(p.bg || '@bg', '#ffffff'); return `${c.defs ? `<defs>${c.defs}</defs>` : ''}<rect class="pg" width="${p.w}" height="${p.h}" fill="${f}"/>` + p.els.filter(e => (o.edit || !e.hid) && (!o.filter || o.filter(e))).map(e => CD.renderEl(doc, e, o)).join(''); };
  CD.pageSVG = (doc, p, o = {}) => { const h = o.crop ? Math.min(p.h, o.crop) : p.h; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${p.w} ${h}"${o.w ? ` width="${o.w}" height="${n1(o.w * h / p.w)}"` : ''}${o.style ? `><style>${o.style}</style` : ''}>${CD.pageInner(doc, p, o)}</svg>`; };
  CD.usedFonts = doc => { const s = new Set([fam('@title', doc.theme), fam('@body', doc.theme)]); doc.pages.forEach(p => p.els.forEach(e => e.font && s.add(fam(e.font, doc.theme)))); return [...s]; };
  CD.loadFonts = list => Promise.all(list.flatMap(f => [400, 700].map(w => document.fonts.load(`${w} 16px "${f}"`, 'aăâșțAĂ').catch(() => 0))));
})();
