import React from 'react'

export const pictureNames: Record<string, string> = {
  apple: 'One apple',
  apples2: 'Two apples',
  apples3: 'Three apples',
  book: 'One book',
  books2: 'Two books',
  books3: 'Three books',
  egg: 'One egg',
  eggs2: 'Two eggs',
  eggs3: 'Three eggs',
  cup: 'One cup',
  cups2: 'Two cups',
  cups3: 'Three cups',
  tea: 'Tea',
  water: 'Water',
  milk: 'Milk',
  rice: 'Rice',
  noodles: 'Noodles',
  dumplings: 'Dumplings',
  bread: 'Bread',
  buns: 'Steamed buns',
  cat: 'A cat',
  dog: 'A dog',
  plane: 'An airplane',
  train: 'A train',
  taxi: 'A taxi',
  phone: 'A mobile phone',
  computer: 'A computer',
  tv: 'A television',
  chair: 'A chair',
  table: 'A table',
  shirt: 'A shirt',
  rain: 'Rain',
  snow: 'Snow',
  sun: 'Sunshine',
  clock7: 'Seven o’clock',
  clock830: 'Half past eight',
  clock3: 'Three o’clock',
  home: 'A house',
  school: 'A school',
  hospital: 'A hospital',
  cinema: 'A cinema',
  shop: 'A shop',
  bookshop: 'A bookshop',
}

const ink = '#233f42',
  pine = '#275d54',
  jade = '#489283',
  leaf = '#80ab76'
const clay = '#bd5137',
  coral = '#ec7750',
  gold = '#efb14e',
  honey = '#ffda85'
const blue = '#477895',
  sky = '#95c6d0',
  ice = '#d2e7e7',
  paper = '#fffcf3'
const oak = '#a36039',
  wood = '#d18b51',
  bark = '#6b4030'

function Shadow({ x = 72, y = 85, rx = 40, ry = 4 }) {
  return <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#b48855" opacity=".19" />
}

function Apple() {
  return (
    <>
      <path d="M26 25Q27 13 20 6" fill="none" stroke={bark} strokeWidth="3.8" />
      <path d="M26 17Q27 1 45 3Q44 17 26 17" fill={jade} />
      <path d="m26 17 14-11q-3 10-14 11" fill={pine} />
      <path d="M26 21C7 11-2 29 5 46Q12 64 26 58Q40 64 47 46C54 28 44 12 26 21" fill={clay} />
      <path d="M26 21C9 12-1 26 5 44Q12 56 26 53C44 51 49 24 37 19Q32 18 26 21" fill="#e86645" />
      <path d="M11 34Q11 28 17 26" stroke="#ffb18c" strokeWidth="3.5" fill="none" />
      <path d="M20 22q5 4 12 0" stroke="#ab432c" strokeWidth="1.7" fill="none" />
    </>
  )
}

function Book() {
  return (
    <>
      <path d="M5 12Q5 8 10 7L46 3V54L10 60Q5 60 5 55Z" fill={ink} />
      <path d="M7 53 44 47V52L9 58Q6 57 7 53" fill={paper} />
      <path d="M5 54V12Q5 8 10 7L46 3V47L10 52Q6 52 5 56" fill={blue} />
      <path d="M5 54V12Q5 8 10 7V52Q6 52 5 56" fill="#315973" />
      <path d="M13 7V51M19 19L38 17M22 23L35 21" fill="none" stroke={honey} strokeWidth="1.8" />
      <path d="m30 51 7-1v12l-3.5-3-3.5 4Z" fill={coral} />
      <path d="M29 42q-8-5-7-10 5 0 7 5 1-8 8-9 1 7-8 14" fill={ice} />
    </>
  )
}

function Egg() {
  return (
    <>
      <path d="M26 4C13 4 4 29 4 39a22 22 0 0 0 44 0C48 29 39 4 26 4" fill="#ca8150" />
      <path d="M26 4C13 4 4 29 4 39Q5 49 15 54C39 62 50 32 34 8Q30 4 26 4" fill="#f1bb7d" />
      <path d="M12 31Q14 20 21 14" stroke="#ffe2ad" strokeWidth="4" fill="none" />
      <path
        d="M28 19h.2M34 23h.3M14 45h.4M20 48h.2M26 42h.2M31 51h.3M39 37h.3"
        stroke={oak}
        strokeOpacity=".5"
        strokeWidth="2"
      />
    </>
  )
}

function Cup() {
  return (
    <>
      <path d="M35 24C56 15 52 44 35 44" fill="none" stroke={blue} strokeWidth="5.5" />
      <path d="M2 17H40L37 52Q36 58 21 58Q6 58 5 52Z" fill={blue} />
      <path d="M2 17H33L30 49Q29 54 21 54Q7 54 5 48Z" fill="#75adc0" />
      <ellipse cx="21" cy="17" rx="19.5" ry="6.3" fill="#315b71" stroke={ice} strokeWidth="3.3" />
      <path d="M5 37q5-6 11 0t11 0t11 0" fill="none" stroke={paper} strokeWidth="3" />
      <path d="M10 27v4" stroke={ice} strokeWidth="2.7" />
    </>
  )
}

