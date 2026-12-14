import { wordKey } from '../public/levels.js'
import React from 'react'
import { icon } from '../public/ui.js'
import { state as notebook } from '../public/study.js'
import { words } from '../public/lessons.js'
export type Word = (typeof words)[number] & { note?: string; course?: string; week?: string }
export function Icon({ name, size = 19 }: { name: string; size?: number }) {
  return (
    <span
      className="inline-block shrink-0"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: icon(name, size) }}
    />
  )
}
export function Glyph({ name, color = '' }: { name: string; color?: string }) {
  return (
    <span className={'glyph ' + color}>
      <Icon name={name} size={24} />
    </span>
  )
}
export function Tool({
  name,
  label,
  action,
  pressed,
}: {
  name: string
  label: string
  action: string
  pressed?: boolean
}) {
  return (
    <button
      className={'icon ' + (name === 'Bookmark' ? 'save' : '')}
      data-action={action}
      title={label}
      aria-label={label}
      aria-pressed={pressed}
    >
      <Icon name={name} />
    </button>
  )
}
export function Save({ w }: { w: Word }) {
  const on = notebook.saved.includes(wordKey(w))
  return (
    <Tool
      name="Bookmark"
      action={'star:' + encodeURIComponent(wordKey(w))}
      label={on ? 'Remove bookmark' : 'Bookmark word'}
      pressed={on}
    />
  )
}
export function Sound({ w }: { w: Word }) {
  return (
    <button
      className="say"
      data-action={'hear:' + encodeURIComponent(wordKey(w))}
      title="Play pronunciation"
      aria-label={'Listen to ' + w.hanzi}
    >
      <Icon name="Volume2" size={17} />
    </button>
  )
}
export function Heading({
  label,
  title,
  text,
  children,
}: {
  label: string
  title: string
  text: string
  children?: React.ReactNode
}) {
  return (
    <div className="title split">
      <div className="grow">
        <div className="eyebrow">{label}</div>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {children}
    </div>
  )
}
