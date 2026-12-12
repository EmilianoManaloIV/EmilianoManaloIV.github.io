# Changelog

One entry per round of requests, newest first: what was asked, what changed, and how it was checked.
Rounds 1 to 22 were back-filled from the merged pull requests when this changelog was adopted (ADR 0018).
Dates are the owner's local merge dates (Pacific time). Quoted requests are the owner's words from the
working sessions, verbatim, typos included; where they weren't kept, **Asked** is reconstructed from the
pull request and marked so. The numbers under **Checked** are the ones each pull request reported.

## 2026-12-12 (round 60) · Permissions for training and data brokerage (task 0042, ADR 0025)

**Asked.** “I would request they should email me if they want to use my data for training.” “This should also apply to data brokers who may want to use my data on my page.”

**Added.** A visible permission notice, email contact, machine-readable rights and crawl preferences, and a verified Pages archive containing the TDMRep file. The manual describes licensing inquiries, checks after deployment and file-specific metadata.

**Changed after the review.** The RSL license names the restricted AI uses so conventional feed readers and link previews remain permitted. TDMRep and RSL use resource-specific rules that exclude visitor-only media and separately licensed fonts. The broker restriction appears in the human terms and descriptive metadata.

**Checked.** Offline 432 passed, fixture 459 passed, live-read 477 passed, zero failures. All had one TODO; offline and live each had two skips. Site JavaScript totaled 20,902 bytes gzipped and the largest live page was 149 KB. The comparison preserved the five announcement candidates and their content; two Garden page revision hashes refreshed. Existing article paths, feeds, QR and preview metadata passed. Chrome checks covered 320, 375, 800, 1280 and 1600 px in both themes and motion settings plus keyboard navigation without scripts.

## 2026-12-12 (round 59) · Garden block capitalization (task 0041, ADR 0023)

**Asked.** “Apply this to post script and everything as needed and make sure to add the documentation.”

**Fixed.** All 21 supported editorial names accept any capitalization. Post Script and Postscript both display as Postscript. The manual includes an authoring example.

**Checked.** Three regression tests cover authored spelling, canonical labels, margin notes, fenced examples, unknown names and downloadable Markdown. Offline 426 passed, fixture 453 passed, live 471 passed, with one TODO per build and two skips each on offline and live. JavaScript totaled 20,902 bytes gzipped and the largest live page was 148 KB. The live-source rebuild of #75 rendered its existing Open Question block and preserved the original opening line in its Markdown download.

## 2026-12-12 (round 58) · R&D Markdown authoring guide (task 0039)

**Asked.** “Can you include this into the website documentation too?” and “how does these formatted text show up in a given social media posts.”

**Added.** The owner’s manual includes a copyable essay, a separate keyed source, Garden formatting examples and a channel-by-channel explanation of how the essay reads when shared.

**Changed after the review.** Named the preview title and documented the switches that enable live delivery.

**Checked.** Rendered the manual’s example and generated its announcement text locally. Offline 423 passed (two skipped, one TODO), fixture 450 passed (one TODO), live 458 passed (two skipped, one TODO). JavaScript totaled 20,902 bytes gzipped. The largest live page was 147 KB.

## 2026-12-06 (round 57) · Classifying and finding projects (task 0038, ADR 0006)

**Asked.** “Make sure to document for both R&D and Projects how to add more categories, types, etc.”

**Added.** The Projects form offers an optional type, topics and skills. Topics and types open browsable project lists, and About counts each skill once per project. Both card surfaces use the description, then Abstract prose, then the opening prose. The owner’s manual covers publishing and extending both forms.

**Changed after the review.** Preserve historical form interpretations and resolve GitHub heading links after the build removes form prompts. Fixtures exercise both cases.

**Checked.** Offline 426 tests (423 passed, two skipped, one todo), fixture 451 (450 passed, one todo), live 461 (458 passed, two skipped, one todo). JavaScript totaled 20,902 bytes gzipped. The largest live page was 147 KB. The rendered project articles, numeric redirects, About skill list and announcement manifest matched the prior live-content build. Keyboard navigation reached a project with JavaScript disabled. Layout checks covered 320, 375, 800, 1280 and 1600 px in both themes and motion settings.

## 2026-12-05 (round 56, continued) · R&D permalinks (task 0037, ADR 0023)

**Asked.** “Put Garden entries alongside the earlier articles directly under /rd/. Keep the old links working, including links to the abstract, and don’t resend any announcements.”

**Changed.** The build emits canonical R&D entries and a new feed endpoint. Historical Garden HTML, anchors, downloads, assets, and feed identities remain usable. A Discussion-backed entry gets its full numbered title URL and a numeric shortcut. File-only entries use their stable slugs. The publisher keeps existing delivery keys.

**Changed after the review.** Resolve stale numbered links by Discussion identity in both article HTML and exported Markdown. A withdrawn target becomes plain text. References to older R&D articles use their real published routes.

**Checked.** Offline 419 tests (416 passed, two skips, one todo), fixture 444 (443 passed, one todo), and live 454 (451 passed, two skips, one todo). JavaScript totaled 20,902 bytes gzipped and the largest live page was 147 KB. The integrated live-content build preserved ten previous HTML addresses and 41 IDs in R&D and Garden. Both Abstract links opened with scripts disabled. Four announcement candidates retained their body and permanent identity. Mocked tests covered accepted receipts and Instagram’s missing-photo hold. No announcements were sent.

## 2026-12-05 (round 56) · Use the R&D directory width for discovery (task 0036, ADR 0023)

**Asked.** “Go ahead with the wider R&D layout.”

**Changed.** Wide screens show articles beside search, expandable topics and the feed. Search precedes the reading list on phones. Topic and article links work without scripts.

**Changed after the review.** Preserved a visible browse link at the search fragment when JavaScript is unavailable.

**Checked.** Offline 411 tests (408 passed, two skips, one todo), fixture 436 (435 passed, one todo), live 441 (438 passed, two skips, one todo). Gzipped JS 20,902 bytes; largest live page 147 KB. Browser checks covered 320, 375, 800, 1280 and 1600 px in both themes and motion settings, a 1920px desktop preview, keyboard search reset and no-script browsing.

## 2026-12-05 (round 55) · Preview Garden writing on R&D cards (task 0035, ADR 0023)

**Asked.** “Use the summary if I provide one, then the first paragraph of the abstract, then the first prose paragraph.”

**Changed.** Garden cards can draw their excerpt directly from the writing. The case study previews its Abstract. The article, Markdown download and social publishing handoff remain identical in the before-and-after live-content builds.

**Changed after the review.** Preserved literal entity notation and skipped standalone inline code while keeping code embedded in a sentence.

**Checked.** Built-card regressions cover precedence, section boundaries, non-prose, escaping, excerpt length and authored metadata. Offline ran 410 tests (407 passed, two skipped, one todo), fixture 435 (434 passed, one todo), and live 440 (437 passed, two skipped, one todo). Gzipped JavaScript totaled 20,902 bytes and the largest live page was 147 KB. Five browser widths from 320 to 1600 px passed in both themes and motion settings. No announcements were sent.

