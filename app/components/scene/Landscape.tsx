import { memo } from 'react'

import { CityByDay } from './CityByDay'
import { HOME_LAMPS } from './home-lamps'
import { PortlandSign } from './PortlandSign'
import { SKYLINES } from './skylines'
import { Wind } from './Wind'

/** One layer drawn by scripts/ridges, transparent above its trees. */
function Ridge({ layer }: { layer: number }) {
  const src = (width: number) => `/images/ridges/hill-${layer}-${width}.webp`

  return (
    <img
      className={`ridge-${layer}`}
      src={src(2000)}
      srcSet={`${src(2000)} 2000w, ${src(3840)} 3840w`}
      // Phones show a crop of the drawing, for which the small file is sharp enough.
      sizes="(max-width: 860px) 660px, 124vw"
      width={2000}
      height={500}
      alt=""
    />
  )
}

/** Lit from the right, and over it the same mountain lit from the left. */
function Mountain({ name }: { name: string }) {
  return (
    <div className={`mountain ${name}`}>
      <img src={`/images/ridges/${name}-right.webp`} width={800} height={214} alt="" />
      <img src={`/images/ridges/${name}-left.webp`} width={800} height={214} alt="" />
    </div>
  )
}

/**
 * The steady lamps, over them the Fremont Bridge (see scripts/ridges/city.mjs), the layers that
 * twinkle (see scripts/ridges/lights.mjs), and the homes whose lights home-lights.ts turns on and off.
 */
function CityLights() {
  return (
    <div className="city">
      <img src="/images/ridges/portland-lights.svg" width={2560} height={640} alt="" />
      <img
        className="bridge-lit"
        src="/images/ridges/fremont-bridge-lit.svg"
        width={2560}
        height={208}
        alt=""
      />
      {[1, 2, 3, 4].map(n => (
        <img
          key={n}
          className={`twinkle twinkle-${n}`}
          src={`/images/ridges/portland-lights-twinkle-${n}.svg`}
          width={2560}
          height={256}
          alt=""
        />
      ))}
      <svg className="home-lights" viewBox="0 0 2560 640">
        {Object.entries(HOME_LAMPS).map(([color, lamps]) => (
          <g key={color} style={{ fill: `var(--lamp-${color})` }}>
            {lamps.map(([x, y, width, strength]) => (
              <circle key={`${x} ${y}`} cx={x} cy={y} r={width / 2} fillOpacity={strength} />
            ))}
          </g>
        ))}
      </svg>
    </div>
  )
}

/**
 * Shown in the weather they belong to (see scene.css); clouds.ts picks one of their drawings. Two
 * copies take turns, so that clouds can keep coming closer or going away.
 */
function Clouds({ kind }: { kind: string }) {
  return (
    <div className={`cloud cloud-${kind}`} data-kind={kind}>
      <div className="cloud-copy">
        <div />
      </div>
      <div className="cloud-copy">
        <div />
      </div>
    </div>
  )
}

/** Marks the place of a sun or moon that clouds hide. */
function Ring({ of }: { of: 'sun' | 'moon' }) {
  return (
    <div className={`veiled ${of}-ring`}>
      <svg className="dots" viewBox="0 0 100 100">
        <path d="M50 2a48 48 0 0 1 0 96a48 48 0 0 1 0-96" />
      </svg>
    </div>
  )
}

/** Marks the outline of a mountain that is lost in haze. */
function Skyline({ name }: { name: 'st-helens' | 'mt-adams' | 'mt-rainier' }) {
  return (
    <svg className={`dots skyline ${name}`} viewBox={SKYLINES.viewBox}>
      <path d={SKYLINES[name]} />
    </svg>
  )
}

/** Drifts sideways while the element inside it rises and falls. */
function Fog({ bank }: { bank: string }) {
  return (
    <div className={`fog fog-${bank}`}>
      <div />
    </div>
  )
}

function Fall({ kind }: { kind: string }) {
  return (
    <div className={`fall ${kind}`}>
      <div>
        <div />
      </div>
    </div>
  )
}

/**
 * What there is to see, in front of the picture. scene.css has the place of each. Mount Hood stands
 * at 102 degrees, 60 to the right of the middle, so no screen is wide enough for it.
 */
export function PlaceNames() {
  return (
    <>
      <p>
        <span className="sr-only">In view: </span>
        <span className="place-name mt-rainier">Mount Rainier</span>
        <span className="sr-only">, </span>
        <span className="place-name st-helens">Mount St. Helens</span>
        <span className="sr-only">, </span>
        <span className="place-name mt-adams">Mount Adams</span>
        <span className="sr-only">, </span>
        <span className="place-name landmark forest-park">Forest Park</span>
        <span className="sr-only">, Portland</span>
        <span className="landmark-more">
          <span className="sr-only">, </span>
          <span className="place-name landmark vancouver">Vancouver, WA</span>
          <span className="sr-only">, </span>
          <span className="place-name landmark willamette">Willamette</span>
          <span className="sr-only"> and </span>
          <span className="place-name landmark fremont-bridge">Fremont Bridge</span>
        </span>
        <span className="sr-only">. Out of view to the right: </span>
        <span className="place-name mt-hood">
          Mount Hood
          <svg viewBox="0 0 20 10" aria-hidden="true">
            <path d="M1 5H18M14 1L18 5L14 9" />
          </svg>
        </span>
      </p>
      <PortlandSign />
    </>
  )
}

/** Sky, mountains, ridges and weather, back to front. scene.css places, lights and moves them. */
export const Landscape = memo(function Landscape() {
  return (
    <div className="scene-sky" aria-hidden="true">
      <div className="air air-gold" />
      <div className="air air-day" />
      <div className="air air-copper" />
      <div className="air air-dawn" />
      <div className="air air-gray" />
      <div className="air air-night" />
      <div className="air air-moonless" />
      <div className="stars" />
      <div className="stars stars-faint" />
      <div className="air air-veil" />
      <div className="afterglow" />
      <div className="glow" />
      <div className="heavens">
        <div className="disc sun" />
        <div className="disc moon">
          <div className="moon-dark" />
          <div className="moon-lit">
            <div />
          </div>
        </div>
      </div>
      <Clouds kind="deck" />
      <Mountain name="mt-rainier" />
      <Mountain name="mt-adams" />
      <Mountain name="st-helens" />
      <Clouds kind="few" />
      <Clouds kind="scattered" />
      <Clouds kind="broken" />
      <Clouds kind="ragged" />
      <div className="heavens">
        <Ring of="sun" />
        <Ring of="moon" />
      </div>
      <Skyline name="mt-rainier" />
      <Skyline name="mt-adams" />
      <Skyline name="st-helens" />
      <div className="scene-ridges">
        <div className="city-glow" />
        <Ridge layer={1} />
        <Fog bank="far" />
        <CityByDay />
        <CityLights />
        <Fall kind="snow snow-far" />
        <Ridge layer={2} />
        <Fog bank="mid" />
        <Fog bank="thick" />
        <div className="spill" />
        <Ridge layer={3} />
        <div className="dusting dusting-3" />
        <Fog bank="wisp" />
        <Wind layer={4} />
        <Ridge layer={4} />
        <div className="dusting dusting-4" />
        <Fog bank="near" />
        <Fog bank="low" />
        <div className="gloom" />
        <Fall kind="rain" />
        <Fall kind="snow" />
        <Wind layer={5} />
        <Ridge layer={5} />
        <div className="dusting dusting-5" />
      </div>
    </div>
  )
})
