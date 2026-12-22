import { useState } from 'react'
import {
  ArrowDown,
  Beer,
  Box,
  Utensils,
  ChevronRight,
  GlassWater,
  Heart,
  LayoutGrid,
  Martini,
  Sparkles,
} from 'lucide-react'
import { catalog, get, groups, models, money, picks, priceOf, sections, summary, type Item } from './catalog'
import { Rays } from './Brand'

const categories = {
  Destaques: Sparkles,
  Drinks: Martini,
  Comidas: Utensils,
  Cervejas: Beer,
  'Sem álcool': GlassWater,
  Tudo: LayoutGrid,
}
const loops = import.meta.glob('/public/loops/*.mp4')
export function Photo({ item, large = false }: { item: Item; large?: boolean }) {
  const photo = '/fotos/' + item.id + '.webp'
  const video = '/loops/' + item.id + '.mp4'
  return large && loops['/public' + video] && !matchMedia('(prefers-reduced-motion: reduce)').matches ? (
    <video autoPlay muted playsInline loop src={video} poster={photo} />
  ) : (
    <img alt="" loading={large ? 'eager' : 'lazy'} src={photo} />
  )
}
export interface Actions {
  open: (item: Item) => void
  saved: string[]
  toggle: (id: string) => void
}
export function Favorite({ item, saved, toggle }: Omit<Actions, 'open'> & { item: Item }) {
  const active = saved.includes(item.id)
  return (
    <button
      className="circle fave"
      aria-pressed={active}
      aria-label={(active ? 'Remover dos favoritos: ' : 'Favoritar: ') + item.name}
      onClick={() => toggle(item.id)}
    >
      <Heart size={20} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
function Price({ item }: { item: Item }) {
  return (
    <span className="price">
      {item.variants && <small>A partir de </small>}
      {money(priceOf(item))}
    </span>
  )
}

export function Entry({ item, ...actions }: Actions & { item: Item }) {
  return (
    <article className="entry">
      <button className="entry-open" onClick={() => actions.open(item)}>
        <Photo item={item} />
        <span className="entry-text">
          <strong>{item.name}</strong>
          <span>{summary(item)}</span>
          {item.confirmar && <small>Confirme com a casa</small>}
          <Price item={item} />
        </span>
      </button>
      <Favorite item={item} {...actions} />
    </article>
  )
}

export function Menu(actions: Actions) {
  const [category, choose] = useState('Destaques')
  const [section, filter] = useState('')
  const select = (name: string) => {
    choose(name)
    filter('')
    document.querySelector('#cardapio')?.scrollIntoView()
  }
  return (
    <section className="inner menu" id="cardapio">
      <div className="menu-title">
        <h2>
          Cardápio
          <Rays />
        </h2>
        <div className="categories" aria-label="Categorias">
          {Object.entries(categories).map(([name, Icon]) => (
            <button
              key={name}
              aria-pressed={category === name}
              onClick={(e) => {
                select(name)
                e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' })
              }}
            >
              <Icon size={18} />
              {name}
            </button>
          ))}
        </div>
      </div>
      {category === 'Destaques' ? (
        <>
          <div className="grid">
            {picks.map(get).map((item) => (
              <article key={item.id} className="card">
                <button className="card-open" onClick={() => actions.open(item)}>
                  <span className="cover">
                    <Photo item={item} />
                    {models.includes(item.id) && (
                      <span className="cube">
                        <Box size={16} /> 3D
                      </span>
                    )}
                  </span>
                  <span className="card-copy">
                    <strong>{item.name}</strong>
                    <span>{summary(item)}</span>
                    <Price item={item} />
                    <span className="circle">
                      <ChevronRight size={19} />
                    </span>
                  </span>
                </button>
                <Favorite item={item} {...actions} />
              </article>
            ))}
          </div>
          <button className="pill dark all" onClick={() => select('Tudo')}>
            Cardápio completo <ArrowDown size={20} />
          </button>
        </>
      ) : (
        <>
          {groups[category].length > 1 && (
            <div className="filters">
              <button onClick={() => filter('')} aria-pressed={!section}>
                Todos
              </button>
              {groups[category].map((s) => (
                <button key={s} aria-pressed={section === s} onClick={() => filter(s)}>
                  {sections[s]}
                </button>
              ))}
            </div>
          )}
          {(section ? [section] : groups[category]).map((s) => (
            <section key={s} className="group">
              <h3>{sections[s]}</h3>
              {s === 'pratos' && <p>Quarta a domingo, das 12h às 19h</p>}
              <div className="rows">
                {catalog
                  .filter((i) => i.section === s)
                  .map((item) => (
                    <Entry key={item.id} item={item} {...actions} />
                  ))}
              </div>
            </section>
          ))}
          <button className="pill dark all" onClick={() => select('Destaques')}>
            Voltar aos destaques <Sparkles size={20} />
          </button>
        </>
      )}
      <p className="note">
        Imagens e modelos 3D ilustrativos. Bebidas alcoólicas só para maiores de 18 anos.
      </p>
    </section>
  )
}
