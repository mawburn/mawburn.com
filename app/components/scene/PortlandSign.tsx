import type { CSSProperties } from 'react'

/** The words as pen lines. Their bulbs sit along the line. */
const PORTLAND =
  'M7-25Q5-12 4 1M-1-20C2-29 20-32 20-22C20-14 11-11 6-12' +
  'M27-13C19-14 17 0 23 0C30 0 32-12 26-13C28-9 32-10 35-13Q35-6 33 0M34-6C36-11 39-14 43-12' +
  'M50-23Q48-10 48-4C48 1 52 0 54-3M43-14H54M61-28Q58-12 58-4C58 1 62 0 64-3' +
  'M76-10C71-16 64-9 65-4C66 2 73 0 76-10Q74-4 75-1C77 1 79-2 80-4' +
  'M83-13Q83-6 81 0M82-5C85-12 93-17 92-9Q90-4 91-1C93 1 95-2 96-4' +
  'M107-10C102-16 95-9 96-4C97 2 104 0 107-10M111-28Q107-12 106-4C106 1 110 0 112-3'

const OREGON =
  'M14-25C3-27-2-2 8 0C19 1 24-24 14-25M27-13Q27-6 25 0M26-6C28-12 32-14 35-12' +
  'M38-6C44-6 47-13 42-13C36-13 35 0 41 0Q45 0 48-4' +
  'M61-10C56-16 49-9 50-4C51 2 58 0 61-10Q59 2 57 6C54 11 49 9 51 5Q54 2 64-3' +
  'M71-13C64-13 63 0 69 0C76 0 78-13 71-13C73-10 77-10 80-13Q80-6 78 0' +
  'M79-5C82-12 90-17 89-9Q87-4 88-1C90 1 92-2 93-4'

const STATE =
  'M9 34 22 35Q25 43 32 42L43 40H62L75 38H105Q108 43 112 46L104 62Q104 65 106 67V100H6L2 87Q7 74 6 62Z'

const SCAFFOLD =
  'M16 37V100M31 43V100M46 41V100M61 41V100M76 39V100M91 39V100M7 52H107M6 64H104M4 76H106M4 88H106'

const STAG_BODY =
  'M74 13 66 7.5C63 9 63 16 56 19 49 22 40 19 34 22 29 24 30 28 26 30L27 35Q33 35 37 30' +
  'Q47 33 56 29L62 26C65 22 63 17 67 15Z'

const STAG_LINES =
  'M74 13 66 7.5C63 9 63 16 56 19 49 22 40 19 34 22 29 24 30 28 26 30L19 31 12 37' +
  'M37 30Q33 35 27 35L20 39M37 30Q47 33 56 29L66 32 62 38M58 28 62 26 73 27 78 32' +
  'M62 26C65 22 63 17 67 15L74 13M34 22 29 18' +
  'M65 7.5C57 7 52 2 53-5M57.5 4.5 59-3M67.5 8C72 4 72-1 69-5M71.5 1 76-2'

/** Along the arrow, from the sign to its head. */
const BULBS = [
  [86, 26],
  [95.6, 26],
  [105.1, 26],
  [114.4, 28.4],
  [122, 34.1],
  [126.7, 42.3],
  [128, 51.7],
  [128, 61.3],
  [128, 70.8],
  [128, 80.4],
]

const inTurn = (turn: number) => ({ '--turn-on': turn }) as CSSProperties

/** One word: the green tube around it, the trough, and the bulbs in it. */
function Word({ line, transform }: { line: string; transform: string }) {
  return (
    <g transform={transform}>
      <path className="word-edge" d={line} />
      <path className="word-trough" d={line} />
      <path className="word-glow" d={line} />
      <path className="word-bulbs" d={line} />
    </g>
  )
}

/**
 * Points out the city on this side of the river with the White Stag sign, unlit by day, and from
 * dusk with its neon and its bulbs on. The real one also names Old Town, which is out of view here.
 * The arrow's bulbs light one after the other. Styles are in scene-sign.css.
 */
export function PortlandSign() {
  return (
    <svg className="portland-sign" viewBox="0 -8 138 112" aria-hidden="true">
      <defs>
        <pattern
          id="portland-sign-stripes"
          width="2.6"
          height="2.6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(40)"
        >
          <path className="stag-stripe" d="M1.3 0V2.6" />
        </pattern>
      </defs>
      <path className="sign-scaffold" d={SCAFFOLD} />
      <path className="sign-edge" d={STATE} />
      <path className="sign-state" d={STATE} />
      <g transform="translate(13 1) scale(.84)">
        <path className="sign-edge" d={STAG_LINES} />
        <path className="stag-body" d={STAG_BODY} />
        <path fill="url(#portland-sign-stripes)" d={STAG_BODY} />
        <path className="stag-tube" d={STAG_LINES} />
        <path className="stag-core" d={STAG_LINES} />
      </g>
      <Word line={PORTLAND} transform="translate(13 72) rotate(-7) scale(.77 .72)" />
      <Word line={OREGON} transform="translate(26 93.5) rotate(-7) scale(.74 .72)" />
      <g className="sign-arrow">
        {BULBS.map(([x, y], turn) => (
          <circle key={turn} cx={x} cy={y} r="2.5" style={inTurn(turn)} />
        ))}
        <path d="M120 91H136L128 102Z" style={inTurn(BULBS.length)} />
      </g>
    </svg>
  )
}
