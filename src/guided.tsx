import React, { useEffect, useState, useRef } from 'react'
import { Icon, Save, Sound } from './components'
import { PathWriting, PathSpeaking } from './path-skills'
import { play, stopAudio } from '../public/audio.js'
import { state, save, record, preferences, day } from '../public/study.js'
import { grammarById, grammarQuestions } from '../public/grammar-bank.js'
import { start } from '../public/sessions.js'
import {
  chapters,
  courseWords,
  pageByKey,
  pathPages,
  pathUrl,
  type PathPage,
  type Unit,
} from '../public/path-catalog.js'
import {
  freshRun,
  lessonPlan,
  gradeStep,
  retryRun,
  questionFor,
  assessment,
  recommendation,
  isPassed,
  passing,
  quizSize,
  type Task,
  type Run,
} from '../public/guided.js'

const pageLink = (p: PathPage) => pathUrl(p.key)
const levelLink = (n: number) => pathUrl(String(n))
const stepName = (p: PathPage) => p.label + ' · ' + p.title
const book = () => state.guided ?? {}
const suggested = () =>
  recommendation(book(), Object.keys(book()).length ? 0 : preferences().level) ??
  recommendation(book())
function status(page: PathPage, short = false) {
  const run = book()[page.key]
  if (!run) return short ? 'Start' : page.checkpoint ? 'Start checkpoint' : 'Start unit'
  const plan = lessonPlan(page, run)
  if (run.answers.length === plan.length)
    return isPassed(run) || short ? 'Results' : 'Review results'
  return short ? 'Continue' : 'Continue · ' + plan[run.answers.length].phase
}
function count(level: number, checkpoint = false) {
  const pages = pathPages.filter((p) => p.level === level && p.checkpoint === checkpoint)
  return { total: pages.length, done: pages.filter((p) => isPassed(book()[p.key])).length }
}
const goTop = () => {
  window.scrollTo(0, 0)
  document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
}
function Hills() {
  return (
    <svg
      className="gl-hills"
      aria-hidden="true"
      viewBox="0 0 450 202"
      preserveAspectRatio="xMaxYMax meet"
    >
      <circle cx="289" cy="71" r="40" fill="var(--rust)" opacity=".84" />
      <g fill="currentColor">
        <path
          opacity=".13"
          d="M3 200L62 143 86 137 128 101 148 108 170 97 202 117 264 85 295 100 338 64 380 72 428 41 450 58V202Z"
        />
        <path
          opacity=".22"
          d="M78 202L166 155 217 126 258 142 299 116 348 101 398 68 422 64 450 39V202Z"
        />
        <path
          opacity=".38"
          d="M99 202Q189 156 221 159L295 141 341 130 366 113 384 100 405 104 450 76V202Z"
        />
        <path opacity=".65" d="M174 202Q210 182 261 179T365 153L395 148 450 113V202Z" />
        <path d="M283 202L321 194Q340 184 356 184L375 175 396 173 427 156 450 151V202Z" />
      </g>
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".8">
        <path d="M169 51q6 0 10 5 3-6 12-7M199 67q5 0 8 4 3-5 8-5M208 37q5 0 8 4 4-6 10-6" />
      </g>
    </svg>
  )
}
function Action({ page }: { page: PathPage }) {
  return (
    <a className="primary gl-start" href={pageLink(page)}>
      {status(page)}
      <Icon name="ArrowRight" size={17} />
    </a>
  )
}
export function PathBanner({ compact = false }: { compact?: boolean }) {
  const page = suggested()
  const label = page ? 'HSK ' + page.level + ' · ' + page.label : '50 units complete'
  const began = !!Object.keys(book()).length
  const title = page && began ? page.title : 'Guided learning'
  if (compact)
    return (
      <div className="gl-compact">
        <a href={pathUrl()}>
          <span className="gl-symbol">
            <Icon name="GraduationCap" size={23} />
          </span>
          <span>
            <small>{began ? 'Guided learning · ' + label : 'Learning path · HSK 1 & 2'}</small>
            <strong>{title}</strong>
          </span>
        </a>
        {began && page ? (
          <a className="text" href={pageLink(page)}>
            {status(page, true)}
            <Icon name="ArrowRight" size={17} />
          </a>
        ) : (
          <a className="text" href={pathUrl()}>
            View path
            <Icon name="ArrowRight" size={17} />
          </a>
        )}
      </div>
    )
  return (
    <section className="gl-lead gl-invite">
      <Hills />
      <div>
        <div className="eyebrow">
          {began ? 'Guided learning · ' + label : 'HSK 1 & 2 · 50 units'}
        </div>
        <h2>{title}</h2>
        <p>
          {began && page
            ? page.goal
            : 'Study ten words at a time, use them in context and check your progress every five units.'}
        </p>
        <div className="gl-actions">
          {!began || !page ? (
            <a className="primary" href={pathUrl()}>
              Explore learning path
              <Icon name="ArrowRight" size={17} />
            </a>
          ) : (
            <>
              <Action page={page} />
              <a className="text" href={pathUrl()}>
                View path
              </a>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

function PathMap({ level, chapterId }: { level: number; chapterId?: string }) {
  const groups = chapters.filter((c) => c.level === level)
  const current = recommendation(book(), level)
  const first = groups.find((c) => c.items.some((p) => p.key === current?.key)) ?? groups[0]
  const [n, setN] = useState(
    groups.find((g) => 'chapter-' + g.number === chapterId)?.number ?? first.number,
  )
  const selectChapter = (id: number) => {
    setN(id)
    history.replaceState(history.state, '', levelLink(level) + '/chapter-' + id)
  }
  const chapter = groups[n - 1] || first
  const lessons = count(level),
    checks = count(level, true)
  const completed = (ch: typeof chapter) => ch.items.filter((p) => isPassed(book()[p.key])).length
  return (
    <div className="gl-wrap">
      <div className="gl-head">
        <div>
          <a className="text" href="#courses">
            <Icon name="ChevronLeft" size={15} />
            Learn
          </a>
          <h1>Guided learning</h1>
        </div>
        <div className="gl-levels" role="group" aria-label="Course level">
          {[1, 2].map((l) => (
            <a key={l} aria-current={l === level ? 'page' : undefined} href={levelLink(l)}>
              HSK {l}
            </a>
          ))}
        </div>
      </div>
      <section className="gl-lead">
        <Hills />
        <div>
          <div className="eyebrow">
            {current ? 'Up next · ' + current.label : 'Course complete'}
          </div>
          <h2>{current?.title ?? 'HSK ' + level + ' complete'}</h2>
          <p>
            {current?.goal ??
              'You’ve passed every unit and checkpoint. Review a lesson below or continue with a practice test.'}
          </p>
          <div className="gl-actions">
            {current ? (
              <Action page={current} />
            ) : level === 1 ? (
              <a className="primary" href={levelLink(2)}>
                Open HSK 2<Icon name="ArrowRight" />
              </a>
            ) : (
              <a className="primary" href="#practice/tests">
                Practice tests
                <Icon name="ArrowRight" />
              </a>
            )}
            <div className="gl-tally">
              <small>
                {lessons.done} / {lessons.total} units · {checks.done} / {checks.total} checkpoints
              </small>
              <progress
                value={lessons.done + checks.done}
                max={lessons.total + checks.total}
                aria-label="Course progress"
              />
            </div>
          </div>
        </div>
      </section>
      <div className="gl-plan">
        <div className="gl-side">
          <h3>Chapters</h3>
          <div className="gl-groups" role="group" aria-label="Chapters">
            {groups.map((c) => (
              <button
                key={c.number}
                aria-pressed={c === chapter}
                onClick={() => selectChapter(c.number)}
              >
                <span className="gl-dot">
                  {completed(c) === 6 ? <Icon name="Check" size={15} /> : c.number}
                </span>
                <span>{c.range}</span>
                <small>{completed(c)} / 6</small>
              </button>
            ))}
          </div>
          <div className="gl-explain">
            <Icon name="CircleHelp" size={16} />
            <p>
              Start anywhere. Score {passing}% on a quiz or checkpoint to pass. You can retry as
              often as you like.
            </p>
          </div>
        </div>
        <section className="gl-outline panel" aria-label="Chapter units">
          <div className="split">
            <h2>{chapter.range}</h2>
            <small>50 words</small>
          </div>
          {chapter.items.map((page) => {
            const run = book()[page.key]
            const done = isPassed(run)
            const active = current?.key === page.key
            const statusText = run
              ? run.answers.length === lessonPlan(page, run).length
                ? (done ? 'Passed' : 'Retry') + ' · ' + run.best + '%'
                : 'Resume'
              : active
                ? 'Up next'
                : ''
            return (
              <a
                className={'gl-unit' + (page.checkpoint ? ' gl-checkpoint' : '')}
                href={pageLink(page)}
                key={page.key}
                data-current={active}
                data-passed={done}
              >
                <span className="gl-medallion">
                  {done ? (
                    <Icon name="Check" />
                  ) : page.checkpoint ? (
                    <Icon name="GraduationCap" />
                  ) : (
                    String(page.units[0].number).padStart(2, '0')
                  )}
                </span>
                <span>
                  <strong>{page.checkpoint ? page.label : page.title}</strong>
                  <small>{page.checkpoint ? '20 questions · 5 units' : page.goal}</small>
                </span>
                {statusText && <b>{statusText}</b>}
                <Icon name="ChevronRight" size={17} />
              </a>
            )
          })}
        </section>
      </div>
      <div className="gl-bottom">
        <a className="text" href="#courses">
          <Icon name="BookOpen" />
          Free study
        </a>
        <span>
          10 words per unit · {lessons.total * 10} words in HSK {level}
        </span>
      </div>
    </div>
  )
}
function CourseCard({ task, choose }: { task: Task; choose: (i: number) => void }) {
  const w = courseWords.get(task.id)!
  const [shown, reveal] = useState(false)
  return (
    <div className="gl-card">
      <div className="gl-card-head">
        <small>{shown ? 'How did you do?' : 'Recall the meaning'}</small>
        <Save w={w} />
      </div>
      <div className="gl-flash">
        <div className="zh" lang="zh-Hans">
          {w.hanzi}
        </div>
        <div className="gl-pinyin">
          <span className="py">{w.pinyin}</span>
          <Sound w={w} />
        </div>
        <div aria-live="polite">
          {shown && (
            <>
              <h3>{w.english}</h3>
              <p>{w.pos}</p>
            </>
          )}
        </div>
      </div>
      {shown ? (
        <>
          <div className="gl-sample">
            <div className="zh" lang="zh-Hans">
              {w.example}
            </div>
            <p>{w.translation}</p>
          </div>
          <div className="gl-ratings">
            <button className="secondary" onClick={() => choose(0)}>
              <Icon name="RotateCcw" size={16} />
              Still learning
            </button>
            <button className="primary" onClick={() => choose(1)}>
              Got it
              <Icon name="Check" size={17} />
            </button>
          </div>
        </>
      ) : (
        <button className="primary gl-reveal" onClick={() => reveal(true)}>
          Show answer
          <Icon name="Eye" size={17} />
        </button>
      )}
    </div>
  )
}

function GrammarNote({ unit }: { unit: Unit }) {
  const lesson = grammarById.get(unit.grammar)!
  const ex = lesson.examples[0]
  return (
    <div className="gl-rule">
      <h3>{lesson.title}</h3>
      <strong>{lesson.pattern}</strong>
      <p>{lesson.note}</p>
      <div className="gl-sample">
        <div className="zh" lang="zh-Hans">
          {ex.zh}
        </div>
        <span className="py">{ex.py}</span>
        <p>{ex.en}</p>
      </div>
    </div>
  )
}
function Passage({ unit, help }: { unit: Unit; help: boolean }) {
  const [py, togglePy] = useState(false),
    [en, toggleEn] = useState(false)
  return (
    <div className="gl-passage">
      {help && (
        <div className="gl-switch">
          <button aria-pressed={py} onClick={() => togglePy(!py)}>
            Pinyin
          </button>
          <button aria-pressed={en} onClick={() => toggleEn(!en)}>
            English
          </button>
        </div>
      )}
      {unit.lines.map(([line, pinyin, meaning], i) => (
        <div key={i}>
          <span className="zh" lang="zh-Hans">
            {line}
          </span>
          {help && py && <div className="py">{pinyin}</div>}
          {help && en && <p>{meaning}</p>}
        </div>
      ))}
    </div>
  )
}

function Notes({ page }: { page: PathPage }) {
  return (
    <details className="gl-notes">
      <summary>
        <Icon name="BookOpenText" size={17} />
        {page.checkpoint ? 'Chapter notes' : 'Unit notes'}
        <Icon name="ChevronRight" size={16} />
      </summary>
      {page.units.map((unit) => (
        <div key={unit.key}>
          <h3>
            {unit.number} · {unit.title}
          </h3>
          <div className="gl-words">
            {unit.words.map((key) => {
              const w = courseWords.get(key)!
              return (
                <div key={key}>
                  <button data-action={'details:' + encodeURIComponent(key)}>
                    <strong lang="zh-Hans" className="zh">
                      {w.hanzi}
                    </strong>
                    <span>
                      <span className="py">{w.pinyin}</span>
                      <small>{w.english}</small>
                    </span>
                  </button>
                  <Sound w={w} />
                </div>
              )
            })}
          </div>
          <GrammarNote unit={unit} />
          <Passage unit={unit} help />
        </div>
      ))}
    </details>
  )
}

function Question({
  t,
  q,
  choice,
  choose,
}: {
  t: Task
  q: ReturnType<typeof questionFor>
  choice?: number
  choose: (i: number) => void
}) {
  const [sound, setSound] = useState(''),
    [heard, allow] = useState(false)
  const heardAt = useRef(0)
  const answered = choice !== undefined
  const correct = choice === q.answer
  async function audio(rate: number) {
    const token = ++heardAt.current
    setSound('playing')
    const ok = await play(q.audio, rate)
    if (heardAt.current !== token) return
    setSound(ok ? '' : 'retry')
    if (ok) allow(true)
  }
  const action =
    t.kind === 'Grammar'
      ? (
          {
            gap: 'Fill the gap',
            correct: 'Correct the sentence',
            match: 'Match the meaning',
            usage: 'Choose what to say',
          } as Record<string, string>
        )[grammarQuestions.get(t.id)!.type]
      : t.direction === 'recall'
        ? 'Choose the Chinese word'
        : q.label
  return (
    <div className="gl-ask">
      {t.phase === 'Grammar' && <GrammarNote unit={t.unit} />}
      {t.kind === 'Reading' && <Passage unit={t.unit} help={t.phase === 'Reading' || answered} />}
      <div className="gl-question">
        {action !== t.phase && <small>{action}</small>}
        <h3>{q.prompt}</h3>
        {q.hanzi && (
          <div lang="zh-Hans" className="zh">
            {q.hanzi}
          </div>
        )}
        {q.audio && (
          <>
            <div className="gl-listen">
              <button className="primary" onClick={() => void audio(1)}>
                <Icon name="Volume2" />
                {sound === 'playing' ? 'Playing…' : heard ? 'Replay' : 'Listen'}
              </button>
              <button className="secondary" onClick={() => void audio(0.72)}>
                Slow
              </button>
            </div>
            {sound === 'retry' && (
              <p role="status">Playback interrupted. Select Listen to try again.</p>
            )}
          </>
        )}
      </div>
      <div className="gl-choices">
        {q.choices.map((option: string, i: number) => {
          const yes = answered && i === q.answer
          const no = answered && !correct && i === choice
          const chinese = /\p{Script=Han}/u.test(option)
          return (
            <button
              className="gl-choice"
              key={i}
              data-correct={yes}
              data-wrong={no}
              disabled={answered || (!!q.audio && !heard)}
              onClick={() => choose(i)}
            >
              <span>{String.fromCharCode(65 + i)}</span>
              <span className={chinese ? 'zh' : ''} lang={chinese ? 'zh-Hans' : undefined}>
                {option}
              </span>
              {(yes || no) && <Icon name={yes ? 'Check' : 'X'} size={17} />}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className="gl-feedback" data-right={correct} role="status">
          <strong>{correct ? 'Correct' : 'Review this answer'}</strong>
          {!correct && <div>{q.choices[q.answer]}</div>}
          <p>{q.hint}</p>
        </div>
      )}
    </div>
  )
}

type Retry = (full: boolean) => void
function Report({ page, run, retry }: { page: PathPage; run: Run; retry: Retry }) {
  const report = assessment(page, run)
  const wrong = report.rows.filter((r) => !r.correct)
  const current = report.percent >= passing
  const next = pathPages[pathPages.indexOf(page) + 1]
  const route = next ? pageLink(next) : levelLink(page.level)
  const group = [...new Set(report.rows.map((r) => r.q.label))]
  const title = page.checkpoint ? 'Checkpoint' : 'Unit'
  return (
    <>
      <section className="panel gl-report">
        <div className="gl-report-top">
          <div
            className="gl-gauge"
            style={{ '--gl-score': report.percent + '%' } as React.CSSProperties}
          >
            <b>{report.percent}%</b>
          </div>
          <div>
            <div className="eyebrow">
              Attempt {run.round + 1} · Best {run.best}%
            </div>
            <h2>
              {current
                ? title + ' passed'
                : isPassed(run)
                  ? 'Practice complete'
                  : 'A little more practice'}
            </h2>
            <p>
              {report.right} of {report.total} correct · {passing}% to pass
            </p>
          </div>
        </div>
        <div className="gl-breakdown">
          {group.map((name) => {
            const rows = report.rows.filter((r) => r.q.label === name)
            return (
              <div key={name}>
                <small>{name}</small>
                <b>
                  {rows.filter((r) => r.correct).length} / {rows.length}
                </b>
              </div>
            )
          })}
        </div>
        <div className="gl-actions">
          {isPassed(run) && (
            <a className="primary" href={route}>
              {next
                ? next.level !== page.level
                  ? 'Start HSK ' + next.level
                  : 'Next · ' + next.label
                : 'View course'}
              <Icon name="ArrowRight" size={17} />
            </a>
          )}
          <button className={isPassed(run) ? 'secondary' : 'primary'} onClick={() => retry(false)}>
            <Icon name="RotateCcw" size={16} />
            Retry {page.checkpoint ? 'checkpoint' : 'quiz'}
          </button>
          {!page.checkpoint && (
            <button className="text" onClick={() => retry(true)}>
              Study again
            </button>
          )}
        </div>
        {wrong.length > 0 && (
          <div className="gl-errors">
            <div className="split">
              <h3>Review mistakes</h3>
              <button
                className="text"
                onClick={() =>
                  start(
                    wrong.map(({ task: t }) =>
                      t.direction ? [t.kind, t.id, t.direction] : [t.kind, t.id],
                    ),
                    'Focused review',
                  )
                }
              >
                Practice {wrong.length}
                <Icon name="ArrowRight" size={15} />
              </button>
            </div>
            {wrong.map(({ task: t, q, choice }, i) => (
              <details key={i}>
                <summary>
                  <span>
                    {q.label} · Unit {t.unit.number}
                  </span>{' '}
                  {q.choices[q.answer]}
                </summary>
                {t.kind === 'Reading' && <Passage unit={t.unit} help />}
                <strong>
                  {q.prompt} {q.hanzi}
                </strong>
                <p>Your answer · {q.choices[choice]}</p>
                <p>{q.hint}</p>
              </details>
            ))}
          </div>
        )}
      </section>
      <Notes page={page} />
    </>
  )
}

function Track({ plan, index }: { plan: Task[]; index: number }) {
  const list = [...new Set(plan.map((t) => t.phase))]
  return (
    <div className="gl-track">
      {list.map((p, i) => {
        const items = plan.filter((t) => t.phase === p)
        const first = plan.indexOf(items[0])
        const last = first + items.length
        const here = first <= index && index < last
        return (
          <div key={p} aria-current={here ? 'step' : undefined} data-done={index >= last}>
            <span className="gl-dot">
              {index >= last ? <Icon name="Check" size={14} /> : i + 1}
            </span>
            <span>{p}</span>
            {here && (
              <small>
                {index - first + 1} / {items.length}
              </small>
            )}
          </div>
        )
      })}
    </div>
  )
}
function SpeakingPractice({
  task,
  done,
  onDone,
}: {
  task: Task
  done: boolean
  onDone: () => void
}) {
  const [key, select] = useState(task.id)
  return (
    <>
      <label className="gl-speaking-select">
        Practice word
        <select value={key} onChange={(e) => select(e.target.value)}>
          {task.unit.words.map((id) => {
            const w = courseWords.get(id)!
            return (
              <option key={id} value={id}>
                {w.hanzi} · {w.pinyin}
              </option>
            )
          })}
        </select>
      </label>
      <PathSpeaking word={courseWords.get(key)!} done={done} onDone={onDone} />
    </>
  )
}

function useElapsed(index: number) {
  const elapsed = useRef(0),
    start = useRef(0)
  useEffect(() => {
    elapsed.current = 0
    const dialog = document.querySelector('dialog')
    const update = () => {
      const now = performance.now()
      if (start.current) elapsed.current += now - start.current
      start.current = document.hidden || dialog?.open ? 0 : now
    }
    update()
    document.addEventListener('visibilitychange', update)
    dialog?.addEventListener('toggle', update)
    return () => {
      start.current = 0
      stopAudio()
      document.removeEventListener('visibilitychange', update)
      dialog?.removeEventListener('toggle', update)
    }
  }, [index])
  return () => (elapsed.current + (start.current ? performance.now() - start.current : 0)) / 1000
}

function Lesson({ page }: { page: PathPage }) {
  const [initial] = useState(() => freshRun(page, state))
  const [feedback, reveal] = useState<Run>()
  const [, redraw] = useState(0)
  const current = book()[page.key]
  const run = current ?? initial
  const plan = lessonPlan(page, run)
  const show = feedback === run
  const index = run.answers.length - Number(show)
  const task = plan[index],
    complete = !task
  const elapsed = useElapsed(index)
  const more = useRef<HTMLButtonElement>(null)
  const advance = () => {
    reveal(undefined)
    redraw((x) => x + 1)
    requestAnimationFrame(() => {
      const panel = document.querySelector<HTMLElement>('.gl-task')
      if (panel && window.innerHeight < 935) {
        panel.scrollIntoView({ block: 'start' })
        panel.focus({ preventScroll: true })
      } else goTop()
    })
  }
  useEffect(() => {
    if (show) more.current?.scrollIntoView({ block: 'nearest' })
  }, [show])
  function store(next: Run) {
    state.guided = { ...book(), [page.key]: next }
    save()
  }
  function answer(choice: number, seconds = elapsed()) {
    if (book()[page.key] !== current || show || complete) return
    const next = gradeStep(page, run, choice)
    const q = questionFor(task, run.round, index)
    const right = choice === q.answer
    const word = task.kind === 'Words'
    const grade = word ? (right ? 'Good' : 'Again') : 'Standard'
    if (task.kind !== 'Speaking')
      record(
        task.kind,
        task.id,
        right,
        word ? grade : q.choices[choice],
        seconds,
        grade,
        false,
        day(),
        word ? task.direction : undefined,
      )
    store(next)
    if (task.phase === 'Vocabulary') advance()
    else reveal(next)
  }
  const retry = (full: boolean) => {
    if (book()[page.key] !== current) return
    const next = retryRun(page, run, full)
    if (full) next.review = freshRun(page, state).review
    store(next)
    advance()
  }
  const total = quizSize(page)
  const phase = task?.phase
  const isQuiz = index >= plan.length - total
  const position = index - plan.findIndex((t) => t.phase === phase) + 1
  const phaseSize = plan.filter((t) => t.phase === phase).length
  const next = plan[index + 1]
  const progress = run.answers.length
  const name = page.checkpoint ? 'Checkpoint' : phase
  const q = !complete ? questionFor(task, run.round, index) : null
  return (
    <div className="gl-wrap gl-lesson">
      <div className="gl-lesson-head">
        <div>
          <a
            className="text"
            href={levelLink(page.level) + '/chapter-' + Math.ceil(page.units[0].number / 5)}
          >
            <Icon name="ChevronLeft" size={15} />
            HSK {page.level} · Learning path
          </a>
          <h1>{stepName(page)}</h1>
          {!complete && <p>{page.goal}</p>}
        </div>
        <div className="gl-tally">
          <small>
            {progress} / {plan.length} steps · {current ? 'Saved in notebook' : 'Self-paced'}
          </small>
          <progress value={progress} max={plan.length} aria-label="Lesson progress" />
        </div>
      </div>
      <div className="gl-work">
        <aside>
          {!page.checkpoint && <Track plan={plan} index={index} />}
          <div className="gl-side-note">
            <Icon name="GraduationCap" />
            <span>
              {total} questions · {passing}% to pass
            </span>
          </div>
          {page.checkpoint && (
            <div className="gl-checklist">
              {page.units.map((u) => (
                <a key={u.key} href={pathUrl(u.key)}>
                  {u.number} · {u.title}
                </a>
              ))}
            </div>
          )}
          {!page.checkpoint && (
            <p>Answers save as you go. You can stop and come back at any time.</p>
          )}
        </aside>
        <div className="gl-stage">
          {complete ? (
            <Report page={page} run={run} retry={retry} />
          ) : (
            <>
              <section
                key={page.key + '-' + run.round + '-' + index}
                className="gl-task panel"
                tabIndex={-1}
                aria-label={name}
              >
                <div className="gl-taskhead">
                  <h2>{name}</h2>
                  <span className="tag">
                    {position} / {phaseSize}
                  </span>
                </div>
                {phase === 'Smart review' && (
                  <p className="gl-help">
                    HSK {task.unit.level} · Unit {task.unit.number} · Earlier mistakes and cards due
                  </p>
                )}
                {isQuiz && position === 1 && (
                  <p className="gl-help">
                    Get {(total * passing) / 100} of {total} right to pass. You can retry.
                  </p>
                )}
                {phase === 'Vocabulary' ? (
                  <CourseCard task={task} choose={answer} />
                ) : phase === 'Writing' ? (
                  <PathWriting
                    character={task.id}
                    done={show}
                    onDone={(right, s) => answer(Number(right), s)}
                  />
                ) : phase === 'Speaking' ? (
                  <SpeakingPractice task={task} done={show} onDone={() => answer(0)} />
                ) : (
                  <Question
                    t={task}
                    q={q!}
                    choice={show ? run.answers[index] : undefined}
                    choose={answer}
                  />
                )}
                {show && (
                  <div className="gl-forward">
                    <button className="primary" onClick={advance} ref={more}>
                      {!next
                        ? 'View results'
                        : next.phase === phase
                          ? 'Next'
                          : next.phase === 'Unit quiz'
                            ? 'Start quiz'
                            : 'Continue to ' + next.phase.toLowerCase()}
                      <Icon name="ArrowRight" size={17} />
                    </button>
                  </div>
                )}
              </section>
              {!isQuiz && <Notes page={page} />}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function GuidedLearning() {
  const [, , which, num] = location.hash.split('/')
  const level = which === '2' ? 2 : which === '1' ? 1 : (suggested()?.level ?? preferences().level)
  const page = pageByKey.get(which + '/' + num)
  return page ? <Lesson page={page} /> : <PathMap level={level} chapterId={num} />
}
