import { useEffect, useRef, useState } from 'react'
import { Box, Mic, Search as Lens, Square, X } from 'lucide-react'
import { find, get, picks } from './catalog'
import { Entry, type Actions } from './Menu'

interface Voice {
  lang: string
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onerror: (e: { error: string }) => void
  onend: () => void
  start: () => void
  abort: () => void
}
type VoiceWindow = Window & { SpeechRecognition?: new () => Voice; webkitSpeechRecognition?: new () => Voice }

export function Search({ voice, ...actions }: Actions & { voice: boolean }) {
  const [query, search] = useState('')
  const [listening, setListening] = useState(false)
  const [status, message] = useState('')
  const current = useRef<Voice | null>(null)
  const field = useRef<HTMLInputElement>(null)
  function listen() {
    if (current.current) {
      current.current.abort()
      current.current = null
      setListening(false)
      return
    }
    const w = window as VoiceWindow
    const Speech = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Speech) {
      message('Este navegador não tem busca por voz. Digite sua busca ou use o microfone do teclado.')
      field.current?.focus()
      return
    }
    try {
      const recognition = new Speech()
      recognition.lang = 'pt-BR'
      recognition.onresult = (e) => {
        if (current.current === recognition) search(e.results[0][0].transcript)
      }
      recognition.onerror = (e) => {
        if (current.current === recognition && e.error !== 'aborted')
          message(
            e.error === 'not-allowed'
              ? 'Autorize o microfone no navegador ou use o teclado.'
              : 'Não consegui ouvir. Tente de novo ou digite.',
          )
      }
      recognition.onend = () => {
        if (current.current === recognition) {
          current.current = null
          setListening(false)
        }
      }
      recognition.start()
      current.current = recognition
      message('')
      setListening(true)
    } catch {
      message('Não foi possível abrir o microfone. Use o teclado.')
    }
  }
  useEffect(() => {
    const start = voice ? requestAnimationFrame(listen) : 0
    if (!voice) field.current?.focus()
    return () => {
      cancelAnimationFrame(start)
      current.current?.abort()
      current.current = null
    }
  }, [voice])
  const results = query.trim() ? find(query) : picks.map(get)
  return (
    <div className="sheet">
      <h2>O que vai ser?</h2>
      <div className="search-bar">
        <Lens size={21} />
        <input
          ref={field}
          value={query}
          onChange={(e) => {
            message('')
            search(e.target.value)
          }}
          aria-label="Buscar no cardápio"
          placeholder="Drink, prato ou ingrediente…"
        />
        {query && (
          <button
            aria-label="Limpar"
            onClick={() => {
              search('')
              field.current?.focus()
            }}
          >
            <X size={18} />
          </button>
        )}
        <button
          className="talk circle"
          aria-label={listening ? 'Parar de ouvir' : 'Buscar por voz'}
          aria-pressed={listening}
          onClick={listen}
        >
          {listening ? <Square fill="currentColor" size={15} /> : <Mic size={20} />}
        </button>
      </div>
      {!query && (
        <div className="suggestions">
          {['3D', 'Até R$ 25', 'Vegano', 'Sem álcool'].map((q) => (
            <button
              key={q}
              onClick={() => {
                search(q)
                message('')
              }}
            >
              {q === '3D' ? (
                <>
                  <Box size={16} />
                  Na mesa
                </>
              ) : (
                q
              )}
            </button>
          ))}
        </div>
      )}
      <p role="status">
        {listening
          ? 'Ouvindo…'
          : status ||
            (query.trim()
              ? results.length + ' ' + (results.length === 1 ? 'resultado' : 'resultados')
              : 'Destaques da casa')}
      </p>
      {!results.length && <p>Tente “limão”, “vegano” ou “3D”.</p>}
      {results.map((item) => (
        <Entry key={item.id} item={item} {...actions} />
      ))}
    </div>
  )
}
