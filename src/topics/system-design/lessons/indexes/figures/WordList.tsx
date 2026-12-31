import { ArrowRight } from 'lucide-react'
import './indexes.css'

/** Two invented events, and the list of words made from their descriptions. */
export function WordList() {
  return <div className="ix-invert">
    <table><caption>Events</caption><thead><tr><th>Event</th><th>Description</th></tr></thead>
      <tbody><tr><td>31</td><td>Late <mark>jazz</mark> by the river</td></tr><tr><td>58</td><td><mark>Jazz</mark> for children</td></tr></tbody></table>
    <ArrowRight size={22} aria-label="turned around, becomes" />
    <table><caption>Words</caption><thead><tr><th>Word</th><th>Events</th></tr></thead>
      <tbody><tr><td>children</td><td>58</td></tr><tr><td><mark>jazz</mark></td><td>31, 58</td></tr><tr><td>late</td><td>31</td></tr><tr><td>river</td><td>31</td></tr></tbody></table>
  </div>
}
