/* Cyber Design: pastrarea designurilor. Pe telefon in IndexedDB; in pagina de pe claude.ai si intr-o baza la care ajunge si Claude. */
(function () {
  const CD = window.CD, mem = new Map(); let idb = null, cloud = null, assets = null, writing = Promise.resolve();
  const open = () => new Promise(r => { try { const q = indexedDB.open('cyber-design', 1); q.onupgradeneeded = () => q.result.createObjectStore('d', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => r(null); } catch { r(null); } });
  const tx = (m, f) => new Promise(r => { if (!idb) return r(); try { const t = idb.transaction('d', m), q = f(t.objectStore('d')); t.oncomplete = () => r(q && q.result); t.onerror = t.onabort = () => r(); } catch { r(); } });
  const S = CD.store = {
    mode: 'telefon', onremote: null, onlist: null,
    async init() { idb = await open(); (await tx('readonly', s => s.getAll()) || []).forEach(r => { const d = CD.cleanDoc(r.doc); d && mem.set(d.id, { doc: d, up: r.up || {}, at: d.at }); }); navigator.storage?.persist?.().catch(() => { }); S.cloud(); },
    list: () => [...mem.values()].map(r => r.doc).sort((a, b) => b.at - a.at),
    get: id => mem.get(id)?.doc,
    async save(doc) { doc.at = Date.now(); const r = mem.get(doc.id) || { up: {} }; r.doc = doc; r.at = doc.at; mem.set(doc.id, r); const c = JSON.parse(JSON.stringify(doc)); await tx('readwrite', s => s.put({ id: doc.id, doc: c, up: r.up })); S.push(c, r); },
    async del(id) { mem.delete(id); await tx('readwrite', s => s.delete(id)); if (cloud) cloud.doc('designs/' + id).set({ del: true, at: Date.now() }).catch(() => { }); },
    async cloud() {
      if (!window.claude?.use) return; let db; try { db = await window.claude.use('db'); } catch { } if (!db) return;
      try { assets = await window.claude.use('assets'); } catch { }
      let first = true;
      db.collection('designs').onSnapshot(sn => {
        if (first && !sn.metadata?.fromCache) { first = false; cloud = db; S.mode = 'claude'; const have = new Set(sn.docs.map(d => d.id)); mem.forEach((r, id) => { const c = sn.docs.find(d => d.id === id)?.data(); if (!have.has(id) || (!c.del && c.at < r.at)) S.push(JSON.parse(JSON.stringify(r.doc)), r); }); }
        let ch = false;
        sn.docs.forEach(s => { const c = s.data(), r = mem.get(s.id); if (!c) return; if (c.del) { if (r && c.at > r.at) { mem.delete(s.id); tx('readwrite', x => x.delete(s.id)); ch = true; } return; } if (r && c.at <= r.at) return; let d; try { d = CD.cleanDoc({ ...JSON.parse(c.json), id: s.id, at: c.at }); } catch { } if (!d) return; for (const k in d.images) if (r?.doc.images[k]) d.images[k] = r.doc.images[k]; const up = r?.up || {}; mem.set(s.id, { doc: d, up, at: d.at }); tx('readwrite', x => x.put({ id: d.id, doc: d, up })); ch = true; S.onremote && S.onremote(d, c.by); });
        if (ch || S._m !== S.mode) { S._m = S.mode; S.onlist && S.onlist(); }
      }, () => { });
    },
    push(doc, r) { /* poza se urca o singura data, designul pastreaza doar adresa ei */
      if (!cloud) return; writing = writing.then(async () => {
        if (mem.get(doc.id)?.at > doc.at) return;
        for (const k in doc.images) { const v = doc.images[k]; if (v[0] === '/') continue; if (!r.up[k] && assets) try { r.up[k] = (await assets.upload(CD.toBlob(v))).id; } catch { } if (r.up[k]) doc.images[k] = '/_blob/' + r.up[k]; else delete doc.images[k]; }
        await cloud.doc('designs/' + doc.id).set({ name: doc.name, at: doc.at, by: 'telefon', json: JSON.stringify(doc) }); tx('readwrite', s => s.put({ id: doc.id, doc: mem.get(doc.id)?.doc || doc, up: r.up }));
      }).catch(e => { console.warn('sincronizare', e); });
    }
  };
  CD.toBlob = u => { const [h, b] = u.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: h.slice(5).split(';')[0] }); };
  CD.toURL = b => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(b); });
})();
