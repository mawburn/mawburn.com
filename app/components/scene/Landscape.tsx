import { memo } from 'react'

/** One layer drawn by scripts/ridges, transparent above its trees. */
function Ridge({ layer }: { layer: number }) {
  const src = (width: number) => `/images/ridges/ridge-${layer}-${width}.webp`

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

/** Sky, mountain, ridges and weather, back to front. scene.css places, lights and moves them. */
export const Landscape = memo(function Landscape() {
  return (
    <div className="scene-sky" aria-hidden="true">
      <div className="air air-gold" />
      <div className="air air-day" />
      <div className="air air-copper" />
      <div className="air air-dawn" />
      <div className="air air-snow" />
      <div className="air air-night" />
      <div className="air air-moonless" />
      <div className="stars" />
      <div className="stars stars-faint" />
      <div className="air air-veil" />
      <div className="afterglow" />
      <div className="glow" />
      <div className="disc sun" />
      <div className="disc moon">
        <div className="moon-dark" />
        <div className="moon-lit">
          <div />
        </div>
      </div>
      <div className="mountain">
        <img src="/images/ridges/helens-right.webp" width={1000} height={194} alt="" />
        <img src="/images/ridges/helens-left.webp" width={1000} height={194} alt="" />
      </div>
      <div className="cloud cloud-lit">
        <div />
      </div>
      <div className="cloud cloud-dark">
        <div />
      </div>
      <div className="scene-ridges">
        <div className="city-glow" />
        <Ridge layer={1} />
        <Fog bank="warm" />
        <img
          className="city"
          src="/images/ridges/city-lights.svg"
          width={2560}
          height={640}
          alt=""
        />
        <Fall kind="snow snow-far" />
        <Ridge layer={2} />
        <Fog bank="sage" />
        <Fog bank="thick" />
        <div className="spill" />
        <Ridge layer={3} />
        <div className="dusting dusting-3" />
        <Fog bank="wisp" />
        <Ridge layer={4} />
        <div className="dusting dusting-4" />
        <Fog bank="near" />
        <Fog bank="low" />
        <div className="gloom" />
        <Fall kind="rain" />
        <Fall kind="snow" />
        <Ridge layer={5} />
        <div className="dusting dusting-5" />
      </div>
    </div>
  )
})
