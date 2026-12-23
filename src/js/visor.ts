import {
  BackSide, BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  NeutralToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, Vector3, WebGLRenderer, type Material, type Object3D,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { glbDe } from "../dados/arquivos.ts";
import { T } from "../marca/tracos.ts";
import { calmo, quica, sai, trava } from "./comum.ts";

/* Palco 3D: o medalhão do logo vira o prato, a comida gira em cima e a pessoa arrasta para ver de todo lado. */

export interface Visor { mostra: (id: string) => Promise<void>; larga: () => void }

const R = 0.094; // raio do medalhão, em metros
const FRENTE = -0.08; // de frente, com um tiquinho de lado

/** De uma dose a uma tábua: mede o modelo (antes de ir para o prato que gira) e diz o tamanho do medalhão, da sombra e onde fica a câmera. */
function pose(o: Object3D) {
  const v = new Vector3();
  let alto = 0, raio = 0, x = 0, z = 0;
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!(m as Mesh).isMesh) return;
    const p = (m as Mesh).geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      alto = Math.max(alto, v.y);
      raio = Math.max(raio, Math.abs(v.x), Math.abs(v.z));
      if (v.y < 0.02) { x = Math.max(x, Math.abs(v.x)); z = Math.max(z, Math.abs(v.z)); }
    }
  });
  const prato = Math.max(1, raio / 0.72 / R), beira = R * prato * 0.267, topo = Math.max(alto * 0.964, beira);
  return { prato, sombra: [x * 1.08, z * 1.08] as const, y: (topo - beira) / 2, d: Math.max(R * prato * 4.68, (topo + beira) / 0.328) };
}

