import React from 'react'
import type { Story } from './books'

// Paper, distant ink, key ink, vermilion and light. Linked chapters use a numbered seal in addition to the title glyph.
const papers = {
  jade: ['#e2efd9', '#8cbaa0', '#134d46', '#d24936', '#fff6d3'],
  apricot: ['#ffe5b9', '#dfa264', '#69362e', '#d3462b', '#fff7d8'],
  indigo: ['#173853', '#3c6975', '#f6d6a2', '#ee7553', '#fff3c9'],
  willow: ['#eee7c9', '#a7b685', '#284c43', '#bf432f', '#fff7e6'],
  pearl: ['#cee3ea', '#76a2af', '#1f4057', '#cc4934', '#fff3cb'],
  rose: ['#f6d9c9', '#d7917a', '#5e3540', '#ba3827', '#fff0c7'],
  lacquer: ['#923a2d', '#be5541', '#ffe1ab', '#ffb748', '#fff1cf'],
}
type Palette = keyof typeof papers
type Motif =
  | 'bird'
  | 'train'
  | 'steam'
  | 'watch'
  | 'cat'
  | 'dog'
  | 'lantern'
  | 'song'
  | 'window'
  | 'apple'
  | 'blossom'
  | 'book'
  | 'cinema'
  | 'city'
  | 'post'
  | 'campus'
  | 'rain'
  | 'boat'
  | 'wall'
  | 'gate'
  | 'bridge'
  | 'tea'
  | 'brush'
  | 'mask'
  | 'stage'
  | 'clock'
const designs: Record<string, [string, Palette, Motif, string?]> = {
  'one-puppies': ['狗', 'jade', 'dog'],
  'one-count': ['家', 'apricot', 'lantern'],
  'one-nap': ['影', 'indigo', 'cinema'],
  'one-fare': ['车', 'pearl', 'city'],
  'one-cups': ['果', 'willow', 'apple'],
  'one-homeward': ['礼', 'rose', 'post'],
  'one-guest': ['学', 'willow', 'campus'],
  'one-guests': ['饭', 'apricot', 'steam'],
  'one-thousand': ['千', 'jade', 'brush'],
  'one-goodbye': ['医', 'pearl', 'window'],
  'two-bird-book': ['书', 'apricot', 'bird', '一'],
  'two-bird-door': ['门', 'jade', 'bird', '二'],
  'two-bird-shirt': ['衣', 'pearl', 'bird', '三'],
  'two-bird-flight': ['飞', 'indigo', 'bird', '四'],
  'two-trip-tickets': ['票', 'indigo', 'train', '一'],
  'two-trip-table': ['早', 'apricot', 'steam', '二'],
  'two-trip-watch': ['表', 'jade', 'watch', '三'],
  'two-race': ['跑', 'willow', 'clock'],
  'two-dog-game': ['球', 'pearl', 'dog'],
  'two-mall-music': ['舞', 'lacquer', 'song'],
  'two-stairs': ['楼', 'pearl', 'city'],
  'two-nurse': ['床', 'indigo', 'window'],
  'two-flowers': ['花', 'rose', 'blossom'],
  'two-dance': ['左', 'jade', 'song'],
  'two-cats': ['猫', 'apricot', 'cat'],
  'life-first-day': ['路', 'apricot', 'city'],
  'life-new-word': ['词', 'jade', 'book'],
  'life-busy': ['忙', 'rose', 'clock'],
  'life-abroad': ['信', 'pearl', 'post'],
  'life-recipe': ['饭', 'apricot', 'post'],
  'life-cinema': ['影', 'lacquer', 'cinema'],
  'life-bus': ['车', 'jade', 'city'],
  'life-surprise': ['静', 'rose', 'window'],
  'life-pens': ['笔', 'pearl', 'brush'],
  'life-rain-run': ['雨', 'indigo', 'rain'],
  'life-class-list': ['名', 'pearl', 'rain'],
  'life-exam': ['字', 'apricot', 'brush'],
  'life-song': ['唱', 'rose', 'song'],
  'life-race': ['早', 'jade', 'campus'],
  'life-shelf': ['书', 'indigo', 'book'],
  'heritage-wall': ['城', 'willow', 'wall'],
  'heritage-palace': ['宫', 'lacquer', 'gate'],
  'heritage-canal': ['河', 'pearl', 'boat'],
  'heritage-garden': ['园', 'jade', 'bridge'],
  'heritage-bank': ['商', 'apricot', 'gate'],
  'heritage-tea': ['茶', 'willow', 'tea'],
  'heritage-paper': ['纸', 'rose', 'bird'],
  'heritage-brush': ['墨', 'indigo', 'brush'],
  'heritage-opera': ['戏', 'lacquer', 'mask'],
  'heritage-shadow': ['影', 'indigo', 'stage'],
}