## 2026-12-05 (round 54) · One collection of R&D writing (task 0034, ADR 0023)

**Asked.** “Keep their original links, comments, and formatting, and don’t resend any announcements.”

**Changed.** The Garden listing on R&D includes all published entries and older articles. Dates, estimated reading time and visible Discussion counts appear together. Garden pages show the same reading time and count. File-only entries without a companion omit the count.

**Changed after the review.** Paginated replies to visible R&D comments so a thread with more than 50 replies is counted correctly.

**Checked.** Mixed entries, more than ten items, revisions, private content, search, visible and hidden replies across pages, and entries with no discussion. Offline ran 400 tests (397 passed, two skipped, one todo), fixture 425 (424 passed, one todo), live 430 (427 passed, two skipped, one todo). JavaScript totaled 20,902 bytes gzipped. Largest live page was 147 KB. Checked 320, 375, 800, 1280 and 1600 px in both themes with motion on and off. The three original article bodies and comment threads matched the previous live-content build. No announcements were sent.

## 2026-12-05 (round 53) · Notify R&D subscribers about shared Garden writing (task 0033, ADR 0023)

**Asked.** “Should also make it when a garden entry is sent, it can give the R&D updates.”

**Changed.** Amodeus uses the configured R&D Updates role when the owner shares a Garden entry with `share: social`. Discord-only sharing stays quiet. Delivery receipts retain the exact role and prevent repeat announcements.

**Changed after the review.** A Garden preview in a mixed batch could require a bot token for an unrelated webhook delivery. The check now requires the token only for live bot deliveries. A mixed-batch regression covers this case.

**Checked.** Mocked tests cover previews, confirmed and ambiguous receipts, reruns, label withdrawal and incorrect identities. Offline ran 397 tests (394 passed, two skipped, one todo), fixture 422 (421 passed, one todo), and live 427 (424 passed, two skipped, one todo). Gzipped JavaScript totaled 20,928 bytes. The largest live page was 147 KB.

## 2026-12-04 (round 52) · Retire the former Garden form (task 0032, ADR 0023)

**Asked.** “Can you remove the garden.yml and stale code from the repository?”

**Changed.** Removed the duplicate form and the retired category checks in the build, companion lookup and social classification. The R&D form is the only Garden Discussion form to maintain. Updated the owner guide, fixtures and form tests.

**Changed after the review.** No blocking findings.

**Checked.** Regression coverage rejects a submission from the retired category even if it carries both publication and sharing labels. Offline ran 389 tests (386 passed, two skips, one todo), fixture ran 414 (413 passed, one todo), and live ran 414 (411 passed, two skips, one todo). All 19 live-content HTML pages matched the previous build. Gzipped JavaScript totaled 20,928 bytes and the largest page was 144 KB.

## 2026-12-03 (round 51) · Search and browse directly on R&D (task 0031, ADR 0023)

**Asked.** “The virtual garden should be a part of R&D, not a way to navigate to its own page.”

**Changed.** R&D now contains the Garden indexes and a labeled search covering published Garden entries and earlier articles. Results update locally with a count, and clearing the query restores browsing. The previous directory and search pages redirect to the corresponding sections.

**Changed after the review.** Search includes the visible Opinion tag. Older authored links to directory sections reach the matching inline section when available.

**Checked.** Offline ran 390 tests (387 passed, two skips, one todo), fixture ran 415 (414 passed, one todo), and live ran 415 (412 passed, two skips, one todo). The two former full pages now receive redirect checks. Gzipped JavaScript totaled 20,928 bytes and the largest page measured 144 KB. Chrome verified searching both collections, no matches, Escape, focus and layout at five widths in both themes and motion preferences. Static article links were checked with JavaScript disabled.

## 2026-12-03 (round 50) · Make R&D the Garden (task 0030, ADRs 0005 and 0023)

**Asked.** “Make the R&D category my new ‘garden’.”

**Changed.** The R&D Discussion form publishes Garden entries. Visitors use one R&D navigation tab to reach recent entries, browse or search the full Garden, and read earlier articles. Garden URLs, the feed, downloads, and legacy article links are preserved.

**Changed after the review.** Submissions from the older article form keep their article URLs across rollout. The manual explains how recorded revision dates determine list order.

**Checked.** Fixtures cover publication, withdrawal, source classification and deduplicated Discord and Buffer delivery. Offline ran 398 tests (395 passed, two skips, one todo), fixture ran 423 (422 passed, one todo), and live ran 423 (420 passed, two skips, one todo). Gzipped JavaScript totaled 20,701 bytes and the largest page was 143 KB. All three live article main sections matched the prior build. Chrome checked navigation, Garden links and layout width using fixture entries at 320, 375, 800, 1280 and 1600 pixels in light and dark with both motion preferences. External deliveries were simulated.

## 2026-12-02 (round 49) · Publish Garden entries on form submission (task 0029, ADR 0023)

**Asked.** “Make it so that Garden published automatically too.”

**Changed.** Submitting the Garden form now applies the website publication label. The owner can withdraw the website entry by removing it. Existing Discussions and announcement preferences keep their previous behavior.

**Changed after the review.** The independent review found no required implementation changes.

**Checked.** The fixture uses the template’s actual default label and verifies the entry appears on the site without a social handoff. Offline ran 394 tests (391 passed, two skips, one todo), fixture ran 419 (418 passed, one todo), and live ran 419 (416 passed, two skips, one todo). JavaScript measured 20,701 bytes gzipped and the largest page was 143 KB. The hosted form submission was simulated locally.

## 2026-12-02 (round 48) · Write posts and projects with forms (task 0028, ADRs 0005 and 0006)

**Asked.** “Alright, implement the follow up.”

**Added.** R&D authors can enter a separate listing summary. Project authors can paste a button URL and enter card text. Both forms take Markdown and attachments. Existing GitHub labels control skills, opinion and external announcements.

**Changed after the review.** Pre-form Discussions keep headings that happen to match a prompt. Metadata rendered as a list can no longer leak prompts into the article. Explicit summaries preserve literal entity text and can quote a field heading.

**Checked.** A local fixture exercises both native forms and freeform submissions, omitted fields, project buttons, skills, comments, multiple photos and social previews. Offline ran 393 tests (390 passed, two skipped, one todo), fixture ran 418 (417 passed, one todo), and live ran 418 (415 passed, two skipped, one todo). Live JavaScript measured 20,701 bytes gzipped and the largest page was 143 KB. All 19 HTML pages built with current Discussions matched the main branch byte for byte.

## 2026-12-02 (round 47) · Write Garden entries with a form (task 0027, ADR 0023)

**Asked.** “Where I can have a drop down for my types. Automatically fill things I don’t have to.”

**Added.** Garden Discussions offer type and stage dropdowns, comma-separated topics, a source list and a Markdown writing area. The builder derives a stable address and creation date from GitHub. Existing front matter and the separate website and announcement opt-ins still work.

**Changed after the review.** Normalize mixed-case HTTPS schemes for citation links while preserving their spelling in the displayed citation. A fixture exercises both values.

