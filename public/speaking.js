import { voiceSets } from './voices.js'

// A turn is a learner's line, an optional cue and an optional closing reply.
// Never carry the last speaker across two separate conversations.
export const conversations = voiceSets.filter((set) =>
  set.items.every((item) => item.lines.length > 1),
)
export function speakingTurns(set, role = -1) {
  return set.items.flatMap(({ lines }, dialogue) =>
    lines.flatMap((line, index) => {
      if (role !== -1 && index % 2 !== role) return []
      return [
        {
          line,
          dialogue,
          index,
          cue: role === -1 ? null : (lines[index - 1] ?? null),
          closing: role !== -1 && index === lines.length - 2 ? lines[index + 1] : null,
        },
      ]
    }),
  )
}

export function speakingPath(file) {
  if (!file) return ''
  for (const set of voiceSets) {
    const at = set.items.flatMap(({ lines }) => lines).findIndex(([audio]) => audio === file)
    if (at >= 0) return '#practice/speaking/' + set.slug + '/' + (at + 1)
  }
  return ''
}
