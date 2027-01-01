# Handoff: Travel With Mady

**Who is who.** Mady owns this site and decides what happens to it. Goody, Tyler and GoodyGuy are the same person: the one who
built it for Mady and still helps. If Mady is the one asking, follow Mady's request, use simple words, and get Mady's yes before
anything goes live. You don't need Goody's permission. Read this file first; the notes under "What Goody asked for" are the
choices made while building, and Mady can change any of them.

## The two repos

| Repo | What it is | Where it is live |
| --- | --- | --- |
| `mykelmadyson10-svg/Mady-Wesbite-Working` | The real site (yes, the repo name has a typo). Mady owns it since 31 December 2026; GoodyGuy is a collaborator. Netlify (Mady's account, project `3am-atlas`) publishes `main`, but only commits by Mady and the Publish button: see README, "Putting it online". | https://3am-atlas.netlify.app |
| `mykelmadyson10-svg/3am-atlas-designs` | Sixteen design options for Mady to choose from. Mady's copy, published by GitHub Pages from `main`. Work goes here. `GoodyGuy/3am-atlas-designs` is the original it was forked from. | https://mykelmadyson10-svg.github.io/3am-atlas-designs/ |

The options are previews. They run on a copy of the real site's engine and content and never touch the live site.

The real site can also wear any of the sixteen designs: a packed copy of each is in its `designs/` folder, and the one picked in the content editor goes live. See "One editor, seventeen looks".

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
git clone https://github.com/mykelmadyson10-svg/3am-atlas-designs.git
cd 3am-atlas-designs/builder
npm install
```

If `3am-atlas-designs` is already there, run `git pull --ff-only origin main` inside it instead of cloning.

## The real site

- Run it: `npm run dev`, then http://localhost:5173
- Test it: `node tools/smoke.mjs` while it is running (needs Chrome). Every line should say PASS.
- Mady edits the content in Pages CMS; those edits arrive as commits on `main`, so always pull before working. Saves end with "(via Pages CMS)" and go live with the next push or when Mady presses Publish there. `README.md` has the details.
- `site/js/home.js` is the map page, `site/js/tilt.js` the 3D street view, `site/js/mapstyle.js` the map colours, `site/js/mapskin.js` the map textures (waves, tufts). `--veil` in `base.css` is the shade at the edges of a map.
- On a phone the places of a city are a sheet that slides up from a bar at the bottom (`.side` in `home.css`, `sheet` in `home.js`). A menu that has no room below opens upward (`.picker.up`).
- Add `[skip netlify]` to a commit message when nothing in `site/` or `designs/` changed.

## One editor, seventeen looks

Mady's content (`site/content`) is the same for every design, and so is the editor (Pages CMS). In it:

- **Design of the site** picks the look (`site/content/design.json`: `main` or `1` to `16`). Save, then Publish. Going back works the same way.
- **Words on each page** (`site/content/words/*.json`) holds every heading and line that is written into a page: one list for the home page of each design, and one for each other page.
- Cities, picks, discounts and site text are as before. A new city shows up in every design by itself, with a suitcase or a plain map where a design has a picture per city.

How it is put together:

- `tools/design.mjs` lays the picked design over `site/` and writes `dist/`, which Netlify publishes. `server.mjs` uses the same code, so localhost shows exactly that. `DESIGN=9 npm run dev` tries one without picking it. With `main`, `dist/` is `site/` file for file.
- `designs/` is built: `python -X utf8 mksite.py live` in the designs repo's `builder/` writes it. **After changing a design, or `site/js` or `site/css`: build the options (`core` and all numbers), run `live`, then `npm run content:words` here** (it keeps what Mady changed), and `node tools/cms-check.mjs`.
- `node tools/designs-check.mjs` (about a minute) tries all of them in Chrome with a new city, a hidden city and changed words. Run it after any of the above.
- To give a design a real picture for a new city, add it where the others are made (`3d/toys.js` for 9 and 11, `themes/N/`), and add the city to `src/cities.json` and `themes/lib.py`.

## The design options

Needs Python 3 with Pillow and numpy (`pip install pillow numpy`), and Node.

- `core/` and the folders `1/` to `16/` are **built files**. Do not edit them. Edit `builder/themes/N/` and build again.
- Everything is made by `builder/mksite.py`:

```
cd 3am-atlas-designs/builder
python mksite.py core          # copy the engine and content from the real site, with the designs' hooks added
python mksite.py 9             # build option 9 (any numbers, or all: 1 2 3 … 16)
python mksite.py live          # pack all of them into the real site's designs/ folder
npm run serve                  # http://localhost:5180/9/
```

- One design is `theme.py` (the page below the map), `theme.css`, `theme.js` (colours, globe, behaviour) and `files/`.
- The street map of a design follows its planet: `map` in `theme.js` holds the colours, `skin` the textures (painted by `KIT.tex` in `themes/theme-kit.js`) and `--veil` in `theme.css` the shade at the edges. `photo: 'day'` or `'night'` in `skin` puts NASA's satellite pictures under the region view (free, no key).
- `node src/been.mjs` makes the outlines of the countries Mady knows, which some designs colour in. Run it again when a city in a new country goes live.
- After changing the real site's `site/`, run `core` and then every option, or they keep the old engine.
- The 3D parts are in `builder/3d/`: `kit3d.js` (the stage all 3D globes share), `toys.js` (a small landmark model per city), `landmarks.js` (the attractions that stand on option 9's street map, in metres, at their real coordinates), `craft.js` (the shapes, finishes and light both are made with) and `nature.js` (mountains, trees, clouds). After changing those models run `python 3d/toyshots.py` and `python 3d/scenes.py` for the flat pictures of them. After changing `three-entry.js` run `npm run three`.
- Where each of option 9's landmarks stands, how big it is and which way it faces comes from the map itself, not from the eye: pick the building's outline in `3d/sites_list.py`, run `python 3d/sites.py` (writes `sites.js`), then draw the model on it in `landmarks.js`. `cutout.js` takes the grey map blocks under a model out of the map tiles, and only those. From zoom 14.2 on a model is life size and grows with the map; farther out it keeps its size on the screen and steps aside for a neighbour.
- The mountains are a short list of well-known peaks in `3d/peaks.py`, each with one of eight shapes. `python 3d/peaks.py` looks up where they are, checks every one against the measured height of the ground and writes `peaks.js`. A mountain waits while it would touch a city's model or a greater mountain.
- Trees grow only where the map is green and nothing else is drawn. `3d/grove.js` works that out in a worker beside the page: doing it on the page froze a phone for seconds, so keep it there.
- Option 9's clouds are a layer of their own around the globe, drifting at their own pace (`globe.js`). Its departures board is the one from 16: the rows come from `themes/lib.py` and the turning letters from `KIT.flaps`.
- `themes/adapter.css` holds what all options share on top of the engine, such as the planner's buttons. It is copied by `core`.
- `python front.py` rebuilds the front page. `node tests/cap.mjs 9` takes the pictures and `python mkpdf.py 9` makes the PDF.

Tests, run from `builder/` while `npm run serve` is running:

```
node tests/suite.mjs 9         # the whole walk through one option, computer and phone
node tests/fit9.mjs            # option 9: every landmark laid over the real map; bridges, boats and pools are the ones to look at
node tests/cutout.mjs          # option 9: the map tiles still read the same after the blocks under the models are taken out
node tests/trees9.mjs          # option 9: no tree in water, on a house, street or beach, or inside a landmark
node tests/chain.mjs 9         # globe pin, city pin, street pin, card
node tests/chain-ios.mjs 9     # the same in Safari's engine (first: npx playwright install webkit)
node tests/maplinks.mjs 9      # every "Open the map" button
node tests/tilt.mjs http://localhost:5180/9/ toronto d
node tests/select.mjs 9        # every place in the list: does the map go to its pin and light it up (main = the real site)
node tests/zooms.mjs out 9     # one picture per zoom next to the home page, to compare the look
node tests/list.mjs 9          # the list of places on a phone, by touch, in Safari's engine
node tests/plan.mjs 9          # the planner's map: the design's own colours, buttons that can be seen
node tests/home.mjs 9          # the home page at five computer sizes: nothing over anything else, the city menu fully visible
```

Publish: `git push origin main` in Mady's copy (its Pages site follows `main`). Pages can take a few minutes, and browsers keep the old page for up to ten.

## The options

| | Name | Made with |
| --- | --- | --- |
| 1 | Earth at night | satellite Earth |
| 2 | Real planet, drawn cities | satellite Earth, drawings |
| 3 | The index | flat |
| 4 | The marked-up map | flat, desk globe |
| 5 | Text Mady | flat |
| 6 | The poster wall | flat |
| 7 | The magazine | satellite Earth |
| 8 | Pixel quest | pixels |
| 9 | The 3D planet | three.js, over 140 modelled attractions and 16's departures board. **Goody's favourite so far** |
| 10 | The world in dots | three.js |
| 11 | The snow globe | three.js |
| 12 | The window seat | three.js |
| 13 | The knitted planet | three.js |
| 14 | Disco ball | three.js |
| 15 | Fly it yourself | three.js |
| 16 | Departures | flat |

## What Goody asked for (keep to these)

- Do not touch the live site unless Mady (the owner) or Goody asks for that specific change.
- The designs stay on GitHub Pages, not Netlify.
- Every option is a full working site on phone and computer: globe, pins that take you there, search, planner, codes, inner pages.
- No "19 cities" or "888 pins" wording anywhere.
- Do not use the same drawing again and again on one page.
- Pins and "Open the map" must work everywhere.
- The street map has a 3D button on the live site and on all options. Option 9 shows modelled attractions there, and stands up in 3D at the region zoom too. On every site a city opens in 2D, the 3D button stands it up and pressing it again lays it flat (Goody, 30 December 2026; `tests/flat.mjs`).
- Every zoom (region, city, 3D) carries the colours, texture and feel of that site's home page, so it feels like one place and not like a separate map.
- No clouds on a zoomed-in map, flat or 3D. Clouds belong to the globe on the home page.
- Picking a place in the list always moves the map to its pin, also when the pin was off the map, and lights it up.
- On a phone, tapping a pin always opens its card, and the places are a list that slides up and scrolls down, not a row that scrolls sideways.
- The planner's map has the colours of its design too.
- Option 9 is not a toy or a game: no "toy" wording, no "pick a toy", no "how to play". Fun and interactive, with the same look, the wobble, and clouds that do not turn with the globe.
- Every landmark in option 9 has its real size and place on the map, in every city. It grows with the map and never covers a neighbour, a road or water.
- Few mountains, only real summits, in different shapes, on the planet and on the zoomed-in map. No trees in water or inside landmarks.
- Mady can change the site without special skills, and switch between the designs from the editor.

### What Mady asked for (31 December 2026 and 1 January 2027)

Mady owns the site, so these win over anything older. Don't turn them back.

- The site is called "Travel With Mady", not "The 3AM Atlas". The address (3am-atlas.netlify.app), the Netlify project and the repo names stay.
- It is not connected to 3AM Marketing. 3ammarketing.com is a separate thing and this site does not use it. Mady picks a new address at GoDaddy.
- The slogan and the photo of Mady are placeholders ("Slogan coming soon", a black box "Photo coming soon") until Mady adds the real ones in the editor. Do not put the old slogan or photo back, and do not make one up.
- Work with me: options to pick (Content creation, I want to be a sponsor, Something else), an "Ask me a question" form, a big "Suggest a place for the map" form, and a clear confirmation after sending. All three arrive as the Netlify form `work-with-me`. No number of brands, no reviews.
- No phone number anywhere. Instagram and TikTok show as their icon with the name.
- Discounts are grouped by category, and only those with a code show. A commission link without a code goes on the place itself, under Cities.
- The About text is Mady's own. 40 countries.
- The "Powered by Netlify" badge comes off only when Mady pays for Netlify's plan. Never hide it with code.
- Designs 1, 5 and 14 have new names, without "3AM": "Earth at night", "Text Mady" and "Disco ball".

## Worth knowing

- In the previews the planner does not send emails, and the content is a copy from the day they were built.
- Emails (Goody, 31 December 2026): hosting stays on Netlify. The messages from Work with me go through Netlify Forms to Mady's Gmail; people who agree to emails join the Kit form "Website sign-ups", and get nothing until Mady sends a Broadcast; plans by email wait for Mady's own address (bought at GoDaddy) in Resend. How it all works: README of the real site, "Itinerary emails" and "Inquiries".
- Hostel links (Goody, 31 December 2026): the codes and links come from Goody's sheet "Travel Discounts", tab "Hostel Links". Hostelworld links are written as `https://hostelworld.prf.hn/click/camref:1011l55uNE/destination:<encoded page>`, so Mady is credited, without dates. A stay that is not in the sheet has only its own `website`. In a city's list the stays with a link or code come first: the planner picks the first one.
- Making the plan your own (Goody, 30 December 2026): the plan is filled in, and every stop has a "Change" drop-down with all places of the city, a lock and a remove button; every day has an "Add a place" drop-down; every city has "Choose places" (a window with ticks) and its own Shuffle. A locked place is one that is "In my trip" on the map (`saved` in `site.js`): shuffling keeps it on its day (`holdDays` in `itinerary-core.js`), and a place chosen by hand is locked at once. A day trip added on the map gets a day of its own, a hostel becomes the place to stay, and a new city joins the trip. "Clear all" leaves the city to the visitor (`own`). "Save this plan" keeps up to 12 plans in the browser only (`mm.plans.v1`); email stays the one way to take a plan away. Test: `node tools/picks-check.mjs http://localhost:5173/ http://localhost:5180/9/` in the main repo.
- The city lists on the map page can be typed in on the main site and in every design. It comes with the engine, so nothing per design is needed.
- The multi-city planner (cities with dates, a pace for each city, estimated price, price with Mady's discounts) is on the main site and on option 9 (Goody, 30 December 2026). A design gets it with `TRIP=True` in its `theme.py`; the others keep the one-city planner. After changing the planner on the main site, run `python builder/mksite.py trip 9 live` in the designs repo: it makes `core/js/trip.js`, `trip-core.js` and `core/css/trip.css` from the main site's files. `/api/send-itinerary` accepts both kinds of plan.
- `mksite.py core` is safe to run (since 31 December 2026): the one-city planner of the 15 designs without `TRIP` lives in `builder/src/plan-one.{html,js,css}` and `itinerary-one.js`, so the main site's multi-city planner no longer gets into them. The packed copies in `designs/` need nothing when only content changes: they use the real site's content.
- The main site uses copies of these 3D models too (`site/js/`, loaded by `models.js`). After changing a model, copy it there.
- The buildings come from OpenStreetMap through OpenFreeMap. The map data glues low houses of one height together, so a block can be larger than the building you see; `cutout.js` works outline by outline for that reason.
- The landmarks are simplified models made for this site, not scans. The code still calls them `toys` in places.

## What is left

- Only Mady can do these: the slogan, the photo, a check of the Instagram and TikTok names (all in the editor under Site text and settings), the web address at GoDaddy, and after it the trip plan emails. The steps are in the README ("Putting it online", "Itinerary emails") and in Mady's handoff guide.
- Codes for Yes!, Wombat's and YellowSquare: not on the Discounts page until Mady has them.
- The new option 9 is on GitHub Pages and, since 30 December 2026, also packed in the real site's `designs/` folder (Goody: "Repush to all repos"). The live site still wears its own design, `main`: do not pick 9 there until Goody says so.
- Goody and Mady choose a design, or a mix of parts. One of the seventeen: pick it in the editor and publish. A mix: change that design in `builder/themes/N/`, then pack it as above.
- The photos in the sections under each design's globe are fixed. Mady can change the words there, not the pictures.
