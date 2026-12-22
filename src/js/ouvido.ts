import { norma } from "./norma.ts";

/*
 * Ouvido: abre o microfone do navegador, junta o que ouviu e sabe a hora de parar.
 *
 * Cada navegador falha de um jeito, e é isso que esta parte resolve:
 *  - o iPhone não avisa que a pessoa terminou: quem fecha a escuta é a nossa contagem de silêncio;
 *  - o Android repete o começo da frase a cada pedaço e desliga cedo: `cola` tira a repetição e a escuta religa;
 *  - todos sabem dar mais de uma versão da frase: quem chamou escolhe a que faz sentido no cardápio;
 *  - dentro do Instagram o microfone aparece, mas não funciona: vira "semservico", e a tela oferece outro caminho.
 */

interface Versao { transcript: string }
interface Pedaco extends ArrayLike<Versao> { isFinal: boolean }
export interface Fala {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  start(): void; stop(): void; abort(): void;
  onstart: (() => void) | null; onspeechstart: (() => void) | null; onspeechend: (() => void) | null;
  onresult: ((e: { results: ArrayLike<Pedaco> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
}
type Motor = new () => Fala;
const motor = () => { const g = globalThis as unknown as { SpeechRecognition?: Motor; webkitSpeechRecognition?: Motor }; return g.SpeechRecognition ?? g.webkitSpeechRecognition; };
export const temVoz = () => !!motor();

export type Motivo = "negado" | "semservico" | "semmic" | "semrede" | "silencio" | "falhou";
export interface Escuta {
  /** o navegador está perguntando se pode usar o microfone */
  pede?: () => void;
  comecou?: () => void;
  /** começou ou parou de chegar voz */
  voz?: (falando: boolean) => void;
  parcial?: (t: string) => void;
  /** as versões do que foi dito, da mais provável para a menos */
  fim: (versoes: string[]) => void;
  erro: (m: Motivo) => void;
}

/** Quanto silêncio esperar, em milésimos: frase inteira, frase que ficou no meio, ninguém falou, e o máximo de tudo. */
export interface Ritmo { inteira: number; aberta: number; vazio: number; teto: number }
export const pedido: Ritmo = { inteira: 1250, aberta: 2600, vazio: 8000, teto: 25000 };
export const relato: Ritmo = { inteira: 2800, aberta: 4200, vazio: 8000, teto: 120000 };

/* Terminou numa destas? Ainda vem coisa: "tô com fome e...", "um drink de...", "tenho..." */
const ficouNoMeio = /(?:^| )(?:e|ou|com|sem|de|da|do|das|dos|pra|para|pro|por|um|uma|o|a|os|as|em|no|na|ate|que|tenho|quero|queria|algo|algum|alguma|tipo|mais|mas|me|ve|to|tou|estou|somos|so|h?um+|h?e+h?|ah+)$/;

/** Junta dois pedaços da fala sem repetir o que os dois têm em comum. */
export function cola(a: string, b: string): string {
  const pa = a.trim().split(/\s+/).filter(Boolean), pb = b.trim().split(/\s+/).filter(Boolean);
  if (!pa.length) return pb.join(" ");
  if (!pb.length) return pa.join(" ");
  const na = pa.map(norma), nb = pb.map(norma), igual = (x: string[], y: string[]) => x.length === y.length && x.every((w, i) => w === y[i]);
  if (igual(nb.slice(0, na.length), na)) return pb.join(" "); // o pedaço novo já traz a frase desde o começo
  for (let k = Math.min(na.length, nb.length); k > 0; k--) if (igual(na.slice(-k), nb.slice(0, k))) return [...pa, ...pb.slice(k)].join(" ");
  if (igual(na.slice(0, nb.length), nb)) return pa.join(" "); // voltou atrás e mandou só o começo
  return [...pa, ...pb].join(" ");
}

/** Todas as versões da frase inteira, sem repetir. */
export function versoes(antes: string, r: ArrayLike<Pedaco>): string[] {
  const l = Array.from(r), n = Math.max(1, ...l.map((x) => x.length));
  const todas = Array.from({ length: n }, (_, k) => l.reduce((t, x) => cola(t, (x[k] ?? x[0])?.transcript ?? ""), antes));
  return [...new Set(todas)].filter(Boolean);
}

const motivo = (e: string): Motivo => (e === "not-allowed" ? "negado" : e === "service-not-allowed" ? "semservico" : e === "audio-capture" ? "semmic" : e === "network" ? "semrede" : e === "no-speech" ? "silencio" : "falhou");
const android = () => /android/i.test(globalThis.navigator?.userAgent ?? "");

/** a escuta anterior ainda soltando o microfone */
let soltando: Promise<void> | undefined;
function solta(r: Fala): void {
  r.onstart = r.onspeechstart = r.onspeechend = r.onresult = r.onerror = null;
  const p = new Promise<void>((ok) => { r.onend = () => ok(); setTimeout(ok, 400); }).then(() => { if (soltando === p) soltando = undefined; });
  soltando = p;
  try { r.abort(); } catch { /* já tinha parado */ }
}

/** Escuta uma frase. Devolve uma função que encerra; com `true`, joga fora o que ouviu. */
export function escuta(o: Escuta, ritmo: Ritmo = pedido): (joga?: boolean) => void {
  const M = motor();
  if (!M) { o.erro("falhou"); return () => {}; }
  let r: Fala | undefined, antes = "", lista: string[] = [], aberto = false, fechando = false, acabou = false, ligou = 0, comecouEm = 0;
  let silencio: ReturnType<typeof setTimeout> | undefined, licenca: ReturnType<typeof setTimeout> | undefined;
  const texto = () => lista[0] ?? "";

  const larga = () => { acabou = true; clearTimeout(silencio); clearTimeout(licenca); clearTimeout(teto); globalThis.document?.removeEventListener("visibilitychange", saiu); if (r) solta(r); };
  const encerra = (m: Motivo = "silencio") => { if (acabou) return; larga(); if (texto()) o.fim(lista); else o.erro(m); };
  /** pede para o navegador fechar a frase; se ele não responder logo, fica com o que já ouviu */
  const fecha = () => { if (acabou || fechando) return; fechando = true; clearTimeout(silencio); try { r?.stop(); } catch { /* já parou */ } silencio = setTimeout(encerra, texto() ? 700 : 1600); };
  const conta = (certeza = false) => {
    if (fechando) return;
    clearTimeout(silencio);
    const t = norma(texto());
    silencio = setTimeout(fecha, !t ? ritmo.vazio : ficouNoMeio.test(t) ? ritmo.aberta : certeza ? ritmo.inteira * 0.6 : ritmo.inteira);
  };
  const saiu = () => { if (document.hidden) encerra(); };
  const teto = setTimeout(fecha, ritmo.teto);
  globalThis.document?.addEventListener("visibilitychange", saiu);

  const liga = () => {
    if (acabou || fechando) return;
    const x = (r = new M());
    ligou++;
    x.lang = "pt-BR"; x.interimResults = true; x.maxAlternatives = 5;
    x.continuous = !android(); // no Android o modo contínuo embaralha a frase: lá a escuta religa sozinha
    let erro: Motivo | undefined;
    x.onstart = () => { clearTimeout(licenca); if (aberto) return; aberto = true; comecouEm = Date.now(); o.comecou?.(); conta(); };
    x.onspeechstart = () => o.voz?.(true);
    x.onspeechend = () => o.voz?.(false);
    x.onresult = (e) => {
      const l = versoes(antes, e.results), certo = Array.from(e.results).every((p) => p.isFinal);
      if (!l.length) return;
      const mudou = l[0] !== lista[0];
      lista = l;
      if (mudou) o.parcial?.(l[0]!);
      if (fechando && certo) encerra(); else if (mudou || certo) conta(certo);
    };
    x.onerror = (e) => { erro = motivo(e.error); };
    x.onend = () => {
      if (acabou) return;
      if (fechando) return encerra();
      if (erro && erro !== "silencio") return encerra(erro);
      // desligou antes da hora: ninguém falou ainda, ou a frase ficou no meio
      const t = norma(texto()), falta = t ? ficouNoMeio.test(t) : Date.now() - comecouEm < ritmo.vazio - 1500;
      if (falta && ligou < 4) { antes = texto(); r = undefined; setTimeout(liga, 120); return; }
      encerra();
    };
    try { x.start(); } catch { encerra("falhou"); }
  };

  licenca = setTimeout(() => { if (aberto || acabou) return; o.pede?.(); licenca = setTimeout(() => encerra("falhou"), 25000); }, 450);
  if (soltando) void soltando.then(liga); else liga();
  return (joga = false) => { if (joga) larga(); else if (!aberto) { larga(); o.erro("silencio"); } else fecha(); };
}
