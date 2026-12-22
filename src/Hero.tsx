import { useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, MapPin } from 'lucide-react'
import { get, showcase, type Item } from './catalog'
import { Rays, Spark, Sticker } from './Brand'

const labels = ['Viva o Nordeste', 'Mamadi Original', 'Bad Romance', 'Mini pastéis']
export function Hero({ open }: { open: (item: Item) => void }) {
  const [index, setIndex] = useState(0)
  const [start, setStart] = useState(0)
  const change = (dir: number) => setIndex((i) => (i + dir + showcase.length) % showcase.length)
  const item = get(showcase[index])
  return (
    <section className="hero" id="inicio" aria-label="O bar">
      <div className="inner stage">
        <div className="pitch">
          <a className="place" href="#casa">
            <MapPin size={17} strokeWidth={2.5} />
            Praça Roosevelt, São Paulo
          </a>
          <h1>
            Copo cheio.
            <br />
            Papo{' '}
            <span>
              solto.
              <svg viewBox="0 0 325 30" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M6 21Q124 -2 318 8M65 25Q180 10 293 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>
          <a className="pill dark" href="#cardapio">
            Ver cardápio <ArrowDown size={21} />
          </a>
        </div>
        <div
          className={'show slide' + index}
          onTouchStart={(e) => setStart(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - start
            if (Math.abs(dx) > 50) change(dx < 0 ? 1 : -1)
          }}
        >
          <div className="objects">
            <Rays />
            <Spark />
            <Spark />
            <button className="cutout" onClick={() => open(item)} aria-label={'Ver ' + item.name}>
              <img key={item.id} src={'/destaques/' + item.id + '.webp'} alt="" fetchPriority="high" />
            </button>
            <Sticker />
            <button className="legend" onClick={() => open(item)} aria-live="polite">
              <svg viewBox="0 0 94 70" aria-hidden="true">
                <path
                  d="M89 61C90 34 53 7 9 17M26 4L7 17L25 29"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3.5"
                />
              </svg>
              <span key={index}>{labels[index]}</span>
            </button>
          </div>
          <div className="pager">
            <button className="circle" onClick={() => change(-1)} aria-label="Destaque anterior">
              <ArrowLeft />
            </button>
            <div>
              {showcase.map((id, i) => (
                <button
                  key={id}
                  aria-label={labels[i]}
                  aria-pressed={index === i}
                  onClick={() => setIndex(i)}
                />
              ))}
            </div>
            <button className="circle" onClick={() => change(1)} aria-label="Próximo destaque">
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
      <svg className="wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
        <path
          fill="var(--paper)"
          d="M0 22C142 79 280 -9 461 23S714 60 877 24S1145 3 1252 29S1402 34 1440 19V61H0Z"
        />
      </svg>
    </section>
  )
}
