# Architecture

How the site is built: one row per subsystem or function others build on. Add a row when a change
introduces one (the `CLAUDE.md` duty); cite the task and the ADR in the first column. Rows written when
the process was adopted (ADR 0018) cite the ADRs only, since tasks start at task 0001.

## Overview
The site is hand-written HTML, CSS and first-party JavaScript with no dependencies (ADR 0001). The source
pages in the repository are complete on their own and open in a browser without a build; a test keeps
their shared header and footer identical (ADR 0004).

Content flows in from two places. The owner's words live in `site-text.md` (ADR 0010); posts, projects,
comments and the guestbook live in this repository's GitHub Discussions (ADR 0005, 0006). On every push to
`main`, every discussion event, and once an hour, GitHub Actions runs `tools/build.mjs`: it copies the
pages, fills the site text, reads the discussions through the GraphQL API, sanitizes everything visitors
wrote, copies images and clips onto the site, renders posts and projects from `templates/`, draws the QR
code, writes the sitemap, and fingerprints script and stylesheet addresses. The result is `_site/`.

The tests hook in after the build: `node --test` runs the unit tests of the pure modules and then checks
the built `_site/` itself (allowlisted markup, anchors, budgets, contrast from the tokens, the motion
rules, the shared chrome). Pull requests run them on an offline build and on a build from saved sample
discussions; `main` also runs them on the live build, and only a passing build is deployed to GitHub
Pages, so a failed build leaves the last good site live.

In the browser, `theme.js` applies the saved theme before first paint; `main.js` runs every canvas scene,
the banner console and the clips under one motion gate; `ui.js` runs wayfinding, sharing and copying. All
three are optional: without JavaScript the pages read the same, minus motion.

## Subsystems and shared functions