function Group({ name }: { name: string }) {
  const Item = name.startsWith('apple')
    ? Apple
    : name.startsWith('book')
      ? Book
      : name.startsWith('egg')
        ? Egg
        : Cup
  const xs = name.endsWith('2') ? [41, 103] : name.endsWith('3') ? [26, 72, 118] : [72]
  const scale = [0, 1.22, 1.05, 0.79][xs.length]
  return (
    <>
      {xs.map((x) => (
        <g key={x} transform={'translate(' + x + ' 50) scale(' + scale + ') translate(-26 -32)'}>
          <Shadow x={26} y={59} rx={25} ry={3.4} />
          <Item />
        </g>
      ))}
    </>
  )
}

function Steam() {
  return <path d="M0 14C-6 9 5 6 1 0m11 14c-6-5 5-8 1-14" fill="none" stroke="#a3b6ab" strokeWidth="2.8" />
}

function Drinks({ name }: { name: string }) {
  if (name === 'tea')
    return (
      <>
        <Shadow rx={54} y={81} />
        <path d="M88 29C128-3 144 57 99 61" fill="none" stroke={pine} strokeWidth="8" />
        <path d="M46 46C32 42 23 32 19 23L7 26Q15 29 22 47Q28 60 48 62" fill={jade} />
        <ellipse cx="13" cy="25" rx="7.5" ry="2.8" fill={pine} transform="rotate(-16 13 25)" />
        <path d="M48 29C28 38 27 71 51 76H91C115 71 113 38 93 29Z" fill={pine} />
        <path d="M48 29C27 41 32 64 48 68Q90 78 101 54Q104 40 93 29Z" fill={jade} />
        <path d="M45 30Q43 27 53 23Q71 16 90 23Q100 26 97 30Z" fill={pine} />
        <circle cx="71" cy="18" r="6" fill={gold} />
        <path d="M47 48q1-8 9-10" fill="none" stroke="#b2d1ae" strokeWidth="4" />
        <path d="M91 53q-1-8-11-11 0 10 11 11m0 0q1-14 14-15-2 13-14 15" fill="#9aca94" />
        <g transform="translate(101 35)">
          <Steam />
        </g>
        <path d="M81 60Q82 84 105 84Q128 84 129 60" fill={wood} />
        <path d="M81 60Q82 78 101 79Q117 80 121 60" fill="#eab36a" />
        <ellipse cx="105" cy="60" rx="23" ry="6" fill="#8a491f" stroke={paper} strokeWidth="3" />
        <path d="M90 60Q96 56 109 58" stroke={gold} strokeWidth="2" fill="none" />
      </>
    )
  if (name === 'water')
    return (
      <>
        <Shadow rx={31} y={86} />
        <path d="M43 18H101L94 80C92 89 52 89 50 80Z" fill={ice} stroke={blue} strokeWidth="2.4" />
        <ellipse cx="72" cy="18" rx="29" ry="7" fill={paper} stroke={blue} strokeWidth="2.4" />
        <path d="M48 39H96L92 77C91 83 53 83 52 77Z" fill="#61a4c1" />
        <ellipse cx="72" cy="39" rx="24" ry="5.5" fill="#98d6e6" />
        <path d="M52 27 56 64" stroke={paper} strokeWidth="4" opacity=".8" />
        <path d="M74 47C72 53 65 58 65 63A9 9 0 1 0 83 63C83 58 76 53 74 47" fill={paper} />
        <circle cx="87" cy="50" r="2.6" fill={ice} />
        <circle cx="63" cy="53" r="1.5" fill={ice} />
      </>
    )
  return (
    <>
      <Shadow rx={28} y={88} />
      <path
        d="M59 16H85V25C85 35 95 35 95 46V81Q95 89 87 89H57Q49 89 49 81V46C49 35 59 35 59 25Z"
        fill={ice}
        stroke={blue}
        strokeWidth="2.2"
      />
      <path d="M61 23H83C83 36 93 36 93 46V80Q93 87 87 87H57Q51 87 51 80V46C51 36 61 36 61 23" fill={paper} />
      <path d="M81 23Q81 36 87 42V80Q87 85 79 87H87Q93 87 93 80V46C93 36 83 36 83 23" fill="#e3decc" />
      <rect x="56" y="9" width="32" height="11" rx="4" fill={clay} />
      <rect x="56" y="9" width="32" height="7" rx="3" fill={coral} />
      <path d="M50 45H94V73H50" fill={blue} />
      <path d="M64 54Q51 50 58 61L67 62M80 54Q93 50 86 61L77 62" fill={ink} />
      <rect x="61" y="49" width="22" height="20" rx="8" fill={paper} />
      <path d="M62 55q3-7 11-6-3 13-11 6" fill={ink} />
      <path d="M67 58h.1M77 58h.1" stroke={ink} strokeWidth="2.8" />
      <ellipse cx="72" cy="65" rx="10" ry="5" fill="#eea68b" />
      <path d="M69 65h.1M75 65h.1" stroke={bark} strokeWidth="2" />
    </>
  )
}

