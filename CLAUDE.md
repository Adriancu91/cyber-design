# Cyber Design, instrucțiuni pentru Claude

Adrian nu programează. Scrie-i în română, scurt. Interfața aplicației este în română, fără roz.

## Ce e unde

| Fișier | Rol |
|---|---|
| `js/render.js` | Desenează orice element ca SVG. Același motor pentru editor, „Vezi”, PDF și pagina exportată. |
| `js/model.js` | Formate, stiluri, biblioteca de elemente, curățarea fișierelor primite (`cleanDoc`). |
| `js/templates.js` | Șabloanele. |
| `js/player.js` | „Vezi”: legături, animații, derulări. |
| `js/export.js` | PDF, PNG, SVG, HTML, CSS, Rust. |
| `js/sketch.js` | Recunoașterea desenului și a schiței din poză. |
| `js/claude.js` | `CD.spec`: **formatul complet al fișierului de design**. Citește-l înainte să scrii un design. |
| `js/store.js` | Păstrarea pe telefon și, în pagina de pe claude.ai, colecția `designs`. |
| `js/app.js` | Editorul. |

Fără pas de construire și fără biblioteci. Un câmp nou al unui element se adaugă în `render.js`, în `cleanEl` (altfel se pierde la deschidere) și în `CD.spec`.

## Când Adrian cere un design

1. Scrie `designuri/<nume>.json` după `CD.spec`, forma `{ "v":1, "name", "theme", "pages", "images":{} }`.
2. Adaugă numele fișierului în `designuri/index.json`.
3. După push apare în aplicație la „De la Claude”. Dosarul este public: fără date private.

## Când Adrian cere ca un design să intre într-o aplicație

Cere fișierul de design (Export → „Fișier de design”). Culorile, fonturile și formele sunt în `theme`, așezarea în `pages[].els`. Scrie componentele native ale aplicației, nu pune SVG-ul ca imagine.

- **Aplicații web:** pornește de la Export → „Stil pentru aplicații” (variabile CSS și clase).
- **Cyber Universe OS:** pornește de la Export → „Cod pentru Cyber Universe OS”. Folosește doar `Canvas::fill` și `Canvas::text` din `cyber_user::gfx`, plus paleta pentru `user/src/tema.rs`. În repo-ul sistemului se respectă regulile de acolo.

## Probă

`python3 -m http.server` în acest dosar, apoi pagina la 390 × 760 cu atingeri. După o schimbare în `render.js` verifică și exportul PDF și pagina web.
