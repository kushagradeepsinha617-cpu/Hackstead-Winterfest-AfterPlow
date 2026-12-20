import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, Truck, ChevronLeft, ChevronRight } from 'lucide-react'
import { clock, end, plow } from './simulation'

type TimelineProps = {
  time: number
  setTime: (minute: number) => void
  playing: boolean
  setPlaying: (play: boolean) => void
  reset: () => void
}

export function Timeline({ time, setTime, playing, setPlaying, reset }: TimelineProps) {
  const [speed, setSpeed] = useState(1)
  const elapsed = useRef(time)
  elapsed.current = time
  useEffect(() => {
    if (!playing) return
    let handle: number
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    const from = elapsed.current
    let previous = -1
    function tick(now: number) {
      const step = Math.min(end, from + (now - start) * speed / 780)
      const next = reduced ? Math.floor(step) : Math.floor(step * 24) / 24
      if (next !== previous) {
        setTime(next)
        previous = next
      }
      if (next === end) setPlaying(false)
      else handle = requestAnimationFrame(tick)
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [playing, speed, setPlaying, setTime])
  function seek(minute: number) {
    setPlaying(false)
    setTime(Math.min(end, Math.max(0, minute)))
  }
  return <section className="timeline" aria-label="Shared simulation timeline">
    <div className="transport">
      <button aria-label="Back one minute" disabled={time === 0} onClick={() => seek(Math.ceil(time) - 1)}><ChevronLeft/></button>
      <button className="play" aria-label={playing ? 'Pause' : 'Play'} onClick={() => {
        if (time === end) setTime(0)
        setPlaying(!playing)
      }}>{playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}</button>
      <button aria-label="Forward one minute" disabled={time === end} onClick={() => seek(Math.floor(time) + 1)}><ChevronRight/></button>
    </div>
    <output className="clock" aria-label="Simulation time" aria-live="off">{clock(time)}</output>
    <div className="scrub">
      <input type="range" aria-label="Simulation time" min="0" max={end} step="1" value={Math.floor(time)}
        aria-valuetext={clock(time)} onChange={e => seek(e.currentTarget.valueAsNumber)}
        style={{ backgroundSize: (Math.floor(time) / end * 100) + '% 4px, 100% 4px' }}/>
      <div className="rail-marks" aria-hidden="true">
        {[10, plow, 25, 35].map(minute => <i key={minute} className={minute === plow ? 'passes' : ''}
          style={{ left: minute / end * 100 + '%' }}/>)}
      </div>
      <div className="ticks">
        <button onClick={() => seek(0)}>08:00</button>
        <button className="pass" style={{ left: plow / end * 100 + '%' }} onClick={() => seek(plow)}><Truck/> 08:15 plow pass</button>
        <button onClick={() => seek(end)}>08:40</button>
      </div>
    </div>
    <div className="playback">
      <select aria-label="Playback speed" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
        {[.5, 1, 2, 4].map(s => <option key={s} value={s}>{s}×</option>)}
      </select>
      <button className="restart" aria-label="Reset simulation" title="Restore original scenario and rewind" onClick={() => { setSpeed(1); reset() }}><RotateCcw/> <span>Reset</span></button>
    </div>
  </section>
}