**Checked.** Five new tests exercise defaults, validation, export, rendering and publication controls. Offline ran 379 tests (376 passed, two skipped, one todo), fixture ran 404 (403 passed, one todo), and live ran 404 (401 passed, two skipped, one todo). The offline build measured 20,701 bytes of gzipped JavaScript. The largest live page was 143 KB gzipped. Form submissions and announcements were simulated locally.

## 2026-12-02 (round 46) · Open the Virtual Garden (task 0026, ADR 0023)

**Asked.** "Objective: Evolve My Virtual Garden into an Independent Intellectual Space." "Make sure to support the posting systems already defined in the website, GitHub, Discord, etc."

**Added.** The Garden builds from owner-published Markdown and GitHub Discussions. Readers can follow links and backlinks, browse topics and research trails, search locally, use an Atom feed or download public Markdown. Garden sharing uses the existing Buffer workflow and sends through Amodeus in Studio, in preview until separately enabled.

**Changed after the review.** Exports keep only supported public metadata and preserve literal code. Withdrawn entry links become plain text. Garden sends verify Amodeus's installed bot ID and carry forward delivery history from Discussions moved into the Garden.

**Checked.** Offline ran 374 tests (371 passed, two skipped, one todo), the normal fixture ran 399 (398 passed, one todo), live ran 399 (396 passed, two skipped, one todo), and the combined fixture ran 409 (408 passed, one todo). JavaScript totaled 20,698 bytes gzipped and the largest page was 143 KB. Chrome checked five widths in both themes and motion settings, local search, the cube example, and browsing without JavaScript. Announcements and permission checks used mocks.

## 2026-12-01 (round 45) · Publish Studio jobs in the Pacific morning (task 0025, ADR 0022)

**Asked.** "Make it 5:00 AM and that would be good."

**Changed.** The workflow targets 5:00 a.m. Pacific year-round. Scheduled sends may start before noon Pacific, and a run that reaches noon with an unsent claim releases it. Manual publishing and the UTC daily cap keep their existing behavior.

**Changed after the review.** Documented the recovery path if GitHub rejects the release of an unsent claim at noon.

**Checked.** Mocked tests cover the Pacific boundaries in winter and summer, manual dispatch, UTC quota reset and releasing a claim at noon. Offline ran 353 tests (350 passed, two skipped, one todo), fixture ran 378 (377 passed, one todo), and live ran 378 (375 passed, two skipped, one todo). JavaScript totaled 19,671 bytes gzipped and the largest page about 142 KB. No live Discord messages were sent.

## 2026-11-30 (round 44) · Send Studio job digests as Amodeus (task 0024, ADR 0022)

**Asked.** "Can you make it so amodeus posts the jobs instead of the app bots?"

**Changed.** Both job channels use the installed Amodeus bot. The publisher checks the bot identity, each fixed channel and its member override, then confirms the returned author before recording delivery. The ledger retains deleted current-openings receipts while allowing one replacement after the original UTC day.

**Changed after the review.** Limited withdrawal to the two original webhook message IDs and restored pending-claim recovery guidance for the former sender.

**Checked.** Mocked tests cover authorization, channel permissions, wrong authors, and replacement without bypassing the daily cap. Offline ran 342 tests (339 passed, two skipped, one todo), fixture ran 367 (366 passed, one todo), and live ran 362 (359 passed, two skipped, one todo). JavaScript totaled 19,671 bytes gzipped and the largest page about 142 KB. A credential-free preview read the public boards.

## 2026-11-30 (round 43) · Broaden Studio job digests (task 0023, ADR 0022)

**Asked.** "Why is there no matching jobs? Is there a way to broaden job postings?"

**Changed.** Added Scopely, Crystal Dynamics and Absurd Ventures to the curated boards. The software feed includes pipeline tools and data science, and the technical art feed includes technical game design and VFX. Added a manual one-time edition for currently open jobs with the existing daily cap and delivery ledger.

**Changed after the review.** Excluded explicit film and television VFX titles, kept overlapping dispatches queued, and documented how generic location labels affect coverage.

**Checked.** Mocked tests cover role and location matching, official URLs, incomplete boards, legacy state, the daily cap, per-channel replay protection and uncertain delivery. Offline ran 326 tests (323 passed, two skipped, one todo), fixture ran 351 (350 passed, one todo), and live ran 346 (343 passed, two skipped, one todo). JavaScript totaled 19,671 bytes gzipped and the largest page about 142 KB. A read-only board preview returned five listings for each channel. No Discord messages were sent.

## 2026-11-29 (round 42) · Opt into Studio notifications (task 0019, ADR 0021)

**Asked.** "Can we also make it so that certain roles are pinged when there is a “share: social” can you also add a few bots that search for computer science, technical art, or similar jobs for my area of industry?"

**Added.** Studio members can choose R&D and Project updates under Channels & Roles. Once configured, Amodeus confirms the category and role before it submits the first shared Discord announcement. Discord-only announcements continue to use the webhook. A daily preview or digest adds software and technical art openings to separate Studio channels, with early-career listings first (task 0020, ADR 0022).

**Changed after the review.** Rechecked the shared label after Discord preflight, documented inherited permissions, and distinguished bot failures from webhook failures. The job publisher limits each channel to one digest per UTC day, deduplicates requisitions, strips unofficial links from job text, verifies the webhook again after claiming, keeps mismatched receipts, and gives preview read-only permissions. Discord delivery dates govern the daily limit, and prospect forms are skipped.

**Checked.** Four mocked tests covered category routing, replay, label removal, and the Discord-only fallback. Offline ran 300 tests, fixture 325, and live 315, with zero failures and one existing todo in each. JavaScript totaled 19,671 bytes gzipped and the largest page about 142 KB. The combined branches ran 321 offline, 346 fixture, and 336 live tests with zero failures and the same todo and budgets. The read-only preview found five software openings and two technical art openings. No live mentions or job digests were sent.

## 2026-11-29 (round 41) · Use one social sharing label (task 0018, ADR 0021)

**Asked.** "Can we just have the same tag when positing on social media since it's the same thing?"

**Changed.** A single `share: social` label opts an R&D article or Project into all enabled destinations. Use `share: discord` by itself for Amodeus only. Delivery remains tracked per discussion and channel.

**Changed after the review.** Clarified that removing both labels, when present, stops future submissions.

**Checked.** Mocked tests covered both article types, the Discord-only label, older Buffer manifests, and deduplication across label and revision changes. The live inventory showed only discussion #36, whose Discord revision matched its accepted delivery. Offline ran 296 tests (293 passed, two skipped, one todo), fixture ran 321 (320 passed, one todo), and live ran 311 (308 passed, two skipped, one todo). JavaScript totaled 19,671 bytes gzipped and the largest page about 142 KB.

## 2026-11-29 (round 40) · Open and brand the Studio community (task 0017, ADR 0021)

**Asked.** "For the rules, use the ethics as defined in my website as a base. Website updates should be announcement only."

**Changed.** The verified Studio invite opens the rules channel from the site's Discord icon. The posted rules apply the website's professional ethics references. Studio has a mint wireframe server icon, and Amodeus uses a matching tesseract avatar. Members can read website updates while posting and threads are restricted.

