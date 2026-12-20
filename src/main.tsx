import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Accessibility, ArrowDown, ArrowRight, Check, CircleHelp, Clock3, Github, MapPin, CirclePlay, Settings2, Snowflake, Sparkles, Truck, X } from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import './style.css'
import { clock, crewAt, deposits, duration, explain, names, original, recommend, simulate, slots, type Deposit, type Plan, type Ramp } from './simulation'
import { Neighborhood } from './Neighborhood'
import { Timeline } from './Timeline'
import { Comparison, Journey } from './Insights'

const github = 'https://github.com/kushagradeepsinha617-cpu/Hackstead-Winterfest-AfterPlow'
const landing: Record<Deposit, string> = { east: 'East Ramp', west: 'West Ramp', both: 'Both ramps', neither: 'Neither ramp' }
type Panel = 'about' | 'suggest' | Ramp

function App() {
  const [time, setTime] = useState(12)
  const [playing, setPlaying] = useState(false)
  const [follow, setFollow] = useState(false)
  const [deposit, setDeposit] = useState<Deposit>('east')
  const [custom, setCustom] = useState<Plan | null>(null)
  const [panel, setPanel] = useState<Panel | null>(null)
  const [resetId, setResetId] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const editor = useRef<HTMLElement>(null)
  const a = useMemo(() => simulate(original, deposit), [deposit])
  const { best, count } = useMemo(() => recommend(deposit), [deposit])
  const b = useMemo(() => custom === null ? best : simulate(custom, deposit), [best, custom, deposit])
  const suggested = JSON.stringify(b.jobs) === JSON.stringify(best.jobs)
  const advice = explain(a, best)
  const active = crewAt(b, time)

  function edit(slot: number, value: Ramp | '') {
    setPlaying(false)
    const next = b.jobs.filter(job => job.start !== slot)
    if (value) next.push({ start: slot, ramp: value })
    setCustom(next)
  }
  function reset() {
    setPlaying(false)
    setTime(0)
    setFollow(false)
    setCustom(null)
    setDeposit('east')
    setResetId(i => i + 1)
  }
  function show(next: Panel) {
    setPlaying(false)
    setPanel(next)
  }
  useEffect(() => {
    if (panel && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [panel])
  function close() {
    dialog.current?.close()
    setPanel(null)
  }

  return <>
    <a className="skip" href="#simulation">Skip to simulator</a>
    <header className="topbar"><div className="shell bar-inner">
      <a className="brand" href="./" aria-label="AfterPlow home">
        <span className="mark"><Snowflake strokeWidth={2.5}/></span>AfterPlow
      </a>
      <span className="brand-desc">Winter response simulator</span>
      <nav aria-label="Project">
        <button onClick={() => show('about')}><CircleHelp/> How it works</button>
        <a className="demo-link" href="./AfterPlow.mp4" target="_blank" rel="noreferrer" aria-label="Watch demo"><CirclePlay/><span>Watch demo</span></a>
        <a href={github} target="_blank" rel="noreferrer" aria-label="Source on GitHub"><Github/></a>
      </nav>
    </div></header>
    <main id="simulation" className="shell">
      <section className="intro">
        <div>
          <p className="eyebrow"><MapPin/> Northfield <span>·</span> Fictional scenario</p>
          <h1>Compare clearing schedules</h1>
          <p>One plow, one sidewalk crew. Can Maya still reach the warming center after the plow passes?</p>
        </div>
        <div className="actions">
          <button className="btn" aria-pressed={follow} onClick={() => setFollow(!follow)}><Accessibility/>{follow ? 'Following Maya' : 'Follow Maya'}</button>
          <button className="btn primary" onClick={() => {
            editor.current?.scrollIntoView({ block: 'start' })
            editor.current?.focus({ preventScroll: true })
          }}><Settings2/> Edit schedule</button>
        </div>
      </section>
      <section aria-label="Synchronized maps">
        <div className="maps" key={resetId}>
          <Neighborhood letter="A" result={a} time={time} follow={follow} suggested={false} inspect={show}/>
          <Neighborhood letter="B" result={b} time={time} follow={follow} suggested={suggested} inspect={show}/>
        </div>
        <Timeline time={time} setTime={setTime} playing={playing} setPlaying={setPlaying} reset={reset}/>
        {follow && <div className="sheet follow"><p className="trace-key">The blue dot traces Maya’s route as far as she can go at the selected time.</p><Journey a={a} b={b} time={time} route="east"/></div>}
      </section>
      <div className="analysis">
        <section className="sheet editor" ref={editor} tabIndex={-1} aria-labelledby="edit-title">
          <header>
            <h2 id="edit-title">Crew schedule</h2>
            <button className="suggest" onClick={() => show('suggest')}><Sparkles/> Suggest schedule</button>
          </header>
          <p className="byline"><Clock3/> One crew · {duration} minutes per job</p>
          <table>
            <thead><tr><th>Start</th><th>A · Original</th><th>B · Revised</th></tr></thead>
            <tbody>{slots.map(start => {
              const job = b.jobs.find(j => j.start === start)
              return <tr key={start} className={active?.start === start ? 'active' : ''}>
                <th scope="row">{clock(start)}</th>
                <td>{names[original.find(job => job.start === start)!.ramp]}</td>
                <td><select value={job?.ramp ?? ''} aria-label={'Crew job at ' + clock(start)}
                  onChange={e => edit(start, e.target.value as Ramp | '')}>
                  <option value="east">East Ramp</option>
                  <option value="west">West Ramp</option>
                  <option value="">Idle</option>
                </select></td>
              </tr>
            })}</tbody>
          </table>
          <div className="landing">
            <label htmlFor="landing"><Truck/> 08:15 plow deposits snow on</label>
            <select id="landing" value={deposit} onChange={e => {
              setPlaying(false)
              setDeposit(e.target.value as Deposit)
            }}>
              {Object.keys(deposits).map(key => <option key={key} value={key}>{landing[key as Deposit]}</option>)}
            </select>
          </div>
          <p className="footnote" role="status">{suggested ? 'B shows the suggested schedule.' : 'B shows your edits.'} Snow placement applies to both maps.</p>
        </section>
        <Comparison a={a} b={b}/>
      </div>
      <section className="takeaway">
        <Sparkles/><div><h2>Why this order?</h2><p>{advice.pass} {advice.instruction} {advice.access} {suggested ? advice.delta : 'Select Suggest schedule to compare this order with your edits.'}</p></div>
      </section>
    </main>
    <footer className="shell"><span>AfterPlow · Hackstead Winterfest</span>
      <a href="./AfterPlow-Judges-Under-3-Min.mp4" target="_blank" rel="noreferrer"><CirclePlay/>Under 3 min for judges (2:52)</a><span>Simulation only · All locations and travel conditions are fictional.</span></footer>
    <dialog ref={dialog} aria-labelledby="dialog-title" onClose={() => setPanel(null)}
      onClick={e => { if (e.target === dialog.current) close() }}>
      <section className="modal">
        <header><h2 id="dialog-title">{panel === 'about' ? 'How AfterPlow works' : panel === 'suggest' ? 'Suggested schedule' : panel ? names[panel] : ''}</h2>
          <button className="close" aria-label="Close" onClick={close}><X/></button>
        </header>
        {panel === 'about' && <>
          <p>Maya uses a wheelchair. Her home has lost heat. A crew clears her curb ramp, then a passing plow can bury it again.</p>
          <ol>
            <li><strong>Play both schedules.</strong> Scrub past 08:15 or select the plow marker. The orange truck clears Main Street. The sidewalk crew handles one ramp at a time.</li>
            <li><strong>Follow Maya.</strong> Watch her route and compare first opening, interruption and lasting access. Select any ramp to inspect a journey.</li>
            <li><strong>Edit schedule B.</strong> Change the crew order or the snow landing zone. The original and revised schedules share the same storm.</li>
          </ol>
          <p>After each event, the model checks which origins can reach the warming center using connected step-free paths. It compares {count} schedules by blocked journey-minutes, repeat jobs, time to full restoration and total jobs, in that order.</p>
          <p>Here, time measures modeled route availability. Snow placement is a scenario assumption, and the map is fictional.</p>
          <a href={github} target="_blank" rel="noreferrer">View source and tests <ArrowRight/></a>
        </>}
        {panel === 'suggest' && <>
          <p>{advice.pass} {advice.instruction}</p>
          <div className="proposal">{slots.map(start => {
            const job = best.jobs.find(j => j.start === start)
            return <div key={start}><time>{clock(start)}</time><strong>{job ? 'Clear ' + names[job.ramp] : 'Idle'}</strong></div>
          })}</div>
          <p>{advice.access} {advice.delta} Compared with A, repeat jobs change from {a.repeats} to {best.repeats}.</p>
          <p className="muted">Best of {count} valid assignments. Your current B totals {b.disconnected} disconnected journey-minutes. This suggestion totals {best.disconnected}.</p>
          <button className="btn primary" onClick={() => { setCustom(null); close() }}>
            {suggested ? <Check/> : <ArrowDown/>}{suggested ? 'Already shown in B' : 'Apply to schedule B'}
          </button>
        </>}
        {(panel === 'east' || panel === 'west') && <Journey a={a} b={b} route={panel} time={time}/>}
      </section>
    </dialog>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
