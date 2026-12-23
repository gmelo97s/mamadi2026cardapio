// altura do nome no story: a mais baixa em que a comida cobre no máximo `teto` da pior letra, contando o caminho todo do vídeo
// uso: nome.cjs endereço id-do-item recorte.webp teto -> escreve a altura (fração do quadro)
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const [U, id, arq, teto] = process.argv.slice(2);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 693 } });
  await p.addInitScript(() => { try { sessionStorage.semabertura = '1'; localStorage['mamadi-guia'] = '9'; localStorage['mamadi-gestos'] = '1'; } catch {} });
  await p.route('**/comida.webp', (r) => r.fulfill({ body: fs.readFileSync(arq), contentType: 'image/webp' }));
  await p.route('**/*.mp4*', (r) => r.abort());
  await p.goto(U + '/cardapio', { waitUntil: 'load' }); await p.waitForTimeout(1000);
  await p.evaluate((i) => document.querySelector(`[data-story="${document.querySelector(`#i-${i}`).closest('[id]:not(li)').id}"]`).click(), id);
  await p.waitForTimeout(800); await p.evaluate(() => document.querySelector('[data-pausa]').click());
  const foto = await p.evaluate((i) => /fotos\/p\/(.+?)\.webp/.exec(document.querySelector(`#i-${i} img`).src)[1], id);
  for (let k = 0; k < 40 && (await p.evaluate(() => document.querySelector('.st-quadro').dataset.foto)) !== foto; k++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(170); }
  const y = await p.evaluate(async (teto) => {
    const q = document.querySelector('.st-quadro'); q.querySelectorAll('.st-foto, .cartaz').forEach((e) => { e.style.animation = 'none'; });
    const m = new Image(); m.src = '/comida.webp'; await m.decode();
    const L = 390, H = 693, g = new OffscreenCanvas(L, H).getContext('2d'); g.drawImage(m, 0, 0, L, H);
    const A = g.getImageData(0, 0, L, H).data, linhas = Number(q.dataset.linhas), ls = [...q.querySelectorAll('.st-nome .l')];
    const pior = (y) => { // quanto da letra mais coberta fica atrás da comida, com o nome na altura y
      q.style.setProperty('--y', y + 'px'); q.style.setProperty('--teto', Math.max(34, Math.min((y - 78) / (linhas * 0.86 + 0.12), L * 0.34)) + 'px');
      let r = 0;
      for (const l of ls) for (let t, w = document.createTreeWalker(l, NodeFilter.SHOW_TEXT); (t = w.nextNode());) for (let j = 0; j < t.length; j++) {
        if (!/\S/.test(t.data[j])) continue;
        const R = document.createRange(); R.setStart(t, j); R.setEnd(t, j + 1);
        const b = R.getBoundingClientRect(), f = parseFloat(getComputedStyle(l).fontSize), cy = (b.top + b.bottom) / 2; let h = 0, n = 0;
        for (let yy = Math.round(cy - f * 0.36); yy < cy + f * 0.36; yy += 2) for (let xx = Math.round(b.left); xx < b.right; xx += 2) { if (xx < 0 || xx >= L || yy < 0 || yy >= H) continue; n++; if (A[(yy * L + xx) * 4 + 3] > 120) h++; }
        if (n) r = Math.max(r, h / n);
      }
      return r;
    };
    for (let y = 0.54; y > 0.33; y -= 0.01) if (pior(y * H) <= teto) return y;
    return 0.34;
  }, Number(teto));
  console.log(y.toFixed(3)); await b.close();
})().catch((e) => { console.error('não achei a altura do nome:', e.message.slice(0, 400)); process.exit(1); });