**Changed after the review.** No further changes were needed.

**Checked.** The Discord newcomer preview could read website updates without a composer and hid file storage and the moderator channel. The public invite resolved to Studio's rules channel and showed the custom icon. Offline ran 291 tests (288 passed, two skipped, one todo), fixture ran 316 (315 passed, one todo), and live ran 306 (303 passed, two skipped, one todo). JavaScript totaled 19,671 bytes gzipped and the largest page about 142 KB. The publishing switch remains off.

## 2026-11-29 (round 39) · Connect Studio Discord to the website (task 0017, ADR 0021)

**Asked.** “Integrate everything mentioned and do smoke testing on roles and security.”

**Added.** An optional Discord join icon in the existing social rows and a mint-accented announcement card for R&D and project discussions tagged `share: discord`. The workflow previews the card and verifies the live page and Studio channel before it can send. Discord delivery is tracked independently of Buffer.

**Changed after the review.** A malformed success response leaves a pending claim. The destination is checked after claiming and immediately before sending. A confirmation from a different channel records its IDs for review. Each publishing step has its own time budget and validates the entries selected for that destination.

**Checked.** Offline 291 tests (288 passed, two skipped, one todo), fixture 316 (315 passed, one todo), live 306 (303 passed, two skipped, one todo). JavaScript totaled 19,671 bytes gzipped and the largest page about 142 KB. Chrome checked keyboard access and icon fit at 320, 375, 800, 1280, and 1600 px in light and dark with site JavaScript disabled. Discord's no-role Onboarding preview showed public channels and hid both file storage and moderator-only channels. Delivery tests used mocked Discord responses.

## 2026-11-29 (round 38) · Share selected Projects on social media (task 0016, ADR 0020)

**Asked.** “Can I also have the option of sharing certain projects as well?”

**Added.** The `share: social` label opts a project into social announcements after the write-up deploys. LinkedIn and X link to the write-up. Instagram directs readers to Projects in the profile bio and waits for an eligible project JPEG. Accepted channels do not post again when a JPEG becomes available.

**Changed after the review.** The publisher checks project JPEG availability before querying Buffer, so a simultaneous Buffer outage cannot block the photo retry. Extra label pages contribute sharing labels without altering displayed skills.

**Checked.** Fixtures and mocked submissions cover opt-in, stale deployments, channel previews, and retrying Instagram on the same deployed revision. Offline ran 256 tests (253 passed, two skipped, one todo), fixture ran 281 (280 passed, one todo), and live ran 271 (268 passed, two skipped, one todo). JavaScript totaled 19,671 bytes gzipped. The largest page was about 142 KB.

## 2026-11-29 (round 37) · Preserve Markdown in R&D and Projects (task 0015, ADR 0005)

**Asked.** Preserve GitHub Markdown features in R&D and project write-ups.

**Added.** Both article types show code colors, checklist states, tables, and labeled GitHub alerts. Local heading and footnote links work on the published page. Wide code and tables scroll within their own regions.

**Changed after the review.** Heading targets preserve spacing and inline word boundaries. Footnote jumps handle punctuation and GitHub's differences in ID casing.

**Checked.** GitHub-rendered fixtures cover both article types. After integrating the social gallery changes, offline ran 243 tests (240 passed, two skipped, one todo), fixture ran 268 (267 passed, one todo), and live ran 258 (255 passed, two skipped, one todo). Chrome checked both article types at 320, 375, 800, 1280, and 1600 px in both themes with JavaScript disabled. JavaScript totaled 19,671 bytes gzipped, and the largest page was about 142 KB.

## 2026-11-29 (round 36) · Add photo galleries to R&D social posts (task 0014, ADR 0020)

**Asked.** Include multiple photos in the actual social post and keep the LinkedIn article card available.

**Added.** X posts can attach four photos, and Instagram carousels can include 20. The LinkedIn gallery label selects up to 20 photos. The workflow preview shows the chosen format and images.

**Changed after the review.** The build reads later pages of Discussion labels, and X and Instagram can proceed while LinkedIn waits for its gallery setting.

**Checked.** Tests cover order, limits, format filtering, duplicates, live media failures, LinkedIn label changes, and publishing replays. Offline 233 tests (231 passed, one skipped, one todo), fixture 258 (257 passed, one todo), live 248 (246 passed, one skipped, one todo). JavaScript totaled 19,671 bytes gzipped, and the largest page was about 142 KB.

## 2026-11-29 (round 35) · Give R&D articles social link cards (task 0013, ADR 0011 and 0020)

**Asked.** Use an article-specific LinkedIn card like the screenshot and check what X and Instagram can support.

**Changed.** LinkedIn announcements carry a clickable card with the article title, excerpt, and eligible thumbnail. R&D articles provide their own Open Graph and X card images when a photo qualifies. X attaches eligible photos, and Instagram uses its photo or cover with the bio prompt.

**Changed after the review.** Image-first articles use their first text paragraph for the excerpt. A confirmed LinkedIn thumbnail rejection allows one safe retry after rechecking eligibility. Tests cover unsupported formats and ambiguous responses.

**Checked.** Fixture and mocked publishing tests checked channel payloads, unsupported or unavailable images, and preview image selection without a social label. Offline 227 tests (225 passed, one skipped, one todo), fixture 252 (251 passed, one todo), live 242 (240 passed, one skipped, one todo). JavaScript totaled 19,671 bytes gzipped, and the largest page was about 142 KB.

## 2026-11-29 (round 34) · Make R&D and shared site copy editable (task 0012, ADR 0010)

**Asked.** “Integrate page into site-text.md and other text that may look to be modifiable in the future.”

**Changed.** The R&D and Guestbook landing copy, the shared Projects empty message, and the footer tagline can be edited in `site-text.md`. The existing wording and layout carry over.

**Changed after the review.** A separate fixture build verified that populated Projects lists omit the empty message even when its Markdown and source fallbacks use different wording from the original.

**Checked.** Tests cover sample edits, Markdown links, a multi-paragraph explanation, conditional empty messages, and shared footers. Offline 222 tests (220 passed, one skipped, one todo), fixture 247 (246 passed, one todo), live 237 (235 passed, one skipped, one todo). Chrome verified empty and populated lists at 375 and 1280 px. JavaScript totaled 19,671 bytes gzipped, and the largest page was about 142 KB.

## 2026-11-29 (round 33) · Simplify the desktop ERC strip (task 0011, ADR 0016 and 0017)

**Asked.** “Seems to get squished. Would this graphic be necessary or should be removed based on HCI website research?”

**Changed.** The Values section begins with the values below 1280 px. On desktop, the four-cell ERC strip remains as static Figma artwork.

**Changed after the review.** The test catches scoped CSS overrides and checks the Values sibling order. Removed a stale comment about the strip's decode.

**Checked.** The site test covers static markup, desktop visibility, print and the three Values entries. Offline 219 tests (217 passed, one skipped, one todo), fixture 244 (243 passed, one todo), live 234 (232 passed, one skipped, one todo). Chrome checked 320, 375, 800, 1279, 1280, and 1600 px in both themes, with motion enabled, reduced motion, and JavaScript disabled. JavaScript totaled 19,671 bytes gzipped, and the largest page was about 142 KB.

