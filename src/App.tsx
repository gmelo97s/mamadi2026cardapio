import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  Images,
  Heart,
  MapPin,
  Menu as Bars,
  MessageCircle,
  Mic,
  Search as Lens,
  Star,
  X,
} from 'lucide-react'
import { Brand, Rays } from './Brand'
import { Hero } from './Hero'
import { Entry, Menu } from './Menu'
import { ItemDetail } from './ItemDetail'
import { Search } from './Search'
import { feedbackLink, get, googleReview, maps, whatsapp, type Item } from './catalog'
import './style.css'

const google = import.meta.env.VITE_GOOGLE_REVIEW_URL || googleReview
const external = { target: '_blank', rel: 'noopener noreferrer' }

function Review() {
  const [rating, rate] = useState(0)
  const [topic, select] = useState('')
  const [comment, write] = useState('')
  const [copied, setCopied] = useState(false)
  const text = useRef<HTMLTextAreaElement>(null)
  async function copy() {
    try {
      await navigator.clipboard.writeText(comment)
      setCopied(true)
    } catch {
      text.current?.select()
    }
  }
  return (
    <div className="sheet review">
      <h2>Como foi por aqui?</h2>
      <p>O que você conta ajuda a melhorar a casa.</p>
      <div className="stars" role="group" aria-label="Nota da visita">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            aria-label={n + (n === 1 ? ' estrela' : ' estrelas')}
            aria-pressed={n === rating}
            onClick={() => rate(n === rating ? 0 : n)}
          >
            <Star size={36} fill={rating >= n ? 'currentColor' : 'none'} />
          </button>
        ))}
      </div>
      <fieldset>
        <legend>Sobre o que você quer falar?</legend>
        {['Comida', 'Bebida', 'Atendimento', 'Ambiente'].map((t) => (
          <button aria-pressed={topic === t} key={t} onClick={() => select(t === topic ? '' : t)}>
            {t}
          </button>
        ))}
      </fieldset>
      <textarea
        ref={text}
        maxLength={800}
        value={comment}
        onChange={(e) => {
          setCopied(false)
          write(e.target.value)
        }}
        aria-label="Mensagem para a casa"
        placeholder={rating && rating < 4 ? 'O que podemos melhorar?' : 'Conte um pouco mais (opcional)'}
      />
      {comment.trim() && (
        <button className="copy" onClick={copy}>
          {copied ? 'Texto copiado' : 'Copiar meu comentário'}
        </button>
      )}
      <div className="destinations">
        <a {...external} href={google}>
          <Star size={20} /> Avaliar no Google
        </a>
        <a {...external} href={feedbackLink(rating, topic, comment)}>
          <MessageCircle size={20} /> Falar no WhatsApp
        </a>
      </div>
      <small>
        O WhatsApp abre com sua mensagem pronta. No Google, escolha as estrelas e publique sua avaliação
        no perfil do Bar Mamadi Food. Nada é enviado automaticamente.
      </small>
    </div>
  )
}
function Dialog({ close, label, children }: { close: () => void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="panel">
        <button className="circle close" onClick={close} aria-label="Fechar">
          <X size={22} />
        </button>
        {children}
      </div>
    </dialog>
  )
}