function Bowl({ rice }: { rice: boolean }) {
  const a = rice ? pine : clay,
    b = rice ? jade : coral
  return (
    <>
      <Shadow y={86} rx={35} />
      <rect x="53" y="76" width="38" height="11" rx="4" fill={a} />
      <path d="M24 46A48 37 0 0 0 120 46" fill={a} />
      <path d="M24 46Q34 81 75 78Q96 72 100 46" fill={b} />
      <ellipse
        cx="72"
        cy="46"
        rx="47"
        ry="11"
        fill={rice ? '#e0ceb1' : '#ae522c'}
        stroke={paper}
        strokeWidth="3.5"
      />
      <path d="M33 61Q72 78 111 61" fill="none" stroke={honey} strokeWidth="2.5" />
      {rice ? (
        <g>
          <path
            d="M30 46Q27 39 36 36Q32 27 43 27Q44 20 54 22Q57 14 66 18Q73 11 80 18Q90 15 93 24Q104 21 104 32Q115 31 113 40Q120 43 113 47Q77 60 30 46"
            fill={paper}
            stroke="#dec6a2"
            strokeWidth="2"
          />
          <path
            d="M41 40l3-2M53 29l3 3M61 41l-4 3M78 47l4-2M90 34l3 3M96 46l4-3M68 26l4-2M74 34l3 2"
            stroke="#d8bb8f"
            strokeWidth="3.5"
          />
          <path d="M42 44Q50 51 61 50" stroke="#ead9b9" strokeWidth="2.5" fill="none" />
        </g>
      ) : (
        <g>
          <path
            d="M34 45q8-10 17 0t16 0t16 0t16 0t11-1M43 49q6-7 13 0t17 0t19 0"
            fill="none"
            stroke={honey}
            strokeWidth="3.6"
          />
          <path d="M55 22 126 7M56 25 128 19" stroke={bark} strokeWidth="3.5" />
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d="M0 49C8 41-5 35 1 25Q-1 19 4 19"
              transform={'translate(' + (61 + i * 6) + ' ' + -i + ')'}
              fill="none"
              stroke={i % 2 ? honey : gold}
              strokeWidth="4"
            />
          ))}
          <path d="M42 41l4 2m46 4 5-5m-14-3 4-2" stroke={leaf} strokeWidth="4" />
          <g transform="translate(29 17)">
            <Steam />
          </g>
        </g>
      )}
    </>
  )
}

function Flour({ name }: { name: string }) {
  if (name === 'bread')
    return (
      <>
        <Shadow rx={54} y={82} />
        <path d="M26 51Q10 27 43 20L76 12Q104 6 120 22Q135 34 124 46L121 64L84 80 26 72Z" fill={oak} />
        <path d="M24 48Q12 29 43 20L76 12Q104 6 120 22Q132 32 126 40L82 58Z" fill={wood} />
        <path d="M60 18q20-2 30 16m-8-20q20-1 28 13" stroke={honey} strokeWidth="6" fill="none" />
        <path
          d="M19 52C-2 23 82 16 90 42Q95 52 86 58L85 76Q84 83 73 82L26 77Q17 76 18 68Z"
          fill="#dd9241"
          stroke={oak}
          strokeWidth="2"
        />
        <path d="M25 50C9 27 79 28 84 44Q87 52 79 55L78 74Q78 77 73 76L28 71Q24 71 24 67Z" fill="#ffdf9c" />
        <path d="M34 45h2m10 15h2m18-14h.5M62 67h2M54 42h.5M35 62h.6" stroke="#daa460" strokeWidth="4" />
      </>
    )
  if (name === 'dumplings')
    return (
      <>
        <Shadow rx={54} y={79} />
        <ellipse cx="72" cy="63" rx="62" ry="21" fill={blue} />
        <ellipse cx="72" cy="58" rx="62" ry="22" fill={ice} />
        <ellipse cx="72" cy="58" rx="53" ry="17" fill={paper} stroke={blue} strokeWidth="1.8" />
        {['translate(74 33) rotate(7)', 'translate(44 53) rotate(-16)', 'translate(97 57) rotate(13)'].map(
          (tr) => (
            <g key={tr} transform={tr}>
              <path d="M-26 6Q-18-19 1-16Q21-15 26 8Q5 25-26 6" fill="#efcf98" stroke={oak} strokeWidth="2" />
              <path
                d="M-26 6q0-10 6-10-1-9 6-7 0-8 8-4 3-8 9-1 6-6 10 4 6-1 7 7 7 2 6 13Q6-3-26 6"
                fill={paper}
                stroke="#bd8853"
                strokeWidth="1.8"
              />
              <path
                d="m-20-4 3 6m3-13 4 8m4-12 3 10m6-11 1 10m9-6-2 8m9-1-2 5"
                stroke="#c89c67"
                strokeWidth="2"
              />
            </g>
          ),
        )}
      </>
    )
  return (
    <>
      <Shadow rx={52} y={85} />
      <path d="M16 46V72C16 94 128 94 128 72V46" fill={wood} stroke={oak} strokeWidth="2" />
      <path d="M30 50V80Q50 89 94 85V50" fill="#e7a65c" />
      <path d="M17 61C20 81 124 81 127 61M49 65V81M102 63V77" stroke={oak} strokeWidth="2" fill="none" />
      <ellipse cx="72" cy="46" rx="55" ry="17" fill={oak} stroke={gold} strokeWidth="5" />
      {['translate(72 24)', 'translate(44 39)', 'translate(98 39)'].map((tr) => (
        <g key={tr} transform={tr}>
          <path
            d="M-24 7Q-24-3-8-12L0-16 9-12Q25-3 24 7Q23 22 0 21Q-23 22-24 7"
            fill="#edd4a4"
            stroke={wood}
            strokeWidth="1.8"
          />
          <path d="M-23 6Q-23-4 0-15Q22-6 17 6Q13 17-5 16Q-21 16-23 6" fill={paper} />
          <path
            d="M-15 0Q-12-8-1-10Q-5-4-5 2M1-10Q6-5 6 1M3-11Q12-8 14-3"
            stroke="#ceb083"
            strokeWidth="2.2"
            fill="none"
          />
          <ellipse cy="-11" rx="4" ry="2" fill="#c38b58" />
        </g>
      ))}
    </>
  )
}