## 2026-11-28 (round 32) · Add ethics references to About (task 0010, ADR 0010)

**Asked.** Add the IEEE Computer Society, ACM, CAA, and AAAI ethics and professional practice references to the website.

**Added.** About has an Ethics and professional practice section after the AI-use disclosure. The owner can edit its introduction, annotations, and source links in `site-text.md`.

**Changed after the review.** CI now checks the rendered links against the editable content. A unit test covers updating a URL. The unbuilt fallback and editing notes were also corrected.

**Checked.** Offline 219 tests (217 passed, one skipped, one todo), fixture 244 (243 passed, one todo), live 234 (232 passed, one skipped, one todo). Chrome checked the four links by keyboard at 320, 375, 800, 1280, and 1600 px in both themes with motion on and off. JavaScript totaled 19,968 bytes gzipped, and the largest page was about 142 KB.

## 2026-11-28 (round 31) · Add ORCID to About & CV (task 0009, ADR 0010)

**Asked.** Link the owner's ORCID record from the website's CV section.

**Added.** The About & CV page shows the ORCID link below the PDF download. The owner can edit or hide it from the `ORCID:` line in `site-text.md`.

**Changed after the review.** Documented the optional About-only entry in ADR 0010.

**Checked.** Tested the exact destination, CV placement, and blank or missing values. The browser check covered 320, 375, 800, 1280, and 1600 px in both themes with motion on and off. Offline 217 tests (215 passed, one skipped, one todo), fixture 242 (241 passed, one todo), live 232 (230 passed, one skipped, one todo). JavaScript totaled 19,968 bytes gzipped and the largest page was about 142 KB.

## 2026-11-26 (round 30) · Attach article photos to LinkedIn and X (task 0008, ADR 0020)

**Asked.** “Shouldn't LinkedIn and X also get photo post systems too?”

**Added.** Each channel can attach the first compatible JPEG or PNG from the article, keeping its alt text and the article link. If that channel has no usable image at publishing time, it submits the text and article link.

**Changed after the review.** Photo selection observes Buffer's per-channel alt-text limits and decodes the author's image descriptions once.

**Checked.** Mocked submissions cover photo selection, per-channel limits, caption links, and unavailable images. Offline 215 tests (213 passed, one skipped, one todo), fixture 240 (239 passed, one todo), live 230 (228 passed, one skipped, one todo). JavaScript totaled 19,968 bytes gzipped and the largest page was about 142 KB.

## 2026-11-26 (round 29) · Update the Instagram fallback card (task 0007, ADR 0020)

**Asked.** The owner supplied a new square R&D graphic for Instagram announcements.

**Changed.** The Instagram fallback is the supplied artwork, encoded as a 1080 × 1080 JPEG (410,330 bytes).

**Checked.** Inspected the encoded graphic and confirmed that the built cover matches it. The launch post resolves to the new cover in the live-content preview. Offline 211 tests (209 passed, one skipped, one todo), fixture 236 (235 passed, one todo), live 226 (224 passed, one skipped, one todo). JavaScript totaled 19,968 bytes gzipped and the largest page was about 142 KB.

## 2026-11-26 (round 28) · Use the article text in social announcements (task 0006, ADR 0020)

**Asked.** “Shouldn't it only cutoff and choose to post this when the message goes beyond the character limit?”

**Changed.** LinkedIn, Instagram and X use the article's plain text with paragraph breaks. Each channel fits the text to its own limit and keeps the article link or Instagram bio prompt.

**Changed after the review.** Block boundaries remain readable around inline markup and nested sections. URL handling preserves balanced paths and adjacent links and counts dotted code identifiers as prose.

**Checked.** Tests cover exact character boundaries, URLs, Unicode, paragraph breaks and older preview artifacts. Offline 211 tests (209 passed, one skipped, one todo), fixture 236 (235 passed, one todo), live 226 (224 passed, one skipped, one todo). JavaScript totaled 19,968 bytes gzipped and the largest page was about 142 KB. The live-content preview included the entire launch article on LinkedIn and Instagram, and the opening with a link on X. Social API requests used mocks.

## 2026-11-25 (round 27) · Fit social announcements to each platform (task 0005, ADR 0020)

**Asked.** “Sure, lets do that, just In case I post something too large; the post still can be accessed regardless.” The owner asked for the same behavior for text.

**Fixed.** LinkedIn, X, and Instagram shorten announcements within their own text limits and keep the article link or bio prompt. X counts after Unicode normalization. Instagram uses the branded card if the article JPEG is too small or unavailable. The website displays the full article and its supported media.

**Changed after the review.** The formatter now uses Buffer's 2,196-unit Instagram limit, including the extra weight of newlines, and accounts for Buffer's 24-unit LinkedIn URLs.

**Checked.** Nine regression cases cover length limits, Unicode, image fallback and full website content. Offline 203 tests (201 passed, one skipped, one todo), fixture 228 (227 passed, one todo), live 213 (211 passed, one skipped, one todo). JavaScript was 19,968 bytes gzipped and the largest page was about 142 KB. Social requests used mocks.

## 2026-11-25 (round 26) · Social announcements for tagged R&D posts (task 0004, ADR 0020)

**Asked.** “Is there anyway to integrate when I "post" on my website. It can also autopost onto Instagram, LinkedIn, and Twitter?” The owner chose labeled posts and asked for a test before merging.

**Added.** The `share: social` label opts an article into announcements for LinkedIn, X, and Instagram through Buffer after deployment. The workflow previews them by default. Instagram uses a compatible article JPEG or a card in the site's colors.

**Changed after the review.** The publisher checks the live revision and current label before sending to each channel. Author images use digest-based addresses. Social runs independently of Pages, and attempts retain enough information to reconcile an uncertain result before retrying. A personal Instagram connection is caught before submission.

**Checked.** The sample article produced exact previews and three mocked submissions. The tests cover failed deploys, manifest write failures, removed labels, an older image address reused by a comment, the Instagram fallback, and partial or uncertain submissions. The offline build had 194 tests (192 passed, one skipped, one todo), the fixture build had 219 (218 passed, one todo), and the live build had 204 (202 passed, one skipped, one todo). JavaScript totaled 19,968 bytes gzipped. The largest page weighed about 142 KB under the page budget calculation.

## 2026-11-17 (round 25): Download my CV from the About page (task 0003)

**Asked:** "This is my Resume", with the PDF; the owner chose to offer it as a download, keeping the
site's email address, and re-exported the resume with it.

**Added**
- **The CV as a download:** the About & CV page's CV section has a "Download CV (PDF)" link to
  `assets/cv/emiliano-manalo-cv.pdf` (148 KB, one page, fetched only when tapped) in place of "A
  downloadable CV is on its way" (R-14).
- **"Update your CV"** in the manual: upload a new PDF under the same name from GitHub, with what the
  build checks and what only the owner can check.

**Changed**
- `docs/USABILITY.md`: the missing CV moves to Fixed; only the hand-written skill groups stay Known, so
  the launch-readiness check stays pending.

