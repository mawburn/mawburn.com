# mawburn.com

[![Tests](https://github.com/mawburn/mawburn.com/actions/workflows/test.yml/badge.svg)](https://github.com/mawburn/mawburn.com/actions/workflows/test.yml)
[![Cloudflare Deploy](https://img.shields.io/website?url=https%3A%2F%2Fmawburn.com&label=Cloudflare%20deploy&logo=cloudflare)](https://mawburn.com)

A personal portfolio site with blog built using modern web technologies.

## Tech Stack

- **React Router v7** (renamed from Remix) - Full-stack React framework
- **TailwindCSS v4** - Utility-first CSS framework
- **Charcoal and amber design** - a drawn view of the real hills in natural colors, a small warm palette for everything else, self-hosted National Park typeface (JetBrains Mono for code)
- **TypeScript** - Type-safe JavaScript
- **Vitest** - Fast unit testing framework
- **Cloudflare Workers** - Edge deployment platform

## Development

```bash
pnpm install
pnpm dev
```

## Caching

Cloudflare Workers Caching is enabled in `wrangler.jsonc`. Cache hits can be served before the Worker runs. Public response TTLs live in `app/utils/cache.ts` and are applied by the React Router routes; error responses are marked `no-store` in `workers/app.ts`. The cache is separate from the manual Workers Cache API (`caches.default`).

Static files get their TTLs from `public/_headers`. Cloudflare applies every rule that matches a file and joins the values, so each file must match only one rule with `Cache-Control`. Only names with a content hash and fonts are cached for good: the pictures are redrawn under the same names.

After deploying, request the same URL twice and inspect `Cf-Cache-Status` (`MISS` then `HIT` on a warm cache):

```bash
curl -sD - -o /dev/null https://mawburn.com/blog
curl -sD - -o /dev/null https://mawburn.com/blog
```

Test against the deployed custom domain: local development does not prove edge cache hits. Caching is public-only; revisit the policies before adding authenticated or visitor-specific responses. Cloudflare bills cached requests at the standard Workers request rate, including static asset requests when Workers Caching is enabled.

## Writing a blog post

```bash
pnpm new-post "My post title" --category engineering --tags "react,typescript"   # scaffolds content/blog/YYYY-MM-DD-slug.md + OG images
# write the post, replace the TODO excerpt/tags
pnpm dev                                                 # preview at /blog/<slug>
pnpm validate-posts                                      # frontmatter, filename, image checks (also run by CI and `pnpm build`)
```

Frontmatter: `title`, `date` (`'YYYY-MM-DD HH:mm'`, must match the filename), `excerpt` (becomes the meta description, 50–160 chars ideal), `category` (exactly one id from `content/blog/categories.json`; drives the filter buttons on `/blog`), `tags`, optional `image` and `updated`. Other commands:

- `pnpm og-image [slug]` generates branded `{slug}.webp` (1200x630) plus `-twitter` and `-small` variants for posts without an image. `--force` regenerates all, `--default` rebuilds `og-two-mountains.webp`.
- `node scripts/favicon.mjs` redraws the site icon (`favicon.svg` and `favicon.ico`).
- Posts are bundled at build time, so publishing means committing and deploying (`pnpm deploy`).

New posts appear automatically in the blog list, home page "Recent writing", `sitemap.xml`, `rss.xml` and `llms.txt`.

## Side projects

The home page lists the three most recently updated projects from the feed of burnett.ninja (`app/utils/side-projects.ts`). Updates there show up here within about an hour, without a deploy. When the feed can't be read, the section is left out.

## Design and theming

Design tokens live in the `@theme` block of `app/app.css`; Tailwind's default colors are switched off, so only the site's palette exists. Every page uses the same outer edges (`wrap`). Inner pages use `page-grid`: titles, headings and dates on the left, a reading column on the right.

The site is dark. Only blog routes (`BlogShell`) offer a light theme, in the palette's cream and ink. The toggle sets or removes `dark` on the blog wrapper, and one rule in `app/app.css` then gives the color tokens their light values, so components need no `dark:` classes and other pages never read `localStorage.theme`. Blog post text is styled in `app/markdown.css`.

The picture on the home page is `ForestScene` with `app/scene.css`: a view north-east over five drawn ridges to Mount St. Helens and, 22 degrees to its right, Mount Adams, with the top of Mount Rainier over the left shoulder of Mount St. Helens, seen from Portland's west hills. Their outlines, the skylines of the hills in between and the city follow elevation data and the map, on the one scale in `scripts/ridges/view.mjs`; only the trees are invented. It is shown at Portland's current time and in its current weather. The sun rises on the right and sets on the left, further out in winter and higher in summer. The moon has its real position, phase and tilt, and lights the night accordingly. The time stays beside the sun by day and the moon by night. Under the time at night stands the phase of the moon, or the next moonrise while it is down. Its colors are natural: blue with distance, evergreen closer by, gray in bad weather, and darkening towards the viewer down to the page's own charcoal. The city lights come on after dark: North and Northeast Portland and Vancouver, placed from the map in `lights.mjs`, in the white, amber, red, green and blue of real lamps. The farther ones twinkle a little, and now and then someone turns the lights of a home on or off. Gusts of wind cross the nearer trees from time to time. The clouds differ from visit to visit: the browser picks from three drawings of each kind. The more of the sky they cover, the darker the land gets. By day the same gap shows roofs, the Willamette and the Fremont Bridge, all at their real places. After dark the bridge stands out in white light. The city's White Stag sign, its neon and hundreds of little bulbs lit after dark, points to the city on this side of the river. Small names mark what else is in view, and an arrow at that edge where Mount Hood is. A dotted ring and a soft glow mark a sun or moon behind them, and a dotted line the mountains lost in haze. A light dusting of snow stays on the trees for as long as `/weather.json` reports `snowCover`, also under a clear sky.

- `app/components/scene/sky-view.ts` turns the position of the sun (`app/utils/sky.ts`), the moon (`app/utils/moon.ts`) and the weather into a few CSS custom properties and data attributes. `scene.css` does all the drawing and moving from there.
- The page's loader puts the weather in the HTML, which is therefore cached for only half an hour, and does not wait more than 1.5 seconds for it. The HTML contains no time: a small inline script, made from the source of those same functions, sets the sky before the first paint. They must therefore stay self-contained: no imports, no outside constants, no inner functions.
- The browser fetches `/weather.json` after loading and every 15 minutes while the tab is visible, and keeps the last weather when that fails. Without any weather the sky is clear and only the time is shown.
- The same answer carries the National Weather Service's forecast for downtown Portland and the measured air quality from AirNow. `PortlandWeather`, at the bottom of the home page, puts the current weather, the wind, the air quality and that forecast in words, and is left out when neither is available.
- `app/components/scene/home-lights.ts` switches the lamps of some homes, which are in `home-lamps.ts` instead of the drawn lights. Each has its own random times, and more are dark late at night.
- The dusting is drawn on the same trees as the ridges, as `hill-*-snow.webp`: masks that `scene.css` fills with the color of the hour. They load only when there is snow.
- `app/components/scene/clouds.ts` moves clouds, fog and rain with the measured wind: to the right when it blows from the north-west, to the left from the south-east. Clouds also shrink towards the horizon when it blows from behind the viewer, the south-west, and come closer when it blows from the north-east. It changes the playback rate of their CSS animations, because a new duration would make them jump.
- `scene.css` and `app/components/scene/skylines.ts`, the dotted lines, take numbers from the drawings through `scripts/ridges`.
- Clouds, fog, rain and snow loop with CSS transforms, pause off-screen or on request, and stand still for `prefers-reduced-motion`.

The nearest ridge is exactly the page's background color. The treeline in the footer is the next ridge closer.

```bash
node scripts/ridges/index.mjs   # redraws public/images/ridges/, app/scene-light.css and generated code in app/components/scene/, prints the color tokens
node scripts/portrait.mjs       # cuts the backdrop out of the portrait
```

Files in `public/images` are cached by browsers for a year, so give a changed image a new name once it has been deployed.

The GitHub activity graph on the home page is read on the server from GitHub's public contributions page (`app/utils/github-contributions.ts`, no token). If GitHub is unreachable or changes its markup, the section is left out.

## Project Structure

```
app/
├── layouts/site.tsx    # Shared frame (SiteFrame) around page routes
├── components/         # ForestScene, SiteFrame, PageHeader, PageSection, BlogShell, Navigation, Footer, ...
├── routes/             # home, about, contact, resume, blog, blog.post + sitemap/rss/robots/llms/weather resources
├── utils/              # blog-config, cache policies, seo (pageMeta/canonicalLink), structuredData
└── __tests__/          # test suite
scripts/                # new-post, validate-posts, og-image, portrait, ridges/ (plain Node ESM)
content/blog/           # Markdown posts with frontmatter
public/images/          # Post images, og-two-mountains.webp, portrait, ridges/ (WebP)
```
