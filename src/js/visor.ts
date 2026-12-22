import {
  BackSide, BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  NeutralToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, WebGLRenderer, type Material, type Object3D,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { T } from "../marca/tracos.ts";
import { calmo, quica, sai, trava } from "./comum.ts";

/* Palco 3D: o medalhão do logo vira o prato, a comida gira em cima e a pessoa arrasta para ver de todo lado. */

export interface Visor { mostra: (id: string) => Promise<void>; larga: () => void }

/** Altura do olhar, distância da câmera e raio da sombra de cada modelo, em metros. */
const pose: Record<string, [number, number, number]> = {
  "burger": [0.034, 0.44, 0.062], "burger-bacon": [0.038, 0.46, 0.064], "caipirinha": [0.052, 0.47, 0.046], "bad-romance": [0.072, 0.56, 0.047],
};
const R = 0.094;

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
  const s = new Scene(), cam = new PerspectiveCamera(26, 1, 0.05, 3), roda = new Group(), lugar = new Group(), som = sombra();
  s.environment = luz(r);
  s.add(roda);
  roda.add(await medalhao(), som, lugar);
  const olho = { y: 0.04, d: 0.44, para: [0.04, 0.44] as [number, number], inc: 0.27 };
  el.append(r.domElement);

  const mede = () => { const l = el.clientWidth, a = el.clientHeight; if (!l || !a) return; r.setSize(l, a, false); cam.aspect = l / a; cam.updateProjectionMatrix(); pinta(); };
  let giro = -0.5, vel = 0, solto = 0, dedo = 0, antes = 0, naTela = false, rodando = false, vivo = true;
  let entra: { o: Object3D; t: number } | undefined, saindo: { o: Object3D; t: number } | undefined;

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
    olho.y += (olho.para[0] - olho.y) * k;
    olho.d += (olho.para[1] - olho.d) * k;
    if (saindo) {
      saindo.t += dt / 0.24;
      const p = Math.min(1, saindo.t);
      saindo.o.scale.setScalar(Math.max(0.001, 1 - p * p));
      saindo.o.rotation.y = p * p * 2.4;
      if (p >= 1) { lugar.remove(saindo.o); saindo = undefined; }
    } else if (entra) {
      entra.t += dt / 0.62;
      const p = Math.min(1, entra.t);
      entra.o.visible = true;
      entra.o.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * quica(p)));
      entra.o.position.y = 0.055 * (1 - sai(Math.min(1, p * 1.6)));
      entra.o.rotation.y = -1.7 * (1 - sai(p));
      som.scale.setScalar(sombraR * sai(p));
      if (p >= 1) entra = undefined;
    }
    pinta();
    const parado = !dedo && !entra && !saindo && Math.abs(vel) < 0.002 && calmo && Math.abs(olho.para[1] - olho.d) < 1e-4;
    if (parado) { rodando = false; return; }
    requestAnimationFrame(quadro);
  }
  const acorda = () => { if (!rodando && vivo) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } };
  let sombraR = 0.06;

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

  const prontos = new Map<string, Promise<Object3D>>(), carrega = new GLTFLoader();
  let atual: Object3D | undefined, pedido = "";
  return {
    async mostra(id) {
      pedido = id;
      if (!prontos.has(id)) prontos.set(id, carrega.loadAsync(`/3d/${id}.glb`).then((g) => g.scene));
      const o = await prontos.get(id)!.catch((e: unknown) => { prontos.delete(id); throw e; });
      if (pedido !== id || atual === o) return;
      if (atual) saindo = { o: atual, t: 0 };
      atual = o;
      o.visible = false;
      lugar.add(o);
      const [y, d, sr] = pose[id] ?? pose["burger"]!;
      olho.para = [y, d];
      sombraR = sr;
      if (calmo) {
        if (saindo) { lugar.remove(saindo.o); saindo = undefined; }
        o.visible = true; o.scale.setScalar(1); o.position.y = 0; olho.y = y; olho.d = d; som.scale.setScalar(sr);
      } else entra = { o, t: 0 };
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
