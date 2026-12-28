import React, { useState } from 'react'
import { Icon, Heading } from './components'
import { paperIds, paperNumber, papers, type Run } from '../public/exams.js'
import { readiness } from '../public/exam-readiness.js'
import { headwords } from '../public/lexicon.js'

export const hskOne = '#practice/tests/hsk1'
export const prepRoute = hskOne + '/readiness'
const sourceRoute = hskOne + '/resources'
export const themes = [
  'Everyday essentials',
  'Around town',
  'Daily routines',
  'Daily life & family',
  'Time, dates & numbers',
  'Food & shopping',
  'School & university',
  'Travel & directions',
  'Mixed practice',
  'Final mock exam',
]
export function PrepLinks() {
  return (
    <div className="prep-links">
      <a href={prepRoute}>
        <Icon name="ChartNoAxesColumn" size={17} />
        Exam readiness
      </a>
      <a href={sourceRoute}>
        <Icon name="BookMarked" size={17} />
        Official resources
      </a>
    </div>
  )
}
function Back() {
  return (
    <a href={hskOne} className="back test-back">
      <Icon name="ChevronLeft" size={16} />
      HSK 1 practice tests
    </a>
  )
}
const resources = [
  [
    'ScrollText',
    'Sample paper & answers',
    '40 questions with the answer key on the last page.',
    'PDF',
    'https://download.chinesetest.cn/newhsk-site/model/HSK1_yj_1110.pdf',
  ],
  [
    'Headphones',
    'Listening audio',
    'Play alongside questions 1–20 in the sample paper.',
    'MP3',
    'https://download.chinesetest.cn/newhsk-site/audio/HSK1_1110.mp3',
  ],
  [
    'CirclePlay',
    'Online simulation',
    'Try the official test interface. Choose Level 1 on the exam site.',
    'Web',
    'https://hsk3demo-intl.chinesetest.cn/',
  ],
  [
    'BookOpenText',
    'Exam syllabus',
    'Check the vocabulary, grammar and skills for Level 1.',
    'PDF',
    'https://download.chinesetest.cn/newhsk-site/Syllabus/H_DG_1110.pdf',
  ],
]
export function OfficialResources() {
  return (
    <div className="exam-prep">
      <Back />
      <Heading
        label="HSK 1 · HSK 3.0"
        title="Official resources"
        text="Use the sample paper with its recording, or try the exam online."
      />
      <div className="official-grid">
        {resources.map(([icon, title, desc, format, url]) => (
          <a href={url} key={url} target="_blank" rel="noopener noreferrer">
            <div className="split">
              <span className="prep-symbol">
                <Icon name={icon} size={25} />
              </span>
              <span className="resource-kind">
                {format}
                <Icon name="ArrowUpRight" size={16} />
              </span>
            </div>
            <h2>{title}</h2>
            <p>{desc}</p>
          </a>
        ))}
      </div>
      <div className="source-foot">
        <span>
          Source{' '}
          <a href="https://www.chinesetest.cn/HSK/1?type=3" target="_blank" rel="noopener noreferrer">
            www.chinesetest.cn
          </a>
        </span>
        <p>
          These links open in a new tab and require a connection. External scores are not saved in
          Inkstone.
        </p>
      </div>
    </div>
  )
}

function Meter({ points }: { points: number | null }) {
  return (
    <div className="prep-meter">
      <svg viewBox="0 0 240 132" aria-hidden="true">
        <path
          d="M16 120a104 104 0 0 1 208 0"
          fill="none"
          stroke="var(--line)"
          strokeLinecap="round"
          strokeWidth="12"
        />
        {points !== null && points > 0 && (
          <path
            d="M16 120a104 104 0 0 1 208 0"
            fill="none"
            stroke="var(--pine)"
            pathLength={200}
            strokeDasharray={points + ' 200'}
            strokeWidth="12"
            strokeLinecap="round"
          />
        )}
        <path
          d="M120 6V26"
          stroke="var(--rust)"
          strokeWidth="4"
          strokeLinecap="round"
          transform="rotate(18 120 120)"
        />
      </svg>
      <div>
        <strong>{points ?? '–'}</strong>
        <span> / 200</span>
        <small>Estimated score</small>
      </div>
    </div>
  )
}
function ProgressLine({ label, value, max }: { label: string; value: number | null; max: number }) {
  return (
    <div className="prep-line">
      <div className="split">
        <strong>{label}</strong>
        <span>
          {value ?? '–'} / {max}
        </span>
      </div>
      <progress className="track" value={value ?? 0} max={max} aria-label={label} />
    </div>
  )
}

