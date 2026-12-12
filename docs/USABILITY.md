# Usability

User-facing problems and what fixed them, one row each, newest at the bottom of each section. A row is
written when a task solves a problem a user met or would meet (the `CLAUDE.md` duty). The rows before
task 0001 were back-filled from the pull requests that fixed them (ADR 0018) and cite the PR.

## Fixed

| The problem (as the user met it) | Fixed by (task, ADR) |
|---|---|
| Visitors scan a QR code on slow conference Wi-Fi and wait on heavy pages. | Hand-written pages with no dependencies, self-hosted subset fonts, and no outside requests (PR #1, ADR 0001); later a 200 KB page budget enforced by a test (PR #18, ADR 0012). |
| Motion can't be stopped, which is hard on people sensitive to it. | A Motion toggle that pauses every animation, starting paused under reduced motion (PR #1, ADR 0002); a toggle in every page's footer sharing one remembered state (PR #7, ADR 0004). |
| On phones the 3D shapes stretched on early frames, zoom or rotation, and the banner art was cut off at the canvas edge. | Canvases resync their bitmaps before each draw, and the banner shapes are fitted inside the canvas (PR #3). |
| On a phone the name was pushed below the first screen, and long pages gave no sense of place. | A compact two-column nav, a sticky section bar, and a dot rail on wide screens (PR #3, ADR 0003). |
| Right after a deploy, the R&D page's model stood still and its Motion button did nothing. | Browsers mixed a new page with a cached old script; fingerprinted script and stylesheet addresses (PR #8, ADR 0005). |
| A renamed post or project broke every link shared to it. | `/rd/<number>/` and `/projects/<number>/` redirects to the current title (PR #5, PR #9, ADR 0005, 0006). |
| GIFs in posts were heavy and couldn't be paused. | Short video clips, muted and played only while motion is on; HEVC phone recordings refused with a clear warning (PR #14, ADR 0007). |
| On big screens the page left 40% of the screen empty, and Contact sat 90 px left of everything else. | A scaled-up layout and full-width banner at 1600 px and up; the margin label made zero-width so it no longer narrowed Contact's grid (PR #15, ADR 0009). |
| Editing the bio or a link meant editing HTML in several pages. | One file, `site-text.md`, editable from a phone, that fails the build with a plain message on a mistake (PR #16, ADR 0010). |
| The orange link buttons' cream text was 2.43:1, too faint for many people; printed pages came out cream on white. | Dark text on the buttons (6.17:1), darker skill tags, and a black-on-white print stylesheet, all tested from the tokens (PR #18, ADR 0012). |
| A friend found the nav jumping from 02 Projects to 04 Contact, with 03 R&D only reachable from the top. | The nav links whole pages only (Home, About, R&D, Guestbook), numbered without gaps (PR #21, ADR 0015). |
| The end of the home page felt disjointed: Contact's teapot sat stacked right above the footer's torus. | Contact moved into the shared footer with the teapot as the one model ending every page (PR #21, ADR 0015). |
| The teapot at the end of each page was small. | A wider footer column on tablets and up, about 1.6 times larger (PR #22, ADR 0016). |
| The banner's terrain looked small next to Figma's. | The terrain drawn at 40% of the banner's width, since the banner is taller than Figma's (PR #20, ADR 0014). |
| On phones of 360 px and narrower, the values band's ID strip was cut off at the right. | The strip's cells share a phone's width and keep Figma's widths only from 1280 px (PR #23, ADR 0017). |
| The home page showed a grey "portrait" placeholder. | The owner's photo, cropped to the frame and compressed to 112 KB (PR #26). |
| Every new project made the home page one card longer, and there was no single page listing them all. | A Projects page with every project under a hands-on tesseract; the home page previews the two newest and links to it; Projects in the nav (task 0002, ADR 0019). |
| The About & CV page promised a CV that wasn't there yet ("A downloadable CV is on its way"). | The owner's resume as a "Download CV (PDF)" link, 148 KB and fetched only when tapped; a test keeps its email link in step with the site's (task 0003). |
| Sharing an R&D article on three networks takes three manual posts. | The owner adds the `share: social` label. After deployment, Actions shows a preview or sends three platform-specific announcements through Buffer (task 0004, ADR 0020). |
| A long article or an incompatible photo could cause a social announcement to fail. | The announcement fits the channel's text limit and keeps the link or bio prompt. Instagram can use the branded card. The full article remains available on the website (task 0005, ADR 0020). |
| Social posts stopped at the website card's short excerpt. | Every channel gets the full article text when it fits, with space reserved for the website link or Instagram bio prompt (task 0006, ADR 0020). |
| Readers had to leave LinkedIn or X to see an article photo. | Each channel attaches a compatible article photo and includes the link to read the full piece (task 0008, ADR 0020). |
| The About page described an interest in ethical technology without pointing visitors to professional guidance. | The About page links to four annotated references for software engineering, computing, art, and AI (task 0010, ADR 0010). |
| The decorative ERC strip crowded the Values section on phones and tablets. | Values leads on smaller screens. The static Figma strip appears at 1280 px and up (task 0011, ADR 0016 and 0017). |
| Updating the R&D introduction or shared footer tagline required editing HTML. | The R&D and Guestbook landing copy, Projects empty message, and footer tagline are editable in `site-text.md` (task 0012, ADR 0010). |
| LinkedIn announcements showed a separate photo, and shared R&D links lacked article-specific artwork. | LinkedIn gets a clickable article card. R&D pages provide their own preview image when an eligible author image is available (task 0013, ADR 0011 and 0020). |
| Social announcements could show only one of an article's photos. | X and Instagram can show multiple photos in the same post. A second Discussion label selects the LinkedIn photo format (task 0014, ADR 0020). |
| Readers lost checklist status and in-article navigation when a write-up left GitHub. Wide technical content could crowd out the prose. | Explicit task states, heading and footnote jumps, and local scrolling for code and tables (task 0015, ADR 0005). |
| Project write-ups had to be shared manually on each platform. | The same `share: social` label opts in a project. Instagram can wait for a compatible project image while LinkedIn and X publish (task 0016, ADR 0020). |

| Members want updates on only the articles they follow. | The optional Channels & Roles question lets members subscribe separately to R&D and Projects. Amodeus mentions the matching role once per shared article (task 0019, ADR 0021). |
| Studio members have to check several career pages for relevant jobs. | Two capped Amodeus digests group official postings by discipline and put early-career roles first. A one-time edition helps members find openings that predate the feed (tasks 0020, 0023 and 0024, ADR 0022). Automatic digests arrive during Pacific mornings (task 0025). |
| Readers have no direct route from the site to Studio discussions. | The optional Discord icon links to the public join flow. A tagged article can appear as a short, linked announcement in Studio (task 0017, ADR 0021). |
| Sharing the same write-up with Studio and social networks required two labels. | The shared `share: social` label opts into all enabled destinations, with delivery tracked per channel (task 0018, ADR 0021). |

## Known

| The problem | Why it is still there |
|---|---|
| The About & CV page lists only the skills from projects. | A `TODO` note in `about/index.html` waits for any hand-written skill groups; the launch-readiness test stays pending until it is resolved. |
| Shared links show no preview image, and an iPhone home-screen icon falls back to a screenshot. | `assets/img/share.png` and `apple-touch-icon.png` are not exported from Figma yet; the build adds them automatically when they exist (ADR 0011). |
| The Copy and Share buttons are verified only through their failure path. | The automated browser can't grant clipboard access; a check on a real phone is the remaining test. |
| The R&D page is empty. | No R&D post has been published yet. |

## Licensing inquiries

| Problem | Fixed by |
| --- | --- |
| A reader or publisher needs to know how to request permission for training. | Every content page links to a rights section with a direct email action. Ordinary search results and social previews remain available (task 0042). |

## Virtual Garden

| Problem | Fixed by |
| --- | --- |
| Readers need a route through ideas and a way to understand their status. | Topic, type and trail indexes, backlinks, authored revision histories, separate growth and epistemic status, and notes with return links. Search enhances an ordinary list of public entries. |
| A title-cased editorial label appeared as literal punctuation in a published article. | Garden accepts any capitalization for known block names and displays their standard labels (task 0041). |

Garden authors can focus on their writing using the category form. Type and stage have defaults, and GitHub supplies the permanent identity and date (task 0027).

R&D and project authors can enter optional listing text in a named field. The Projects form accepts a pasted HTTPS address for its button (task 0028).

The Garden form applies its website publication label on submission, so authors can publish without a separate labeling step (task 0029).

R&D offers one entrance to Garden writing and reading. The landing page lists recently revised entries, links to browsing and search, and retains earlier articles (task 0030).

Readers can search and browse both collections on R&D. Keyboard focus stays in the field as results update; clearing it restores the usual reading lists (task 0031).

Garden readers who subscribe to R&D Updates can receive shared Garden announcements through the same role. Authors can still choose a quiet Discord-only announcement (task 0033).

Readers browse one R&D collection regardless of which form the author used. Reading time and visible Discussion comment counts appear alongside dates (task 0034).

Garden cards show a preview even when the writer leaves out a summary. An abstract takes priority over other prose (task 0035).

The R&D directory uses wide-screen space for search and topic discovery. The phone layout puts search first, and visitors without JavaScript can follow the search fragment to the ordinary article links (task 0036).

All R&D writing is shareable from one public directory. Historic Garden bookmarks open the same sections, even without scripts, and existing feed subscriptions continue recognizing previously read entries (task 0037).

Project authors can enter topics and skills while writing. Readers can browse the work by type or topic with native disclosures and ordinary links, including with scripts disabled (task 0038).