export function App() {
  const [page, show] = useState('')
  const [item, open] = useState<Item | null>(null)
  const [active, setActive] = useState('inicio')
  const [scrolled, shrink] = useState(false)
  const [saved, save] = useState<string[]>(() => {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem('mamadi.favoritos') || '[]')
      return Array.isArray(ids) ? ids.filter((id) => get(id)) : []
    } catch {
      return []
    }
  })
  useEffect(() => {
    const onScroll = () => {
      shrink(scrollY > 45)
      setActive(
        ['casa', 'cardapio', 'inicio'].find(
          (id) => document.getElementById(id)!.getBoundingClientRect().top < innerHeight * 0.45,
        ) || 'inicio',
      )
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [])
  function toggle(id: string) {
    const next = saved.includes(id) ? saved.filter((value) => value !== id) : [...saved, id]
    save(next)
    try {
      localStorage.setItem('mamadi.favoritos', JSON.stringify(next))
    } catch {
      /* O navegador pode bloquear o armazenamento. */
    }
  }
  const actions = { toggle, open, saved }
  const nav = (
    <nav>
      {Object.entries({ inicio: 'Início', cardapio: 'Cardápio', casa: 'A casa' }).map(([id, name]) => (
        <a
          key={id}
          href={'#' + id}
          aria-current={id === active ? 'location' : undefined}
          onClick={() => show('')}
        >
          {name}
        </a>
      ))}
      <button onClick={() => show('Avalie')}>Avalie</button>
    </nav>
  )
  return (
    <>
      <header className={scrolled ? 'compact' : ''}>
        <div className="inner bar">
          <Brand />
          {nav}
          <div className="tools">
            <button className="circle liked" aria-label="Favoritos" onClick={() => show('Favoritos')}>
              <Heart size={21} />
              {saved.length > 0 && <b>{saved.length}</b>}
            </button>
            <div className="find">
              <button aria-label="Buscar" onClick={() => show('Buscar')}>
                <Lens size={20} />
                <span>Buscar</span>
              </button>
              <button aria-label="Busca por voz" onClick={() => show('Voz')}>
                <Mic size={20} />
              </button>
            </div>
            <button className="mobile" aria-label="Abrir navegação" onClick={() => show('Navegação')}>
              <Bars />
            </button>
          </div>
        </div>
      </header>
      <main>
        <Hero open={open} />
        <Menu {...actions} />
        <section id="casa">
          <div className="inner about">
            <div className="stack" aria-hidden="true">
              <img alt="" loading="lazy" src="/fotos/mini-pasteis.webp" />
              <img alt="" loading="lazy" src="/fotos/litrao-brahma-skol-antarctica.webp" />
              <Rays />
            </div>
            <div className="story">
              <span className="eyebrow">A casa • Desde 2019</span>
              <h2>
                A praça é o<br />
                nosso quintal.
              </h2>
              <p>
                De frente pra Roosevelt, a gente divide a porção, brinda com as Divas Pop e estica a conversa.
                No domingo tem baião de dois. Puxa uma cadeira.
              </p>
              <a className="address" href={maps} {...external}>
                <MapPin size={22} /> Rua João Guimarães Rosa, 241
                <br />
                Consolação, São Paulo – SP <ArrowUpRight />
              </a>
              <a className="address photos" href={maps} {...external}>
                <Images size={22} /> Fotos e avaliações no Google <ArrowUpRight />
              </a>
              <a className="pill dark" href={whatsapp} {...external}>
                Falar com a casa <MessageCircle size={20} />
              </a>
            </div>
          </div>
        </section>
      </main>
      <footer>
        <div className="inner">
          <Brand />
          <a href="https://www.instagram.com/mamadifood/" {...external}>
            @mamadifood <ArrowUpRight size={18} />
          </a>
          <button onClick={() => show('Avalie')}>
            <Star size={20} /> Avalie sua visita
          </button>
        </div>
      </footer>
      {page && (
        <Dialog label={page} close={() => show('')}>
          {page === 'Navegação' ? (
            <div className="sheet">{nav}</div>
          ) : page === 'Avalie' ? (
            <Review />
          ) : page === 'Favoritos' ? (
            <div className="sheet">
              <h2>Favoritos</h2>
              {saved.length === 0 && (
                <>
                  <p>Toque no coração para guardar aqui o que deu vontade de provar.</p>
                  <a className="pill dark" href="#cardapio" onClick={() => show('')}>
                    Ver cardápio
                  </a>
                </>
              )}
              {saved.map(get).map((i) => (
                <Entry key={i.id} item={i} {...actions} />
              ))}
            </div>
          ) : (
            <Search {...actions} voice={page === 'Voz'} />
          )}
        </Dialog>
      )}
      {item && (
        <Dialog label={item.name} close={() => open(null)}>
          <ItemDetail {...actions} item={item} />
        </Dialog>
      )}
    </>
  )
}
