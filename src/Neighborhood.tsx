import { useEffect, useRef, useState } from 'react'
import { Accessibility, BusFront, Check, Flame, Minus, Plus, RotateCcw, X } from 'lucide-react'
import { clock, crewAt, frameAt, names, type Ramp, type Result } from './simulation'
import { renderScene } from './town'

type Props = {
  letter: 'A' | 'B'
  result: Result
  time: number
  follow: boolean
  suggested: boolean
  inspect: (route: Ramp) => void
}

export function Neighborhood({ letter, result, time, follow, suggested, inspect }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [zoom, setZoom] = useState(1)
  const [focus, setFocus] = useState<Ramp>('east')
  const frame = frameAt(result, time)
  const crew = crewAt(result, time)
  useEffect(() => {
    if (canvas.current) renderScene(canvas.current, result, time, follow)
  }, [result, time, follow])
  useEffect(() => {
    if (follow) setFocus('east')
    setZoom(1)
  }, [follow])
  const conflict = result.frames.find(event => event.time > time && event.reblocked.length > 0)
  const plan = letter === 'A' ? 'Original schedule' : 'Revised schedule'
  const side = follow ? 'east' : focus
  const status = (route: Ramp) => frame.connected[route] ? 'Open' : 'Blocked'
  const routeName = (route: Ramp) => route === 'east' ? 'Maya’s home' : 'West Stop'

  return <article className="map-card" aria-label={plan}>
    <header className="map-head">
      <span className={'letter ' + letter}>{letter}</span>
      <h3>{plan}</h3>
      {letter === 'B' && <span className="suggested">{suggested ? 'Suggested' : 'Custom'}</span>}
      {conflict && <button className="conflict" onClick={() => inspect(conflict.reblocked[0])}>
        Closes at {clock(conflict.time)}
      </button>}
      <span className="route-count">{Number(frame.connected.west) + Number(frame.connected.east)}/2 open</span>
    </header>
    <div className="viewport">
      <div className="terrain" style={{ transform: 'scale(' + zoom + ')', transformOrigin: (side === 'east' ? '76%' : '24%') + ' 53%' }}>
        <canvas ref={canvas} role="img" aria-label="Snow clearing map" />
        <span className="poi center"><Flame aria-hidden="true"/>Warming center</span>
        {follow && <span key={frame.connected.east ? 'open' : 'closed'} aria-hidden="true"
          className={'tracer ' + (frame.connected.east ? 'full-trip' : 'to-crossing')}/>}
        <span className="street" style={{left: time < (result.deposit === 'west' ? 14 : 5) ? '50%' : '11%'}}>{frame.road ? 'ROAD CLEAR' : 'MAIN ST'}</span>
        {(['east', 'west'] as Ramp[]).map(route =>
          <div key={route} className={follow && route === 'west' ? 'dim' : ''}>
            <button className={'poi origin ' + route} onClick={() => inspect(route)}
              aria-label={routeName(route) + ' to warming center, ' + status(route) + '. Inspect journey'}>
              {route === 'east' ? <Accessibility/> : <BusFront/>}{routeName(route)}
            </button>
            <button className={'map-ramp ' + route} onClick={() => inspect(route)}
              onFocus={() => { if (zoom > 1 && !follow) setFocus(route) }}
              aria-label={names[route] + ' ' + status(route) + '. Inspect ramp'}>
              <span>{names[route]}</span>
            </button>
          </div>
        )}
      </div>
      <div className="zoom" aria-label={'Map zoom for ' + plan}>
        <button title="Zoom in on the selected ramp" aria-label="Zoom in" disabled={zoom >= 1.75} onClick={() => setZoom(zoom + .25)}><Plus/></button>
        <button title="Zoom out" aria-label="Zoom out" disabled={zoom === 1} onClick={() => setZoom(zoom - .25)}><Minus/></button>
        {zoom > 1 && <button title="Reset zoom" aria-label="Reset zoom" onClick={() => setZoom(1)}><RotateCcw/></button>}
      </div>
      {zoom > 1 && !follow && <button className="other-ramp" onClick={() => setFocus(side === 'west' ? 'east' : 'west')}>
        View {side === 'west' ? 'East' : 'West'} Ramp
      </button>}
    </div>
    <div className="status-row">
      {(['east', 'west'] as Ramp[]).map(route => <button key={route} className={'route ' + (frame.connected[route] ? 'open' : 'closed')}
        onClick={() => inspect(route)}>
        <span className="symbol">{frame.connected[route] ? <Check/> : <X/>}</span>
        {route === 'east' ? 'Maya' : 'West Stop'} <strong>{status(route)}</strong>
      </button>)}
    </div>
    <div className={'event ' + (frame.reblocked.length ? 'alert' : '')}>
      <time>{clock(frame.time)}</time><span>{frame.message}</span>
    </div>
    <div className="sr-only">Road {frame.road ? 'clear' : 'snow-covered'}. {crew ? 'Crew clearing ' + names[crew.ramp] : 'No active job'}.</div>
  </article>
}
