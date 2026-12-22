/** Texto só com letra minúscula, número e espaço: sem acento, sem pontuação, sem centavos. */
export const norma = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/r\$\s*/g, " r ").replace(/(\d)[.,](\d{2})\b/g, "$1").replace(/[^a-z0-9]+/g, " ").trim();

/** Como a palavra soa por aqui: "cheque" e "xeque", "bits" e "beats", "raineken" e "heineken" ficam iguais ou quase. */
export function som(p: string): string {
  return p
    .replace(/h?ph/g, "f").replace(/th/g, "t").replace(/[cs]h/g, "x").replace(/w/g, "u").replace(/y/g, "i")
    .replace(/ck|qu(?=[ei])|q|c(?![ei])/g, "k").replace(/sc(?=[ei])|c(?=[ei])|z|ss/g, "s")
    .replace(/g(?=[ei])/g, "j").replace(/gu(?=[ei])/g, "g")
    .replace(/lh/g, "li").replace(/nh/g, "n").replace(/h/g, "")
    .replace(/ea|ee/g, "i").replace(/oo|ou/g, "u").replace(/ei(?=.)/g, "e")
    .replace(/m(?![aeiou])/g, "n").replace(/l(?![aeiou])/g, "u")
    .replace(/(.)\1+/g, "$1")
    .replace(/^[ei](?=s[bkptfmnl])/, "").replace(/o$/, "u").replace(/e$/, "i").replace(/([bdfgkptx])i$/, "$1");
}
