export type Lesson = { id: string; title: string; /** name used in running text: "the {short} lesson" */ short?: string; question: string; /** ids of earlier lessons this one builds on */ needs?: string[] }
export type Section = { id: string; title: string; summary: string; lessons: Lesson[] }
export type Topic = {
  id: string
  title: string
  /** one or two sentences for the home page */
  summary: string
  /** the narrative thread, shown on the topic page */
  thread: string
  /** accent colors, light and dark theme */
  accent: { light: string; dark: string }
  sections: Section[]
}
/** lessons/<id>/terms.ts default-exports Record<key, TermDef> */
export type TermDef = { term: string; def: string }
/** lessons/<id>/questions.ts default-exports Question[]; used at the end of the lesson and on the Review page */
export type Question = { q: string; a: string }
