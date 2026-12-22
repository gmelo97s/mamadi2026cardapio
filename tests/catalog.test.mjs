import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import {
  catalog,
  feedbackLink,
  find,
  get,
  googleReview,
  maps,
  models,
  picks,
  priceOf,
  sections,
  showcase,
} from '../src/catalog.ts'

test('cada item tem um identificador único, seção, foto e preço em centavos', () => {
  assert.equal(catalog.length, 93)
  assert.equal(new Set(catalog.map((item) => item.id)).size, catalog.length)
  for (const item of catalog) {
    assert.ok(sections[item.section])
    assert.ok(existsSync('public/fotos/' + item.id + '.webp'), item.id)
    assert.ok(Number.isInteger(priceOf(item)) && priceOf(item) > 0)
    for (const v of item.variants ?? []) assert.ok(Number.isInteger(v.price) && v.price > 0)
  }
  assert.equal(priceOf(get('prato-executivo')), 2999)
  assert.deepEqual(
    get('batata-mamadi').variants.map((v) => v.price),
    [4500, 6000],
  )
  assert.equal(catalog.filter((i) => i.confirmar).length, 4)
})
test('todos os destaques e modelos 3D estão disponíveis', () => {
  for (const id of picks) assert.ok(get(id))
  for (const id of showcase) assert.ok(existsSync('public/destaques/' + id + '.webp'))
  for (const id of models) {
    const bytes = readFileSync('public/3d/' + id + '.glb')
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
    assert.equal(bytes.readUInt32LE(8), bytes.length)
  }
})
test('busca por voz ou texto, inclusive sem acentos', () => {
  assert.equal(find('eu quero um mojito')[0].id, 'mojito')
  assert.equal(find('Lady Gaga')[0].id, 'bad-romance')
  assert.ok(find('caipirinha de limao').some((i) => i.id === 'caipirinha-limao'))
  assert.equal(find('3d').length, 3)
  assert.equal(
    find('sem alcool').some((i) => i.section !== 'sem-alcool'),
    false,
  )
  assert.equal(find('xyzxyz').length, 0)
  assert.ok(find('Até R$ 25').length > 1)
  assert.ok(find('Até R$ 25').every((i) => priceOf(i) <= 2500))
  assert.deepEqual(
    find('hambúrguer até 29,90 reais').map((i) => i.id),
    ['burger-original'],
  )
})
test('WhatsApp recebe nota, assunto e texto com caracteres especiais, para qualquer nota', () => {
  for (let n = 1; n <= 5; n++) {
    const link = new URL(feedbackLink(n, 'Comida', 'Arroz & feijão!'))
    assert.equal(link.origin + link.pathname, 'https://wa.me/5511958984481')
    assert.ok(link.searchParams.get('text').endsWith('Nota: ' + n + '/5\nSobre: Comida\nArroz & feijão!'))
  }
})

test('fotos e avaliações usam o perfil do Bar Mamadi Food compartilhado pela casa', () => {
  assert.equal(maps, 'https://maps.app.goo.gl/4LcVRzNus9EyrkAG9?g_st=ic')
  const review = new URL(googleReview)
  assert.equal(review.origin + review.pathname, 'https://search.google.com/local/writereview')
  const place = Buffer.from(review.searchParams.get('placeid'), 'base64url')
  assert.equal(place.readBigUInt64LE(3), 0x94ce59cd61df1263n)
  assert.equal(place.readBigUInt64LE(12), 0x3131600cd404f76cn)
})
