import { useEffect, useRef, useState, createElement } from 'react'
import { Box, Camera, Image, Rotate3D } from 'lucide-react'
import { availability, models, money, sections, type Item } from './catalog'
import { Favorite, Photo, type Actions } from './Menu'

function Viewer({ item }: { item: Item }) {
  const ref = useRef<HTMLElement>(null)
  const [status, setStatus] = useState('loading')
  useEffect(() => {
    const viewer = ref.current!
    const loaded = () => setStatus('ready')
    const fail = () => setStatus('error')
    const ar = (e: Event) => {
      if ((e as CustomEvent).detail.status === 'failed') setStatus('ar-error')
    }
    viewer.addEventListener('load', loaded)
    viewer.addEventListener('error', fail)
    viewer.addEventListener('ar-status', ar)
    import('@google/model-viewer').catch(fail)
    return () => {
      viewer.removeEventListener('load', loaded)
      viewer.removeEventListener('error', fail)
      viewer.removeEventListener('ar-status', ar)
    }
  }, [])
  return (
    <div className="viewer">
      {createElement(
        'model-viewer',
        {
          ref,
          src: '/3d/' + item.id + '.glb',
          alt: 'Modelo ilustrativo de ' + item.name,
          'camera-controls': '',
          'camera-orbit': '0deg 73deg auto',
          'auto-rotate': '',
          ar: '',
          'ar-modes': 'webxr scene-viewer quick-look',
          'shadow-intensity': '1',
          'touch-action': 'pan-y',
          loading: 'eager',
        },
        <button slot="ar-button" className="pill dark">
          <Camera size={18} />
          Ver na minha mesa
        </button>,
      )}
      <p role="status">
        <Rotate3D size={18} />
        {status === 'loading'
          ? 'Carregando modelo…'
          : status === 'error'
            ? 'Não foi possível abrir o 3D. Volte à foto e tente novamente.'
            : status === 'ar-error'
              ? 'Não foi possível abrir a câmera. Confira as permissões.'
              : 'Arraste para girar. Câmera em celulares compatíveis.'}
      </p>
    </div>
  )
}
export function ItemDetail({ item, ...actions }: Actions & { item: Item }) {
  const [in3d, set3d] = useState(false)
  const time = availability(item)
  return (
    <div className="detail">
      {in3d ? <Viewer item={item} /> : <Photo item={item} large />}
      <div className="detail-info">
        <span className="eyebrow">
          {sections[item.section]}
          {item.artist && ' • ' + item.artist}
        </span>
        <h2>{item.name}</h2>
        <Favorite item={item} {...actions} />
        {item.desc && <p>{item.desc}</p>}
        {time && <p className="time">{time}</p>}
        {item.options?.map((o) => (
          <p key={o.label}>
            <b>{o.label}</b>
            <br />
            {o.values.join(' · ')}
          </p>
        ))}
        {item.variants?.map((v) => (
          <div className="amount" key={v.label}>
            {v.label}
            <b>{money(v.price)}</b>
          </div>
        ))}
        {item.price != null && (
          <div className="amount">
            {item.unit || 'Preço'}
            <b>{money(item.price)}</b>
          </div>
        )}
        {item.confirmar && <p className="warning">Confirme o preço e a disponibilidade com a casa.</p>}
        {models.includes(item.id) && (
          <button className="pill dark" onClick={() => set3d(!in3d)}>
            {in3d ? (
              <>
                <Image size={20} />
                Voltar à foto
              </>
            ) : (
              <>
                <Box size={20} />
                Ver em 3D e na mesa
              </>
            )}
          </button>
        )}
        <small>Imagens e modelos ilustrativos.</small>
      </div>
    </div>
  )
}
