import data from './catalog.json' with { type: 'json' }

export type Item = (typeof data)[number]
export const catalog: Item[] = data
export const sections: Record<string, string> = {
  drinks: 'Caipirinhas e drinks',
  divas: 'Divas Pop',
  copao: 'Copão',
  cervejas: 'Cervejas',
  porcoes: 'Porções',
  lanches: 'Lanches e burgers',
  pratos: 'Pratos da casa',
  tabuas: 'Tábuas',
  'sem-alcool': 'Sem álcool e extras',
  doses: 'Doses e cachaças',
  prontos: 'Vinhos e prontos',
}
export const groups: Record<string, string[]> = {
  Drinks: ['drinks', 'divas', 'copao', 'doses', 'prontos'],
  Comidas: ['porcoes', 'lanches', 'pratos', 'tabuas'],
  Cervejas: ['cervejas'],
  'Sem álcool': ['sem-alcool'],
  Tudo: Object.keys(sections),
}
export const models = ['caipirinha-viva-o-nordeste', 'burger-original', 'bad-romance']
export const showcase = [...models, 'mini-pasteis']
export const picks = [
  'bad-romance',
  'burger-original',
  'caipirinha-viva-o-nordeste',
  'batata-mamadi',
  'litrao-brahma-skol-antarctica',
  'mini-pasteis',
  'toxic',
  'baiao-de-dois',
]
export function get(id: string) {
  return catalog.find((item) => item.id === id)!
}

export const money = (price: number) => 'R$ ' + (price / 100).toFixed(2).replace('.', ',').replace(',00', '')
export const priceOf = (item: Item) => item.price ?? Math.min(...item.variants!.map((v) => v.price))

export function availability(item: Item) {
  if (item.section !== 'pratos') return ''
  const tags: string[] = item.tags ?? []
  if (tags.includes('domingo')) return 'Domingo, das 12h às 19h'
  if (tags.includes('fds')) return 'Sábado e domingo, das 12h às 19h'
  return 'Quarta a domingo, das 12h às 19h'
}
export const summary = (item: Item) =>
  item.desc ||
  item.options?.map((o) => o.values.join(', ')).join(' · ') ||
  item.unit ||
  sections[item.section]

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const index = catalog.map((item) => {
  const group = Object.keys(groups).find((g) => groups[g].includes(item.section))
  return {
    item,
    text: normalize(
      [
        item.name,
        item.artist,
        item.desc,
        sections[item.section],
        group,
        item.unit,
        item.options?.flatMap((o) => o.values).join(' '),
        item.keywords?.join(' '),
        models.includes(item.id) ? '3d realidade aumentada' : '',
      ].join(' '),
    ),
  }
})
export function find(query: string) {
  const budget = /\bat[ée]\s*(?:r\$\s*)?(\d+(?:[.,]\d{1,2})?)(?:\s*reais)?/i.exec(query)
  const limit = budget ? Math.round(Number(budget[1].replace(',', '.')) * 100) : Infinity
  const words = normalize(budget ? query.replace(budget[0], '') : query)
    .split(' ')
    .filter(
      (w) =>
        ![
          'eu',
          'quero',
          'um',
          'uma',
          'de',
          'da',
          'do',
          'com',
          'me',
          'mostra',
          'mostrar',
          'por',
          'favor',
          'tem',
          'o',
          'a',
        ].includes(w),
    )
  return index
    .filter(
      ({ text, item }) =>
        priceOf(item) <= limit &&
        words.every(
          (word) =>
            text.includes(word) ||
            (word.length > 3 && word.endsWith('s') && text.includes(word.slice(0, -1))),
        ),
    )
    .map(({ item }) => item)
}
// Perfil compartilhado pelo bar no Google Maps (ftid 0x94ce59cd61df1263:0x3131600cd404f76c).
export const maps = 'https://maps.app.goo.gl/4LcVRzNus9EyrkAG9?g_st=ic'
export const googleReview = 'https://search.google.com/local/writereview?placeid=ChIJYxLfYc1ZzpQRbPcE1AxgMTE'
export const whatsapp = 'https://wa.me/5511958984481'
export const feedbackLink = (rating: number, topic: string, comment: string) =>
  whatsapp +
  '?text=' +
  encodeURIComponent(
    [
      'Oi, Mamadi! Quero falar sobre minha visita.',
      rating && `Nota: ${rating}/5`,
      topic && `Sobre: ${topic}`,
      comment.trim(),
    ]
      .filter(Boolean)
      .join('\n'),
  )
