import { Figure, useWidth } from '@/ui'
import './backups.css'

const T0 = 0, T1 = 43, ROUTINE = 1, HAND = 17 + 1 / 3, ERASED = 23.5, BACK = 42
const ROWS = [
  { name: 'The follower', hope: 'A second database, ready to take over', found: 'Emptied earlier that night for the rebuild', sign: 'Asking what is left if a mistake reaches both machines', used: false },
  { name: 'The daily backup', hope: 'A full copy in separate storage every 24 hours', found: 'The storage was empty. The backup tool was made for version 9.2 and the database was 9.6, so it stopped with an error. The warning emails were rejected.', sign: 'Trying a restore, or an alarm on a missing backup', used: false },
  { name: 'Snapshots by the cloud provider', hope: 'A copy of whole disks every 24 hours', found: 'Switched on for the file servers and never for the databases, because the other backups were thought to be enough', sign: 'Trying a restore', used: false },
  { name: 'The test system’s daily copy', hope: 'Fresh data for testing, not meant for disasters', found: 'It worked. It was almost 24 hours old and on slow disks.', sign: 'Timing a restore', used: false },
  { name: 'A copy made by hand at 17:20', hope: 'Fresher data for one experiment', found: 'It worked and was about six hours old. This one was used.', sign: 'Nothing. It was there by luck.', used: true },
]

export function SixAndEighteen() {
  const [ref, W] = useWidth(), small = W < 600, x = (h: number) => 7 + (h - T0) / (T1 - T0) * (W - 14), Y = 62
  return <Figure title="GitLab, 31 January 2017: about six hours lost, about eighteen hours down" source={{ label: 'GitLab, 2017', url: 'https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/' }}
    caption="Loss reaches back from the accident and waiting reaches forward. In the table, the last column is an inference. The rest comes from GitLab’s report.">
    <div ref={ref}><svg className="br-svg" width={W} height={132} role="img" aria-label="Time line. Copy by hand at 17:20, database erased at 23:30, site restored at about 18:00 the next day.">
      <line x1={x(T0)} x2={x(T1)} y1={Y + 14} y2={Y + 14} stroke="var(--line-2)" strokeWidth={2} />
      <rect x={x(ROUTINE)} y={Y} width={x(HAND) - x(ROUTINE) - 2} height={28} rx={4} fill="var(--surface)" stroke="var(--bad)" strokeWidth={1.5} strokeDasharray="5 4" />
      <rect x={x(HAND)} y={Y} width={x(ERASED) - x(HAND) - 2} height={28} rx={4} fill="var(--bad)" /><rect x={x(ERASED)} y={Y} width={x(BACK) - x(ERASED)} height={28} rx={4} fill="var(--ink-3)" />
      {[ROUTINE, HAND].map(h => <rect key={h} x={x(h) - 6} y={Y - 5} width={12} height={38} rx={3} fill="var(--seq-hi)" stroke="var(--surface)" strokeWidth={2} />)}
      <line x1={x(ERASED) - 1} x2={x(ERASED) - 1} y1={22} y2={Y + 38} stroke="var(--ink)" strokeWidth={2} />
      <text className="br-event" x={x(ERASED) - 1} y={14} textAnchor="middle">erased 23:30</text>
      <text className="br-lab" x={x(ERASED) - 9} y={Y - 13} textAnchor="end">{small ? '6 h lost' : 'about 6 h of changes lost'}</text><text className="br-lab" x={x(ERASED) + 8} y={Y - 13}>{small ? '18 h down' : 'about 18 h down, most of it copying'}</text>
      {(small ? ['16 h more,', 'but for luck'] : ['would also have been lost', 'with only the daily copy']).map((s, i) => <text key={s} className="br-tick" x={x(ROUTINE) + 9} y={Y - 30 + i * 17}>{s}</text>)}
      <text className="br-tick" x={0} y={Y + 52}>{small ? 'daily copy' : 'the test system’s daily copy'}</text><text className="br-tick" x={x(HAND)} y={Y + 52} textAnchor="middle">{small ? '17:20' : 'copy by hand, 17:20'}</text><text className="br-tick" x={x(BACK)} y={Y + 52} textAnchor="end">{small ? '18:00 next day' : 'finished, about 18:00 on 1 February'}</text>
    </svg></div>
    <div className="gl" role="table" aria-label="The safeguards and what was found">
      <div className="gl-head" role="row"><span role="columnheader">Tried</span><span role="columnheader">What it was for</span><span role="columnheader">What they found</span><span role="columnheader">What would have shown it earlier</span></div>
      {ROWS.map(r => <div role="row" className={`gl-row ${r.used ? 'used' : ''}`} key={r.name}><b role="cell">{r.name}</b><span role="cell" data-h="For">{r.hope}</span><span role="cell" data-h="Found" className="found">{r.found}</span><span role="cell" data-h="Shown by">{r.sign}</span></div>)}
    </div>
  </Figure>
}