/** Luz de balcão: um painel creme na frente, um laranja atrás e um fio frio por cima. */
function luz(r: WebGLRenderer) {
  const s = new Scene();
  s.add(new Mesh(new BoxGeometry(10, 6, 10), new MeshBasicMaterial({ color: new Color("#6b4128").multiplyScalar(0.9), side: BackSide })));
  const painel = (cor: string, forca: number, l: number, a: number, x: number, y: number, z: number) => {
    const m = new Mesh(new PlaneGeometry(l, a), new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(forca), side: 2 }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  painel("#fff1da", 9, 3.4, 2.4, -3.4, 2.3, 3.2);
  painel("#ffb070", 5, 2.2, 3.4, 4.4, 0.8, 0.6);
  painel("#ff7a1c", 8, 4, 1.4, 1.2, 1.6, -4.6);
  painel("#ffffff", 5, 5, 3, 0, 2.95, 0);
  const g = new PMREMGenerator(r);
  const t = g.fromScene(s, 0.035).texture;
  g.dispose();
  return t;
}

/** O logo como prato: anel escuro com a palavra girando, fio laranja, estrelas e o disco no meio. */
async function medalhao(): Promise<Group> {
  const L = 1024, c = document.createElement("canvas"), x = c.getContext("2d")!;
  c.width = c.height = L;
  const disco = new Image();
  disco.src = "/casa/disco.webp";
  await Promise.all([disco.decode().catch(() => {}), document.fonts.load("700 60px Asap").catch(() => {})]);
  x.translate(L / 2, L / 2);
  const roda = (r: number, cor: string) => { x.fillStyle = cor; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
  roda(L / 2, "#f2964a"); roda(L / 2 - 13, "#0d0705"); roda(376, "#fa9147");
  if (disco.naturalWidth) x.drawImage(disco, -376, -376, 752, 752);
  const est = new Path2D(T.estrela);
  x.fillStyle = "#f4f4f4";
  x.font = "700 64px Asap, sans-serif";
  x.textAlign = "center"; x.textBaseline = "middle";
  const letras = [..."MAMADI*TÁ NA MÃO*MAMADI*PRAÇA ROOSEVELT*"], larg = letras.map((l) => (l === "*" ? 92 : x.measureText(l).width + 8));
  const total = larg.reduce((a, b) => a + b, 0);
  let a = 0;
  letras.forEach((l, i) => {
    a += (larg[i]! / 2 / total) * Math.PI * 2;
    x.save();
    x.rotate(a);
    x.translate(0, -437);
    if (l === "*") { x.scale(1.35, 1.35); x.fill(est); } else x.fillText(l, 0, 3);
    x.restore();
    a += (larg[i]! / 2 / total) * Math.PI * 2;
  });
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  const g = new Group();
  const cima = new Mesh(new CircleGeometry(R, 96), new MeshStandardMaterial({ map: t, roughness: 0.62 }));
  cima.rotation.x = -Math.PI / 2;
  const lado = new Mesh(new CylinderGeometry(R, R * 0.985, 0.006, 96, 1, true), new MeshStandardMaterial({ color: "#c9600f", roughness: 0.55 }));
  lado.position.y = -0.003;
  g.add(cima, lado);
  return g;
}

function sombra(): Mesh {
  const c = document.createElement("canvas"), x = c.getContext("2d")!;
  c.width = c.height = 128;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(40,10,0,.85)"); g.addColorStop(0.62, "rgba(40,10,0,.62)"); g.addColorStop(0.8, "rgba(40,10,0,.2)"); g.addColorStop(1, "rgba(40,10,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new Mesh(new PlaneGeometry(2.5, 2.5), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.0004;
  return m;
}

export async function visor(el: HTMLElement): Promise<Visor> {
  const r = new WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = NeutralToneMapping;
  r.toneMappingExposure = 1.08;
  const s = new Scene(), cam = new PerspectiveCamera(26, 1, 0.05, 6), roda = new Group(), lugar = new Group(), som = sombra(), selo = await medalhao();
  s.environment = luz(r);
  s.add(roda);
  lugar.add(som);
  roda.add(selo, lugar);
  const olho = { y: 0.04, d: 0.44, prato: 1, para: { y: 0.04, d: 0.44, prato: 1, sombra: [0.06, 0.06] as readonly [number, number] }, inc: 0.27 };
  el.append(r.domElement);

  const mede = () => { const l = el.clientWidth, a = el.clientHeight; if (!l || !a) return; r.setSize(l, a, false); cam.aspect = l / a; cam.updateProjectionMatrix(); pinta(); };
  let giro = -0.5, vel = 0, solto = 0, dedo = 0, antes = 0, naTela = false, rodando = false, vivo = true;
  let entra: { o: Object3D; t: number } | undefined, saindo: { o: Object3D; t: number; som: Vector3 } | undefined;

  function pinta(): void {
    roda.rotation.y = giro;
    const d = olho.d * Math.max(1, 1.02 / cam.aspect);
    cam.position.set(0, olho.y + Math.sin(olho.inc) * d, Math.cos(olho.inc) * d);
    cam.lookAt(0, olho.y, 0);
    r.render(s, cam);
  }
  function quadro(t: number): void {
    if (!vivo || !naTela || document.hidden) { rodando = false; return; }
    const dt = Math.min(0.05, (t - antes) / 1000 || 0.016);
    antes = t;
    if (!dedo) {
      giro += vel * dt;
      vel += ((t - solto > 1400 && !calmo ? 0.42 : 0) - vel) * (1 - Math.exp(-dt * 2.4));
    }
    const k = 1 - Math.exp(-dt * 6);
    for (const c of ["y", "d", "prato"] as const) olho[c] += (olho.para[c] - olho[c]) * k;
    selo.scale.setScalar(olho.prato);
    if (saindo) {
      saindo.t += dt / 0.24;
      const p = Math.min(1, saindo.t);
      saindo.o.scale.setScalar(Math.max(0.001, 1 - p * p));
      saindo.o.rotation.y = p * p * 2.4;
      som.scale.set(saindo.som.x * Math.max(0.001, 1 - p * p), saindo.som.y * Math.max(0.001, 1 - p * p), 1);
      if (p >= 1) { lugar.remove(saindo.o); saindo = undefined; }
    } else if (entra) {
      if (!entra.t) lugar.rotation.y = FRENTE - giro; // o prato segue girando, e o item novo entra virado para quem olha
      entra.t += dt / 0.62;
      const p = Math.min(1, entra.t);
      entra.o.visible = true;
      entra.o.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * quica(p)));
      entra.o.position.y = 0.055 * (1 - sai(Math.min(1, p * 1.6)));
      entra.o.rotation.y = -1.7 * (1 - sai(p));
      escurece(sai(p));
      if (p >= 1) entra = undefined;
    }
    pinta();
    const parado = !dedo && !entra && !saindo && Math.abs(vel) < 0.002 && calmo && Math.abs(olho.para.d - olho.d) < 1e-4;
    if (parado) { rodando = false; return; }
    requestAnimationFrame(quadro);
  }
  const acorda = () => { if (!rodando && vivo) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } };
  const escurece = (p: number) => som.scale.set(olho.para.sombra[0] * Math.max(0.001, p), olho.para.sombra[1] * Math.max(0.001, p), 1);

  el.addEventListener("pointerdown", (e) => { dedo = e.pointerId; vel = 0; el.setPointerCapture(e.pointerId); acorda(); });
  el.addEventListener("pointermove", (e) => {
    if (dedo !== e.pointerId) return;
    const dx = e.movementX || 0;
    giro += dx * 0.011;
    vel = vel * 0.6 + dx * 0.011 * 60 * 0.4;
    if (e.pointerType === "mouse") olho.inc = trava(olho.inc + (e.movementY || 0) * 0.006, 0.05, 0.85);
  });
  const solta = (e: PointerEvent) => { if (dedo === e.pointerId) { dedo = 0; solto = performance.now(); } };
  el.addEventListener("pointerup", solta);
  el.addEventListener("pointercancel", solta);
  el.tabIndex = 0;
  el.addEventListener("keydown", (e) => { const l = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (l) { e.preventDefault(); vel = l * 2.6; solto = performance.now(); acorda(); } });

  const tam = new ResizeObserver(mede);
  tam.observe(el);
  const vista = new IntersectionObserver(([e]) => { naTela = e!.isIntersecting; if (naTela) acorda(); });
  vista.observe(el);
  document.addEventListener("visibilitychange", acorda);

  const prontos = new Map<string, Promise<{ o: Object3D; para: ReturnType<typeof pose> }>>(), carrega = new GLTFLoader();
  let atual: Object3D | undefined, pedido = "";
  return {
    async mostra(id) {
      pedido = id;
      if (!prontos.has(id)) prontos.set(id, carrega.loadAsync(glbDe(id)).then(({ scene: o }) => ({ o, para: pose(o) })));
      const { o, para } = await prontos.get(id)!.catch((e: unknown) => { prontos.delete(id); throw e; });
      if (pedido !== id || atual === o) return;
      const primeiro = !atual;
      if (saindo) lugar.remove(saindo.o); // trocou de novo antes de o outro sair
      if (atual) saindo = { o: atual, t: 0, som: som.scale.clone() };
      atual = o;
      vel = 0;
      solto = performance.now() + 700; // um respiro de frente antes de voltar a girar
      o.visible = false;
      lugar.add(o);
      o.scale.setScalar(1); o.position.set(0, 0, 0);
      olho.para = para;
      if (primeiro || calmo) { olho.y = para.y; olho.d = para.d; selo.scale.setScalar((olho.prato = para.prato)); }
      if (calmo) {
        if (saindo) { lugar.remove(saindo.o); saindo = undefined; }
        o.visible = true; lugar.rotation.y = FRENTE - giro; escurece(1);
      } else { if (primeiro) escurece(0); entra = { o, t: 0 }; }
      mede();
      acorda();
    },
    larga() {
      vivo = false;
      tam.disconnect(); vista.disconnect();
      document.removeEventListener("visibilitychange", acorda);
      s.traverse((x) => { const m = x as Mesh; if (m.isMesh) { m.geometry.dispose(); for (const n of [m.material].flat() as Material[]) n.dispose(); } });
      r.dispose();
      r.domElement.remove();
    },
  };
}
