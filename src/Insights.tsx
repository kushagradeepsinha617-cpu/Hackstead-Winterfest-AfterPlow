import { ArrowRight, ArrowDown, ArrowUp, Clock3, Accessibility, TimerReset } from 'lucide-react'
import { clock, end, frameAt, names, type Ramp, type Result } from './simulation'

type Outcomes = { a: Result; b: Result }
export function RouteHistory({ result, route, label }: { result: Result; route: Ramp; label: string }) {
  const data = result.routes[route]
  return <div className="history">
    <h4>{label}</h4>
    <div className="strip" aria-hidden="true">
      {result.frames.map((frame, i) => {
        const next = result.frames[i + 1]?.time ?? end
        return <span key={frame.time} className={frame.connected[route] ? 'available' : 'blocked'}
          style={{ width: (next - frame.time) / end * 100 + '%' }}/>
      })}
    </div>
    <dl>
      <div><dt>First opens</dt><dd>{clock(data.first)}</dd></div>
      <div><dt>Blocked again</dt><dd>{data.closures.map(clock).join(', ') || '—'}</dd></div>
      <div><dt>Stays open from</dt><dd>{clock(data.sustained)}</dd></div>
    </dl>
  </div>
}

export function Journey({ a, b, route, time }: Outcomes & { route: Ramp; time: number }) {
  const maya = route === 'east'
  return <div className="journey">
    <h3>{maya ? <Accessibility/> : <Clock3/>}{maya ? 'Maya’s journey' : 'West Stop journey'}</h3>
    <p>{maya ? 'Maya uses a wheelchair. Her building has lost heat, and she needs East Ramp to reach the warming center.' :
      'Passengers arriving at West Stop need West Ramp to reach the warming center.'}</p>
    <div className="history-grid">{[a, b].map((result, i) => {
      const open = frameAt(result, time).connected[route]
      return <div key={i}>
        <RouteHistory route={route} result={result} label={i ? 'B · Revised schedule' : 'A · Original schedule'}/>
        <p className={open ? 'good' : 'bad'}>{clock(time)} · {names[route]} {open ? 'is open' : 'is blocked'}</p>
      </div>
    })}</div>
  </div>
}

export function Comparison({ a, b }: Outcomes) {
  const diff = b.disconnected - a.disconnected
  return <section className="sheet outcomes" aria-labelledby="outcome-title">
    <header><h2 id="outcome-title">Full scenario results</h2><span>08:00 – 08:40</span></header>
    <div className="total">
      <strong>{a.disconnected} <ArrowRight/> {b.disconnected}</strong>
      <span className={diff === 0 ? 'tie' : diff < 0 ? 'better' : 'worse'}>
        {diff === 0 ? 'No change' : <>{diff < 0 ? <ArrowDown/> : <ArrowUp/>}{Math.abs(diff)} {diff < 0 ? 'fewer' : 'more'}</>}</span>
    </div>
    <p className="metric"><TimerReset/> Disconnected journey-minutes</p>
    <table>
      <thead><tr><th>Measure</th><th>Original</th><th>Revised</th></tr></thead>
      <tbody>
        <tr><th>Repeat clearing jobs</th><td>{a.repeats}</td><td>{b.repeats}</td></tr>
        <tr><th>Routes open at 08:40</th><td>{a.available}/2</td><td>{b.available}/2</td></tr>
        <tr><th>Maya’s first opening</th><td>{clock(a.routes.east.first)}</td><td>{clock(b.routes.east.first)}</td></tr>
        <tr><th>Maya’s lasting access</th><td>{clock(a.routes.east.sustained)}</td><td>{clock(b.routes.east.sustained)}</td></tr>
      </tbody>
    </table>
    <p className="footnote">Each minute a route is blocked adds one journey-minute. Both routes count equally.</p>
  </section>
}
