/**
 * Portland by day, at the same places as the lamps of the night (see scripts/ridges/city.mjs):
 * the land, the lamps that burn on dark days and the glints of sunny ones. scene-city.css decides
 * how much of each shows.
 */
export function CityByDay() {
  return (
    <div className="city-by-day">
      <img
        className="city-land"
        src="/images/ridges/portland-by-day.svg"
        width={2560}
        height={208}
        alt=""
      />
      {[1, 2].map(n => (
        <img
          key={n}
          className={`city-lit city-lit-${n}`}
          src={`/images/ridges/portland-by-day-lamps-${n}.svg`}
          width={2560}
          height={208}
          alt=""
        />
      ))}
      <div className="city-glints">
        {[1, 2, 3, 4].map(n => (
          <img
            key={n}
            className={`glint glint-${n}`}
            src={`/images/ridges/portland-glints-${n}.svg`}
            width={2560}
            height={208}
            alt=""
          />
        ))}
      </div>
    </div>
  )
}