function Pet({ cat }: { cat: boolean }) {
  const coat = cat ? '#edaa54' : '#c88a54',
    shade = cat ? '#b56335' : '#8a4c35'
  return (
    <>
      <Shadow rx={44} y={88} />
      <path
        d={cat ? 'M82 80Q118 92 117 61Q114 43 125 45' : 'M85 79Q115 83 117 57Q127 85 85 82'}
        stroke={shade}
        fill="none"
        strokeWidth="10"
      />
      {cat && <path d="M117 59q-2-16 8-14" stroke={coat} strokeWidth="10" fill="none" />}
      <path d="M48 59Q20 90 51 89H90Q117 88 88 54Q68 35 48 59" fill={shade} />
      <path d="M51 49 45 85Q49 91 63 87L71 74 78 87Q94 91 94 85L86 49" fill={coat} />
      <path d="M57 58Q70 81 83 58L78 85H62" fill={paper} />
      <path d="M49 86h10M81 86h10" stroke={paper} strokeWidth="8" />
      <path d="M51 56Q68 65 88 56" stroke={jade} strokeWidth="7" fill="none" />
      <circle cx="70" cy="63" r="4" fill={gold} stroke={oak} strokeWidth="1.4" />
      {cat ? (
        <>
          <path
            d="M37 34 37 8Q38 4 43 7L59 18Q70 15 81 18L99 7Q103 5 103 10V36Q104 56 70 58Q34 56 37 34"
            fill={coat}
          />
          <path d="M42 27 42 13 53 21M87 21 98 13 98 27" fill="#c66b57" />
          <path d="m57 18 4 10 2-11m4 0 3 14 4-14m3 0 2 11 5-10" fill={shade} />
          <path d="M46 44 25 41M46 48 25 51M94 44 115 41M94 48 115 51" stroke={ink} strokeWidth="2" />
        </>
      ) : (
        <>
          <path d="M40 30C40 0 98 0 100 30Q109 59 70 59Q30 59 40 30" fill={coat} />
          <path
            d="M49 15C29 10 14 50 32 52Q43 56 49 15M91 15C111 10 126 50 108 52Q97 56 91 15"
            fill={shade}
          />
          <ellipse cx="85" cy="32" rx="11" ry="13" fill={shade} />
          <path d="M65 49Q64 64 71 64Q77 64 76 49" fill="#dd6b60" />
        </>
      )}
      <ellipse cx="70" cy="47" rx={cat ? 14 : 18} ry={cat ? 9 : 10} fill={paper} />
      {[55, 85].map((x) => (
        <g key={x}>
          <circle cx={x} cy="35" r="4.1" fill={ink} />
          <circle cx={x + 1.3} cy="33.7" r="1.3" fill={paper} />
        </g>
      ))}
      <path d="M61 48Q66 54 70 47Q74 54 79 48" fill="none" stroke={ink} strokeWidth="2" />
      <path d="M64 43Q64 39 70 39Q76 39 76 43L70 48Z" fill={cat ? clay : ink} />
    </>
  )
}