function WordsToCover({ answered, canPractice }: { answered: string[]; canPractice: boolean }) {
  const [open, setOpen] = useState(false)
  if (answered.length === headwords.length)
    return <p className="covered">All {headwords.length} focus words covered.</p>
  return (
    <details className="prep-gaps" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Words to cover · {headwords.length - answered.length}</summary>
      {open && <MissingWords answered={answered} canPractice={canPractice} />}
    </details>
  )
}
function MissingWords({ answered, canPractice }: { answered: string[]; canPractice: boolean }) {
  const [search, setSearch] = useState('')
  const seen = new Set(answered)
  const where = new Map(
    paperIds(1)
      .flatMap((p) => papers[p])
      .map((q) => [q.focus, q]),
  )
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\p{M}\s]/gu, '')
  const filter = normalize(search)
  const remaining = headwords.filter(
    ([word, py]) => !seen.has(word) && normalize(word + py).includes(filter),
  )
  return (
    <div>
      <input
        className="prep-search"
        type="search"
        placeholder="Search by character or pinyin"
        aria-label="Find an untested word"
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
      />
      <div className="prep-scroll">
        {remaining.map(([word, py]) => {
          const q = where.get(word)!
          const n = paperNumber(q.paper)
          return (
            <div key={word} className="split prep-word">
              <button className="text" data-action={'details:' + encodeURIComponent(word)}>
                <span lang="zh-Hans" className="zh">
                  {word}
                </span>
                <small>{py}</small>
              </button>
              {canPractice && (
                <a
                  href={hskOne + '/test' + n + '/part' + q.part}
                  aria-label={'Practice ' + word + ' in test ' + n + ', question ' + (q.index + 1)}
                >
                  Test {n} · Q{q.index + 1}
                  <Icon name="ArrowRight" size={14} />
                </a>
              )}
            </div>
          )
        })}
        {!remaining.length && <p>No matching words.</p>}
      </div>
    </div>
  )
}
export function ReadinessPage({ history, current }: { history: Run[]; current: Run | null }) {
  const {
    points,
    listening,
    reading,
    coverage,
    answeredWords,
    completed,
    weakest,
    attempts,
    timed,
    unique,
  } = readiness(history)
  const fixed = paperIds(1)
  const done = new Set(history.filter((r) => r.scope === 'full' && !r.mix).map((r) => r.paper))
  return (
    <div className="exam-prep">
      <Back />
      <Heading
        label="HSK 1 · Progress"
        title="Exam readiness"
        text="See what you know and choose what to practice next."
      >
        <a className="primary" href={current ? '#practice/tests/run' : hskOne}>
          {current ? 'Resume test' : 'Choose a test'}
          <Icon name="ArrowRight" size={16} />
        </a>
      </Heading>
      <section className="prep-summary">
        <div>
          <Meter points={points} />
          <div className="prep-target">
            <i />
            Passing score · 120
          </div>
        </div>
        <div>
          <div className="eyebrow">
            {attempts
              ? attempts +
                ' full ' +
                (attempts === 1 ? 'test' : 'tests') +
                ' · ' +
                timed +
                ' timed · ' +
                unique +
                ' unique questions'
              : 'Your first estimate'}
          </div>
          <h2>
            {points === null
              ? 'Take one full test to get started'
              : points === 120
                ? 'At the passing score'
                : Math.abs(points - 120) +
                  ' ' +
                  (Math.abs(points - 120) === 1 ? 'point' : 'points') +
                  (points > 120 ? ' above' : ' below') +
                  ' the passing score'}
          </h2>
          <ProgressLine label="Listening" value={listening} max={100} />
          <ProgressLine label="Reading" value={reading} max={100} />
        </div>
      </section>
      <div className="prep-columns">
        <section className="prep-section">
          <h2>Where to focus</h2>
          {weakest.length ? (
            <>
              <p>
                {current
                  ? 'Finish your current test to practice a part.'
                  : 'Choose a part to practice five questions.'}
              </p>
              {weakest.map(({ title, section, part, percent, correct, total }) => (
                <a
                  className="prep-weak"
                  key={part}
                  href={current ? '#practice/tests/run' : hskOne + '/part' + part}
                >
                  <span className="prep-symbol">
                    <Icon name={section === 'reading' ? 'BookOpen' : 'Headphones'} size={18} />
                  </span>
                  <span className="grow">
                    <strong>{title}</strong>
                    <small>
                      {correct} of {total} correct
                    </small>
                  </span>
                  <strong>{percent}%</strong>
                  <Icon name="ChevronRight" size={16} />
                </a>
              ))}
            </>
          ) : (
            <p>
              {attempts
                ? 'No missed questions in this sample. Try a fresh mix to check your recall.'
                : 'Finish a full test to see which question types need the most work. You can practice each one separately.'}
            </p>
          )}
          {!current && !weakest.length && (
            <a className="secondary" href={hskOne + '/random'}>
              Random mock exam <Icon name="Repeat2" size={16} />
            </a>
          )}
        </section>
        <section className="prep-section">
          <h2>Practice coverage</h2>
          <p>Answered focus words and completed papers in your saved HSK 1 reports.</p>
          <ProgressLine label="Vocabulary coverage" value={coverage} max={headwords.length} />
          <div className="split">
            <strong>Tests completed</strong>
            <span>
              {completed} / {fixed.length}
            </span>
          </div>
          <div className="prep-papers">
            {fixed.map((i) => (
              <a
                key={i}
                href={current ? undefined : hskOne + '/test' + paperNumber(i)}
                aria-label={
                  'Test ' +
                  paperNumber(i) +
                  (done.has(i) ? ', completed' : ', not taken') +
                  (current ? ', finish the current test first' : '')
                }
                className={done.has(i) ? 'complete' : ''}
              >
                {done.has(i) ? <Icon name="Check" size={15} /> : paperNumber(i)}
              </a>
            ))}
          </div>
          <WordsToCover answered={answeredWords} canPractice={!current} />
        </section>
      </div>
      <details className="prep-method">
        <summary>How the estimate works</summary>
        <p>
          Your five most recent full HSK 1 tests count, including random and self-paced attempts. Only
          the first answer to each question in that sample counts. Skipped questions count as misses.
          Each of the four parts in a skill carries equal weight. This practice estimate may differ from
          your official score.
        </p>
        <p>
          Coverage includes answered questions from shorter practices too. A word counts once whether
          you got it right or wrong. Random exams do not count as completed numbered papers.
        </p>
      </details>
    </div>
  )
}
