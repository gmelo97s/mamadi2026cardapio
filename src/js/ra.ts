import { catPorId, itemPorId, itens, menorPreco, modelo } from "../dados/cardapio.ts";
import type { Item } from "../dados/tipos.ts";
import { cartaz, icone, linhasNome, precisaEscolher, precoCurto } from "../paginas/pecas.ts";
import { $, $$, abre, calmo } from "./comum.ts";
import { poe } from "./comanda.ts";
import type { Visor } from "./visor.ts";

/*
 * "Ver na mesa": realidade aumentada em tamanho real com o que o próprio celular já traz.
 * iPhone abre o Visualização Rápida (USDZ), Android abre o Scene Viewer (GLB).
 * No computador, ou dentro do navegador do Instagram no iPhone, aparece o 3D e o caminho para o celular.
 */

/** Item pelo endereço dele ou pelo nome do modelo (os primeiros links usavam o modelo). */
export const itemDaMesa = (id: string): Item | undefined => { const i = itemPorId.get(id) ?? itens.find((x) => modelo(x) === id); return i && modelo(i) ? i : undefined; };
const valor = (i: Item) => `${i.variantes ? "a partir de " : ""}R$ ${precoCurto(menorPreco(i))}`;

const ua = navigator.userAgent;
const iphone = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const dentroDeApp = iphone && !!(window as { webkit?: { messageHandlers?: unknown } }).webkit?.messageHandlers && !/CriOS|EdgiOS|FxiOS|GSA|DuckDuckGo/.test(ua);
const android = /android/i.test(ua) && !/Firefox|OculusBrowser/i.test(ua);

export type Caminho = "iphone" | "android" | "visor";
export function caminho(): Caminho {
  if (iphone && !dentroDeApp && document.createElement("a").relList.supports("ar")) return "iphone";
  return android ? "android" : "visor";
}

export function linkIphone(i: Item): string {
  const p = { allowsContentScaling: "0", canonicalWebPageURL: `${location.origin}/cardapio?mesa=${i.id}`, callToAction: precisaEscolher(i) ? "Escolher" : "Quero esse", checkoutTitle: i.nome, checkoutSubtitle: i.desc ?? i.un ?? catPorId.get(i.cat)!.nome, price: valor(i) };
  return `/3d/${modelo(i)}.usdz#${Object.entries(p).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}

export function linkAndroid(i: Item): string {
  const p = new URLSearchParams({ file: `${location.origin}/3d/${modelo(i)}.glb`, mode: "ar_preferred", resizable: "false", title: `${i.nome} • ${valor(i)}`, link: `${location.origin}/cardapio#${i.id}` });
  return `intent://arvr.google.com/scene-viewer/1.2?${p.toString().replace(/\+/g, "%20")}#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(`${location.origin}/cardapio?mesa=${i.id}&visor=1`)};end;`;
}

/** Abre na câmera quando o aparelho sabe fazer isso; se não, mostra o 3D na tela. */
export async function naMesa(id: string, soVisor = false): Promise<void> {
  const i = itemDaMesa(id);
  if (!i) return;
  const c = soVisor ? "visor" : caminho();
  if (c === "iphone") {
    const a = document.createElement("a");
    a.rel = "ar";
    a.href = linkIphone(i);
    a.hidden = true;
    a.append(new Image());
    // botão dentro da câmera do iPhone: põe na comanda, ou abre a ficha quando tem tamanho ou sabor para escolher
    a.addEventListener("message", (e) => {
      if ((e as MessageEvent<string>).data !== "_apple_ar_quicklook_button_tapped") return;
      a.remove();
      if (!precisaEscolher(i)) poe({ id: i.id, q: 1 });
      else if (!$<HTMLDialogElement>("#ficha")?.open) location.href = `/cardapio#${i.id}`;
    });
    document.body.append(a);
    a.click();
    return;
  }
  if (c === "android") {
    location.href = linkAndroid(i);
    // se nada abriu por cima da página (celular sem o app do Google), mostra o 3D aqui mesmo
    setTimeout(() => { if (document.visibilityState === "visible" && document.hasFocus()) void naTela(i); }, 2600);
    return;
  }
  await naTela(i);
}

let vista: Visor | undefined;
async function naTela(i: Item): Promise<void> {
  const link = `${location.origin}/cardapio?mesa=${i.id}`;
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
  await vista.mostra(modelo(i)!);
  $(".mesa-espera")?.remove();
}
const soToque = () => matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches;

/** Palco da página inicial: uma prova do cardápio para girar e mandar para a mesa. */
const vitrine = ["burger-original", "caipirinha-limao", "coxinha", "tabua-mista", "bad-romance", "litrao-original", "batata-louca", "a-braba"].map((id) => itemPorId.get(id)!);

export async function palco(): Promise<void> {
  const area = $("#ra-palco")!, escolha = $("#ra-escolha")!, ver = $("#ra-ver")!;
  const { visor } = await import("./visor.ts");
  const v = await visor($("#ra-tela")!);
  escolha.innerHTML = vitrine.map((i, n) => `<button type="button" aria-pressed="${n === 0}" data-modelo="${i.id}"><img src="/fotos/p/${i.foto}.webp" width="44" height="44" alt="">${i.nome}</button>`).join("");
  const troca = async (id: string) => {
    ver.dataset["ra"] = id;
    $$("button", escolha).forEach((b) => {
      const este = b.dataset["modelo"] === id;
      b.setAttribute("aria-pressed", String(este));
      if (este) escolha.scrollBy({ left: b.getBoundingClientRect().left - (innerWidth - b.offsetWidth) / 2, behavior: calmo ? "auto" : "smooth" });
    });
    area.classList.add("carregando");
    await v.mostra(modelo(itemPorId.get(id)!)!).finally(() => area.classList.remove("carregando"));
  };
  escolha.addEventListener("click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-modelo]"); if (b) void troca(b.dataset["modelo"]!).catch(() => {}); });
  ver.addEventListener("click", () => void naMesa(ver.dataset["ra"]!));
  await troca(vitrine[0]!.id);
  area.classList.add("pronto");
}