function Transport({ name }: { name: string }) {
  if (name === 'plane')
    return (
      <>
        <path
          d="M6 79H44Q43 69 35 69Q24 53 15 72Q6 70 6 79M87 83H139Q138 74 130 74Q117 54 104 72Q90 68 87 83"
          fill={ice}
        />
        <g transform="rotate(-17 72 51)">
          <path d="M62 44 41 9H55L94 44" fill={blue} />
          <path d="M13 51 8 23H19L36 49" fill={clay} />
          <path
            d="M12 45 106 39Q123 39 132 52Q133 62 104 63L39 61Q19 59 12 45"
            fill={paper}
            stroke={blue}
            strokeWidth="2"
          />
          <path d="M20 53H131Q128 63 101 63L40 61Q28 61 20 53" fill={blue} />
          <path d="m111 42-6 7h23l-9-7" fill={ink} />
          {[41, 51, 61, 71, 81, 91].map((x) => (
            <circle key={x} cx={x} cy="48" r="2.5" fill={blue} />
          ))}
          <path d="M66 55 40 90H54L96 55" fill="#67a2ae" />
          <path d="M40 90 45 83H62L54 90M9 47 23 42H39L25 51" fill={coral} />
        </g>
      </>
    )
  const train = name === 'train'
  return (
    <>
      <Shadow y={82} rx={61} />
      {train ? (
        <g>
          <path d="M7 80H137" stroke={ink} strokeWidth="4" />
          <path d="M16 85h13m13 0h13m13 0h13m13 0h13m13 0h9" stroke={wood} strokeWidth="4" />
          <path d="M48 28 35 19 56 10 74 19 58 28M40 10H71" stroke={blue} fill="none" strokeWidth="3" />
          <path
            d="M11 32Q11 25 18 25H86Q97 25 105 34L128 57Q143 72 121 72H11Z"
            fill={paper}
            stroke={pine}
            strokeWidth="2.5"
          />
          <path d="M11 58H129Q143 72 121 72H11Z" fill={jade} />
          <path d="M11 58H128" stroke={clay} strokeWidth="4" />
          <path d="M87 34H103L119 51H92Q87 51 87 46Z" fill={ink} />
          <rect x="62" y="33" width="18" height="37" rx="3" fill={pine} />
          <rect x="65" y="37" width="12" height="14" rx="2" fill={sky} />
          {[17, 39].map((x) => (
            <rect key={x} x={x} y="34" width="17" height="16" fill={blue} rx="3" />
          ))}
          <path d="M120 64h6" stroke={honey} strokeWidth="4" />
        </g>
      ) : (
        <g>
          <rect x="58" y="17" width="25" height="12" fill={ink} rx="4" />
          <path d="M64 22h13" stroke={gold} strokeWidth="4" />
          <path
            d="M11 51 26 45 39 29Q42 25 50 25H87Q93 25 99 32L111 47Q133 48 133 61V72Q133 76 126 76H15Q9 76 9 70V57Z"
            fill={gold}
          />
          <path d="M10 62H133V72Q133 76 126 76H15Q9 76 9 70" fill="#d88a35" />
          <path d="M33 46 45 31H65V46M71 46V31H89L103 46" fill={ink} />
          <path d="M35 45 46 33H58L46 45M73 45V33H86L82 45" fill={blue} />
          <rect x="42" y="52" width="59" height="8" fill={paper} />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={42 + 5 * i} y={52 + (i % 2) * 4} width="5" height="4" fill={ink} />
          ))}
          <path d="M123 57h7" stroke={paper} strokeWidth="6" />
          <path d="M10 55h6" stroke={clay} strokeWidth="7" />
        </g>
      )}
      {(train ? [25, 44, 90, 109] : [33, 109]).map((x) => (
        <g key={x}>
          <circle cx={x} cy="72" r={train ? 7 : 12} fill={ink} />
          <circle cx={x} cy="72" r={train ? 3 : 5} fill={ice} />
        </g>
      ))}
    </>
  )
}

function Screen() {
  return (
    <>
      <rect x="0" y="0" width="70" height="48" rx="3" fill={sky} />
      <circle cx="49" cy="14" r="8" fill={honey} />
      <path d="M0 34 22 11 54 43 70 32V48H0" fill={blue} />
      <path d="m13 20 9-9 10 10-9-3-5 3" fill={paper} />
      <path d="M0 40Q24 29 47 39Q54 29 70 28V48H0" fill={jade} />
    </>
  )
}

function Tech({ name }: { name: string }) {
  if (name === 'phone')
    return (
      <>
        <Shadow rx={25} y={91} />
        <g transform="rotate(9 72 50)">
          <rect x="47" y="8" width="50" height="84" rx="8" fill={ink} />
          <rect x="51" y="12" width="42" height="76" rx="5" fill={sky} />
          <path d="M51 44 93 25V77L51 82" fill={blue} />
          <rect x="61" y="10" width="22" height="6" rx="3" fill={ink} />
          {Array.from({ length: 9 }, (_, i) => (
            <rect
              key={i}
              x={55 + (i % 3) * 12}
              y={23 + Math.floor(i / 3) * 13}
              width="9"
              height="9"
              rx="2.5"
              fill={[paper, coral, jade, honey, clay, ice, leaf, paper, gold][i]}
            />
          ))}
          <circle cx="72" cy="71" r="9" fill={jade} />
          <path d="M67 68Q70 75 76 75L75 72M67 68l3 1" fill="none" stroke={paper} strokeWidth="2.5" />
          <path d="M64 84h16" stroke={paper} strokeWidth="2" />
        </g>
      </>
    )
  if (name === 'computer')
    return (
      <>
        <Shadow rx={59} y={85} />
        <rect x="25" y="12" width="94" height="60" rx="6" fill={ink} />
        <g transform="translate(30 18) scale(1.2 1)">
          <Screen />
        </g>
        <path d="M25 70H119L133 82Q133 87 125 87H19Q11 87 11 82" fill={blue} />
        <path d="M25 70H119L133 82H11" fill="#94afb7" />
        <path d="M30 73H114L118 77H26" fill={ink} />
        <path d="M63 80H81" stroke={ice} strokeWidth="2" />
        <circle cx="72" cy="15" r="1.2" fill={sky} />
      </>
    )
  return (
    <>
      <Shadow rx={51} y={88} />
      <path d="M39 89 45 78M106 89 100 78M46 7 71 29 89 9" fill="none" stroke={ink} strokeWidth="5" />
      <rect x="18" y="23" width="108" height="61" rx="10" fill={bark} />
      <rect x="18" y="23" width="108" height="57" rx="10" fill={wood} />
      <rect x="24" y="28" width="76" height="48" rx="7" fill={ink} />
      <g transform="translate(27 31) scale(1 .875)">
        <Screen />
      </g>
      {[38, 55].map((y) => (
        <circle key={y} cx="112" cy={y} r="6" fill={paper} stroke={bark} strokeWidth="2.8" />
      ))}
      <path d="M106 67h12M106 72h12" stroke={bark} strokeWidth="2.5" />
    </>
  )
}