**Changed after the review**
- The manual now warns that changing the email in `site-text.md` needs a CV with the new address at the
  same time, and lists every check the build makes on the PDF; the PDF reader skips `endstream`, and the
  active-content guard matches names only where a PDF dictionary uses them, so a harmless re-export
  can't fail by chance (task 0003, "After the review").

**Checked**
- New tests: the About page offers the CV with `download` and no empty state, and no other page links
  it; the built PDF is real, one page and under 1 MB; its email link equals the `Email:` line of
  `site-text.md`, read from compressed streams too; the check rejects a wrong or missing address in plain
  and compressed PDFs; the PDF carries no scripts, launch actions or embedded files.
- Unit and site checks: offline build 180 tests (178 pass, 1 skipped, 1 todo); fixture build 205 (204
  pass, 1 todo); live build 190 (188 pass, 1 skipped, 1 todo).
- JavaScript 19,953 bytes gzipped, unchanged by this round (budget 32 KB); the largest page about 142 KB
  gzipped (budget 200 KB); the PDF is a download, not part of any page's weight.
- Browser (headless Chrome): the CV section at 320, 375, 800, 1280 and 1600 px in light and dark, the
  link 36 px tall with no horizontal scroll, the PDF served as `application/pdf` byte for byte; no console
  errors.

## 2026-10-21 (round 24): A Projects page with a hands-on 4D cube (task 0002, ADR 0019)

**Asked:** "I want to add a project page to my website while retaining the style that is currently
established. Just like the research had a VR-headset, my project page should have a 4D cube." Then: "Make
sure to pull the current repository on GitHub since I included change manually and the appropriate mark
down file for adding my own own information remotely."

