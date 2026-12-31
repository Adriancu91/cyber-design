/* Cyber Design: formate de pagina, stiluri, biblioteca de elemente si curatarea fisierelor primite */
(function () {
  const CD = window.CD;
  CD.formats = [
    { id: 'telefon', n: 'Telefon', w: 390, h: 844, k: 1, ic: 'smartphone' },
    { id: 'telefon-lung', n: 'Telefon, cu derulare', w: 390, h: 1500, vh: 844, k: 1, ic: 'smartphone' },
    { id: 'web', n: 'Pagină web', w: 1440, h: 900, k: 1.15, ic: 'panel-top' },
    { id: 'web-lung', n: 'Pagină web, cu derulare', w: 1440, h: 2200, vh: 900, k: 1.15, ic: 'panel-top' },
    { id: 'cyber', n: 'Cyber Universe OS', w: 1280, h: 800, k: 1, ic: 'app-window' },
    { id: 'prezentare', n: 'Prezentare 16:9', w: 1920, h: 1080, k: 2, ic: 'monitor' },
    { id: 'a4', n: 'Foaie A4', w: 794, h: 1123, k: 1.1, ic: 'file-text' },
    { id: 'tableta', n: 'Tabletă', w: 1180, h: 820, k: 1.1, ic: 'tablet' },
    { id: 'patrat', n: 'Postare pătrată', w: 1080, h: 1080, k: 2.4, ic: 'square' },
    { id: 'poveste', n: 'Poveste pe verticală', w: 1080, h: 1920, k: 2.6, ic: 'rectangle-horizontal' }
  ];
  CD.kOf = p => p.k || (CD.formats.find(f => f.w === p.w) || {}).k || Math.max(1, Math.min(p.w, p.h) / 420);

  const st = (n, title, body, r, shape, look, c) => ({ n, title, body, r, btn: { shape, look }, colors: { bg: c[0], surface: c[1], text: c[2], dim: c[3], accent: c[4], onAccent: c[5], highlight: c[6], line: c[7] } });
  CD.styles = [
    st('Cyber Universe', 'Oxanium', 'Instrument Sans', 10, 'cut', 'solid', ['#060b1a', '#0d1a36', '#e6f1ff', '#a9b8d4', '#22d3ee', '#060b1a', '#f5b942', '#1b2b52']),
    st('Kronos', 'Unbounded', 'Manrope', 14, 'round', 'solid', ['#0a0d14', '#151b28', '#f6efe0', '#aaa695', '#f5b942', '#1a1204', '#22d3ee', '#2b3345']),
    st('Bancă internațională', 'Manrope', 'Manrope', 18, 'pill', 'solid', ['#ffffff', '#f0f3f8', '#0b1b33', '#56657d', '#0b3bd9', '#ffffff', '#00b894', '#dbe2ec']),
    st('Elvețian', 'Archivo', 'Archivo', 0, 'square', 'solid', ['#ffffff', '#f1f1ef', '#111111', '#5f5f5b', '#e4002b', '#ffffff', '#111111', '#d4d4d0']),
    st('Hotel de lux', 'Playfair Display', 'Manrope', 2, 'square', 'outline', ['#10231d', '#18322a', '#f3eee2', '#b2bcae', '#cfae70', '#10231d', '#e8d9b5', '#2c4a3f']),
    st('Revistă', 'Fraunces', 'Instrument Sans', 6, 'round', 'solid', ['#e9edf2', '#ffffff', '#1c2430', '#5b6675', '#23395b', '#ffffff', '#d9652b', '#cdd5df']),
    st('Magazin', 'Sofia Sans Condensed', 'Instrument Sans', 12, 'round', 'solid', ['#ffffff', '#f4f4f1', '#16181d', '#646872', '#16181d', '#ffffff', '#ff5a1f', '#e2e2dc']),
    st('Sănătate', 'Manrope', 'Manrope', 22, 'pill', 'soft', ['#f3fafb', '#ffffff', '#0f3540', '#54727b', '#0c7c92', '#ffffff', '#f0a04b', '#d3e6ea']),
    st('Reciclare', 'Archivo', 'Instrument Sans', 14, 'round', 'solid', ['#f4f7ee', '#ffffff', '#17291b', '#566a59', '#1f7a3d', '#ffffff', '#f2b705', '#d6e0cf']),
    st('Joc', 'Baloo 2', 'Baloo 2', 20, 'round', '3d', ['#1c3f7c', '#28559f', '#ffffff', '#c1d5f5', '#ffc928', '#3d2500', '#3ddc84', '#3f70c0']),
    st('Studio de noapte', 'Unbounded', 'Instrument Sans', 16, 'pill', 'solid', ['#101113', '#1c1e22', '#f4f4f2', '#a1a4aa', '#ff6b35', '#1a0a02', '#ffd166', '#30333a']),
    st('Terminal', 'JetBrains Mono', 'JetBrains Mono', 4, 'square', 'outline', ['#0c1210', '#131c19', '#d5efe2', '#83a395', '#4be3a0', '#04130c', '#ffc857', '#23342d'])
  ];

  /* ---------- fabrica de elemente ---------- */
  const E = CD.E = (t, x, y, w, h, o = {}) => ({ id: CD.uid(), t, x, y, w, h, ...o });
  const group = CD.group = a => { const g = CD.uid(); a.forEach(e => e.g = g); return a; };
  const it = (t, i, d, v) => ({ t, ...(i && { i }), ...(d && { d }), ...(v && { v }) });
  CD.it = it;
  CD.scaleEl = (e, k) => { ['x', 'y', 'w', 'h'].forEach(p => e[p] *= k); ['size', 'cw'].forEach(p => e[p] && (e[p] = Math.round(e[p] * k * 10) / 10)); if (e.sw) e.sw = Math.max(.5, Math.round(e.sw * k * 10) / 10); return e; };
  const btn = (n, o, w = 170, h = 50) => ({ n, w, h, make: () => [E('button', 0, 0, w, h, { text: 'Continuă', ...o })] });
  const one = (n, t, w, h, o) => ({ n, w, h, make: () => [E(t, 0, 0, w, h, typeof o === 'function' ? o() : JSON.parse(JSON.stringify(o || {})))] });
  const txt = (n, text, size, o = {}, w = 300) => ({ n, w, h: Math.ceil(size * (o.lh || 1.3)) * (o.rows || 1), make: () => { const { rows, ...p } = o; return [E('text', 0, 0, w, Math.ceil(size * (o.lh || 1.3)) * (rows || 1), { text, size, ...p })]; } });

  CD.lib = [
    { n: 'Butoane', ic: 'rectangle-horizontal', items: [
      btn('Din stil', {}), btn('Plin', { look: 'solid', shape: 'round' }), btn('Pastilă', { look: 'solid', shape: 'pill' }), btn('Colțuri tăiate', { look: 'solid', shape: 'cut' }), btn('Contur', { look: 'outline', shape: 'round' }), btn('Discret', { look: 'soft', shape: 'pill' }),
      btn('Degrade', { look: 'grad', shape: 'pill' }), btn('În relief', { look: '3d', shape: 'round' }, 170, 54), btn('Luminos', { look: 'glow', shape: 'cut' }), btn('Sticlă', { look: 'glass', shape: 'round' }), btn('Drept', { look: 'solid', shape: 'square' }), btn('Doar text', { look: 'text' }),
      btn('Cu pictogramă', { icon: 'arrow-right', end: true }), btn('Doar pictogramă', { text: '', icon: 'plus', shape: 'pill' }, 56, 56), btn('Lat', { icon: 'send', text: 'Trimite' }, 330, 54) ] },
    { n: 'Text', ic: 'type', items: [
      txt('Titlu mare', 'Titlu mare', 40, { font: '@title', weight: 750, lh: 1.08, ls: -.5 }), txt('Titlu', 'Titlu de secțiune', 26, { font: '@title', weight: 700, lh: 1.15 }), txt('Subtitlu', 'Subtitlu explicativ', 18, { weight: 550 }),
      txt('Paragraf', 'Scrie aici textul tău. Se așază singur pe rânduri când schimbi lățimea.', 16, { rows: 3, lh: 1.45 }, 280), txt('Notă mică', 'Notă mică sau dată', 13, { color: '@dim' }, 200), txt('Cifră mare', '1.284', 64, { font: '@title', weight: 750, color: '@accent', lh: 1.05 }, 240),
      { n: 'Citat', w: 300, h: 120, make: () => group([E('icon', 0, 0, 34, 34, { icon: 'quote', color: '@highlight' }), E('text', 0, 42, 300, 72, { text: 'Un gând scurt care rămâne în minte.', size: 24, font: '@title', weight: 600, lh: 1.25 })]) },
      one('Etichetă', 'badge', 96, 30, { text: 'Nou', icon: 'sparkles' }), one('Etichetă plină', 'badge', 96, 30, { text: 'Activ', look: 'solid' }) ] },
    { n: 'Forme', ic: 'shapes', items: [
      one('Dreptunghi', 'rect', 200, 130, {}), one('Card cu umbră', 'rect', 200, 130, { shadow: 2 }), one('Colțuri tăiate', 'rect', 200, 130, { cut: true, r: 22, stroke: '@accent', sw: 2 }), one('Degrade', 'rect', 200, 130, { fill: { g: ['@accent', '@highlight'], a: 130 } }), one('Cerc', 'ellipse', 120, 120, {}), one('Inel', 'ellipse', 120, 120, { fill: 'none', stroke: '@accent', sw: 10 }),
      ...Object.entries({ triunghi: 'Triunghi', stea: 'Stea', hexagon: 'Hexagon', romb: 'Romb', sageata: 'Săgeată', paralelogram: 'Paralelogram', insigna: 'Insignă' }).map(([k, n]) => one(n, 'poly', 120, k === 'sageata' ? 80 : 116, { kind: k })), one('Linie', 'line', 220, 12, { stroke: '@dim' }), one('Linie întreruptă', 'line', 220, 12, { stroke: '@dim', dash: true }), one('Linie cu săgeată', 'line', 220, 24, { stroke: '@accent', sw: 3, arrow: true }) ] },
    { n: 'Meniuri', ic: 'menu', items: [
      one('Bară de sus', 'nav', 390, 60, { text: 'Titlul paginii', icon: 'arrow-left', fix: 'top', items: [it('', 'search'), it('', 'ellipsis-vertical')] }), one('Bară centrată', 'nav', 390, 60, { text: 'Acasă', icon: 'menu', mid: true, fix: 'top', items: [it('', 'bell')] }),
      one('Bară de jos', 'tabs', 390, 76, { fix: 'bottom', items: [it('Acasă', 'house'), it('Caută', 'search'), it('Salvate', 'heart'), it('Profil', 'user')] }), one('Bară plutitoare', 'tabs', 300, 64, { fix: 'bottom', kind: 'pluteste', items: [it('', 'house'), it('', 'search'), it('', 'plus'), it('', 'user')] }),
      one('Meniu vertical', 'menu', 220, 220, { items: [it('Panou', 'layout-dashboard'), it('Proiecte', 'folder'), it('Mesaje', 'message-circle'), it('Rapoarte', 'chart-column'), it('Setări', 'settings')] }), one('Meniu de site', 'nav', 1100, 72, { text: 'Marca ta', icon: 'orbit', fix: 'top', items: [it('Produse'), it('Prețuri'), it('Despre noi'), it('Contact')] }),
      one('Alegere între file', 'seg', 320, 44, { items: [it('Zi'), it('Săptămână'), it('Lună')] }), one('Filtre', 'chips', 340, 40, { items: [it('Toate'), it('Noi', 'sparkles'), it('Populare'), it('Reduceri')] }) ] },
    { n: 'Liste', ic: 'list', items: [
      one('Listă de acțiuni', 'list', 340, 232, { items: [it('Notificări', 'bell', 'Sunete și alerte'), it('Securitate', 'shield', 'Parolă și amprentă'), it('Limbă', 'globe', '', 'Română'), it('Ajutor', 'circle-help', 'Întrebări și contact')] }), one('Carduri', 'list', 340, 250, { kind: 'carduri', items: [it('Comanda 1042', 'package', 'Pleacă azi', '240 lei'), it('Comanda 1041', 'truck', 'Pe drum', '89 lei'), it('Comanda 1040', 'circle-check', 'Livrată', '512 lei')] }),
      one('Listă simplă', 'list', 320, 180, { kind: 'simplu', items: [it('Prima linie'), it('A doua linie'), it('A treia linie'), it('A patra linie')] }), one('Tabel', 'table', 340, 190, { text: 'Material | Kg | Preț\nCupru | 120 | 38 lei\nAluminiu | 340 | 9 lei\nPlăci | 56 | 22 lei' }),
      { n: 'Conversație', w: 340, h: 170, make: () => [E('bubble', 0, 0, 240, 68, { text: 'Bună! Cu ce începem astăzi?' }), E('bubble', 90, 84, 250, 86, { me: true, text: 'Vreau o interfață nouă pentru aplicația mea.' })] }, one('Stele', 'stars', 150, 26, { val: 4 }) ] },
    { n: 'Derulări', ic: 'chevrons-up-down', items: [
      one('Listă derulantă', 'drop', 280, 50, { items: [it('București'), it('Ilfov'), it('Cluj'), it('Constanța')], sel: 0 }), one('Listă deschisă', 'drop', 280, 50, { open: true, items: [it('Întunecat', 'moon'), it('Luminos', 'sun'), it('Automat', 'refresh-cw')], sel: 0 }),
      one('Secțiuni care se deschid', 'accord', 340, 240, { sel: 0, items: [it('Cum funcționează?', '', 'Apeși pe o întrebare și răspunsul se deschide sub ea.'), it('Cât durează?', '', 'Scrie aici răspunsul tău.'), it('Pot anula oricând?', '', 'Scrie aici răspunsul tău.')] }), one('Carduri laterale', 'carousel', 390, 220, { items: [it('Prima destinație', '', 'de la 120 €'), it('A doua', '', 'de la 90 €'), it('A treia', '', 'de la 200 €')] }),
      one('Text cu derulare', 'scroll', 300, 180, { text: 'Aici poate sta un text lung, de exemplu termenii unei aplicații sau un jurnal.\n\nÎn modul „Vezi” tragi cu degetul în sus și în jos, iar bara din dreapta arată unde ai ajuns.\n\nPoți lipi oricât text vrei. Zona rămâne la aceeași mărime, iar textul se mișcă în interiorul ei.' }) ] },
    { n: 'Câmpuri', ic: 'text-cursor-input', items: [
      one('Câmp cu etichetă', 'input', 320, 78, { label: 'Email', text: 'nume@exemplu.ro', icon: 'mail' }), one('Parolă', 'input', 320, 78, { label: 'Parola', text: 'Cel puțin 8 caractere', icon: 'lock', secret: true }), one('Căutare', 'input', 320, 48, { text: 'Caută', icon: 'search' }), one('Comutator pornit', 'toggle', 56, 32, { on: true }), one('Comutator oprit', 'toggle', 56, 32, {}),
      one('Bifă', 'check', 240, 30, { on: true, text: 'Sunt de acord' }), one('Alegere unică', 'check', 240, 30, { on: true, round: true, text: 'Livrare rapidă' }), one('Glisor', 'slider', 280, 30, { val: 60 }), one('Progres', 'progress', 280, 10, { val: 68 }), one('Inel de progres', 'progress', 120, 120, { kind: 'inel', val: 72 }) ] },
    { n: 'Imagini', ic: 'image', items: [
      one('Loc pentru imagine', 'image', 280, 180, {}), one('Imagine rotundă', 'image', 130, 130, { round: true }), one('Avatar', 'avatar', 64, 64, { text: 'AI' }), one('Avatar conectat', 'avatar', 64, 64, { dot: true }),
      ...Object.entries(CD.art).map(([k, a]) => one(a[0], 'art', 280, 190, { kind: k, r: 16 })) ] },
    { n: 'Grafice', ic: 'chart-column', items: [
      one('Coloane', 'chart', 320, 190, { items: [['L', 12], ['Ma', 19], ['Mi', 15], ['J', 27], ['V', 22]].map(a => ({ t: a[0], v: a[1] })) }), one('Linie', 'chart', 320, 170, { kind: 'linie', items: [['ian', 12], ['feb', 18], ['mar', 15], ['apr', 26], ['mai', 24], ['iun', 34]].map(a => ({ t: a[0], v: a[1] })) }), one('Inel', 'chart', 320, 150, { kind: 'inel', items: [['Cupru', 45], ['Aluminiu', 30], ['Plăci', 25]].map(a => ({ t: a[0], v: a[1] })) }),
      { n: 'Card cu cifră', w: 200, h: 132, make: () => group([E('rect', 0, 0, 200, 132, {}), E('text', 18, 18, 130, 18, { text: 'Vânzări azi', size: 14, color: '@dim' }), E('text', 18, 42, 170, 40, { text: '4.820 lei', size: 32, font: '@title', weight: 700, lh: 1.2 }), E('icon', 18, 97, 18, 18, { icon: 'trending-up', color: '@accent' }), E('text', 42, 97, 140, 18, { text: '12% față de ieri', size: 13.5, color: '@dim' })]) } ] },
    { n: 'Carduri', ic: 'gallery-horizontal', items: [
      { n: 'Card de produs', w: 220, h: 300, make: () => group([E('rect', 0, 0, 220, 300, { shadow: 1 }), E('art', 10, 10, 200, 150, { kind: 'forme', r: 10 }), E('text', 16, 172, 190, 24, { text: 'Nume produs', size: 18, weight: 650 }), E('text', 16, 198, 190, 20, { text: 'Descriere pe scurt', size: 14, color: '@dim' }), E('text', 16, 246, 100, 30, { text: '149 lei', size: 21, font: '@title', weight: 700 }), E('button', 160, 240, 44, 44, { text: '', icon: 'plus', shape: 'pill', look: 'solid' })]) },
      { n: 'Card de știre', w: 340, h: 120, make: () => group([E('rect', 0, 0, 340, 120, {}), E('art', 10, 10, 100, 100, { kind: 'munti', r: 10 }), E('text', 124, 14, 200, 46, { text: 'Titlul știrii pe două rânduri', size: 17, weight: 650, lh: 1.3 }), E('text', 124, 82, 200, 20, { text: 'Acum 2 ore', size: 13.5, color: '@dim' })]) },
      { n: 'Fereastră de confirmare', w: 310, h: 220, make: () => group([E('rect', 0, 0, 310, 220, { shadow: 3 }), E('text', 24, 26, 262, 30, { text: 'Ștergi proiectul?', size: 22, font: '@title', weight: 700 }), E('text', 24, 66, 262, 66, { text: 'Proiectul se șterge de pe acest telefon. Nu mai poate fi adus înapoi.', size: 15, color: '@dim', lh: 1.45 }), E('button', 24, 150, 125, 46, { text: 'Păstrează', look: 'outline' }), E('button', 161, 150, 125, 46, { text: 'Șterge', look: 'solid' })]) },
      { n: 'Card de abonament', w: 260, h: 330, make: () => group([E('rect', 0, 0, 260, 330, { stroke: '@accent', sw: 2 }), E('text', 22, 22, 200, 26, { text: 'Profesional', size: 19, weight: 650 }), E('text', 22, 54, 216, 48, { text: '15 € pe lună', size: 34, font: '@title', weight: 750, lh: 1.3 }), ...['Toate aplicațiile', 'Pe două calculatoare', 'Ajutor în română'].flatMap((t, i) => [E('icon', 22, 126 + i * 36, 20, 20, { icon: 'check', color: '@accent', sw: 2.6 }), E('text', 52, 126 + i * 36, 190, 20, { text: t, size: 15 })]), E('button', 22, 258, 216, 50, { text: 'Începe luna gratuită' })]) } ] },
    { n: 'Sistem', ic: 'app-window', items: [
      one('Fereastră', 'window', 460, 300, { text: 'Documente', icon: 'folder' }), one('Bară de sistem', 'taskbar', 1280, 44, { sel: 0, items: [it('Kronos', 'hourglass'), it('Fișiere', 'folder'), it('Navigator', 'globe')] }),
      one('Meniu Start', 'menu', 260, 330, { sel: 2, items: [it('Birou', 'file-text'), it('Internet', 'globe'), it('Kronos', 'hourglass'), it('Imagini și sunet', 'image'), it('Sistem', 'settings'), it('Jocuri', 'gamepad-2'), it('Oprire', 'power')] }),
      ...[['folder', 'Fișiere'], ['terminal', 'Terminal'], ['hourglass', 'Kronos'], ['globe', 'Navigator']].map(([i, n]) => ({ n: 'Pictogramă ' + n, w: 84, h: 92, make: () => group([E('icon', 14, 0, 56, 56, { icon: i, fill: '@surface', color: '@highlight' }), E('text', 0, 64, 84, 20, { text: n, size: 14, align: 'middle' })]) })),
      { n: 'Stare sistem', w: 300, h: 132, make: () => group([E('rect', 0, 0, 300, 132, { r: 2 }), E('rect', 0, 0, 4, 132, { fill: '@highlight', r: 0 }), ...[['Kronos', 'pornit', '@highlight'], ['Placa video', 'antrenare', '@accent'], ['Rețea', 'conectat', '@accent']].flatMap(([a, b, c], i) => [E('rect', 22, 28 + i * 34, 9, 9, { fill: c, r: 1 }), E('text', 44, 22 + i * 34, 110, 20, { text: a, size: 15, weight: 600 }), E('text', 160, 22 + i * 34, 124, 20, { text: b, size: 15, color: '@dim' })])]) } ] }
  ];
  CD.names = { text: 'Text', rect: 'Dreptunghi', ellipse: 'Cerc', poly: 'Formă', line: 'Linie', path: 'Desen', image: 'Imagine', art: 'Fundal desenat', icon: 'Pictogramă', button: 'Buton', input: 'Câmp', toggle: 'Comutator', check: 'Bifă', slider: 'Glisor', progress: 'Progres', stars: 'Stele', badge: 'Etichetă', avatar: 'Avatar', bubble: 'Mesaj', list: 'Listă', menu: 'Meniu', nav: 'Bară de sus', tabs: 'Bară de jos', seg: 'File', chips: 'Filtre', drop: 'Listă derulantă', accord: 'Secțiuni', scroll: 'Text cu derulare', carousel: 'Carduri laterale', table: 'Tabel', chart: 'Grafic', window: 'Fereastră', taskbar: 'Bară de sistem' };
  CD.anims = { apare: 'Apare', sus: 'Urcă', stanga: 'Din stânga', dreapta: 'Din dreapta', zoom: 'Crește', sare: 'Sare', roteste: 'Se rotește', pulseaza: 'Pulsează', pluteste: 'Plutește', luceste: 'Licărește' };

  [CD.icons, CD.fonts, CD.art, CD.anims, CD.draw, CD.poly].forEach(o => Object.setPrototypeOf(o, null));

  /* ---------- documente ---------- */
  CD.newPage = (f, n) => { const F = CD.formats.find(x => x.id === f) || CD.formats[0]; return { id: CD.uid(), name: n || 'Pagina 1', w: F.w, h: F.h, ...(F.vh && { vh: F.vh }), k: F.k, bg: '@bg', els: [] }; };
  CD.newDoc = (name, pages, style = 0) => { const { n, ...th } = JSON.parse(JSON.stringify(typeof style === 'number' ? CD.styles[style] : style)); return { v: 1, id: CD.uid() + CD.uid(), name, theme: th, pages, images: {}, at: Date.now() }; };

  /* Orice fisier venit din afara (import, Claude, repo) trece pe aici: raman doar campurile cunoscute, cu valori sigure. */
  const num = (v, d, a = -20000, b = 20000) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; }, str = (v, m = 4000) => typeof v === 'string' ? v.slice(0, m) : typeof v === 'number' ? String(v) : '', idOK = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
  const NUMS = { rot: [-3600, 3600], op: [0, 1], r: [0, 2000], sw: [.1, 200], size: [4, 600], weight: [100, 1000], lh: [.7, 4], ls: [-20, 60], val: [0, 100], sel: [-1, 99], seed: [1, 9999], cw: [20, 4000] }, BOOL = ['round', 'on', 'open', 'me', 'cut', 'italic', 'under', 'dash', 'arrow', 'close', 'end', 'mid', 'flat', 'dot', 'secret', 'lock', 'hid', 'chev', 'line', 'vals'], STR = ['text', 'label', 'clock', 'name'];
  CD.cleanEl = e => {
    if (!e || !CD.draw[e.t]) return null; const o = { id: idOK(e.id) ? e.id : CD.uid(), t: e.t, x: num(e.x, 0), y: num(e.y, 0), w: num(e.w, 100, 1), h: num(e.h, 40, 1) };
    for (const k in NUMS) if (e[k] != null) o[k] = num(e[k], undefined, ...NUMS[k]); BOOL.forEach(k => typeof e[k] === 'boolean' && (o[k] = e[k])); STR.forEach(k => e[k] != null && (o[k] = str(e[k])));
    ['fill', 'color', 'stroke'].forEach(k => CD.okPaint(e[k]) && (o[k] = e[k].g ? { g: e[k].g, a: num(e[k].a, 0) } : e[k]));
    if (CD.icons[e.icon]) o.icon = e.icon; if (e.font && (CD.fonts[e.font] || /^@(title|body)$/.test(e.font))) o.font = e.font; if (['start', 'middle', 'end'].includes(e.align)) o.align = e.align;
    ['kind', 'look', 'shape', 'fit'].forEach(k => /^[a-z0-9]{1,16}$/i.test(e[k] || '') && (o[k] = e[k])); if ([0, 1, 2, 3, 'glow'].includes(e.shadow)) o.shadow = e.shadow; if (['top', 'bottom'].includes(e.fix)) o.fix = e.fix; if (idOK(e.g)) o.g = e.g; if (idOK(e.src)) o.src = e.src;
    if (Array.isArray(e.c)) o.c = e.c.slice(0, 3).filter(CD.okPaint); if (o.c && o.c.length < 3) delete o.c;
    if (Array.isArray(e.items)) o.items = e.items.slice(0, 40).filter(i => i && typeof i === 'object').map(i => ({ t: str(i.t, 400), ...(CD.icons[i.i] && { i: i.i }), ...(i.d && { d: str(i.d, 1500) }), ...(i.v != null && i.v !== '' && { v: str(i.v, 60) }), ...(idOK(i.to) && { to: i.to }), ...(idOK(i.img) && { img: i.img }), ...(CD.art[i.a] && { a: i.a }) }));
    if (Array.isArray(e.pts)) o.pts = e.pts.slice(0, 1500).filter(Array.isArray).map(p => [num(p[0], 0, -5, 5), num(p[1], 0, -5, 5)]);
    if (e.anim && CD.anims[e.anim.k]) o.anim = { k: e.anim.k, d: num(e.anim.d, .6, .1, 20), w: num(e.anim.w, 0, 0, 20) };
    if (e.act && ['page', 'back', 'url', 'toggle'].includes(e.act.t)) { const to = str(e.act.to, 600); if (e.act.t === 'back' || (e.act.t === 'url' ? /^(https?:\/\/|mailto:|tel:)/i.test(to) : idOK(to))) o.act = { t: e.act.t, to }; }
    return o;
  };
  CD.cleanTheme = t => { const b = CD.styles[0], c = {}; for (const k in CD.tokens) c[k] = /^#[0-9a-f]{6}$/i.test(t?.colors?.[k] || '') ? t.colors[k] : b.colors[k]; return { title: CD.fonts[t?.title] ? t.title : b.title, body: CD.fonts[t?.body] ? t.body : b.body, r: num(t?.r, 12, 0, 80), btn: { shape: ['round', 'pill', 'square', 'cut'].includes(t?.btn?.shape) ? t.btn.shape : 'round', look: ['solid', 'outline', 'soft', 'grad', '3d', 'glow', 'glass', 'text'].includes(t?.btn?.look) ? t.btn.look : 'solid' }, colors: c }; };
  CD.cleanPage = p => ({ id: idOK(p?.id) ? p.id : CD.uid(), name: str(p?.name, 80) || 'Pagină', w: num(p?.w, 390, 50, 8000), h: num(p?.h, 844, 50, 20000), ...(p?.vh && { vh: num(p.vh, 844, 50, 8000) }), k: num(p?.k, 1, .2, 10), bg: CD.okPaint(p?.bg) ? p.bg : '@bg', els: (Array.isArray(p?.els) ? p.els : []).slice(0, 1500).map(CD.cleanEl).filter(Boolean) });
  CD.cleanDoc = d => { if (!d || typeof d !== 'object' || !Array.isArray(d.pages) || !d.pages.length) return null; const im = {}; for (const k in d.images || {}) if (idOK(k) && /^(data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$|\/_blob\/[\w-]+$)/.test(d.images[k])) im[k] = d.images[k]; return { v: 1, id: idOK(d.id) ? d.id : CD.uid() + CD.uid(), name: str(d.name, 100) || 'Design', theme: CD.cleanTheme(d.theme), pages: d.pages.slice(0, 80).map(CD.cleanPage), images: im, at: num(d.at, Date.now(), 0, 1e14) }; };
})();
