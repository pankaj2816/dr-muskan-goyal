// Hand-drawn style line sketches. Each entry is a list of strokes, drawn one after another.
const strokes = {
  heart: [
    'M58 78C40 66 24 52 27 35c2-12 17-16 25-6 3 4 5 7 6 10 2-6 7-13 15-14 13-1 20 11 16 24-4 12-17 22-31 29z',
    'M55 32c-2-9 0-17 7-20 6-2 12 1 13 7M62 12c-1-4-4-6-8-6M48 27c-3-6-7-9-13-9',
    'M10 55h26l5-10 7 20 6-14 4 4h52'
  ],
  book: [
    'M60 24C50 15 32 13 16 17v54c16-4 34-2 44 7 10-9 28-11 44-7V17c-16-4-34-2-44 7z',
    'M60 24v54',
    'M26 32c8-1 16 0 24 4M26 44c8-1 16 0 24 4M26 56c8-1 16 0 24 4',
    'M70 48h7l4-10 5 18 4-8h6'
  ],
  lens: [
    'M50 12c17 0 29 12 29 28S67 68 50 68 21 56 21 40s12-28 29-28z',
    'M71 60l25 23',
    'M30 41h9l4-11 7 22 5-11h14'
  ],
  compass: [
    'M60 10c20 0 35 15 35 35S80 80 60 80 25 65 25 45s15-35 35-35z',
    'M73 31L66 51 47 59l7-20z',
    'M60 15v5M60 70v5M30 45h5M85 45h5'
  ],
  cap: [
    'M60 18L108 38 60 58 12 38z',
    'M32 47v17c14 13 42 13 56 0V47',
    'M60 38l38 7v20',
    'M98 65c-4 5-5 11-4 17M98 65c4 5 5 11 4 17M98 65v18'
  ],
  stethoscope: [
    'M30 10c-7 1-8 6-7 13 2 17 9 27 20 27s18-10 20-27c1-7 0-12-7-13',
    'M43 50c0 20 9 31 24 31s22-11 21-28',
    'M88 35c6 0 10 4 10 9s-4 9-10 9-10-4-10-9 4-9 10-9z',
    'M88 41c2 0 3 1 3 3s-1 3-3 3-3-1-3-3 1-3 3-3z'
  ]
}
export function sketch(name) {
  const list = strokes[name] || strokes.heart
  return `<svg class="sketch" viewBox="0 0 120 90" aria-hidden="true">${list.map((d, i) => `<path pathLength="1" style="--i:${i}" d="${d}"/>`).join('')}</svg>`
}