**Added**
- **`/projects/`,** in the R&D page's layout: the heading, an intro from a new `## Projects intro` section
  at the end of `site-text.md` (the owner's own words above it untouched), and every project card, newest
  first (R-13).
- **A hands-on tesseract** beside the heading: the 16 corners and 32 edges of a 4D cube, turned in the
  xw, yw and zw planes and projected to 3D, then drawn like the headset. Drag, the arrow keys, Home and
  Reset work as on the other models; the 4D turn runs only while motion is on. Its largest projected
  radius, `2d / √(d² − 4)`, is computed in closed form, so `fitScale()` keeps it inside its frame at any
  angle (`tesseract()`, `rotate4()`, `project4()`, `tesseractRadius()` in `js/geometry.js`).

**Changed**
- **The home page previews the two newest projects** and links to the rest with "All projects"; with no
  projects it keeps its empty state and no link (amends ADR 0006).
- **Projects joins the nav as 02:** 00 Home, 01 About, 02 Projects, 03 R&D, 04 Guestbook, on every page
  and both templates; project pages mark Projects as current (amends ADR 0015).
- Project pages' breadcrumb and "Back to all projects", and the 404's way back, go to `/projects/`.
- ADRs 0006, 0009 and 0015 carry amendments pointing to ADR 0019; requirements R-03, R-08 and R-11
  amended, R-13 added; ARCHITECTURE, USABILITY, MANUAL, README and `CLAUDE.md` updated.

**Changed after the review**
- **The tablet header no longer squeezes:** with five nav items, from 800 to about 940 px each label
  broke its number from its name, the theme toggle wrapped, and the social icons shrank to 17 px, under
  their 24 px target. The tools now wrap to a second row there; measured in headless Chrome from 320 to
  1600 px in both themes with no broken label and every icon at least 24 px.
- Amendments added to the three ADRs this changes; the README's layout table and test count, and
  `CLAUDE.md`'s ADR range, corrected; the console's unused "TESS" label removed (task 0002, "After the
  review").

**Checked**
- New tests: the tesseract's corners, edges and degree; `rotate4` keeping lengths; the sampled worst
  radius within 1% of the bound; the cube inside its frame at every sampled 4D and 3D angle together; the
  Projects page, its hands-on model and its list; the five-item nav and its marks; the home preview of
  two with its link, and none offline; no `/#projects` links left; the intro from `site-text.md`; the
  tablet header's wrapping. The sample data gained a third project.
- Unit and site checks: offline build 175 tests (173 pass, 1 skipped, 1 todo); fixture build 200 (199
  pass, 1 todo); live build 185 (183 pass, 1 skipped, 1 todo). The skip is the sample-data-only projects
  check; the todo is the launch-readiness check for `TODO` placeholders.
- JavaScript 19,898 bytes gzipped (budget 32 KB); the largest page about 141 KB gzipped (budget 200 KB),
  the Projects page about 140 KB.
- Browser (headless Chrome; the in-app browser was unavailable): the Projects page at 320, 375, 800, 1280
  and 1600 px in light and dark, the model beside the heading from 800 px, no horizontal scroll; the cube
  turning with motion on and frozen with motion off and under reduced motion; arrow keys, Home and Reset;
  the home preview; no console errors.

## 2026-10-21 (round 23): Adopt the engineering methodology kit (task 0001, ADR 0018)

**Asked:** "Integrate this template into this project along with its standardard."

**Added**
- **The kit's documents, adapted to this site:** `ARCHITECT.md`; `CHANGELOG.md` (this file, back-filled
  from PRs #1 to #26); `docs/requirements.md` (R-01 to R-12, Q-01 to Q-11, each citing its ADR);
  `docs/ARCHITECTURE.md`; `docs/USABILITY.md`; the task and ADR templates and READMEs; and the PR template.
  Every change now starts as an approved task spec and ends with a reviewed PR and an entry here (task 0001).
- **Two agents:** `implementer` and `test-engineer`, on Sonnet, with this repository's test files, three
  builds and boundaries.

**Changed**
- **`CLAUDE.md`** restructured into the kit's sections (role, communication, approval boundaries,
  simplicity, project map, build, testing, code standards, labelling, documentation duties, gates, agents,
  Git, security, done, pitfalls), with every earlier rule kept. Branches are now `task/NNNN-slug`.
- **`code-reviewer`** rewritten from the kit, on Opus, with this site's correctness risks; its JavaScript
  budget corrected from 10 KB to 32 KB.
- **`main` is protected:** pull requests need the `test` check to pass. The owner, as administrator, can
  still commit `site-text.md` edits straight from GitHub's editor, which the build validates (ADR 0018).
- The kit's multi-platform `build.yml` was not added: the existing workflow already tests every PR (ADR 0018).

**Changed after the review**
- A stale USABILITY row about `TODO` site text corrected; the owner's web-editor path for `site-text.md`
  kept working under branch protection and documented; the camera-scan claim attributed; local dates;
  the PR count; the terrain's noise reference; agent instructions that needed a browser; the reviewer's
  simplicity check restored (task 0001, "After the review").

**Checked**
- Unit and site checks: offline build 156 tests (155 pass, 1 todo); fixture build 176 (175 pass, 1 todo);
  live build 166 (165 pass, 1 todo), unchanged, since this round changes no code. The todo is the
  launch-readiness check for `TODO` placeholders.
- JavaScript 19,013 bytes gzipped (budget 32 KB); every page under the 200 KB budget (the site test).
- Every relative link and anchor in the new and changed Markdown files resolves; `CLAUDE.md` has all 16 of
  the kit's sections; the three agents' frontmatter is complete.

## 2026-10-20 (round 22): The owner's portrait (PR #26)

**Asked:** "Here is my portrait, what do you think?", then "Yeah, do the crop. No alt text will be necessary."

**Added**
- **Portrait:** the owner's photo replaces the grey placeholder on the home page's About card and the
  About & CV page, cropped to the frame's 5:4 shape, 1088 x 864, 112 KB, with no camera or location data.
  `alt=""` by the owner's choice; lazy-loaded on the home page, eager on the About page, where it is near
  the top.

**Changed after the review**
- Compressed harder (161 KB to 112 KB) for conference Wi-Fi; the About page's copy loads eagerly.

**Checked**
- Offline 155, fixture 175, live 165 passing, 1 todo each. Browser at 1280 and 375 px: no overflow, no
  console errors.

## 2026-10-20 (round 21): A README about the project; the owner's guide moves to a manual (PR #25)

**Asked:** "Change ReadMe to be more about how this project was created, the tech stack, and any relevant
information regarding what I built; instead of noting all the things you can do with it. You can probably
just turn that into a manual/documentation that is separated from the ReadMe."

**Added**
- **`docs/MANUAL.md`:** the owner's how-to sections, moved word for word apart from link paths, with a
  contents list that gained the missing "The AI-use note" entry.

**Changed**
- **`README.md`:** the project's story in the owner's voice: how it was made, the stack, what was built,
  the layout, local commands, the decision records, and credits.

**Changed after the review**
- A fact-check corrected two claims: the web manifest is not generated, and the review ran before nearly
  every PR, not every one.

**Checked**
- Offline 155 passing, 1 todo. Every relative link and anchor resolves; the manual's text matches the old
  README's exactly.

## 2026-10-20 (round 20): Figma's icons, ID strip and labels; the background echoes removed (PR #23)

**Asked:** "No more bootstrap, I just want to remove the console in the background. A lot of elements from
the figma elements I designed should be implemented appropriately." Then: "Re-Add lines separating each
category, but nothing more."

**Added**
- **Social icons:** outline Instagram, LinkedIn, X and GitHub icons in the header and footer, as in Figma,
  instead of "IG in X GH" (ADR 0017).
- **The ID strip** in the values band as Figma's joined row of cells, and the banner's System Core, Batch
  and Serial labels as one mint grid.
- **Section lines:** a plain rule above About, Projects and Contact, without the old headings.

**Changed**
- The faint console echoes and the data columns are removed; the banner console stays.

**Fixed**
- The ID strip no longer overflows phones of 360 px and narrower.

**Changed after the review**
- The strip's phone layout fixed and re-measured at 320, 360 and 375 px; the SVG attributes in the markup
  allowlist test scoped to the SVG tags only; an orphaned rule removed; 9 px labels raised to 10 px.

**Checked**
- Offline 155, fixture 175, live 165 passing, 1 todo each. Browser at 320, 360, 375, 800, 1280 and 1920
  px, both themes: no horizontal overflow on any page, no console errors.

## 2026-10-20 (round 19): Faint data columns, a decoding ID row, a bigger teapot (PR #22)

**Asked:** "Make the Utah teapot bigger, make the "ERC ID 023132 etc." more dynamic and visually
interesting. Add faded vertical consoles in the background as well in the 3D object area; doesn't have to
be related to the current console. Just feels like there should be things visually in there."

**Added**
- **Data columns:** faint, motion-gated columns of made-up readouts behind the banner art and the footer
  teapot (removed again in round 20).
- **Decoding ID row:** the values band's ERC / ID / Batch text decodes from glyphs as it arrives (ADR 0016).

**Changed**
- The footer teapot about 1.6 times larger on tablets and up.

**Changed after the review**
- The larger teapot cap limited to tablets and up; each column kind given its own pace; tests check the
  column kinds against the script and the stacking rules.

**Checked**
- Offline 155, fixture 175, live 165 passing, 1 todo each; JavaScript about 19 KB gzipped.

## 2026-10-20 (round 18): A pages-only nav; contact and the teapot end every page (PR #21)

**Asked:** a friend's feedback, passed on by the owner: "The part at the bottom of orojects feels
disjointed as well as projects being 02 and then jumping to 04 whie habing to click and a link at the top
to get to 03".

**Changed**
- **Nav:** links whole pages only, 00 Home, 01 About, 02 R&D, 03 Guestbook (ADR 0015).
- **Footer:** the contact details move into every page's footer, and the Utah teapot replaces the torus as
  the one model ending every page; the 404 loses its second teapot.

**Changed after the review**
- The card page's duplicate footer contact hidden; a teapot-based fit test; phone spacing.

**Checked**
- Offline 153, fixture 173, live 163 passing, 1 todo each.

## 2026-10-20 (round 17): Banner art matched to Figma; the home headings removed (PR #20)

**Asked:** "Make the objects in my figma design exactly the same for the hero page. Especially the plane
that should be jagged and "terrain like" rather than a tear drop wave. Furthermore, I want that object that
is a spheroid by have a cylinder slice through it. Also, the "01 / About" text and each consequence text of
separation can be removed. Show me the preview of the design."

**Added**
- **The pierced spheroid** and **jagged, drifting terrain**, placed at Figma's positions across the whole
  desktop banner (ADR 0014).

**Changed**
- The home page's "01 / About"-style headings and margin notes removed; screen readers keep hidden headings.

**Changed after the review**
- The Contact teapot's grid row fixed; the layout mode read on resize instead of every frame. The terrain
  later enlarged at the owner's request.

**Checked**
- Offline 153, fixture 173, live 163 passing, 1 todo each. Browser at 375, 800, 1280 and 1920 px.

## 2026-10-19 (round 16): An AI-use disclosure and an Opinion tag (PR #19)

**Asked:** "Yes! I would really appreciate a disclosure note and a small opinion tag! Thank you so much!"

**Added**
- **Disclosure:** "Built with AI assistance · How this site was made" in every footer, linking to a new
  About section whose text lives in `site-text.md` (ADR 0013).
- **Opinion tag:** an R&D discussion labelled `opinion` shows an outlined Opinion tag.

**Changed after the review**
- A test that would have blocked the live deploy fixed; a visible separator before the tag.

**Checked**
- Offline 150, fixture 170, live 160 passing.

## 2026-10-18 (round 15): Pre-launch audit (PR #18)

**Asked:** "Go ahead with the pre-launch audit."

**Fixed**
- **Contrast:** orange link buttons from 2.43:1 to 6.17:1 with dark text; skill tags to 4.73:1; tag
  counts, the current-page underline and dark-mode rail dots (ADR 0012).
- **Print:** a site-wide black-on-white print stylesheet.

**Added**
- Tests for contrast from the tokens in both themes, print, and a 200 KB page budget.

**Changed after the review**
- Skill tags no longer print cream on white; a print test that passed for the wrong reason fixed.

**Checked**
- Offline 147, fixture 167 passing. Pages about 136 KB with every font.

## 2026-10-18 (round 14): The conference kit (PR #17)

**Asked:** "Go ahead with the conference kit (QR card and launch polish)."

**Added**
- **`/card/`:** a QR code from a dependency-free encoder (`tools/qr.mjs`), a printable badge, Save contact
  and Share; "Show my QR card" in every footer (ADR 0011).
- Link-preview and home-screen-icon tags when their images exist; the web manifest; a generated sitemap
  and `robots.txt`.

**Changed after the review**
- An independent decoder confirmed the codes decode exactly.

**Checked**
- Offline 144, fixture 164 passing. The PR left the camera scan to the owner, who reported in the session
  that the code opened the site before merging.

## 2026-10-18 (round 13): Site text in one file (PR #16)

**Asked:** (reconstructed from PR #16) let the owner edit the bio, values, education, experience, email
and links without touching HTML.

**Added**
- **`site-text.md`:** every piece of page copy and every link, filled into the pages by the build, with
  plain-language errors that leave the last good site live (ADR 0010).

**Changed after the review**
- Valid `&` links, `$` in addresses, duplicate or misspelled headings, stray paragraphs, `*` inside
  links, and mixed line endings in the contact card all handled, with tests.

**Checked**
- Offline 127, fixture 147 passing; the built site byte-for-byte identical apart from the contact card.

## 2026-10-18 (round 12): The Utah teapot, hands-on models, big screens (PR #15)

**Asked:** (reconstructed from PR #15) usability-driven graphics, the Utah teapot, and a larger JavaScript
budget.

**Added**
- **Hands-on models:** the Utah teapot and the footer torus turn by drag or arrow keys, with a hint and
  Reset view; a VR headset on the R&D heading (ADR 0009).
- **A reading-progress bar**, section markers, a friendly 404, and hover and focus feedback.
- **Big screens (1600 px and up):** a scaled-up layout, a full-width banner, margin labels and a faint
  ambient sphere.

**Changed**
- The JavaScript budget raised from 10 KB to 32 KB gzipped.

**Fixed**
- Contact sat 90 px left on big screens; the headset could spill past its frame.

**Changed after the review**
- Drag direction, focus contrast, right-click and two-finger drags, browser shortcuts, the screen-reader
  label, captions without JavaScript, and section rules in high-contrast mode and print.

**Checked**
- Offline 116, fixture 136 passing; about 16.8 KB of JavaScript.

## 2026-10-18 (round 11): Video clips (PR #14)

**Asked:** (reconstructed from PR #14) short clips in posts and projects instead of GIFs.

**Added**
- **Clips:** `.mp4` (H.264) and `.webm` dragged into a discussion become muted, looped, motion-gated video,
  read and checked by a zero-dependency container parser; HEVC is refused with a warning (ADR 0007).

**Changed after the review**
- The clip parser returns nothing instead of throwing on hostile input.

**Checked**
- Offline 105 tests (104 pass, 1 todo), fixture 125 (124 pass, 1 todo).

## 2026-10-18 (round 10): Ambient motion and scroll reveals (PR #13)

**Asked:** (reconstructed from PR #13) a visual pass in the branding guide's style.

**Added**
- A drifting page grid, a scanning dot field, a bigger console, console echoes, and scroll reveals, all
  under the motion rules (ADR 0008).

**Changed after the review**
- Reveal timings that could leave a heading clipped on tall screens.

**Checked**
- Offline 101, fixture 121 passing.

## 2026-10-18 (round 9): The owner's README (PR #12)

**Asked:** (reconstructed from PR #12) a guide to running the site from Discussions.

**Added**
- `README.md` as the owner's day-to-day guide (later moved to `docs/MANUAL.md` in round 21).

**Checked**
- Every claim checked against the code; offline build passing.

## 2026-10-18 (round 8): Projects from Discussions (PR #9)

**Asked:** (reconstructed from PR #9) publish projects the same way as posts, with skills.

**Added**
- **Projects:** discussions in **Projects** become cards and pages; `skill:` labels fill the About page's
  "From my projects" list with counts (ADR 0006).

**Changed after the review**
- `Link:` parsing that could swallow body text; empty states that relied only on `:has()`.

**Checked**
- Offline 97, fixture 117 passing.

## 2026-10-18 (round 7): Cache-busting (PR #8)

**Asked:** (reconstructed from PR #8) the R&D model and Motion button appeared broken right after a deploy.

**Fixed**
- Browsers mixed new pages with cached old scripts; the build now fingerprints every script and stylesheet
  address (ADR 0005).

**Checked**
- Offline 88, fixture 98 passing.

## 2026-10-18 (round 6): A motion toggle on every page (PR #7)

**Asked:** (reconstructed from PR #7) make the footer torus turn on every page.

**Added**
- A Motion toggle in every page's footer, sharing one remembered state with the banner's (ADR 0004).

**Checked**
- Offline 85, fixture 95 passing.

## 2026-10-18 (round 5): R&D posts, comments and a guestbook from Discussions (PR #5)

**Asked:** (reconstructed from PR #5) publish R&D posts from GitHub Discussions, with comments and a
guestbook.

**Added**
- **The build:** a zero-dependency Node build in GitHub Actions turns Discussions into posts, comments and
  a guestbook, with an allowlist sanitizer and images copied onto the site (ADR 0005).

**Changed after the review**
- Two independent security reviews; their fixes harden the sanitizer against structure breakouts.

**Checked**
- 25 render unit tests; offline 85, fixture 95 site checks.

## 2026-10-18 (round 4): About & CV and the R&D blog (PR #4)

**Asked:** (reconstructed from PR #4) move depth onto separate pages; remove Talk and Research.

**Added**
- `/about/` and `/rd/`, with the shared header and footer kept identical by a test (ADR 0004).

**Changed**
- Talk and Research removed from the home page.

**Checked**
- 50 passing, 1 todo.

## 2026-10-18 (round 3): Mobile fixes, wayfinding, share and copy (PR #3)

**Asked:** (reconstructed from PR #3) fix the mobile artifacts, then add interaction aids.

**Added**
- Wayfinding (a dot rail and a phone section bar), share and copy (ADR 0003).

**Fixed**
- Stretched canvases on phones, and banner shapes cut off at the canvas edge.

**Checked**
- 37 passing, 1 todo.

## 2026-10-18 (round 2): Banner v2 (PR #2)

**Asked:** (reconstructed from PR #2) make the banner match Figma more closely and feel alive.

**Added**
- A full-height console typing telemetry from the shapes, the headline decode, the visitor's device
  readout, the cube behind "Bridging", and the globe (ADR 0002).

**Checked**
- 30 passing, 1 todo.

## 2026-10-18 (round 1): The site, version 1 (PR #1)

**Asked:** (reconstructed from PR #1) a personal website for the conference, from the Figma design.

**Added**
- The home page from the Figma Sites design at three breakpoints, Figma's colours in light and dark,
  canvas wireframes, a dark-mode toggle, a Motion toggle, self-hosted fonts, a vCard, and GitHub Actions
  testing and deploying to Pages (ADR 0001, 0002).

**Checked**
- 26 passing, 1 todo.
