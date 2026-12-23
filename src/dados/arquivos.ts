import versoes from "./versoes.json" with { type: "json" };

/*
 * Endereço dos arquivos de cada item: foto, miniatura, story, vídeo e 3D.
 * Quando os arquivos de um item são trocados, o número dele em versoes.json sobe e o endereço muda:
 * quem já tinha visto o item recebe os novos na hora, sem esperar o navegador esquecer os antigos.
 */
const v = (id: string) => { const n = (versoes as Record<string, number>)[id]; return n ? `?v=${n}` : ""; };

export const fotoDe = (id: string) => `/fotos/${id}.webp${v(id)}`;
export const miniDe = (id: string) => `/fotos/p/${id}.webp${v(id)}`;
export const storyDe = (id: string) => `/stories/${id}.webp${v(id)}`;
/** recorte da comida, para ela passar na frente do nome */
export const recorteDe = (id: string) => `/stories/m/${id}.webp${v(id)}`;
export const frenteDe = (id: string) => `-webkit-mask-image:url(${recorteDe(id)});mask-image:url(${recorteDe(id)})`;
/** vídeo da ficha, 4:5 */
export const videoDe = (id: string) => `/videos/${id}.mp4${v(id)}`;
/** vídeo do story e do destaque, 9:16, com a faixa do recorte embaixo */
export const videoEmPeDe = (id: string) => `/stories/v/${id}.mp4${v(id)}`;
export const glbDe = (id: string) => `/3d/${id}.glb${v(id)}`;
export const usdzDe = (id: string) => `/3d/${id}.usdz${v(id)}`;