function Objects({ name }: { name: string }) {
  if (name === 'shirt')
    return (
      <>
        <Shadow y={90} rx={32} />
        <path
          d="M56 12 32 20 15 45 38 57 44 46 42 86Q72 92 102 86L100 46 106 57 129 45 112 20 88 12Z"
          fill={blue}
        />
        <path
          d="M56 12 32 20 15 45 36 55 44 39 49 50V83L94 84V49L100 37 110 50 126 40 112 20 88 12Z"
          fill="#74aabd"
        />
        <path d="M56 12Q72 6 88 12L72 28Z" fill={ink} />
        <path d="M56 12 72 28 58 34 51 17M88 12 72 28 86 34 93 17" fill={ice} />
        <path d="M72 29V86M81 39H94V51L87 55 81 51Z" stroke={blue} fill="none" strokeWidth="2" />
        <path d="M72 38h.2M72 49h.2M72 60h.2M72 71h.2" stroke={paper} strokeWidth="4" />
      </>
    )
  if (name === 'chair')
    return (
      <>
        <Shadow rx={37} y={88} />
        <path d="M43 82 36 13M80 77 72 8" stroke={bark} strokeWidth="6" />
        <path d="M34 13 74 7 76 28 36 34" fill={wood} stroke={oak} strokeWidth="2" />
        <path d="m42 20 26-4M43 26l26-4" stroke={oak} strokeWidth="3" />
        <path d="M37 48 77 42 104 52V60L56 67 37 57Z" fill={oak} />
        <path d="M37 48 77 42 104 52 56 59Z" fill={wood} />
        <path d="M57 62 60 89M98 57 101 82" stroke={oak} strokeWidth="6" />
      </>
    )
  return (
    <>
      <Shadow rx={53} y={84} />
      <path d="M45 40V73M118 42V74" stroke={bark} strokeWidth="8" />
      <path d="M23 46V84M99 46V84" stroke={oak} strokeWidth="9" />
      <path d="M11 40H106V54H11Z" fill={bark} />
      <path d="M11 40 42 23H133V33L106 49H11Z" fill={oak} />
      <path d="M11 40 42 23H133L106 40Z" fill="#e4a669" />
      <path d="M42 30h32M66 35h40" stroke={wood} strokeWidth="2" />
    </>
  )
}

function Clock({ name }: { name: string }) {
  const hour = name === 'clock7' ? 7 : name === 'clock3' ? 3 : 8.5
  return (
    <>
      <Shadow y={92} rx={35} />
      <g transform="translate(72 49)">
        <circle cy="2" r="43" fill={pine} />
        <circle r="43" fill={jade} />
        <circle r="37.5" fill={paper} stroke={pine} strokeWidth="1.7" />
        {Array.from(
          { length: 12 },
          (_, i) =>
            i % 3 !== 0 && (
              <path
                key={i}
                transform={'rotate(' + i * 30 + ')'}
                d="M0-34v4"
                stroke={blue}
                strokeWidth="2.5"
              />
            ),
        )}
        <g textAnchor="middle" fontFamily="DM,Arial,sans-serif" fontSize="12" fontWeight="bold" fill={ink}>
          <text y="-25">12</text>
          <text x="29" y="4">
            3
          </text>
          <text y="34">6</text>
          <text x="-29" y="4">
            9
          </text>
        </g>
        <path d="M0 1V-16.5" stroke={ink} strokeWidth="5.5" transform={'rotate(' + hour * 30 + ')'} />
        <path
          d="M0 1V-21.5"
          stroke={clay}
          strokeWidth="3.4"
          transform={hour === 8.5 ? 'rotate(180)' : undefined}
        />
        <circle r="4.2" fill={ink} />
        <circle r="1.9" fill={gold} />
      </g>
    </>
  )
}

