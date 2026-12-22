import { itens } from "../dados/cardapio.ts";
import { cartaz, icone, linhasNome, precoCurto } from "../paginas/pecas.ts";
import { $, $$, abre } from "./comum.ts";
import { poe } from "./comanda.ts";
import type { Visor } from "./visor.ts";

/*
 * "Ver na mesa": realidade aumentada em tamanho real com o que o próprio celular já traz.
 * iPhone abre o Visualização Rápida (USDZ), Android abre o Scene Viewer (GLB).
 * No computador, ou dentro do navegador do Instagram no iPhone, aparece o 3D e o caminho para o celular.
 */

const comRa = itens.filter((i) => i.ra);
const doModelo = (id: string) => comRa.find((i) => i.ra === id) ?? comRa[0]!;

const ua = navigator.userAgent;
const iphone = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const dentroDeApp = iphone && !!(window as { webkit?: { messageHandlers?: unknown } }).webkit?.messageHandlers && !/CriOS|EdgiOS|FxiOS|GSA|DuckDuckGo/.test(ua);
const android = /android/i.test(ua) && !/Firefox|OculusBrowser/i.test(ua);

export type Caminho = "iphone" | "android" | "visor";
export function caminho(): Caminho {
  if (iphone && !dentroDeApp && document.createElement("a").relList.supports("ar")) return "iphone";
  return android ? "android" : "visor";
}

export function linkIphone(id: string): string {
  const i = doModelo(id);
  const p = { allowsContentScaling: "0", canonicalWebPageURL: `${location.origin}/cardapio?mesa=${id}`, callToAction: "Quero esse", checkoutTitle: i.nome, checkoutSubtitle: i.desc ?? "", price: `R$ ${precoCurto(i.preco!)}` };
  return `/3d/${id}.usdz#${Object.entries(p).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}

export function linkAndroid(id: string): string {
  const i = doModelo(id);
  const p = new URLSearchParams({ file: `${location.origin}/3d/${id}.glb`, mode: "ar_preferred", resizable: "false", title: `${i.nome} • R$ ${precoCurto(i.preco!)}`, link: `${location.origin}/cardapio#${i.id}` });
  return `intent://arvr.google.com/scene-viewer/1.2?${p.toString().replace(/\+/g, "%20")}#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(`${location.origin}/cardapio?mesa=${id}&visor=1`)};end;`;
}

/** Abre na câmera quando o aparelho sabe fazer isso; se não, mostra o 3D na tela. */
export async function naMesa(id: string, soVisor = false): Promise<void> {
  const c = soVisor ? "visor" : caminho();
  if (c === "iphone") {
    const a = document.createElement("a");
    a.rel = "ar";
    a.href = linkIphone(id);
    a.hidden = true;
    a.append(new Image());
    // botão "Quero esse" dentro da câmera do iPhone: põe na comanda
    a.addEventListener("message", (e) => { if ((e as MessageEvent<string>).data === "_apple_ar_quicklook_button_tapped") { poe({ id: doModelo(id).id, q: 1 }); a.remove(); } });
    document.body.append(a);
    a.click();
    return;
  }
  if (c === "android") {
    location.href = linkAndroid(id);
    // se nada abriu por cima da página (celular sem o app do Google), mostra o 3D aqui mesmo
    setTimeout(() => { if (document.visibilityState === "visible" && document.hasFocus()) void naTela(id); }, 2600);
    return;
  }
  await naTela(id);
}

let vista: Visor | undefined;
async function naTela(id: string): Promise<void> {
  const i = doModelo(id), link = `${location.origin}/cardapio?mesa=${id}`;
  let d = $<HTMLDialogElement>("#mesa");
  if (!d) {
    d = document.createElement("dialog");
    d.id = "mesa";
    d.className = "folha folha--mesa";
    document.body.append(d);
    d.addEventListener("fechou", () => setTimeout(() => { vista?.larga(); vista = undefined; }, 260));
    d.addEventListener("click", (e) => {
      const b = (e.target as Element).closest<HTMLElement>("#mesa-copia");
      if (b) void navigator.clipboard?.writeText(b.dataset["link"]!).then(() => { b.textContent = "Copiado!"; });
    });
  }
  d.setAttribute("aria-label", `${i.nome} em 3D`);
  const texto = dentroDeApp ? "O 3D na mesa abre no Safari." : soToque() ? "Arrasta pra girar." : "Aponta a câmera do celular e põe na sua mesa.";
  d.innerHTML = `<button class="fecha" type="button" data-fecha aria-label="Fechar">${icone.fecha}</button>
<div class="mesa-tela" id="mesa-tela" role="img" aria-label="${i.nome} em 3D, arraste para girar"><span class="mesa-espera"></span></div>
<div class="mesa-txt">${cartaz("p", linhasNome(i.nome), { risco: false, classe: "ja" })}<div class="mesa-qr" id="mesa-qr"></div><p>${texto}</p>${dentroDeApp ? `<button class="botao" type="button" id="mesa-copia" data-link="${link}">Copiar o link</button>` : ""}</div>`;
  abre("mesa");
  if (!dentroDeApp && !soToque()) void import("uqr").then(({ renderSVG }) => { $("#mesa-qr")!.innerHTML = renderSVG(link, { border: 2, whiteColor: "#f4e8d0", blackColor: "#0b0604" }); });
  const { visor } = await import("./visor.ts");
  vista?.larga();
  vista = await visor($("#mesa-tela")!);
  if (!d.open || d.classList.contains("saindo")) { vista.larga(); vista = undefined; return; } // fechou antes de carregar
  await vista.mostra(id);
  $(".mesa-espera")?.remove();
}
const soToque = () => matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches;

/** Palco da página inicial: escolhe o modelo, gira e manda para a mesa. */
export async function palco(): Promise<void> {
  const area = $("#ra-palco")!, escolha = $("#ra-escolha")!, ver = $("#ra-ver")!;
  const { visor } = await import("./visor.ts");
  const v = await visor($("#ra-tela")!);
  escolha.innerHTML = comRa.map((i, n) => `<button type="button" aria-pressed="${n === 0}" data-modelo="${i.ra}"><img src="/fotos/p/${i.foto}.webp" width="44" height="44" alt="">${i.nome}</button>`).join("");
  const troca = async (id: string) => {
    area.dataset["modelo"] = id;
    ver.dataset["ra"] = id;
    $$("button", escolha).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset["modelo"] === id)));
    area.classList.add("carregando");
    await v.mostra(id).finally(() => area.classList.remove("carregando"));
  };
  escolha.addEventListener("click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-modelo]"); if (b) void troca(b.dataset["modelo"]!).catch(() => {}); });
  ver.addEventListener("click", () => void naMesa(ver.dataset["ra"]!));
  await troca(comRa[0]!.ra!);
  area.classList.add("pronto");
}