export function ReadingCover({ page }: { page: Story }) {
  const [glyph, palette, motif, chapter] = designs[page.id] ?? ['文', 'jade', 'book']
  const [paper, far, ink, red, light] = papers[palette]
  const dark = palette === 'indigo' || palette === 'lacquer'
  return (
    <svg className="print" viewBox="0 0 100 132" aria-hidden="true">
      <rect width="100" height="132" fill={paper} />
      <circle cx="76" cy="27" r="12" fill={dark ? light : red} />
      <g fill="none" stroke={ink} opacity=".5" strokeWidth=".85">
        <path d="M42 29H60q7 0 7-4t-5-4H54m-7 12h12m11 4h23m-12 4h7M14 51h13m6 0h5" />
      </g>
      <path
        fill={far}
        opacity=".47"
        d="M-2 65Q10 54 24 69T45 69Q54 62 59 63Q68 63 77 51T103 53V134H-2Z"
      />
      <path fill={far} d="M-2 79Q11 63 25 75T46 81T78 70T105 61V134H-2Z" />
      <path fill={ink} d="M-2 116Q25 110 45 114T102 107V134H-2Z" />
      <path
        d="M19 120H43M46 120H59M32 124H77"
        fill="none"
        stroke={paper}
        strokeWidth=".8"
        opacity=".6"
      />
      <g strokeLinejoin="round" strokeLinecap="round" fill={ink}>
        {motif === 'bird' && (
          <>
            <path
              d="M0 106Q62 95 95 81M19 103Q32 91 29 76M72 91L94 71"
              stroke={ink}
              strokeWidth="2.4"
              fill="none"
            />
            <path d="M32 93Q8 88 13 70Q27 75 32 93M24 101Q11 109 8 100Q13 95 24 101M81 79Q79 62 91 61Q92 70 81 79M65 92Q79 86 88 99Q74 103 65 92" />
            <g transform={chapter === '四' ? 'translate(-2 -12) rotate(-10 53 80)' : undefined}>
              <path d="M52 84L50 96M59 84L59 95" stroke={ink} strokeWidth="1.7" />
              <path
                d="M35 79L16 58L38 67Q54 77 59 61C68 47 83 54 79 67Q75 86 61 90Q43 95 35 79"
                fill={palette === 'indigo' ? '#ff6851' : red}
              />
              <path d="M78 59L90 63L79 66M39 80L18 79L34 74M41 77Q54 82 66 68Q59 86 41 77" />
              <circle cx="72" cy="60" r="2.6" fill={light} />
              <circle cx="72" cy="60" r="1.3" fill="#421c18" />
              <path
                d="M69 70Q71 77 64 81M51 84L48 84"
                stroke={light}
                strokeWidth="1.4"
                fill="none"
              />
            </g>
          </>
        )}
        {(motif === 'dog' || motif === 'cat') && (
          <>
            {motif === 'dog' && (
              <>
                <path
                  d="M35 104Q19 103 20 91Q21 82 25 89Q31 100 40 89"
                  stroke={ink}
                  strokeWidth="4"
                  fill="none"
                />
                <path d="M54 84Q28 73 26 105L24 112H57L61 103L68 108H80V105L61 95Z" />
                <path d="M43 92L55 76L70 83L60 98Z" fill={red} />
                <path d="M46 79Q46 59 60 59T75 68L86 70Q89 85 68 87L60 90Z" fill={light} />
                <path d="M84 76Q74 70 85 68T84 76M56 60Q41 52 36 75Q35 86 48 82L59 61Z" />
                <circle cx="70" cy="67" r="2" fill={ink} />
                <circle cx="60" cy="96" r="2.5" fill={light} />
                {page.id === 'two-dog-game' ? (
                  <>
                    <circle cx="81" cy="102" r="11" fill={light} />
                    <path d="M80 95L85 99L84 104H78L76 99ZM71 105L76 107L76 112L72 109M88 98L87 94L91 100L88 105ZM74 94L77 96L72 99Z" />
                  </>
                ) : (
                  <path d="M21 64Q8 56 14 51T21 54Q27 46 30 52Q32 57 21 64" fill={red} />
                )}
              </>
            )}
            {motif === 'cat' && (
              <>
                <path d="M50 111C22 123 8 98 20 84C28 75 31 87 25 89C16 97 24 108 33 104Q26 93 40 83C32 79 30 68 35 51L48 61H63L73 51Q81 77 65 83Q74 96 65 113Z" />
                <path
                  d="M42 72q4-6 8 0M58 72q4-6 8 0M51 76l3 2 3-2M31 73L44 76 32 79M75 72L65 76 77 79"
                  stroke={light}
                  fill="none"
                  strokeWidth="1.3"
                />
                <path d="M43 86L63 86L63 91H43Z" fill={red} />
                <path
                  d="M55 114Q52 101 60 99L62 87L71 93H79L87 87L89 100Q94 113 87 114"
                  fill={light}
                />
                <path d="M66 100h2M79 100h2" stroke={ink} strokeWidth="2.5" />
              </>
            )}
          </>
        )}
        {motif === 'train' && (
          <>
            <path d="M4 96L100 99V115L4 108Z" fill={paper} />
            <path d="M4 99L100 105M4 103L100 112" stroke={ink} strokeWidth="2" />
            <path d="M-1 88L66 69Q79 66 87 78L92 94Q92 98 86 98L-1 96Z" fill={red} />
            <path d="M2 88L65 71L68 83L2 93Z" fill={ink} />
            <path d="M70 72Q79 70 86 82H72Z" fill={paper} />
            <path
              d="M15 84L16 94M27 80L28 94M42 76L44 90M56 71L58 88M66 69L70 93"
              stroke={red}
              strokeWidth="2.6"
            />
            <circle cx="82" cy="90" r="4" fill={light} />
            <path d="M14 75H40M25 70H56M37 65H46" stroke={light} />
          </>
        )}
        {(motif === 'clock' || motif === 'watch') && (
          <g transform="rotate(12 55 82)">
            {motif === 'watch' ? (
              <path d="M45 41H65L69 68V96L65 118H45L41 96V68Z" fill={red} />
            ) : (
              <>
                <path d="M36 97L30 115M72 97L80 115M55 54V45" stroke={ink} strokeWidth="4" />
                <path d="M23 68Q16 45 41 50ZM91 68Q98 45 73 50Z" fill={red} />
              </>
            )}
            <circle cx="55" cy="81" r="26" />
            <circle cx="55" cy="81" r="21.5" fill={light} />
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                transform={'rotate(' + i * 30 + ' 55 81)'}
                d="M55 62V65"
                stroke="#724131"
                strokeWidth="1.5"
              />
            ))}
            <path
              d={motif === 'watch' ? 'M45 87L55 81V95' : 'M43 75L55 81L67 71'}
              stroke="#53302d"
              fill="none"
              strokeWidth="2.5"
            />
            <circle cx="55" cy="81" r="3" fill={red} />
          </g>
        )}
        {(motif === 'apple' || motif === 'blossom') && (
          <>
            <path
              d="M103 49Q88 49 53 70Q40 79 14 76M60 67L40 53M76 58L67 94"
              stroke={ink}
              strokeWidth="3"
              fill="none"
            />
            <path d="M51 64Q35 66 27 51Q41 49 51 64M22 76Q31 59 43 71Q35 82 22 76M82 56Q80 75 94 78Q95 61 82 56M67 86Q50 68 43 80Q55 88 67 86M50 87Q61 96 79 90Q65 108 50 87" />
            {motif === 'apple' ? (
              <>
                <path d="M41 86L43 73M65 94L70 81" stroke={ink} strokeWidth="2" />
                <path
                  d="M42 83C7 64 28 117 41 110C55 116 70 68 42 83M65 92C42 78 52 115 65 112C78 116 88 78 65 92"
                  fill={red}
                />
                <path
                  d="M31 94Q30 87 35 87M58 99Q57 94 61 95"
                  stroke={light}
                  strokeWidth="2"
                  fill="none"
                />
              </>
            ) : (
              <>
                {[
                  [27, 73, 9],
                  [65, 64, 10],
                  [48, 91, 13],
                  [84, 81, 7],
                  [23, 105, 5],
                ].map(([x, y, r], index) => (
                  <g key={x} transform={'translate(' + x + ' ' + y + ') scale(' + r / 10 + ')'}>
                    {[0, 72, 144, 216, 288].map((a) => (
                      <ellipse
                        key={a}
                        cy="-7"
                        rx="5.3"
                        ry="6.7"
                        transform={'rotate(' + a + ')'}
                        fill={index % 2 ? light : red}
                      />
                    ))}
                    <circle r="3" fill={index % 2 ? red : light} />
                  </g>
                ))}
              </>
            )}
          </>
        )}

        {(motif === 'wall' || motif === 'gate' || motif === 'campus') && (
          <>
            {motif === 'wall' ? (
              <>
                <path
                  d="M0 89Q6 78 30 83T81 68Q94 62 100 65V73Q90 68 79 75T61 86Q56 91 72 98Q100 105 76 117L48 115Q75 107 57 101Q31 94 55 82Q34 92 20 87Q11 85 0 94Z"
                  fill={paper}
                  stroke={ink}
                  strokeWidth="2"
                />
                <path
                  d="M1 86Q13 78 29 81T81 66M62 87Q65 92 80 97Q99 104 84 114"
                  stroke={ink}
                  fill="none"
                  strokeWidth="4"
                  strokeDasharray="5 4"
                />
                {[
                  [23, 72, 0.93],
                  [77, 56, 0.71],
                  [52, 81, 1.4],
                ].map(([x, y, s]) => (
                  <g key={x} transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
                    <path d="M-11 12L-9 0L-11 -3V-8H-7V-5H-3V-8H2V-5H7V-8H11V-3L9 0L11 12Z" />
                    <path fill={paper} d="M-3 12V5A3 3 0 0 1 3 5V12Z" />
                    <path stroke={paper} d="M-9 -2H9" />
                  </g>
                ))}
              </>
            ) : (
              <>
                <path fill={dark ? red : ink} d="M4 90H99V112H4ZM27 62H81V105H27Z" />
                {motif === 'gate' && (
                  <>
                    <path d="M54 42Q59 58 88 54L80 62H28L19 54Q49 58 54 42Z" />
                    <path d="M54 37V46" fill="none" stroke={ink} strokeWidth="2" />
                    <path d="M32 66H76" stroke={paper} strokeWidth="3" strokeDasharray="4 4" />
                  </>
                )}
                <path d="M54 56Q68 76 99 68L86 81H22L9 68Q37 76 54 56Z" />
                <path d="M18 76H90M25 80H83" fill="none" stroke={paper} strokeWidth="1.6" />
                <path
                  d="M34 85V97M41 85V97M67 85V97M74 85V97M9 95V100M15 95V100M21 95V100M87 95V100M93 95V100"
                  fill="none"
                  stroke={paper}
                  strokeWidth="3.5"
                />
                <path d="M48 109V91A6 6 0 0 1 60 91V109Z" fill={paper} />
                <path d="M44 106H64L74 116H34Z" fill={light} />
                <path d="M41 109H66M38 112H69" fill="none" stroke={far} strokeWidth="1.6" />
              </>
            )}
          </>
        )}
        {(motif === 'boat' || motif === 'bridge') && (
          <>
            <path
              d="M1 85Q33 79 51 87T102 84V104L71 107L86 110L15 114L40 107L12 104Z"
              fill={light}
            />
            <path
              d="M26 90H62M71 97H98M19 101H41M49 105H69"
              fill="none"
              stroke={far}
              strokeWidth="1.4"
            />
            {motif === 'boat' ? (
              <>
                <path d="M11 86Q31 94 89 85L77 98H25Z" />
                <path d="M16 88Q44 96 87 87L82 92H21Z" fill={red} />
                <path d="M41 90V43M60 92V60" stroke={ink} strokeWidth="2.4" />
                <path
                  d="M39 48Q36 64 22 84L39 82ZM43 50Q59 65 55 81L43 83ZM62 61Q76 71 74 83L62 84Z"
                  fill={paper}
                  stroke={ink}
                  strokeWidth="1.4"
                />
                <path d="M40 44L19 41L25 47L19 51L40 49Z" fill={red} />
                <path d="M32 68L52 66M27 76L55 74M62 75L72 74" stroke={far} fill="none" />
              </>
            ) : (
              <>
                <path d="M0 83Q49 43 100 82V91H75C67 57 35 57 27 91H0Z" />
                <path d="M1 77Q50 39 100 77" stroke={ink} fill="none" strokeWidth="2" />
                <path
                  d="M5 73V84M17 65V76M30 60V70M43 54V65M56 54V65M69 58V70M82 63V75M95 70V84"
                  stroke={ink}
                  strokeWidth="2"
                />
                <path d="M29 92Q50 123 74 92Q50 114 29 92" opacity=".5" />
                <circle cx="42" cy="52" r="3.5" fill={red} />
                <path d="M37 61L41 54H44L46 59Z" fill={red} />
              </>
            )}
          </>
        )}
        {(motif === 'steam' || motif === 'tea') && (
          <>
            <path d="M7 106L93 108L87 113H13Z" />
            {motif === 'tea' ? (
              <>
                <path
                  d="M39 76Q70 59 75 81L86 63L92 66Q82 91 73 93C61 110 35 106 33 88C11 84 10 59 34 68Z"
                  stroke={ink}
                  strokeWidth="3"
                />
                <ellipse cx="28" cy="76" rx="6" ry="8" fill={far} />
                <path d="M37 70Q54 52 72 70Z" />
                <circle fill={red} cx="54" cy="61" r="4" />
                <path d="M45 77Q52 91 65 78Q60 95 45 77" fill={light} />
                <path fill={red} d="M12 92H35Q33 107 23 107T12 92M72 95H91Q90 108 81 108T72 95" />
              </>
            ) : (
              <>
                <ellipse cx="54" cy="83" rx="34" ry="9" />
                <path
                  d="M20 83C28 119 78 119 88 83Q57 95 20 83Z"
                  fill={light}
                  stroke={ink}
                  strokeWidth="2"
                />
                <path d="M28 96Q53 106 81 96L77 101Q54 110 32 101Z" fill={red} />
                {[
                  [39, 79],
                  [55, 73],
                  [69, 79],
                ].map(([x, y]) => (
                  <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
                    <path
                      fill={light}
                      stroke={ink}
                      strokeWidth="1.4"
                      d="M-12 3Q-13-6 0-11Q12-6 12 3Q0 8-12 3Z"
                    />
                    <path d="M-5 -3L0 -10L5 -3" stroke={far} fill="none" />
                  </g>
                ))}
              </>
            )}
            <path
              d="M49 54Q56 49 52 43T53 35M61 57Q67 53 64 48T65 41"
              fill="none"
              stroke={ink}
              strokeWidth="1.6"
              opacity=".8"
            />
          </>
        )}
        {(motif === 'brush' || motif === 'book' || motif === 'post') && (
          <>
            <g transform="rotate(-9 52 87)">
              <path d="M18 70H89V111H18Z" opacity=".55" />
              <path d="M15 64H86V106H15Z" fill={light} stroke={ink} strokeWidth="2" />
              {motif === 'post' ? (
                <>
                  <path
                    d="M16 65L51 90L85 65M15 105L42 84M86 105L59 84"
                    fill="none"
                    stroke={red}
                    strokeWidth="2"
                  />
                  <circle cx="51" cy="89" r="7" fill={red} />
                  <circle cx="51" cy="89" r="4.5" stroke={light} fill="none" />
                  <path
                    d="M20 68H82M20 102H82"
                    stroke={far}
                    strokeWidth="2.6"
                    strokeDasharray="6 5"
                  />
                </>
              ) : (
                <>
                  <path
                    d="M18 62Q33 56 51 65Q67 56 83 62V101Q66 94 51 105Q36 94 18 101Z"
                    fill={light}
                    stroke={dark ? far : ink}
                    strokeWidth="1.5"
                  />
                  <path d="M51 65V104" stroke={far} strokeWidth="2.5" />
                  <path
                    d="M25 69Q35 67 44 71M25 74Q35 72 44 76M25 79Q35 77 44 81M25 84Q35 82 44 86M25 89Q35 87 44 91"
                    stroke={far}
                    strokeWidth="1.5"
                    fill="none"
                  />
                  <path
                    d="M59 73Q70 68 76 69M59 80Q69 75 76 76M59 87Q69 82 76 83"
                    stroke={dark ? '#2d4456' : ink}
                    strokeWidth="2"
                    fill="none"
                  />
                  <path d="M72 89H78V95H72Z" fill={red} />
                </>
              )}
            </g>
            {motif === 'brush' && (
              <g transform="rotate(28 66 72)">
                <path
                  d="M63 33H69L70 82H62Z"
                  fill={red}
                  stroke={dark ? far : ink}
                  strokeWidth="1.2"
                />
                <path d="M62 73H70V83H62ZM62 83Q59 94 67 98Q65 91 70 83Z" fill="#2d2a2c" />
              </g>
            )}
          </>
        )}

        {motif === 'city' && (
          <>
            <path d="M2 95V64H20V80H25V71H40V88H54V53H67V62H78V77H84V50H99V106H2Z" />
            <path
              d="M8 69V88M14 69V88M31 76V88M60 58V90M71 68V90M90 55V90"
              stroke={light}
              strokeWidth="3"
              strokeDasharray="4 5"
            />
            <path d="M4 95H100V112H4Z" fill={paper} />
            {page.id === 'two-stairs' ? (
              <path
                d="M6 111V102H20V94H33V86H45V78H57V70H69V62H81V54H95V66H86V74H74V82H62V90H50V98H38V106H26V114H6Z"
                fill={red}
                stroke={light}
                strokeWidth="1.8"
              />
            ) : (
              <>
                <path d="M13 108H95" stroke={far} strokeWidth="2" strokeDasharray="8 5" />
                <path
                  d={
                    page.id === 'life-bus'
                      ? 'M19 99V76Q19 71 24 71H81Q86 71 86 76V99Z'
                      : 'M19 99V89L32 86L40 76H65L74 86L86 89V99Z'
                  }
                  fill={red}
                />
                <path d="M35 86L42 78H63L70 86Z" fill={light} />
                <path d="M54 77V88" stroke={red} strokeWidth="2" />
                <circle cx="34" cy="99" r="6" />
                <circle cx="72" cy="99" r="6" />
                <circle fill={far} cx="34" cy="99" r="2" />
                <circle fill={far} cx="72" cy="99" r="2" />
              </>
            )}
          </>
        )}
        {(motif === 'window' || motif === 'lantern') && (
          <>
            <path d="M17 59H88V111H17Z" stroke={ink} strokeWidth="5" fill={dark ? paper : light} />
            {dark && <path d="M68 78V90M62 84H74M76 68V71" stroke={light} strokeWidth="1.5" />}
            <path
              d="M21 64H83V105H21ZM52 66V104M22 74H83M22 96H83M32 65V74M72 65V74M32 96V104M72 96V104"
              stroke={ink}
              strokeWidth="2"
              fill="none"
            />
            <path d="M9 112H96" stroke={ink} strokeWidth="4" />
            {motif === 'lantern' ? (
              <>
                {[35, 69].map((x) => (
                  <g key={x} transform={'translate(' + x + ' 70)'}>
                    <path d="M0-15V35M-2 28V35M2 28V35" stroke={red} strokeWidth="1.6" />
                    <rect x="-6" width="12" height="23" fill={ink} />
                    <ellipse cy="11" rx="15" ry="10.5" fill={red} />
                    <ellipse cy="11" rx="9" ry="10" fill="none" stroke={light} />
                    <ellipse cy="11" rx="3" ry="10" fill="none" stroke={light} />
                  </g>
                ))}
              </>
            ) : (
              <>
                <path d="M26 112L22 98H40L36 112Z" fill={red} />
                <path d="M31 98Q6 92 12 79Q25 83 31 98Q30 76 45 75Q46 88 31 98" />
                <path d="M31 103V82" stroke={ink} strokeWidth="2" />
                <circle cx="31" cy="79" r="5" fill={red} />
                <path d="M63 109V102Q75 96 89 101V111Z" fill={far} />
              </>
            )}
          </>
        )}
        {motif === 'rain' && (
          <>
            <path
              d="M17 57L11 68M27 53L22 62M41 46L34 58M87 43L79 56M53 44L46 56M74 51L65 65M93 60L86 71M15 88L8 101M93 85L83 102M26 89L19 101"
              stroke={ink}
              strokeWidth="1.5"
              opacity=".8"
            />
            <g transform="rotate(-12 53 78)">
              <path d="M53 56V104Q52 115 42 107" stroke={ink} fill="none" strokeWidth="3" />
              <path
                d="M13 83Q18 63 53 60Q88 63 93 83Q81 75 73 82Q63 74 53 82Q43 75 33 82Q24 74 13 83Z"
                fill={red}
              />
              <path
                d="M33 81Q37 67 53 60Q69 67 73 81M53 60V81"
                stroke={light}
                opacity=".85"
                fill="none"
                strokeWidth="1.7"
              />
            </g>
            <path d="M17 104H34M66 109H91M70 101H77M21 110H38" stroke={ink} opacity=".7" />
          </>
        )}
        {motif === 'song' && (
          <>
            <path
              d="M6 75Q30 95 56 79T99 74M6 80Q30 100 56 84T99 79M6 85Q30 105 56 89T99 84M6 90Q30 110 56 94T99 89M6 95Q30 115 56 99T99 94"
              stroke={ink}
              opacity=".65"
              fill="none"
            />
            <path d="M41 94V56L79 44V85H75V56L45 66V94Z" fill={red} />
            <ellipse transform="rotate(-16 35 96)" cx="35" cy="96" rx="11" ry="7" fill={red} />
            <ellipse transform="rotate(-16 70 85)" cx="70" cy="85" rx="11" ry="7" fill={red} />
            <path d="M20 71V52L30 59H23V71Z" />
            <ellipse cx="18" cy="71" rx="5" ry="3" />
          </>
        )}
        {motif === 'cinema' && (
          <>
            <g transform="rotate(-12 55 85)">
              <path d="M5 64H101V104H5Z" />
              <path d="M5 69H100M5 99H100" stroke={paper} strokeWidth="4" strokeDasharray="5 4" />
              <path
                d="M9 74H29V94H9ZM34 74H54V94H34ZM59 74H79V94H59ZM84 74H104V94H84Z"
                fill={far}
              />
            </g>
            <circle cx="52" cy="82" r="25" fill={red} stroke={ink} strokeWidth="2" />
            {[0, 72, 144, 216, 288].map((a) => (
              <circle
                key={a}
                cx="52"
                cy="68"
                r="6.4"
                transform={'rotate(' + a + ' 52 82)'}
                fill={paper}
              />
            ))}
            <circle cx="52" cy="82" r="4" fill={ink} />
          </>
        )}
        {(motif === 'mask' || motif === 'stage') && (
          <>
            <circle cx="53" cy="79" r="32" fill={light} />
            <path
              d="M0 53Q35 62 19 88L26 115H0ZM100 54Q75 62 87 88L80 115H100Z"
              fill={dark ? '#67272a' : ink}
            />
            <path d="M2 87H21M85 87H99" stroke={red} strokeWidth="3" />
            {motif === 'mask' ? (
              <>
                <path
                  d="M53 54Q86 55 74 84Q68 105 53 106Q38 105 32 84Q20 55 53 54"
                  fill="#be3522"
                />
                {[0, 1].map((i) => (
                  <g key={i} transform={i ? 'translate(106 0) scale(-1 1)' : undefined}>
                    <path d="M52 82Q41 79 37 63Q31 85 45 94Q40 82 52 82" fill="#231d26" />
                    <path d="M35 76Q44 76 47 83Q37 85 35 76" fill={light} />
                    <circle cx="42" cy="80" r="2" fill="#231d26" />
                    <path d="M52 87Q36 89 46 98L47 92Z" fill={light} />
                  </g>
                ))}
                <path d="M48 99H58L53 102ZM47 64L53 58L59 64L53 72Z" fill={light} />
              </>
            ) : (
              <>
                <path
                  d="M45 77Q30 74 35 65L28 57L42 62Q52 55 58 67L66 70L59 74L53 72L62 88L76 81L68 100L57 94L53 105H40L42 93L26 98L34 84L45 83Z"
                  fill="#51292c"
                />
                <path d="M60 87L84 119M32 88L15 119M47 93V116" stroke="#51292c" strokeWidth="1.5" />
                <circle cx="54" cy="67" r="2" fill={light} />
                <path d="M40 80L57 77L45 87Z" fill={red} />
              </>
            )}
          </>
        )}
      </g>
      <g fontFamily="var(--zh)" fontWeight="600" textAnchor="middle">
        <text x="27" y="43" fontSize="31" fill={ink}>
          {glyph}
        </text>
        {chapter && (
          <g>
            <rect x="41" y="34" width="13" height="14" rx="1.5" fill={dark ? red : '#b83425'} />
            <text x="47.5" y="45" fontSize="11" fill={dark ? '#402818' : light}>
              {chapter}
            </text>
          </g>
        )}
      </g>
      <rect
        x="4"
        y="4"
        width="92"
        height="124"
        rx="1"
        fill="none"
        stroke={ink}
        opacity=".6"
        strokeWidth=".75"
      />
      <path d="M6 0V132" stroke="#211a11" opacity=".16" strokeWidth="3.5" />
    </svg>
  )
}
