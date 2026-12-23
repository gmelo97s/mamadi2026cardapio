/* Largura das letras maiúsculas da fonte de cartaz, em centésimos do corpo. Medido no navegador. */
const medidas: [number, string][] = [
  [16, " "],
  [17, "'"],
  [18, ".,’:"],
  [25, "()"],
  [26, "IÍ-"],
  [27, "!"],
  [28, "•"],
  [34, "J"],
  [36, "/"],
  [38, "?"],
  [41, "L"],
  [42, "F"],
  [44, "S"],
  [45, "EÉÊ"],
  [46, "T"],
  [47, "Y"],
  [48, "0123456789CXZÇ"],
  [50, "B"],
  [51, "KP"],
  [52, "ARVÁÀÂÃ"],
  [53, "+"],
  [54, "&"],
  [56, "G"],
  [59, "D"],
  [61, "HOQUÓÔÕÚÜ"],
  [62, "N"],
  [71, "M"],
  [76, "W"],
];
const tabela = new Map<string, number>(medidas.flatMap(([v, cs]) => [...cs].map((c) => [c, v] as [string, number])));

/** Largura de um texto de cartaz, em unidades do corpo da letra (em). Entende os trechos menores marcados no HTML. */
export function larguraCartaz(html: string): number {
  let t = 0, escala = 1;
  for (const m of html.matchAll(/<(\/?)(\w+)([^>]*)>|([^<]+)/g)) {
    if (m[4] !== undefined) for (const c of m[4].toUpperCase()) t += ((tabela.get(c) ?? 58) - 1.2) * escala;
    else if (m[1]) escala = 1;
    else if (/class="miudinho"/.test(m[3] ?? "")) { escala = 0.42; t += 17; }
  }
  return t / 100;
}