function Weather({ name }: { name: string }) {
  if (name === 'sun')
    return (
      <>
        <rect width="144" height="100" fill="#faeed0" />
        <g transform="translate(72 50)">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} transform={'rotate(' + i * 30 + ')'} d="M0 33v9" stroke="#db873e" strokeWidth="5" />
          ))}
          <circle r="26" fill="#ea9342" />
          <circle cx="-2" cy="-3" r="23" fill="#f6b546" />
          <path d="M-17-6Q-14-15-6-17" stroke={honey} strokeWidth="5" fill="none" />
        </g>
      </>
    )
  const snow = name === 'snow'
  return (
    <>
      <rect width="144" height="100" fill={snow ? '#accad8' : '#ddecf0'} />
      <path d="M24 89h38m14-5h44m-28 7h13" stroke={snow ? paper : sky} strokeWidth="3" />
      <path d="M42 50C21 50 22 25 40 24C44 4 76 3 83 21Q100 15 104 29C124 30 124 51 106 51Z" fill={blue} />
      <path
        d="M42 44C22 44 24 25 40 24C44 4 76 3 83 21Q100 15 104 29C124 30 121 45 103 45Z"
        fill={snow ? paper : '#789eb0'}
      />
      {[36, 60, 84, 108].map((x, i) => (
        <g key={i} transform={'translate(' + x + ' ' + (62 + (i % 2) * 9) + ')'}>
          {snow ? (
            <path d="M0-8V8M-7-4 7 4M-7 4 7-4" stroke={paper} strokeWidth="3.5" />
          ) : (
            <path d="M4-8Q6 2 2 5Q-3 9-5 4Q-7 0 4-8" fill={blue} />
          )}
        </g>
      ))}
      {!snow && <path d="m25 71-4 7m52-23-4 7m28 9-4 7m28-22-4 8" stroke={blue} strokeWidth="3" />}
    </>
  )
}

function Scene() {
  return (
    <>
      <path d="M0 68Q23 48 47 64Q87 40 144 68V100H0Z" fill="#e5ebd8" />
      <path d="M0 80Q51 75 144 81V100H0" fill="#c8daba" />
      {[13, 131].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="62" rx="10" ry="16" fill={leaf} />
          <path d={'M' + x + ' 82v-22m0 11 5-6'} stroke={pine} strokeWidth="2.8" fill="none" />
        </g>
      ))}
      <ellipse cx="72" cy="85" rx="62" ry="5.5" fill={pine} opacity=".18" />
    </>
  )
}

function Pane({ x, y }: { x: number; y: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <rect width="13" height="14" fill={blue} rx="1" />
      <path d="M0 0H13L0 14Z" fill={sky} />
      <path d="M6.5 0V14M0 7H13" stroke={paper} strokeWidth="1.5" />
    </g>
  )
}

function Building({ name }: { name: string }) {
  const school = name === 'school',
    hospital = name === 'hospital'
  return (
    <>
      <Scene />
      {name === 'home' ? (
        <>
          <path d="M94 19h13v30H94" fill={oak} />
          <path d="M32 44 72 16 112 44V85H32Z" fill="#f1ce96" />
          <path d="M32 44 72 16 112 44V56L72 28 32 56" fill={wood} />
          <path d="M21 47 72 11 123 47 116 53 72 23 28 53Z" fill={clay} />
          <circle cx="72" cy="39" r="7" fill={blue} stroke={paper} strokeWidth="2" />
          <Pane x={40} y={56} />
          <Pane x={91} y={56} />
        </>
      ) : (
        <>
          <path d="M18 39H126V85H18Z" fill={hospital ? ice : '#efd3a6'} />
          <path d="M17 39H127" stroke={hospital ? blue : clay} strokeWidth="6" />
          {[25, 42, 89, 106].map((x) => (
            <g key={x}>
              <Pane x={x} y={47} />
              <Pane x={x} y={66} />
            </g>
          ))}
          <rect
            x="53"
            y={school ? 34 : 15}
            width="38"
            height={school ? 51 : 70}
            fill={hospital ? paper : '#e5b980'}
          />
          {hospital ? (
            <>
              <path d="M51 15H93" stroke={blue} strokeWidth="5" />
              <rect x="56" y="21" width="32" height="32" rx="5" fill={pine} />
              <path d="M72 27V47M62 37H82" stroke={paper} strokeWidth="8" strokeLinecap="butt" />
            </>
          ) : (
            <>
              <path d="M72 24V6" stroke={bark} strokeWidth="2" />
              <path d="M73 5Q83 9 92 6V16Q82 19 73 15" fill={clay} />
              <path d="M48 34 72 18 96 34Z" fill={clay} />
              <circle cx="72" cy="44" r="11.5" fill={paper} stroke={oak} strokeWidth="2" />
              <path d="M72 36V44L78 47" stroke={ink} strokeWidth="2.5" fill="none" />
            </>
          )}
        </>
      )}
      <path d="M62 85V58H82V85" fill={hospital ? blue : pine} />
      <path d="M58 85H86" stroke={paper} strokeWidth="4" />
      <path d={name === 'home' ? 'M77 72h.3' : 'M72 61V82'} stroke={honey} strokeWidth="2.7" />
    </>
  )
}

