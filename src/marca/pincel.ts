/* Pinceladas, rabiscos e setas desenhados à mão, como nas artes do feed. */

/** Pincelada que sublinha títulos. Três desenhos diferentes para não repetir. */
const riscos = [
  "M4 21C60 11 150 4 262 3C300 3 330 5 337 8C340 10 330 11 318 11C210 9 100 16 18 29C8 30 0 24 4 21Z",
  "M3 14C80 4 190 1 300 6C322 7 338 10 337 13C336 16 322 15 306 15C196 10 90 13 16 24C6 25 -3 17 3 14Z",
  "M6 25C74 9 178 0 330 2C339 3 339 7 330 8C214 9 116 17 22 33C10 35 -2 29 6 25Z",
];
export const risco = (n = 0, classe = "") =>
  `<svg class="risco ${classe}" viewBox="0 0 340 36" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${riscos[n % riscos.length]}"/></svg>`;

/** Volta de caneta em torno do preço. */
export const volta = (classe = "") =>
  `<svg class="volta ${classe}" viewBox="0 0 220 96" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path pathLength="1" d="M196 26C168 8 96 2 48 16C10 27 2 52 20 70C44 92 122 96 172 80C214 66 220 38 190 22C176 14 150 9 128 9"/></svg>`;

/** Três tracinhos de brilho. */
export const raios = (classe = "") =>
  `<svg class="raios ${classe}" viewBox="0 0 60 60" aria-hidden="true" focusable="false"><path d="M8 34 4 8M24 32 34 6M36 42 56 26"/></svg>`;

export const coroa = (classe = "") =>
  `<svg class="rabisco ${classe}" viewBox="0 0 100 72" aria-hidden="true" focusable="false"><path pathLength="1" d="M10 62 6 18 30 40 46 6 60 38 92 12 84 60C60 54 34 55 10 62Z"/></svg>`;

export const coracao = (classe = "") =>
  `<svg class="rabisco ${classe}" viewBox="0 0 80 74" aria-hidden="true" focusable="false"><path pathLength="1" d="M40 66C16 48 4 34 8 19C12 5 32 5 38 22C44 5 66 3 72 18C76 34 58 50 38 68"/></svg>`;

export const seta = (classe = "") =>
  `<svg class="rabisco ${classe}" viewBox="0 0 90 80" aria-hidden="true" focusable="false"><path pathLength="1" d="M6 8C40 6 66 24 68 64M52 50 68 66 82 46"/></svg>`;