| What (file, task, ADR) | How it works | References |
|---|---|---|
| Publisher rights (`tools/render.mjs`, `tools/build.mjs`, task 0042, ADR 0025) | The HTML build adds rights metadata. The footer links to the policy on About. The published contact comes from site text. Robots, TDMRep, RSL and trust.txt describe the reservation to crawlers. | [Owner instructions](MANUAL.md#ai-training-requests-and-search) |
| Pages artifact (`tools/package-pages.py`, task 0042) | CI packages the public build using Python's standard library, checks the members in the resulting tar and uploads that exact archive. The approved dot-directory member carries TDMRep. | [Pages workflow](../.github/workflows/pages.yml) |
| The build (`tools/build.mjs`) (ADR 0005, 0006, 0010, 0011) | Reads `site-text.md` first, so a mistake fails before anything else; copies the static pages; fetches discussions with the workflow's token (or a saved fixture, or none offline); renders posts, projects, the guestbook and redirect pages for renamed posts; writes `_site/`. It never writes to GitHub. | GitHub GraphQL API (Discussions) |
| Social announcements (`tools/social.mjs` and `tools/publish-social.mjs`, tasks 0004 and 0016, ADR 0020) | After Pages deploys, a separate job reads the tagged R&D and Projects manifest and previews or submits announcements through Buffer. The state branch stores each Discussion and channel's claim and result. | [Buffer GraphQL API](https://developers.buffer.com/) |
| The sanitizer (`sanitize()` in `tools/render.mjs`) (ADR 0005) | A small tokenizer that rebuilds visitor HTML from an allowlist of tags and attributes, drops everything else, shifts heading levels under the page's own, and marks visitor links `nofollow ugc noopener`. | OWASP XSS Prevention Cheat Sheet (allowlisting over denylisting) |
| Article Markdown (`sanitize()` in article mode, task 0015, ADR 0005) | The build maps known GitHub markup to local styles and read-only task states. Generated article targets restore heading and footnote jumps. Wide code and tables scroll inside the article. | [W3C heading guidance](https://www.w3.org/WAI/tutorials/page-structure/headings/) · [WCAG reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) |
| Media localisation (`localizeImages()`, `localizeVideos()`, `clipInfo()`) (ADR 0005, 0007) | Keeps images and clips only from GitHub's own attachment hosts, copies them onto the site with their sizes read from the file headers, and refuses clips whose codec browsers can't all play (HEVC). | ISO BMFF (MP4) and WebM container formats |
| R&D link previews (`articlePreviewImage()`, `headExtras()`, task 0013, ADR 0011 and 0020) | Selects a localized author image that meets the preview size limits and writes Open Graph and X Card tags in the article head. LinkedIn announcements use Buffer's link attachment and the existing channel-specific photo selection. | [LinkedIn sharing requirements](https://www.linkedin.com/help/linkedin/answer/a521928) · [Buffer link attachments](https://developers.buffer.com/guides/hosting-media.html) |
| Studio Discord (tasks 0017 and 0018, ADR 0021) | The shared social icon uses an optional invite from site-text.md. The Discord step verifies the Studio channel and accepts the shared label or the Discord-only label. It saves a Discord delivery entry in the existing status file. With opt-in roles configured, the Amodeus bot route checks role permissions, channel scope and the returned role mention (task 0019). | [Discord incoming webhooks](https://docs.discord.com/developers/resources/webhook) |
| Studio job digests (tasks 0020, 0023–0025, ADR 0022) | An Actions workflow targets 5:00 a.m. Pacific, filters six employer boards and ranks early-career jobs. Scheduled sends finish their preflight before noon Pacific. The state branch tracks baseline listings and delivery claims across sender changes. The publisher verifies Amodeus and its permissions on both job channels. A manual current-openings edition shares the per-channel cap. | [Greenhouse Job Board API](https://docs.greenhouse.io/job-board.html) |
| Site text (`readSiteText()`, `applySiteText()`) (ADR 0010) | Parses `site-text.md` by `##` headings, validates every field with plain-language errors, and fills `data-text` and `data-link` markers in every page. A blank social link removes its list item. | - |
| Fingerprinting (`versionUrls()`, `versionImports()`) (ADR 0005) | Appends a content hash to every script and stylesheet address and to module imports, so a deploy never mixes old and new files. | - |
| The QR code (`qrMatrix()`, `qrSvg()` in `tools/qr.mjs`) (ADR 0011) | Byte-mode encoding, Reed–Solomon error correction over GF(256), all eight masks scored by the standard's penalty rules, drawn as one SVG path. | ISO/IEC 18004:2015; Reed and Solomon (1960) |
| 3D geometry (`js/geometry.js`) (ADR 0002, 0009, 0014, 0019) | Pure functions: meshes (lathe, cube, sphere, icosphere, grid, the pierced spheroid, the VR headset, the tesseract), bicubic Bézier-patch tessellation, rotation, orientation and perspective projection, 4D rotation and projection (`rotate4()`, `project4()`), and `fitScale()`, which keeps a turning model inside its frame; `tesseractRadius()` gives the 4D cube's largest projected radius in closed form. | Newell's Utah teapot (1975); Bézier surfaces (Pierre Bézier, Renault UNISURF); Noll, "A computer technique for displaying n-dimensional hyperobjects" (CACM, 1967) |
| The terrain (`terrainHeight()`) (ADR 0014) | Hashed value noise in several octaves plus a few broad hills, faded at the edges, wrapping along the drift axis so the drift loops without a seam. | Value (lattice) noise with linear blending, as in Ebert et al., *Texturing and Modeling: A Procedural Approach* (3rd ed., 2003) |
| Canvas scenes and the motion gate (`js/main.js`) (ADR 0002, 0007, 0008, 0009) | Every canvas, clip, timer and the banner console runs only while motion is on, the tab is visible, and its element is on screen (`schedule()`); hands-on models turn by drag or keys and reset. | WCAG 2.2, 2.2.2 Pause, Stop, Hide |
| The banner console (`main.js`) (ADR 0002, 0014) | Types telemetry computed from the shapes on screen (poses, vertex counts, frame timing), sized to fill its box. | - |
| Wayfinding, share and copy (`js/ui.js`) (ADR 0003, 0015) | Marks the current home-page section in the side rail and phone bar; copy and share buttons report in the status line beside them. | - |
| Theme (`js/theme.js`) (ADR 0003) | Applies the saved light or dark theme in `<head>`, before first paint, so the page never flashes the wrong colours. | - |
| Design tokens (`styles.css` `:root`) (ADR 0012) | The Figma "Branding Guide" colours in light and dark; the tests compute WCAG contrast for each pairing from these tokens. | WCAG 2.2, 1.4.3 and 1.4.11 |

## Virtual Garden

| What | How | References |
| --- | --- | --- |
| Publication and discovery | [tools/garden.mjs](../tools/garden.mjs) parses and validates portable notes, builds a public identity map, renders entries and resolves relationships. [tools/build.mjs](../tools/build.mjs) localizes attachments and emits pages, Markdown and Atom. [js/gardensearch.js](../js/gardensearch.js) filters the static public index in memory. | ADR 0023, task 0026 |
| Announcements | [tools/social.mjs](../tools/social.mjs) builds the existing handoff. [tools/publish-social.mjs](../tools/publish-social.mjs) revalidates the live page and opt-in, sends over Buffer or Amodeus, and claims a delivery by Garden ID and destination. Garden social sharing uses the R&D notification role and the installed Amodeus bot identity. | ADRs 0020–0023 |

The R&D form in `.github/DISCUSSION_TEMPLATE/r-d.yml` emits Markdown headings and applies the website publication label automatically at creation (task 0029). The parser maps its answers and GitHub metadata into the same validated content model as front matter (task 0027, ADR 0023).

The Projects template and historical R&D article submissions feed `tools/writing-form.mjs`. It separates metadata from GitHub-rendered writing before the build creates pages, cards and announcement candidates (task 0028).

R&D now uses the Garden form. The creation timestamp and the former article form’s opening field identify older R&D articles, independently of mutable publication and sharing labels. Both branches feed the R&D landing page (task 0030).

The R&D build uses gardenIndex and rdSearchResults in tools/garden.mjs to embed browsing and a combined public text index. js/gardensearch.js filters the results locally (task 0031).

The R&D build combines legacy article cards and Garden entries by editorial date for the listing. Each source keeps its own renderer, permanent address and delivery identity (task 0034).

Garden rendering selects card excerpts from authored metadata or rendered prose. The build passes the result to the R&D card only (task 0035).

The R&D index uses a responsive grid with search results and article listings in the reading column. A separate discovery column contains native topic disclosures and the feed (task 0036).

R&D entry permalinks use the verified Discussion number and title or the file-only slug (task 0037, ADR 0023). The build copies the complete article directory to its historical Garden address. The canonical and compatibility Atom feeds share entry IDs and point to the same R&D articles.

Project forms separate classification and skills from GitHub-rendered writing. The build renders topic and type groups on Projects and uses the same resolved skills for cards, detail pages and About counts (task 0038).