function Storefront({ name }: { name: string }) {
  const cinema = name === 'cinema',
    books = name === 'bookshop'
  const accent = cinema ? clay : books ? pine : clay
  return (
    <>
      <Scene />
      <rect x="21" y="26" width="102" height="59" fill={cinema ? bark : '#eac18e'} />
      <rect x="27" y="44" width="90" height="35" fill={cinema ? clay : ice} />
      <rect x="61" y="43" width="22" height="42" fill={cinema ? ink : accent} />
      <path d="M72 51V78" stroke={honey} strokeWidth="2.5" />
      {cinema ? (
        <>
          <rect x="16" y="25" width="112" height="21" fill={clay} rx="3" stroke={gold} strokeWidth="3" />
          {[23, 32, 41, 50, 94, 103, 112, 121].map((x) => (
            <circle key={x} cx={x} cy="35" r="2.9" fill={honey} />
          ))}
          <path d="M44 46V80M100 46V80" stroke="#aa3727" strokeWidth="17" />
          <path d="M27 45H59L30 72M85 45H117L114 72" fill={coral} />
          <rect x="51" y="8" width="42" height="35" rx="5" fill={paper} stroke={gold} strokeWidth="2" />
          <path d="M57 24H76V38H57M76 30 88 23V38Z" fill={ink} />
          <circle cx="62" cy="18" r="6" fill={ink} />
          <circle cx="76" cy="18" r="6" fill={ink} />
        </>
      ) : (
        <>
          <rect x="21" y="14" width="102" height="17" fill={accent} rx="3" />
          {Array.from({ length: 9 }, (_, i) => (
            <path
              key={i}
              d="M0 29H12V43Q6 51 0 43Z"
              transform={'translate(' + (18 + 12 * i) + ' 0)'}
              fill={i % 2 ? paper : books ? jade : coral}
            />
          ))}
          {[27, 87].map((x) => (
            <g key={x} transform={'translate(' + x + ' 0)'}>
              {books ? (
                <>
                  {Array.from({ length: 5 }, (_, i) => (
                    <rect
                      key={i}
                      x={i * 6 + 1}
                      y={52 + (i % 3) * 3}
                      width="5"
                      height={22 - (i % 3) * 3}
                      fill={[gold, clay, blue, jade, oak][i]}
                    />
                  ))}
                </>
              ) : (
                <>
                  {[6, 15, 24].map((cx) => (
                    <circle key={cx} cx={cx} cy="69" r="6" fill={x === 27 ? coral : gold} />
                  ))}
                  <circle cx="10" cy="60" r="6" fill={leaf} />
                  <circle cx="20" cy="60" r="6" fill={jade} />
                </>
              )}
              <path d="M1 75H29" stroke={oak} strokeWidth="5" />
            </g>
          ))}
          {books ? (
            <g stroke={pine} strokeWidth="2">
              <path d="M48 7Q60 3 72 10Q84 3 96 7V28Q84 25 72 32Q60 25 48 28Z" fill={paper} />
              <path d="M72 10V32M54 14l11 2m-11 4 11 2m14-6 11-2m-11 8 11-2" fill="none" />
            </g>
          ) : (
            <g>
              <rect x="54" y="5" width="36" height="26" rx="4" fill={paper} stroke={clay} strokeWidth="2" />
              <path
                d="M60 12H64L67 21H80L83 14H65M69 25h.1M79 25h.1"
                stroke={clay}
                strokeWidth="3"
                fill="none"
              />
            </g>
          )}
        </>
      )}
    </>
  )
}

function Picture({ name }: { name: string }) {
  if (name === 'bookshop' || name === 'shop' || name === 'cinema') return <Storefront name={name} />
  if (name.startsWith('clock')) return <Clock name={name} />
  if (['tea', 'water', 'milk'].includes(name)) return <Drinks name={name} />
  if (['rice', 'noodles'].includes(name)) return <Bowl rice={name === 'rice'} />
  if (['dumplings', 'bread', 'buns'].includes(name)) return <Flour name={name} />
  if (['cat', 'dog'].includes(name)) return <Pet cat={name === 'cat'} />
  if (['plane', 'train', 'taxi'].includes(name)) return <Transport name={name} />
  if (['phone', 'computer', 'tv'].includes(name)) return <Tech name={name} />
  if (['chair', 'table', 'shirt'].includes(name)) return <Objects name={name} />
  if (['rain', 'snow', 'sun'].includes(name)) return <Weather name={name} />
  if (['home', 'school', 'hospital'].includes(name)) return <Building name={name} />
  if (/^(apple|book|egg|cup)/.test(name)) return <Group name={name} />
  return null
}

export function ExamArt({ name }: { name: string }) {
  const label = pictureNames[name]
  return (
    <svg
      viewBox="0 0 144 100"
      width="100%"
      style={{ display: 'block', height: 'auto' }}
      role="img"
      aria-label={label}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <rect width="144" height="100" fill="#fbf5e9" />
      <Picture name={name} />
    </svg>
  )
}
