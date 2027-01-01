/** Small drawn parts shared by AgentDraft and TwoOrders. */
export const Num = ({ x, y, n, first, standing }: { x: number; y: number; n: number; first?: boolean; /** a decision that always holds, not a moment in the sequence */ standing?: boolean }) => <g className={`fs-num ${first ? 'first' : ''} ${standing ? 'standing' : ''}`}><circle cx={x} cy={y} r={11.5} /><text x={x} y={y + 4.6} textAnchor="middle">{n}</text></g>

export const Way = ({ d, id }: { d: string; id: string }) => <path className="fs-way" d={d} markerEnd={`url(#${id})`} />
export const Head = ({ id }: { id: string }) => <defs><marker id={id} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 .5 7.5 4 0 7.5z" fill="var(--ink-3)" /></marker></defs>

/** Five blocks of 4, 4, 4, 4 and 2 MB. `have` of them are solid. */
export const Blocks = ({ x, y, s = 13, have = 5, tone = 'var(--lap)' }: { x: number; y: number; s?: number; have?: number; tone?: string }) => <g>{[0, 1, 2, 3, 4].map(i => <rect key={i} x={x + i * (s + 3) + .75} y={y + .75} width={(i === 4 ? s / 2 : s) - 1.5} height={s - 1.5} rx={2.5} fill={i < have ? tone : 'none'} stroke={i < have ? tone : 'var(--ink-3)'} strokeWidth={1.5} strokeDasharray={i < have ? undefined : '3 2.5'} />)}</g>

export const Laptop = ({ x, y }: { x: number; y: number }) => <g><rect className="fs-device" x={x + 10} y={y} width={104} height={68} rx={7} /><path className="fs-device" d={`M${x} ${y + 68}h124l-7 9h-110z`} /></g>
export const Phone = ({ x, y }: { x: number; y: number }) => <g><rect className="fs-device" x={x} y={y} width={54} height={92} rx={9} /><path d={`M${x + 20} ${y + 84}h14`} stroke="var(--ink-3)" strokeWidth={2} strokeLinecap="round" /></g>
/** Lines of a table. */
export const Rows = ({ x, y, w, n }: { x: number; y: number; w: number; n: number }) => <g>{Array.from({ length: n }, (_, i) => <rect key={i} className="fs-row" x={x} y={y + i * 11} width={w - (i * 37 % 23)} height={6} rx={3} />)}</g>
