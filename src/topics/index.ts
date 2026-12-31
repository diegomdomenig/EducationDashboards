import type { Topic, Lesson, Section, TermDef, Question } from './types'
import type { ComponentType } from 'react'
import llms from './llms/topic'
import systemDesign from './system-design/topic'

/** Register new topics here. */
export const topics: Topic[] = [llms, systemDesign]

const pages = import.meta.glob<{ default: ComponentType }>('./*/lessons/*/index.mdx')
const termFiles = import.meta.glob<{ default: Record<string, TermDef> }>('./*/lessons/*/terms.ts')
const questionFiles = import.meta.glob<{ default: Question[] }>('./*/lessons/*/questions.ts')

export type LessonRef = { topic: Topic; section: Section; lesson: Lesson; index: number; number: string; written: boolean }
export type TermEntry = TermDef & { key: string; ref: LessonRef }

export const lessonsOf = (topic: Topic): LessonRef[] => {
  let index = 0
  return topic.sections.flatMap((section, s) => section.lessons.map((lesson, l) => ({
    topic, section, lesson, index: index++, number: `${s + 1}.${l + 1}`, written: !!pages[`./${topic.id}/lessons/${lesson.id}/index.mdx`],
  })))
}
export const loadLesson = (topic: string, id: string) => pages[`./${topic}/lessons/${id}/index.mdx`]

// Loaded per file, so one broken file never takes the app down.
export async function loadTerms(topic: Topic) {
  const out = new Map<string, TermEntry>()
  const refs = lessonsOf(topic)
  const mods = await Promise.all(refs.map(r => termFiles[`./${topic.id}/lessons/${r.lesson.id}/terms.ts`]?.().catch(() => null)))
  mods.forEach((m, i) => { for (const [key, t] of Object.entries(m?.default ?? {})) if (!out.has(key)) out.set(key, { ...t, key, ref: refs[i] }) })
  return out
}
export async function loadQuestions(ref: LessonRef): Promise<Question[]> {
  try { return (await questionFiles[`./${ref.topic.id}/lessons/${ref.lesson.id}/questions.ts`]?.())?.default ?? [] } catch { return [] }
}
