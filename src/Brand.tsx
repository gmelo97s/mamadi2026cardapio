export function Brand() {
  return (
    <a className="brand" href="#inicio" aria-label="Mamadi · Início">
      Mamad
      <span>
        ı<img src="/lima.svg" alt="" />
      </span>
      <svg viewBox="0 0 180 18" aria-hidden="true">
        <path fill="currentColor" d="M6 12C31 4 107-2 166 6Q174 7 168 10C106 7 49 12 12 17Q2 17 6 12" />
      </svg>
    </a>
  )
}

export function Rays() {
  return (
    <svg viewBox="0 0 66 65" className="rays" aria-hidden="true" fill="currentColor">
      <path d="M8 36Q3 38 5 24L6 7Q7 -2 15 3Q18 6 15 16Q13 35 8 36M21 42Q18 40 25 30L40 9Q45 2 50 9Q52 13 45 20L26 41Q23 44 21 42M31 55Q29 52 36 49L57 40Q68 37 64 46Q62 49 36 56Q32 57 31 55" />
    </svg>
  )
}
export function Spark() {
  return (
    <svg className="spark" viewBox="0 0 48 60" fill="none" aria-hidden="true">
      <path
        d="M25 3Q22 26 4 31Q22 33 23 56Q26 33 44 29Q27 28 25 3Z"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Sticker() {
  const points = Array.from({ length: 48 }, (_, i) => {
    const r = i % 2 ? 61 : 69,
      a = (i * Math.PI) / 24
    return [70 + r * Math.cos(a), 70 + r * Math.sin(a)].join(',')
  })
  return (
    <svg className="sticker" viewBox="0 0 140 140" aria-hidden="true">
      <polygon
        points={points.join(' ')}
        fill="currentColor"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="2"
      />
      <g fill="var(--ink)">
        <path id="top" fill="none" d="M24 72a46 46 0 0 1 92 0" />
        <path id="bottom" fill="none" d="M15 69a55 55 0 0 0 110 0" />
        <text>
          <textPath href="#top" startOffset="50%" textAnchor="middle">
            BAR MAMADI
          </textPath>
        </text>
        <text>
          <textPath href="#bottom" startOffset="50%" textAnchor="middle">
            DESDE 2019
          </textPath>
        </text>
        <path d="M19 63l2 5 5 1-4 3 1 6-4-3-5 3 2-6-4-3 5-1zM120 63l2 5 5 1-4 3 1 6-4-3-5 3 2-6-4-3 5-1z" />
        <g className="smile" transform="rotate(-9 70 70)">
          <ellipse cx="58" cy="58" rx="5.5" ry="13" />
          <path
            d="M75 57q7-18 19-6Q82 53 75 60Z"
            stroke="var(--ink)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M39 71Q69 89 100 69C92 108 48 111 39 71Z" />
          <path d="M54 92Q58 81 68 86Q78 80 85 91Q70 103 54 92Z" fill="var(--red)" />
          <path
            d="M36 77Q34 69 43 67M95 66Q104 67 104 75"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  )
}
