// uma imagem só com o item em todos os lugares do site: lista, ficha, story (começo e perto), destaque no celular e no computador, 3D
// uso: node ferramentas/confere/prova.cjs id [saida.png] [endereço]   (o normal é o site que está rodando em localhost:4173, do npm run preview)
const { chromium } = require('playwright');
(async () => {
  const [id, out = `prova-${process.argv[2]}.png`, U = 'http://127.0.0.1:4173'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), F = {};
  const abre = async (w, h, cam) => {
    const cel = w < 800, p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: cel, isMobile: cel })).newPage();
    p.on('pageerror', (e) => console.log('ERRO', e.message));
    await p.addInitScript(() => { sessionStorage.semabertura = '1'; localStorage['mamadi-guia'] = '9'; localStorage['mamadi-gestos'] = '1'; });
    await p.goto(U + cam, { waitUntil: 'load' }); await p.waitForTimeout(1200); return p;
  };
  const tira = async (p, n) => { F[n] = `data:image/png;base64,${(await p.screenshot()).toString('base64')}`; };
  const rola = async (p, s, fr) => { const y = await p.evaluate(([s, fr]) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return r.top + scrollY + (r.height - innerHeight) * fr; }, [s, fr]); for (let k = 6; k >= 0; k--) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y - k * 90); await p.waitForTimeout(50); } await p.waitForTimeout(700); };
  const destaque = async (w, h, n) => { const p = await abre(w, h, '/cardapio'), s = `.edit:has([data-item="${id}"])`; if (!(await p.evaluate((s) => !!document.querySelector(s), s))) return; await rola(p, s, 0.6); await p.waitForTimeout(2200); await tira(p, n); };
  await Promise.all([
    (async () => { const p = await abre(390, 844, '/cardapio'); await rola(p, `#i-${id}`, 0.5); await tira(p, 'lista'); })(),
    (async () => { const p = await abre(390, 844, `/cardapio#${id}`); await p.waitForTimeout(2200); await tira(p, 'ficha'); })(),
    (async () => {
      const p = await abre(390, 844, '/cardapio');
      await p.evaluate((i) => document.querySelector(`[data-story="${document.querySelector(`#i-${i}`).closest('[id]:not(li)').id}"]`).click(), id); await p.waitForTimeout(700);
      for (let k = 0; k < 40 && !(await p.evaluate((i) => document.querySelector(`.st-quadro [data-ficha="${i}"]`), id)); k++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200); }
      await p.waitForTimeout(500); await tira(p, 'story'); await p.waitForTimeout(1200);
      await p.evaluate(() => { const v = document.querySelector('#stories video'); if (v) v.currentTime = v.duration / 2 - 0.3; }); await p.waitForTimeout(450); await tira(p, 'perto');
    })(),
    destaque(390, 844, 'celular'), destaque(1440, 900, 'computador'),
    (async () => { const p = await abre(900, 700, `/cardapio#${id}`); if (!(await p.$('.ficha-mesa'))) return; await p.click('.ficha-mesa'); await p.waitForTimeout(6500); await tira(p, 'tres'); })(),
  ]);
  const p = await b.newPage({ viewport: { width: 1640, height: 1230 } }), img = (n, h) => (F[n] ? `<img src="${F[n]}" style="height:${h}px">` : '');
  await p.setContent(`<body style="margin:0;background:#777;font-size:0"><style>img{margin:4px;vertical-align:top}</style>${['lista', 'ficha', 'story', 'perto', 'celular'].map((n) => img(n, 690)).join('')}<br>${img('computador', 510)}${img('tres', 510)}</body>`);
  await p.waitForTimeout(300); await p.screenshot({ path: out }); await b.close(); console.log(out);
})().catch((e) => { console.log('FALHOU', e.message.slice(0, 400)); process.exit(1); });
