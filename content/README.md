# Content Guide

This portfolio uses git-backed content files so routine updates do not require React or route changes. Invalid content fails when it is loaded and in the tests (`app/content/schemas.ts`).

## Directory layout

- `content/site/home.json`: hero copy, about card, credits card (with its Trademarks and Other marks lines) and the brain's four facts
- `content/site/books.json`: the books on the shelf. The cover comes from Open Library by ISBN when the page loads; a book with no cover there shows a generated one. Each book's spine is drawn from its entry in `app/components/home/reading/spine-series.ts`, keyed by the book's `id` (or its `series`); a book with no entry there gets a plain spine in its own `color`
- `content/site/videos.json`: the videos on the wall (written by `yarn sync:videos`, do not edit by hand)
- `content/site/hero-paintings.json`: the hero paintings
- `content/site/work.json`: the work page (long and short form videos, the designations, the recent work cell and the "Worked with" list; `intro` and `stack` are kept but no page reads them)
- `content/site/experience.json`: the My experience page (the words, the moments, the Mars map's route and facts)
- `content/site/reach-out.json`: contact funnels and CTAs (not shown on a page yet)
- `content/site/navigation.json`: primary navigation items
- `content/site/social-links.json`: reusable outbound profile links

## Home page (`home.json`)

- `brain`: four facts shown on the brain, `rank`, `chess`, `cat` and `team`, each `{ title, note, image? }`. `image` is a path under `public/` that starts with `/` (for example `/brain/ascendant-1.webp`, which the rank uses; the chess fact uses `/brain/chess-pawn.webp` and the team fact `/brain/mclaren-mark.webp`). With no `image`, or one that fails to load, the rank, chess and team facts show a two-letter chip and the cat shows an outline of its face. The chess title is drawn in capitals. Each fact sits in a tinted glass box.
- `credits.people` is the people the Credits card thanks, one to four, each `{ name, role, blurb, image?, links }`. `links` holds up to three `{ type, url }` (`type` is `website`, `github` or `x`) and may be empty. `image` is a path under `public/` that starts with `/` (for example `/portraits/ohshin.jpg`); with no `image`, or one that fails to load, the entry shows a tile with the first letter of the name, the same size as the photo.
- `credits.facts` holds the Credits card's small lines at the end, each `{ label, value }`. The "Trademarks" line is Riot Games' notice for the Valorant rank badge; tests keep it in place. The "Other marks" line follows it: the Chess.com pawn and the McLaren speedmark are trademarks of their owners, and the site is not affiliated with either.
- `credits.thanks` is one closing line of thanks under those lines, with a hairline above it. Optional: without it the card ends on the small lines.

## Work page (`work.json`)

- `longForm`: videos, each `{ id, title, for, year, url, cover?, source, views?, featured? }`. `source` is `youtube`, `instagram`, `vimeo` or `other`. `url` is https. `year` is required but no page shows it. `views` is the YouTube view count, written by `yarn sync:work`. The page orders the long form itself and does not read the file's order (`yarn sync:work` writes `views` into the file, so the file is left as it is): the newest `year` first (all of 2026, then 2025, 2024, 2023), and inside one year two videos made for the same channel (`for`) are never next to each other when that can be avoided, and are kept two apart when that is free. For one year each channel's videos are queued by `views` (a missing count is 0, ties in the file's order); then, until none is left, a channel other than the one just placed that holds more than half of what remains goes next, or else the channel (other than the last two placed, if there is one) whose next video has the most views; a channel is placed twice running only when nothing else is left (`orderLong`, tested). The first view of the grid is the first six of that order (six finish every row beside the first cell at each column count), and "Show all" adds the rest in the same order. `featured: true` puts a video in the first view in place of those six (in that order); none is marked now.
- `shortForm`: the same fields. The page shows the first 18 before "Show all" and draws each as a 9 to 16 tile with the tag of who it was for and its title, one link that opens the reel or short in a new tab. The list is real: 21 shorts the owner sent on 4 December 2026 (18 Instagram reels and 3 YouTube Shorts), in his order, except that the two reels that were made for Atique Kudchi (`ig-DWY-H3pS-mB` and `ig-DYXO8t0s-Ia`, tagged Frido now) are kept from sitting beside or above each other (a test holds that at each column count). `id` is `ig-<reel code>` or `yt-<video id>`, `url` is the plain address with nothing after the path (the share tracking is left off), `for` is who it was made for (the owner's own reels are tagged Personal) and `year` the upload year. The titles were written from each reel's caption and are the owner's to reword. A short's `cover` is a file under `public/work/shorts/` named after the `id`, 9 to 16 (360 by 640 is plenty). The 18 Instagram reels have one each: they were fetched on 5 December 2026 from each reel's own page, as stand-ins until the owner sends his own frames, and a test checks that every reel has its file and every file has its reel. The 3 YouTube Shorts have none in the file: a tile with no `cover` and a YouTube source shows YouTube's portrait thumbnail (`https://i.ytimg.com/vi/<video id>/oar2.jpg`, 1080 by 1920), loaded from YouTube when the tile is viewed, with the video id taken from the short's `url`. With neither a `cover` nor a YouTube address the tile is plain.
- `designations`: the words that the line "I am a ..." decodes through, in order (five now), at least one.
- `showreel`: the cell that leads the long form grid, which the page calls "recent work" (the key keeps its first name). It covers 3 columns by 2 rows from 1100px and the whole row below that. `length` is required ("35 sec" now). Optional: `label` ("Recent work", the first tag), `line` ("A highlight of my recent work.", under the tags), `url`, `poster` and `video`. With a `url` the whole cell is one link that opens it in a new tab (now the YouTube video, where it has sound); with none it is not a link. `video` is a silent loop that plays inside the cell while a third of it is on screen, pauses when it leaves the screen or the tab is hidden, and stays a still picture under reduced motion or where the browser refuses to play it. It is a path under `public/` that starts with `/` (a video from another site would be blocked by the site's content security policy), and is not fetched until it first plays. Now `/work/recent-work.mp4`: 960 by 540, H.264, no audio track (the page plays it muted anyway), 35 seconds, about 3 MB, with the web-start flag set. `poster` (same kind of path) is the picture shown until it plays: `/work/recent-work.jpg`, the video's first frame at the same size. With no `video` the `poster` is a picture, and with neither the cell is a plain frame with the label and, when there is no `url`, "Coming soon". The picture and the video are always in full colour (the other thumbnails are grey at rest and in colour on hover and focus).
- `clients`: the "Worked with" list, in the order shown, each `{ id, name, url? }`. With a `url` the name links to it in a new tab; with none it is plain text. `handle`, `avatar` and `socials: [{ type, url }]` (a `type` is `youtube`, `instagram`, `x` or `website`) are still allowed and the file still holds some, but the page reads only `name` and `url`.
- `reachOut`: the closing "Reach out" block, `{ title, line, callUrl? }`, optional ("Reach out" and "Have something to make? Pick one." now). `callUrl` is the booking link for the "Book a call" button, an https address. Leave it out and the button opens the Mail link (`social-links.json`) with the subject "Book a call"; "Email me" always opens the Mail link. With no Mail link and no `callUrl` the block is not shown.
- `cover` and `avatar` are a path under `public/` (starting with `/`) or an https URL. A YouTube item may leave `cover` out: its link must then hold the 11-character video id. A long form cell does not read `cover`: it takes its YouTube thumbnail from the video's link, at runtime. A short form cell shows its `cover`, or for a YouTube Short without one the portrait thumbnail from its link (see `shortForm`). The locally drawn placeholder art of earlier rounds is gone.
- `intro` (`title` and `text`, at most 20 words) and `stack` (tools, each `{ id, mark, label, icon? }`) are still in the schema and the file, and nothing reads them since round 8.
- Ids must be unique within each list.
- The long form list is real: 21 YouTube videos written by `yarn sync:work` from `scripts/work-sources.txt` (video ids and channel handles, in the order shown; every long form upload of a listed channel, never Shorts; duplicates removed). Do not edit those 21 by hand. Their `id` is `yt-<video id>`, `for` is the channel's name and `year` the upload year. The sync keeps a video's `featured` mark and keeps the old `views` when YouTube gives none.

## My experience page (`experience.json`)

- `frame`: the Mars picture's centre (longitude, latitude) and span in degrees; centred on the summit; it is the frame the route and the cliff are checked in (the Mars map draws in its own frame, `app/components/experience/frame.ts`).
- `heading`: `title` (at most 16 characters: it is one line in capitals, and on a phone 13 characters fit; a longer one is cut at the screen's edge), `description` (the one quiet line under it). `moments`: each `{ id, date, label, title, struck?, line, icon }` (`icon` is one of `gear`, `scissors`, `graduation-cap`, `megaphone`, `video-camera`, `film-slate`, `microphone`, `paper-plane`, `hiker`: the Phosphor icon of the milestone's bead). `date` is `YYYY`, `YYYY-MM` or `YYYY-MM-DD` (or `now` for the last one) and sets where the moment sits on the route; `label` is the date as shown. `struck` is the part of the title shown struck through. Dates ascend; ids are unique.
- `ui`: the words of the map's own controls: `overview`, `climb` (the switch at the top right), `of` (the word in a card's "3 of 9"). Every visible word on the page comes from this file.
- `caption`: the picture's caption (`title`, `line`, `credit`) and `factId`, the fact shown with it (its height and width).
- `route`: the route's points in order, `{ lon, lat }` (Mars longitude is east, 0 to 360), inside the frame. The first is outside the cliff, a later one inside it, and the last is no nearer the summit than 60% of the way from the cliff to the summit crater's rim (the schema checks this against `cliff` and `rim`).
- `cliff`: the Gazetteer's trace of Olympus Rupes as a closed ring of points, with its `source`. `rim`: the extent of Olympus Paterae (`north`, `south`, `east`, `west`, degrees) with its `source`.
- `facts`: each `{ id, text, source }`. Sources are https addresses of the USGS Gazetteer of Planetary Nomenclature or NASA. Nothing is written from memory.
- No em or en dash in any string.

## Search and link previews

The titles and descriptions search engines and link previews show are not in `content/`: they are in `app/lib/site.ts`, together with the site's address. That is the one place the address is written, so moving the site to a new domain means changing that one line (`origin`) and then submitting `/sitemap.xml` again in Google Search Console. The site's structured data takes its YouTube, Instagram and X links from `content/site/social-links.json` (the entries labelled `YouTube`, `Instagram` and `X`; `Mail` is never included, so no email address is published in the page's metadata). The share picture is `public/share.jpg`.

## Publishing and sorting

- Navigation items render only when `visible: true`.
- Lists on the work page appear in the order they have in the file.

## Validation rules

- Ids must be unique
- External links must be valid URLs
- No em or en dashes in any copy
