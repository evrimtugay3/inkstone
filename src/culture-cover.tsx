import React from 'react'

// The four small print series share the same spine and title seal as the
// graded readers. Avoid IDs so a cover may appear more than once on a shelf.
const suites = {
  festival: ['#8a392e', '#ffe0a8', '#f6a953', '#5d2522', '#d85d37'],
  tales: ['#fae5b6', '#703120', '#dc7340', '#164945', '#7b9774'],
  idioms: ['#e6ebd3', '#21463b', '#d25235', '#20473e', '#608874'],
  poets: ['#1f3b4d', '#f9deb1', '#f4c674', '#122739', '#517480'],
}
function Lamp({ x, y, k }: { x: number; y: number; k: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'}>
      <path d="M0 -50V0M0 24V42M-2 33V41M2 33V41" stroke="#fad78b" strokeWidth="1" />
      <rect x="-5" y="0" width="10" height="26" rx="2" fill="#e4af5a" />
      <ellipse cy="13" rx="13" ry="10.5" fill="#f7853a" />
      <ellipse cy="13" rx="8" ry="10.5" fill="#ffc662" stroke="#d85739" />
      <ellipse cy="13" rx="3" ry="10.5" fill="#ffe89f" stroke="#e18b4b" />
    </g>
  )
}
function Bamboo({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}>
      <path d="M-2 66V27L0 26 2 27V66ZM-2 25V1L1 0 2 25ZM-2 0V-31H0L2 -1Z" />
      <path d="M0 1Q-9 1 -19 -18Q-8 -15 0 1Q6 -16 14 -15Q12 -5 0 1Q16 0 19 10Q12 9 0 1M-1 24Q-18 21 -26 10Q-12 11 -1 24Q-17 19 -23 30Q-14 28 -1 24Q-16 30 -13 43Q-11 34 -1 24" />
    </g>
  )
}
export function CultureCover({ id, glyph }: { id: string; glyph: string }) {
  const suite = ['newyear', 'boats', 'moon'].includes(id)
    ? 'festival'
    : ['pear', 'elephant', 'mencius'].includes(id)
      ? 'tales'
      : ['rabbit', 'snake', 'monkeys'].includes(id)
        ? 'idioms'
        : 'poets'
  const [bg, ink, light, near, far] = suites[suite]
  const night = suite === 'poets' || suite === 'festival'
  const flip = ['moon', 'elephant', 'monkeys', 'libai'].includes(id)
  return (
    <svg className="print" viewBox="0 0 100 132" aria-hidden="true">
      <rect width="100" height="132" fill={bg} />
      <g transform={flip ? 'translate(100 0) scale(-1 1)' : undefined}>
        {suite === 'festival' ? (
          <>
            <Lamp x={21} y={15} k={1.05} />
            <Lamp x={39} y={-1} k={0.6} />
            <Lamp x={83} y={11} k={0.65} />
          </>
        ) : (
          <>
            <circle cx={72} cy={33} r={night ? 17 : 13} fill={light} />
            <path
              d="M48 32H66Q72 32 72 28T68 24H59M65 38H90Q98 38 98 35T95 32H88M15 26H39M22 30H31"
              fill="none"
              stroke={ink}
              opacity=".55"
            />
            <path
              d="M33 16q4 -1 6 2q2 -5 7 -5M46 23q3 -1 5 2q2 -4 6 -4"
              stroke={near}
              fill="none"
              strokeWidth="1.3"
            />
          </>
        )}
        <path fill={far} d="M-6 68Q1 61 9 50T24 58T46 77T78 73T110 53V106H-6Z" opacity=".47" />
        <path fill={far} d="M-4 78Q9 66 25 79T54 88Q75 86 88 71T108 73V110H-4Z" />
        <path fill={near} d="M-4 88Q24 79 38 91Q53 102 73 88Q96 74 104 84V134H-4Z" />
        <path fill={bg} opacity=".8" d="M-4 96Q67 103 108 91V112L60 116L88 110L28 105L-4 108Z" />
        <path d="M25 102H54M39 106H83M11 113H62M41 119H80" stroke={light} opacity=".65" />
        {suite === 'tales' && (
          <g fill={near}>
            <path d="M14 94Q40 102 71 94L61 103H24ZM42 94V66Q35 81 25 94ZM44 73L58 93H44Z" />
            <path d="M43 65V97" stroke={near} strokeWidth="1.5" />
          </g>
        )}
        {suite === 'idioms' && (
          <g fill={near}>
            <Bamboo x={13} y={41} angle={-6} />
            <Bamboo x={91} y={70} angle={18} />
          </g>
        )}
        {night && (
          <g fill={near}>
            <path d="M57 82Q74 82 80 70Q86 82 102 82L93 87H67ZM64 76Q77 74 80 63Q83 74 96 76L89 79H71Z" />
            <path d="M70 84H74V96H70ZM78 84H82V96H78ZM86 84H90V96H86Z" />
            <path stroke={near} strokeWidth="1.2" d="M80 58V69" />
            <path d="M67 88H92" stroke={light} strokeWidth=".8" />
          </g>
        )}
      </g>
      <text
        x={flip ? 58 : 43}
        y={suite === 'festival' ? 75 : 69}
        textAnchor="middle"
        fontFamily="var(--zh)"
        fill={ink}
        fontSize={36}
        fontWeight="600"
      >
        {glyph}
      </text>
      <rect
        x="4"
        y="4"
        width="92"
        height="124"
        rx="2"
        stroke={ink}
        fill="none"
        opacity=".52"
        strokeWidth=".8"
      />
      <path d="M6 0V132" stroke="#1b120c" strokeWidth="3" opacity=".18" />
    </svg>
  )
}
