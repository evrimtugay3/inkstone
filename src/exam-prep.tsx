import React, { useState } from 'react'
import { Icon, Heading } from './components'
import { paperIds, paperNumber, papers, type Run } from '../public/exams.js'
import { readiness } from '../public/exam-readiness.js'
import { words } from '../public/lessons.js'
import { levels, wordKey } from '../public/levels.js'
const path = (level: number) => '#practice/tests/hsk' + level
export const prepRoute = (level: number) => path(level) + '/readiness'
type LevelProps = { level: number }
const vocab = (level: number) => words.filter((w) => levels[wordKey(w)] === level)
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
export function PrepLinks({ level }: LevelProps) {
  return (
    <div className="prep-links">
      <a href={prepRoute(level)}>
        <Icon name="ChartNoAxesColumn" size={17} />
        Exam readiness
      </a>
      <a href={path(level) + '/resources'}>
        <Icon name="BookMarked" size={17} />
        Official resources
      </a>
    </div>
  )
}
function Back({ level }: LevelProps) {
  return (
    <a href={path(level)} className="back test-back">
      <Icon name="ChevronLeft" size={16} />
      HSK {level} practice tests
    </a>
  )
}
const resources = (level: number) => [
  [
    'ScrollText',
    level === 1 ? 'Sample paper & answers' : 'Sample paper',
    level === 1
      ? '40 questions with the answer key on the last page.'
      : 'Practice all three sections in a full 60-question paper.',
    'PDF',
    `https://download.chinesetest.cn/newhsk-site/model/HSK${level}_yj_1110.pdf`,
  ],
  [
    'Headphones',
    'Listening audio',
    `Play alongside questions 1–${level === 1 ? 20 : 25} in the sample paper.`,
    'MP3',
    `https://download.chinesetest.cn/newhsk-site/audio/HSK${level}_1110.mp3`,
  ],
  [
    'CirclePlay',
    'Online simulation',
    `Try the official test interface. Choose Level ${level} on the exam site.`,
    'Web',
    'https://hsk3demo-intl.chinesetest.cn/',
  ],
  [
    'BookOpenText',
    'Exam syllabus',
    `Check the vocabulary, grammar and skills for Level ${level}.`,
    'PDF',
    'https://download.chinesetest.cn/newhsk-site/Syllabus/H_DG_1110.pdf',
  ],
]
export function OfficialResources({ level }: LevelProps) {
  return (
    <div className="exam-prep">
      <Back level={level} />
      <Heading
        label={'HSK ' + level + ' · HSK 3.0'}
        title="Official resources"
        text="Use the sample paper with its recording, or try the exam online."
      />
      <div className="official-grid">
        {resources(level).map(([icon, title, desc, format, url]) => (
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
          <a
            href={'https://www.chinesetest.cn/HSK/' + level + '?type=3'}
            target="_blank"
            rel="noopener noreferrer"
          >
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

function Meter({ points, max }: { points: number | null; max: number }) {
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
            pathLength={max}
            strokeDasharray={points + ' ' + max}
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
        <span> / {max}</span>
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

function WordsToCover({
  answered,
  canPractice,
  level,
}: LevelProps & { answered: string[]; canPractice: boolean }) {
  const [open, setOpen] = useState(false)
  if (answered.length === vocab(level).length)
    return <p className="covered">All {vocab(level).length} focus words covered.</p>
  return (
    <details className="prep-gaps" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Words to cover · {vocab(level).length - answered.length}</summary>
      {open && <MissingWords level={level} answered={answered} canPractice={canPractice} />}
    </details>
  )
}
function MissingWords({
  answered,
  canPractice,
  level,
}: LevelProps & { answered: string[]; canPractice: boolean }) {
  const [search, setSearch] = useState('')
  const seen = new Set(answered)
  const where = new Map(
    paperIds(level)
      .flatMap((p) => papers[p])
      .map((q) => [q.focus, q]),
  )
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\p{M}\s]/gu, '')
  const filter = normalize(search)
  const remaining = vocab(level).filter(
    (w) => !seen.has(wordKey(w)) && normalize(w.hanzi + w.pinyin + w.english).includes(filter),
  )
  return (
    <div>
      <input
        className="prep-search"
        type="search"
        placeholder="Search Hanzi, pinyin or English"
        aria-label="Find an untested word"
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
      />
      <div className="prep-scroll">
        {remaining.map((w) => {
          const word = wordKey(w),
            q = where.get(word)
          const n = q && paperNumber(q.paper)
          return (
            <div key={word} className="split prep-word">
              <button className="text" data-action={'details:' + encodeURIComponent(word)}>
                <span lang="zh-Hans" className="zh">
                  {w.hanzi}
                </span>
                <small>{w.pinyin}</small>
                {word !== w.hanzi && <small>{w.english}</small>}
              </button>
              {canPractice && q && (
                <a
                  href={path(level) + '/test' + n + '/part' + q.part}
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
export function ReadinessPage({
  history,
  current,
  level,
}: LevelProps & { history: Run[]; current: Run | null }) {
  const max = level === 1 ? 200 : 300,
    pass = max * 0.6
  const {
    points,
    listening,
    reading,
    writing,
    coverage,
    answeredWords,
    completed,
    weakest,
    attempts,
    timed,
    unique,
  } = readiness(history, level)
  const fixed = paperIds(level)
  const done = new Set(history.filter((r) => r.scope === 'full' && !r.mix).map((r) => r.paper))
  return (
    <div className="exam-prep">
      <Back level={level} />
      <Heading
        label={'HSK ' + level + ' · Progress'}
        title="Exam readiness"
        text="See what you know and choose what to practice next."
      >
        <a className="primary" href={current ? '#practice/tests/run' : path(level)}>
          {current ? 'Resume test' : 'Choose a test'}
          <Icon name="ArrowRight" size={16} />
        </a>
      </Heading>
      <section className="prep-summary">
        <div>
          <Meter max={max} points={points} />
          <div className="prep-target">
            <i />
            Passing score · {pass}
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
              : points === pass
                ? 'At the passing score'
                : Math.abs(points - pass) +
                  ' ' +
                  (Math.abs(points - pass) === 1 ? 'point' : 'points') +
                  (points > pass ? ' above' : ' below') +
                  ' the passing score'}
          </h2>
          <ProgressLine label="Listening" value={listening} max={100} />
          <ProgressLine label="Reading" value={reading} max={100} />
          {level === 2 && <ProgressLine label="Writing" value={writing ?? null} max={100} />}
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
                  : 'Choose a part for targeted practice.'}
              </p>
              {weakest.map(({ title, section, part, percent, correct, total }) => (
                <a
                  className="prep-weak"
                  key={part}
                  href={current ? '#practice/tests/run' : path(level) + '/part' + part}
                >
                  <span className="prep-symbol">
                    <Icon
                      name={
                        section === 'writing'
                          ? 'PenLine'
                          : section === 'reading'
                            ? 'BookOpen'
                            : 'Headphones'
                      }
                      size={18}
                    />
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
            <a className="secondary" href={path(level) + '/random'}>
              Random mock exam <Icon name="Repeat2" size={16} />
            </a>
          )}
        </section>
        <section className="prep-section">
          <h2>Practice coverage</h2>
          <p>Answered focus words and completed papers in your saved HSK {level} reports.</p>
          <ProgressLine label="Vocabulary coverage" value={coverage} max={vocab(level).length} />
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
                href={current ? undefined : path(level) + '/test' + paperNumber(i)}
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
          <WordsToCover level={level} answered={answeredWords} canPractice={!current} />
        </section>
      </div>
      <details className="prep-method">
        <summary>How the estimate works</summary>
        <p>
          Your five most recent full HSK {level} tests count, including random and self-paced
          attempts. Only the first answer to each question in that sample counts. Skipped questions
          count as misses. Each part contributes in proportion to its number of questions in a full
          test. This practice estimate may differ from your official score.
        </p>
        <p>
          Coverage includes answered questions from shorter practices too. A word counts once
          whether you got it right or wrong. Random exams do not count as completed numbered papers.
        </p>
      </details>
    </div>
  )
}
