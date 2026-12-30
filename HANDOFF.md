# Handoff: The 3AM Atlas

For the Claude session on Goody's home computer. Read this first, then carry on from "What is left".

## The two repos

| Repo | What it is | Where it is live |
| --- | --- | --- |
| `GoodyGuy/Mady-Wesbite-Working` | The real site (yes, the repo name has a typo). `site/` is published by Netlify on every push to `main`. | https://3amatlas.netlify.app |
| `GoodyGuy/3am-atlas-designs` | Sixteen design options for Mady to choose from. Published by GitHub Pages from the branch `gh-pages`. | https://goodyguy.github.io/3am-atlas-designs/ |

The options are previews. They run on a copy of the real site's engine and content and never touch the live site.

## Put both in one folder

The home folder is already a clone of the real site's repo. The designs repo goes inside it (the real repo ignores that folder).

1. Look before pulling. If `git status` shows changes, or `git log origin/main..HEAD` shows commits that were never pushed, keep them: commit them on a branch such as `home-before-pull` and tell Goody. Never reset or overwrite them.

```
git fetch origin
git status
git log --oneline origin/main..HEAD
```

2. Then pull, and clone the designs inside:

```
git switch main
git pull --ff-only origin main
npm install
git clone https://github.com/GoodyGuy/3am-atlas-designs.git
cd 3am-atlas-designs/builder
npm install
```

If `3am-atlas-designs` is already there, run `git pull --ff-only origin main` inside it instead of cloning.

## The real site

- Run it: `npm run dev`, then http://localhost:5173
- Test it: `node tools/smoke.mjs` while it is running (needs Chrome). Every line should say PASS.
- Mady edits the content herself in Pages CMS; her edits arrive as commits on `main`, so always pull before working. Her saves end with "(via Pages CMS)" and go live with the next push or when she presses Publish there. `README.md` has the details.
- `site/js/home.js` is the map page, `site/js/tilt.js` the 3D street view, `site/js/mapstyle.js` the map colours.
- Add `[skip netlify]` to a commit message when nothing in `site/` changed.

## The design options

Needs Python 3 with Pillow and numpy (`pip install pillow numpy`), and Node.

- `core/` and the folders `1/` to `16/` are **built files**. Do not edit them. Edit `builder/themes/N/` and build again.
- Everything is made by `builder/mksite.py`:

```
cd 3am-atlas-designs/builder
python mksite.py core          # copy the engine and content from the real site, with the designs' hooks added
python mksite.py 9             # build option 9 (any numbers, or all: 1 2 3 … 16)
npm run serve                  # http://localhost:5180/9/
```

- One design is `theme.py` (the page below the map), `theme.css`, `theme.js` (colours, globe, behaviour) and `files/`.
- After changing the real site's `site/`, run `core` and then every option, or they keep the old engine.
- The 3D parts are in `builder/3d/`: `kit3d.js` (the stage all 3D globes share), `toys.js` (a small landmark per city), `landmarks.js` (the attractions that stand on option 9's street map, in metres, at their real coordinates). After changing `three-entry.js` run `npm run three`.
- `python front.py` rebuilds the front page. `node tests/cap.mjs 9` takes the pictures and `python mkpdf.py 9` makes the PDF.

Tests, run from `builder/` while `npm run serve` is running:

```
node tests/suite.mjs 9         # the whole walk through one option, computer and phone
node tests/chain.mjs 9         # globe pin, city pin, street pin, card
node tests/chain-ios.mjs 9     # the same in Safari's engine (first: npx playwright install webkit)
node tests/maplinks.mjs 9      # every "Open the map" button
node tests/tilt.mjs http://localhost:5180/9/ toronto d
```

Publish: `git push origin main main:gh-pages`. Pages can take a few minutes, and browsers keep the old page for up to ten.

## The options

| | Name | Made with |
| --- | --- | --- |
| 1 | Earth at 3AM | satellite Earth |
| 2 | Real planet, drawn cities | satellite Earth, drawings |
| 3 | The index | flat |
| 4 | The marked-up map | flat, desk globe |
| 5 | The 3AM text | flat |
| 6 | The poster wall | flat |
| 7 | The magazine | satellite Earth |
| 8 | Pixel quest | pixels |
| 9 | The toy planet | three.js, over 140 toy attractions. **Goody's favourite so far** |
| 10 | The world in dots | three.js |
| 11 | The snow globe | three.js |
| 12 | The window seat | three.js |
| 13 | The knitted planet | three.js |
| 14 | 3AM disco | three.js |
| 15 | Fly it yourself | three.js |
| 16 | Departures | flat |

## What Goody asked for (keep to these)

- Do not touch the live site unless he asks for that specific change.
- The designs stay on GitHub Pages, not Netlify.
- Every option is a full working site on phone and computer: globe, pins that take you there, search, planner, codes, inner pages.
- No "19 cities" or "888 pins" wording anywhere.
- Do not use the same drawing again and again on one page.
- Pins and "Open the map" must work everywhere.
- The street map has a 3D button on the live site and on all options. From above it stays as it was. Option 9 shows modelled attractions there.

## Worth knowing

- In the previews the planner does not send emails, and the content is a copy from the day they were built.
- The buildings come from OpenStreetMap through OpenFreeMap. The map data glues low houses of one height together, which is why `street.js` in option 9 only removes tall blocks under a toy.
- The toys are simplified models made for this site, not scans.

## What is left

- Goody and Mady choose a design. The next big job is moving that design into the real site.
