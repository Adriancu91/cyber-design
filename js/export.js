/* Cyber Design: export. PDF, imagine, SVG, pagina web, stil pentru aplicatii, cod Rust pentru Cyber Universe OS si fisier de design. */
(function () {
  const CD = window.CD, cache = {}, here = p => fetch(p).then(r => { if (!r.ok) throw Error(p); return r; });
  const slug = CD.slug = s => (s || 'design').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'design';
  const font64 = async f => cache[f] ||= here(`fonts/${f}.woff2`).then(r => r.blob()).then(CD.toURL).then(u => 'data:font/woff2;base64,' + u.split(',')[1]);
  const fontCSS = async doc => { const css = await (cache.css ||= here('css/fonts.css').then(r => r.text())), out = []; for (const n of CD.usedFonts(doc)) for (const m of css.matchAll(/@font-face\{font-family:'([^']+)'[^}]+\}/g)) if (m[1] === n) { const f = m[0].match(/fonts\/([\w-]+)\.woff2/)[1]; out.push(m[0].replace(/url\([^)]+\)/, `url(${await font64(f)})`)); } return out.join(''); };
  const inlineImgs = async doc => { const d = JSON.parse(JSON.stringify(doc)); for (const k in d.images) if (d.images[k][0] === '/') try { d.images[k] = await CD.toURL(await (await here(d.images[k])).blob()); } catch { delete d.images[k]; } return d; };
  CD.svgFile = async (doc, p) => { const d = await inlineImgs(doc); return CD.pageSVG(d, p, { w: p.w, style: await fontCSS(d) }); };
  CD.canvasOf = async (doc, p, scale) => {
    const max = Math.sqrt(16e6 / (p.w * p.h)); scale = Math.min(scale, max); const svg = (await CD.svgFile(doc, p)).replace(/ width="[\d.]+" height="[\d.]+"/, ` width="${Math.round(p.w * scale)}" height="${Math.round(p.h * scale)}"`);
    const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), im = new Image(); await new Promise((r, j) => { im.onload = r; im.onerror = () => j(Error('Imaginea paginii nu s-a putut desena')); im.src = u; }); try { await im.decode(); } catch { }
    const c = document.createElement('canvas'); c.width = Math.round(p.w * scale); c.height = Math.round(p.h * scale); const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
    await new Promise(r => setTimeout(r, 180)); g.clearRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); /* Safari incarca fonturile abia la a doua desenare */
    URL.revokeObjectURL(u); return c;
  };
  const blobOf = (c, t, q) => new Promise((r, j) => c.toBlob(b => b ? r(b) : j(Error('Imagine prea mare')), t, q));
  CD.png = async (doc, p, s = 2) => blobOf(await CD.canvasOf(doc, p, s), 'image/png');

  CD.pdf = async (doc, pages, tick) => {
    const enc = new TextEncoder(), parts = [], off = []; let len = 0; const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }, obj = (n, f) => { off[n] = len; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
    put('%PDF-1.5\n%'); put(new Uint8Array([226, 227, 207, 211, 10])); const N = pages.length, base = 3, idx = Object.fromEntries(pages.map((p, i) => [p.id, base + i * 3])); let extra = base + N * 3;
    const hexs = s => 'FEFF' + [...s].map(c => { const k = c.codePointAt(0); return (k > 65535 ? 63 : k).toString(16).padStart(4, '0'); }).join('');
    for (let i = 0; i < N; i++) {
      tick && tick(i + 1, N); const p = pages[i], c = await CD.canvasOf(doc, p, Math.max(2, 2200 / p.w)), j = new Uint8Array(await (await blobOf(c, 'image/jpeg', .93)).arrayBuffer()), k = .75, W = p.w * k, H = p.h * k, n = base + i * 3, F = v => v.toFixed(2);
      const an = p.els.filter(e => !e.hid && e.act && ((e.act.t === 'page' && idx[e.act.to]) || e.act.t === 'url')).map(e => `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${F(e.x * k)} ${F(H - (e.y + e.h) * k)} ${F((e.x + e.w) * k)} ${F(H - e.y * k)}]${e.act.t === 'page' ? `/Dest[${idx[e.act.to]} 0 R/Fit]` : `/A<</S/URI/URI(${encodeURI(e.act.to).replace(/[()\\]/g, m => '\\' + m)})>>`}>>`).join('');
      obj(n, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${F(W)} ${F(H)}]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R${an ? `/Annots[${an}]` : ''}>>`));
      obj(n + 1, () => { put(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`); put(j); put('\nendstream'); });
      const s = `q ${F(W)} 0 0 ${F(H)} 0 0 cm /I Do Q`; obj(n + 2, () => put(`<</Length ${s.length}>>stream\n${s}\nendstream`)); c.width = 0;
    }
    obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>')); obj(2, () => put(`<</Type/Pages/Count ${N}/Kids[${pages.map((p, i) => `${base + i * 3} 0 R`).join(' ')}]>>`)); obj(extra, () => put(`<</Title<${hexs(doc.name)}>/Creator(Cyber Design)>>`));
    const x = len; put(`xref\n0 ${extra + 1}\n0000000000 65535 f \n` + Array.from({ length: extra }, (_, i) => String(off[i + 1]).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${extra + 1}/Root 1 0 R/Info ${extra} 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  };

  CD.html = async doc => {
    const d = await inlineImgs(doc), src = await Promise.all(['icons', 'render', 'player'].map(f => here(`js/${f}.js`).then(r => r.text()))), js = s => s.replace(/<\/script/gi, '<\\/script');
    return `<!DOCTYPE html>\n<html lang="ro">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${CD.esc(d.name)}</title>\n<style>${await fontCSS(d)}\nhtml,body{margin:0;height:100%;background:${CD.color(typeof d.pages[0].bg === 'string' ? d.pages[0].bg : '@bg', d.theme, '#ffffff')}}#app{position:fixed;inset:0}#app .pl{background:transparent}</style>\n</head>\n<body>\n<div id="app"></div>\n<!-- Designul. Se poate deschide si modifica in Cyber Design. -->\n<script id="design" type="application/json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>\n${src.map(s => `<script>${js(s)}</script>`).join('\n')}\n<script>\n{const s=document.createElement('style');s.textContent=CD.playerCSS;document.head.append(s);const d=JSON.parse(document.getElementById('design').textContent);CD.loadFonts(CD.usedFonts(d)).then(()=>CD.play(d,document.getElementById('app'),null,{fill:true}))}\n</script>\n</body>\n</html>\n`;
  };

  CD.css = doc => {
    const t = doc.theme, c = t.colors, r = { pill: '999px', square: '0', cut: '0', round: 'var(--colt)' }[t.btn.shape], cut = t.btn.shape === 'cut' ? '\n  clip-path: polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px);' : '';
    const look = { solid: 'background: var(--accent); color: var(--pe-accent);', outline: 'background: transparent; color: var(--accent); box-shadow: inset 0 0 0 2px var(--accent);', soft: 'background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--accent);', grad: 'background: linear-gradient(100deg, var(--accent), var(--evidentiere)); color: var(--pe-accent);', '3d': `background: var(--accent); color: var(--pe-accent); box-shadow: 0 5px 0 ${CD.mix(c.accent, '#000000', .38)};`, glow: 'background: var(--accent); color: var(--pe-accent); box-shadow: 0 0 24px color-mix(in srgb, var(--accent) 65%, transparent);', glass: 'background: color-mix(in srgb, var(--text) 12%, transparent); color: var(--text); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--text) 35%, transparent);', text: 'background: transparent; color: var(--accent);' }[t.btn.look];
    return `/* Stilul „${doc.name.replace(/\*\//g, '')}”, facut in Cyber Design.
   Pune fisierul langa pagina: <link rel="stylesheet" href="stil.css">
   Fonturi: ${t.title}, ${t.body} (libere, de pe Google Fonts).

   <button class="buton">Continua</button>  <button class="buton contur">Renunta</button>
   <div class="card"><h2>Titlu</h2><p>Text</p></div>
   <nav class="bara"><strong>Aplicatia</strong><a href="#">Produse</a></nav>
   <ul class="meniu"><li class="ales">Panou</li><li>Setari</li></ul>
   <ul class="lista"><li><b>Titlu</b><small>Detaliu</small></li></ul>
   <details class="derulare"><summary>Intrebare</summary>Raspuns</details>
   <input class="camp" placeholder="Nume">  <input class="comutator" type="checkbox"> */
@import url('https://fonts.googleapis.com/css2?family=${t.title.replace(/ /g, '+')}:wght@400;700&family=${t.body.replace(/ /g, '+')}:wght@400;600&display=swap');

:root {
  --fundal: ${c.bg}; --suprafata: ${c.surface}; --text: ${c.text}; --text-secundar: ${c.dim};
  --accent: ${c.accent}; --pe-accent: ${c.onAccent}; --evidentiere: ${c.highlight}; --linie: ${c.line};
  --colt: ${t.r}px; --titlu: '${t.title}', sans-serif; --corp: '${t.body}', sans-serif;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--fundal); color: var(--text); font: 16px/1.5 var(--corp); }
h1, h2, h3 { font-family: var(--titlu); line-height: 1.12; margin: 0 0 .5em; }
a { color: var(--accent); }
small { color: var(--text-secundar); }

.buton {
  ${look}
  border: 0; border-radius: ${r}; min-height: 48px; padding: 0 26px; font: 650 16px var(--corp); cursor: pointer; transition: transform .14s, filter .14s;${cut}
}
.buton:hover { filter: brightness(1.08); }
.buton:active { transform: scale(.965); }
.buton.contur { background: transparent; color: var(--accent); box-shadow: inset 0 0 0 2px var(--accent); }
:focus-visible { outline: 3px solid var(--evidentiere); outline-offset: 2px; }

.card { background: var(--suprafata); border-radius: var(--colt); padding: 20px; }
.bara { display: flex; align-items: center; gap: 24px; min-height: 60px; padding: 0 18px; background: var(--suprafata); border-bottom: 1px solid var(--linie); }
.bara strong { margin-right: auto; font: 700 20px var(--titlu); }
.bara a { color: var(--text); text-decoration: none; }
.meniu, .lista { list-style: none; margin: 0; padding: 8px; background: var(--suprafata); border-radius: var(--colt); }
.meniu li { padding: 11px 13px; border-radius: calc(var(--colt) * .7); cursor: pointer; }
.meniu li:hover { background: color-mix(in srgb, var(--accent) 14%, transparent); }
.meniu .ales { background: var(--accent); color: var(--pe-accent); font-weight: 650; }
.lista li { display: grid; padding: 12px 10px; }
.lista li + li { border-top: 1px solid var(--linie); }
.derulare { background: var(--suprafata); border-radius: var(--colt); padding: 0 16px 14px; color: var(--text-secundar); }
.derulare summary { padding: 14px 0 0; cursor: pointer; font-weight: 650; color: var(--text); }
.derulare[open] summary { color: var(--accent); }
.camp, select { width: 100%; min-height: 48px; padding: 0 15px; font: 16px var(--corp); color: var(--text); background: var(--suprafata); border: 1.5px solid var(--linie); border-radius: var(--colt); }
.camp:focus { outline: 0; border-color: var(--accent); }
.comutator { appearance: none; width: 54px; height: 32px; margin: 0; border-radius: 99px; background: color-mix(in srgb, var(--text) 28%, var(--suprafata)); position: relative; cursor: pointer; }
.comutator::after { content: ''; position: absolute; inset: 4px auto 4px 4px; width: 24px; border-radius: 50%; background: #fff; transition: transform .16s; }
.comutator:checked { background: var(--accent); }
.comutator:checked::after { transform: translateX(22px); }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;
  };

  /* Codul foloseste doar Canvas::fill si Canvas::text din cyber_user::gfx: dreptunghiuri si fontul 5 x 10 al sistemului. */
  CD.rust = (doc, p) => {
    const th = doc.theme, C = th.colors, L = [], X = v => Math.max(0, Math.round(v)), solid = (v, over = C.bg) => { v = v && v.g ? v.g[0] : v; const h = CD.color(v, th); if (h === 'none') return null; const a = h.length === 9 ? parseInt(h.slice(7), 16) / 255 : 1; return a < .02 ? null : CD.mix(over, h.length === 4 ? '#' + [...h.slice(1)].map(q => q + q).join('') : h.slice(0, 7), a); };
    const names = {}; [['bg', 'FUNDAL'], ['surface', 'SUPRAFATA'], ['text', 'TEXT'], ['dim', 'TEXT_SECUNDAR'], ['accent', 'ACCENT'], ['onAccent', 'PE_ACCENT'], ['highlight', 'EVIDENTIERE'], ['line', 'LINIE']].forEach(([k, n]) => names[C[k].toLowerCase()] ||= n); const lit = h => '0x00_' + h.slice(1).toUpperCase().match(/../g).join('_'), col = h => names[h.toLowerCase()] || lit(h);
    const F = (x, y, w, h, c) => { if (c && w > 0 && h > 0 && x < p.w && y < p.h) L.push(`    c.fill(${X(x)}, ${X(y)}, ${Math.max(1, X(Math.min(w, w + x)))}, ${Math.max(1, X(Math.min(h, h + y)))}, ${col(c)});`); }, sc = z => Math.max(1, Math.min(8, Math.round(z / 9))), tw = (s, z) => [...s].length * 6 * sc(z);
    const Q = (s, x, y, z, c, a, max) => { s = String(s || ''); if (!s) return; const k = sc(z); if (max) { const n = Math.floor(max / (6 * k)); if ([...s].length > n) s = [...s].slice(0, Math.max(1, n - 3)).join('') + '...'; } if (a === 'middle') x -= tw(s, z) / 2; if (a === 'end') x -= tw(s, z); L.push(`    c.text(${X(x)}, ${X(y - 5 * k)}, ${JSON.stringify(s).replace(/\\u([0-9a-f]{4})/gi, '\\u{$1}')}, ${col(c)}, ${k});`); };
    const frame = (x, y, w, h, c, s = 1) => { F(x, y, w, s, c); F(x, y + h - s, w, s, c); F(x, y, s, h, c); F(x + w - s, y, s, h, c); }, items = e => e.items || [];
    F(0, 0, p.w, p.h, solid(p.bg || '@bg'));
    for (const e of p.els) {
      if (e.hid) continue; const { x, y, w, h } = e, z = e.size || 15, S = solid(e.fill ?? '@surface'), A = solid(e.fill || '@accent'), T = C.text, n = items(e).length || 1; L.push(`    // ${(CD.names[e.t] || e.t)}${e.text ? ': ' + e.text.replace(/\s+/g, ' ').slice(0, 40) : ''}`);
      switch (e.t) {
        case 'text': { const k = sc(z), m = Math.max(1, Math.floor(w / (6 * k))), R = []; e.text.split('\n').forEach(q => { let l = ''; q.split(' ').forEach(v => { if (l && [...(l + ' ' + v)].length > m) { R.push(l); l = v; } else l = l ? l + ' ' + v : v; }); R.push(l); }); R.forEach((l, i) => Q(l, e.align === 'middle' ? x + w / 2 : e.align === 'end' ? x + w : x, y + (i + .5) * Math.max(12 * k, z * (e.lh || 1.3)), z, solid(e.color || '@text') || T, e.align)); break; }
        case 'button': { const k = e.look || th.btn.look; if (k === 'outline') frame(x, y, w, h, A, 2); else if (k !== 'text') F(x, y, w, h, k === 'soft' ? CD.mix(C.bg, A, .18) : k === 'glass' ? CD.mix(C.bg, T, .14) : A); Q(e.text || '>', x + w / 2, y + h / 2, z, ['outline', 'soft', 'text'].includes(k) ? A : e.color ? solid(e.color) || T : e.fill ? CD.on(A) : C.onAccent, 'middle', w - 8); break; }
        case 'nav': F(x, y, w, h, S); F(x, y + h - 1, w, 1, C.line); Q(e.text, x + z, y + h / 2, z * 1.2, T); { let r = x + w - z; [...items(e)].reverse().forEach(i => { if (i.t) { Q(i.t, r, y + h / 2, z, T, 'end'); r -= tw(i.t, z) + z * 1.6; } }); } break;
        case 'tabs': F(x, y, w, h, S); F(x, y, w, 1, C.line); items(e).forEach((i, k) => { const s = k === (e.sel || 0); if (s) F(x + k * w / n, y, w / n, 3, C.accent); Q(i.t || String(k + 1), x + (k + .5) * w / n, y + h / 2, z, s ? C.accent : C.dim, 'middle', w / n); }); break;
        case 'menu': if (!e.flat) { F(x, y, w, h, S); frame(x, y, w, h, C.line); } items(e).forEach((i, k) => { const q = h / n, s = k === (e.sel ?? 0); if (s) F(x + 4, y + k * q + 2, w - 8, q - 4, C.accent); Q(i.t, x + z, y + (k + .5) * q, z, s ? C.onAccent : T, '', w - 2 * z); }); break;
        case 'list': F(x, y, w, h, S); items(e).forEach((i, k) => { const q = h / n, m = y + (k + .5) * q; if (k) F(x + z, y + k * q, w - 2 * z, 1, C.line); Q(i.t, x + z, i.d ? m - z * .7 : m, z, T, '', w * .7); if (i.d) Q(i.d, x + z, m + z * .7, z * .8, C.dim, '', w * .7); if (i.v) Q(i.v, x + w - z, m, z, T, 'end'); }); break;
        case 'window': F(x, y, w, h, solid(e.fill ?? '@bg')); F(x, y, w, z * 2.5, C.surface); F(x, y, w, 2, C.accent); frame(x, y, w, h, C.line); Q(e.text, x + z, y + z * 1.25, z, T); Q('x', x + w - z, y + z * 1.25, z, C.highlight, 'end'); break;
        case 'taskbar': { F(x, y, w, h, S); F(x, y, w, 1, C.line); let q = x + 4; const b = (t, c, f) => { const m = tw(t, z) + z; F(q, y + 4, m, h - 8, f); Q(t, q + m / 2, y + h / 2, z, c, 'middle'); q += m + 6; }; b(e.text || 'Start', CD.on(C.highlight), C.highlight); items(e).forEach((i, k) => i.t && b(i.t, k === (e.sel || 0) ? C.accent : T, S)); Q(e.clock || '15:56', x + w - 8, y + h / 2, z, T, 'end'); break; }
        case 'input': case 'drop': { const l = e.label ? z * 1.75 : 0; if (l) Q(e.label, x, y + z * .6, z * .9, T); F(x, y + l, w, h - l, S); frame(x, y + l, w, h - l, C.line); Q(e.t === 'drop' ? (items(e)[e.sel || 0] || {}).t : e.val || e.text, x + z, y + l + (h - l) / 2, z, e.t === 'drop' || e.val ? T : C.dim, '', w - 2 * z); if (e.t === 'drop') Q('v', x + w - z, y + h / 2, z, C.dim, 'end'); break; }
        case 'progress': case 'slider': { const b = e.t === 'slider' ? h * .2 : h, o = (h - b) / 2, v = (e.val ?? 50) / 100; F(x, y + o, w, b, CD.mix(C.surface, T, .18)); F(x, y + o, w * v, b, A); if (e.t === 'slider') F(x + (w - 8) * v, y, 8, h, T); break; }
        case 'toggle': F(x, y, w, h, e.on ? A : CD.mix(C.surface, T, .28)); F(e.on ? x + w - h + 3 : x + 3, y + 3, h - 6, h - 6, '#ffffff'); break;
        case 'check': frame(x, y + h / 2 - z * .7, z * 1.4, z * 1.4, C.dim, 2); if (e.on) F(x + 4, y + h / 2 - z * .7 + 4, z * 1.4 - 8, z * 1.4 - 8, A); Q(e.text, x + z * 2.1, y + h / 2, z, T); break;
        case 'badge': F(x, y, w, h, e.look === 'solid' ? A : CD.mix(C.bg, A, .18)); Q(e.text, x + w / 2, y + h / 2, z, e.look === 'solid' ? CD.on(A) : A, 'middle'); break;
        case 'seg': case 'chips': F(x, y, w, h, CD.mix(C.surface, T, .1)); items(e).forEach((i, k) => { const s = k === (e.sel ?? 0); if (s) F(x + k * w / n, y, w / n, h, C.accent); Q(i.t, x + (k + .5) * w / n, y + h / 2, z, s ? C.onAccent : T, 'middle', w / n - 6); }); break;
        case 'bubble': { const m = Math.max(1, Math.floor((w - 1.8 * z) / (6 * sc(z)))), R = []; let l = ''; (e.text || '').split(/\s+/).forEach(v => { if (l && [...(l + ' ' + v)].length > m) { R.push(l); l = v; } else l = l ? l + ' ' + v : v; }); R.push(l); F(x, y, w, Math.max(h, R.length * 12 * sc(z) + z * 1.2), e.me ? A : S); R.forEach((q, r) => Q(q, x + z * .9, y + z * 1.2 + r * 12 * sc(z), z, e.me ? C.onAccent : T)); break; }
        case 'chart': { const V = items(e).map(i => parseFloat(i.v) || 0), M = Math.max(1, ...V), H = h - z * 1.9; V.forEach((v, k) => { const b = (H - z * 1.5) * v / M; F(x + (k + .2) * w / n, y + H - b, w / n * .6, b, v === M ? A : CD.mix(A, C.surface, .5)); Q(items(e)[k].t, x + (k + .5) * w / n, y + h - z * .7, z * .9, C.dim, 'middle', w / n); }); F(x, y + H, w, 1, C.line); break; }
        case 'table': { F(x, y, w, h, S); const R = (e.text || '').split('\n').map(q => q.split('|').map(v => v.trim())), m = Math.max(...R.map(r => r.length)); R.forEach((r, i) => { const q = h / R.length; if (i) F(x + z, y + i * q, w - 2 * z, 1, C.line); r.forEach((v, j) => Q(v, j ? x + w - z - (m - 1 - j) * (w - z) / (m + .5) : x + z, y + (i + .5) * q, z, i ? T : C.dim, j ? 'end' : '')); }); break; }
        case 'line': F(x, y + h / 2 - (e.sw || 2) / 2, w, e.sw || 2, solid(e.stroke || '@line')); break;
        case 'rect': { const f = solid(e.fill ?? '@surface'); F(x, y, w, h, f); if (e.stroke) frame(x, y, w, h, solid(e.stroke), Math.max(1, Math.round(e.sw || 1))); break; }
        case 'art': F(x, y, w, h, solid((e.c || ['@bg'])[0])); if (e.kind === 'caroiaj') { const g = CD.mix(solid((e.c || ['@bg'])[0]), solid((e.c || [0, '@accent'])[1]), .12); for (let i = 40; i < w; i += 40) F(x + i, y, 1, h, g); for (let i = 40; i < h; i += 40) F(x, y + i, w, 1, g); } break;
        case 'icon': if (solid(e.fill)) F(x, y, w, h, solid(e.fill)); L.push(`    // aici vine pictograma „${e.icon}” (blit), ${X(w)} x ${X(h)} la (${X(x)}, ${X(y)})`); break;
        default: F(x, y, w, h, e.t === 'path' ? null : S); L.push(`    // de completat de mana: ${e.t}, ${X(w)} x ${X(h)} la (${X(x)}, ${X(y)})`);
      }
    }
    return `//! ${doc.name}, pagina „${p.name}”. Generat de Cyber Design pentru Cyber Universe OS.\n//! Foloseste doar \`Canvas::fill\` si \`Canvas::text\` din \`cyber_user::gfx\` (dreptunghiuri si fontul 5 x 10).\n//! Colturile rotunde, umbrele si degradeurile se vad drepte si pline aici.\n#![allow(dead_code)]\nuse cyber_user::gfx::Canvas;\n\npub const LATIME: usize = ${X(p.w)};\npub const INALTIME: usize = ${X(p.h)};\n\n${Object.entries(names).map(([h, n]) => `pub const ${n}: u32 = ${lit(h)};`).join('\n')}\n\n/// Aceleasi culori pentru \`user/src/tema.rs\`:\n/// Palette { background: ${lit(C.bg)}, bar: ${lit(CD.mix(C.bg, C.surface, .55))}, surface: ${lit(C.surface)}, text: ${lit(C.text)},\n///   dim: ${lit(C.dim)}, accent: ${lit(C.accent)}, on_accent: ${lit(C.onAccent)}, highlight: ${lit(C.highlight)}, on_notice: 0x00_0D_15_20 }\npub fn deseneaza(c: &mut Canvas) {\n${L.join('\n')}\n}\n`;
  };

  /* salvare: in pagina de pe claude.ai prin „downloads”, altfel prin foaia de trimitere a telefonului sau descarcare */
  let dl = null; if (window.claude?.use) window.claude.use('downloads').then(d => dl = d).catch(() => { });
  CD.give = async (name, blob) => {
    if (window.claude?.use) { if (!dl) throw Error('Salvarea nu este disponibilă aici.'); await dl.save({ filename: name, data: blob }); return; }
    const f = new File([blob], name, { type: blob.type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  };
})();
