import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { loadTerms, type TermEntry } from '../topics'
import type { Topic } from '../topics/types'

const Ctx = createContext<{ topic: Topic; terms: Map<string, TermEntry> } | null>(null)
export const useTopic = () => useContext(Ctx)!
export function TermsProvider({ topic, children }: { topic: Topic; children: ReactNode }) {
  const [terms, setTerms] = useState(new Map<string, TermEntry>())
  useEffect(() => { let on = true; loadTerms(topic).then(t => on && setTerms(t)); return () => { on = false } }, [topic])
  return <Ctx.Provider value={{ topic, terms }}>{children}</Ctx.Provider>
}
