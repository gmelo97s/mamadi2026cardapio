import { videoDe, videoEmPeDe } from "../dados/arquivos.ts";
import { medida } from "../dados/quadros.ts";
import { calmo } from "./comum.ts";

/*
 * Item com vídeo: a foto parada ganha vida. O vídeo começa no mesmo quadro da foto, a câmera chega perto da comida e volta, sem emenda.
 * Enquanto ele não estiver mesmo tocando (internet lenta, celular poupando bateria), quem aparece é a foto.
 *
 * Em pé (story e destaque), o nome fica entre o fundo e a comida. O arquivo traz a cena em 9:16 e, embaixo dela, uma faixa em preto e
 * branco com o recorte da comida na altura do nome (com metade da altura, para o arquivo ficar leve). As duas camadas, a cena atrás do nome e a
 * comida na frente dele, são desenhadas do mesmo quadro do vídeo: se o celular engasga, atrasam juntas e o prato nunca sai dobrado.
 */
export interface Filme { toca(): void; para(): void; larga(): void }

const rede = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
/** Sem vídeo para quem pediu menos movimento, economiza dados ou está em internet fraca. */
export const podeFilme = () => !calmo && !rede?.saveData && !/[23]g/.test(rede?.effectiveType ?? "");

/** Quanto o vídeo leva para cobrir a foto (`.filme`, em base.css), com folga. */
const TROCA = 340;

/** O vídeo mudo, em volta, com quem o cobre até ele tocar. `pinta` roda a cada quadro novo. */
function rolo(src: string, mostra: () => void, pinta?: (v: HTMLVideoElement) => void): Filme & { v: HTMLVideoElement } {
  const v = document.createElement("video"), fim = new AbortController();
  v.muted = v.loop = v.playsInline = v.disablePictureInPicture = v.disableRemotePlayback = true;
  v.preload = "auto"; v.tabIndex = -1;
  v.setAttribute("aria-hidden", "true"); // a foto por baixo já tem a descrição
  v.src = src;
  let quer = false, visto = false, marcado = false;
  const toca = () => { if (quer) void v.play().catch(() => {}); }; // recusado: fica a foto
  const avisa = "requestVideoFrameCallback" in v;
  const quadro = () => { marcado = false; if (fim.signal.aborted || v.readyState < 2) return; pinta?.(v); marca(); };
  const marca = () => { if (!pinta || marcado || v.paused) return; marcado = true; if (avisa) v.requestVideoFrameCallback(quadro); else requestAnimationFrame(quadro); };
  /* A entrada: o vídeo espera parado no quadro da foto até cobrir a foto, e só então a câmera anda. Andando antes, a borda do prato sai dupla na troca. */
  const entra = () => { if (visto || fim.signal.aborted) return; visto = true; pinta?.(v); mostra(); setTimeout(toca, TROCA); };
  const espera = () => { if (avisa) v.requestVideoFrameCallback((_, m) => { if (m.mediaTime < 0.06) entra(); else if (!visto) espera(); }); };
  v.addEventListener("playing", () => { if (visto) marca(); else { v.pause(); espera(); v.currentTime = 0; } }, { signal: fim.signal });
  v.addEventListener("seeked", () => { if (!visto) setTimeout(entra, avisa ? 250 : 40); }, { signal: fim.signal }); // navegador que não avisa quadro parado
  document.addEventListener("visibilitychange", () => { if (!document.hidden) toca(); }, { signal: fim.signal }); // o iPhone pausa ao sair da aba
  return {
    v,
    toca() { quer = true; toca(); },
    para() { quer = false; v.pause(); },
    larga() { quer = false; fim.abort(); v.pause(); v.removeAttribute("src"); v.load(); v.remove(); },
  };
}

/** Na ficha: o vídeo 4:5 por cima da foto, no mesmo recorte. */
export function filmeNaFicha(caixa: HTMLElement, id: string): Filme {
  const f = rolo(videoDe(id), () => f.v.classList.add("filme-on"));
  f.v.className = "filme";
  caixa.append(f.v);
  return f;
}

const VERTICE = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}";
/* k: começo e altura da faixa na cena, começo e altura do recorte embaixo dela, tudo em fração do arquivo */
const COR = "precision highp float;varying vec2 v;uniform sampler2D t;uniform vec4 k;void main(){float a=smoothstep(.05,.95,texture2D(t,vec2(v.x,k.z+v.y*k.w)).r);gl_FragColor=vec4(texture2D(t,vec2(v.x,k.x+v.y*k.y)).rgb*a,a);}";

function recortador(tela: HTMLCanvasElement, de: number, ate: number): ((v: HTMLVideoElement) => void) | undefined {
  const gl = tela.getContext("webgl", { antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) return;
  const prog = gl.createProgram()!, total = 1 + (ate - de) / 2;
  for (const [tipo, texto] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, COR]] as const) { const s = gl.createShader(tipo)!; gl.shaderSource(s, texto); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, k, x);
  gl.uniform4f(gl.getUniformLocation(prog, "k"), de / total, (ate - de) / total, 1 / total, (ate - de) / 2 / total);
  return (v) => {
    const l = v.videoWidth, a = Math.round((v.videoHeight * (ate - de)) / total);
    if (tela.width !== l || tela.height !== a) { tela.width = l; tela.height = a; gl.viewport(0, 0, l, a); }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

/** No story e no destaque: a cena atrás do nome e a comida na frente dele. */
export function filmeEmPe(fundo: HTMLElement, frente: HTMLElement, id: string): Filme | undefined {
  const faixa = medida(id).faixa, tela = document.createElement("canvas"), cena = document.createElement("canvas"), tinta = cena.getContext("2d", { alpha: false });
  const recorta = faixa && recortador(tela, ...faixa);
  if (!recorta || !tinta) return;
  const caixa = document.createElement("span");
  caixa.className = "filme filme--pe"; tela.className = "filme filme-frente";
  const total = 1 + (faixa[1] - faixa[0]) / 2;
  let desde = 0;
  const f = rolo(videoEmPeDe(id), () => { caixa.classList.add("filme-on"); tela.classList.add("filme-on"); desde = performance.now(); }, (v) => {
    const l = v.videoWidth, a = Math.round(v.videoHeight / total);
    if (cena.width !== l || cena.height !== a) { cena.width = l; cena.height = a; }
    tinta.drawImage(v, 0, 0, l, a, 0, 0, l, a);
    recorta(v);
    if (desde && performance.now() - desde >= TROCA - 10) frente.classList.add("filme-troca"); // a foto da frente só sai depois que o vídeo cobriu
  });
  caixa.style.setProperty("--alto", String(total));
  tela.style.top = `${faixa[0] * 100}%`; tela.style.height = `${(faixa[1] - faixa[0]) * 100}%`;
  caixa.append(f.v, cena);
  fundo.append(caixa); frente.append(tela);
  return {
    toca: f.toca, para: f.para,
    larga() { frente.classList.remove("filme-troca"); f.larga(); caixa.remove(); tela.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext(); tela.remove(); },
  };
}
