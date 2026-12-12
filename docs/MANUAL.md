# Owner's manual

How to run the site day to day: site text, posts, projects, clips, skills, the guestbook, moderation, and the conference card. You never edit HTML to publish. R&D posts, projects, and the guestbook all come from this repository's [Discussions](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/discussions), and the site rebuilds within about a minute of any change, from the web or the GitHub mobile app.

For how the site was made and how it works inside, see the [README](../README.md).

- [Edit your site text](#edit-your-site-text)
- [At the conference: your QR card](#at-the-conference-your-qr-card)
- [Link previews and home-screen icon](#link-previews-and-home-screen-icon)
- [Update your CV](#update-your-cv)
- [Publish an R&D post](#publish-an-rd-post)
- [Announce an R&D post or project on social media](#announce-an-rd-post-on-social-media)
- [Connect the Studio Discord server](#connect-the-studio-discord-server)
- [Add a project](#add-a-project)
- [Add a video clip](#add-a-video-clip)
- [Skills on the About page](#skills-on-the-about-page)
- [What do I edit? Topics, types, stages and boards](#what-do-i-edit)
- [The AI-use note](#the-ai-use-note)
- [The guestbook](#the-guestbook)
- [Edit, hide, or remove](#edit-hide-or-remove)
- [Moderate comments and signatures](#moderate-comments-and-signatures)
- [If something doesn't show up](#if-something-doesnt-show-up)

## AI training requests and search

The same email route handles data-broker requests. The public terms require prior written permission for collection from this site for profiling, enrichment, resale, licensing or onward supply. Ask the broker to identify the data, intended recipients and proposed use. The HTML rights statement repeats the reservation and the RSL terms link points to the full policy. The AI-specific protocols describe AI uses. Publishing these terms does not submit an opt-out or deletion request to an individual broker.

Publishing an R&D entry or project applies the site’s rights notice on the next build. Ordinary search engines can index the page and show a link and snippet. The owner reserves AI training and other stated uses of their original content. Anyone seeking a license should email the contact shown on the site and obtain written permission before using it. Changing the **Email** line in `site-text.md` updates the contact on the next build.

If someone requests permission, ask which works or URLs they want to use, for what purpose, with which model, and for how long. Keep a copy of any written agreement. A request by itself grants no permission. Works credited to someone else, public-domain material, visitor contributions and independently licensed assets retain their own rights. Copies posted directly on GitHub or social platforms are served from other domains.

**Check after deployment.** Open a newly published article and follow its rights notice to the email link. Check `/robots.txt`, `/license.xml`, `/trust.txt` and `/.well-known/tdmrep.json` on the live origin. The last address must return JSON, including the leading dot in its directory name. Check a normal search crawler and a named training crawler separately when changing the robots groups. Keep the sitemap and existing share previews accessible. These controls declare permissions to cooperating crawlers. They cannot guarantee that all copies are excluded from training or remove material previously collected.

**Photos, video and downloadable documents.** A website-level declaration does not travel inside a downloaded file. For a photo or video you control, use a metadata editor that supports the IPTC/PLUS **Data Mining** field. Select **Prohibited except for search engine indexing**, add the owner’s copyright notice, export a copy, then reopen the exported file and verify both fields. For signed media, include the CAWG training/mining assertion in the authorized signing workflow and validate the exported manifest and signature. For an owner-controlled PDF or EPUB, set the TDMRep reservation to `1` in the format-specific embedded metadata, then inspect the published copy. Preserve source masters, existing signatures and credits. Check permission with the photographer or other rights holder before tagging someone else’s work. [IPTC photo metadata guide](https://www.iptc.org/std/photometadata/documentation/userguide/) · [CAWG signing assertion](https://cawg.io/training-and-data-mining/1.1/) · [TDMRep](https://www.w3.org/community/reports/tdmrep/CG-FINAL-tdmrep-20240510/)

## Edit your site text

Your bio, values, education, experience, landing page copy, footer tagline, and contact links live in [`site-text.md`](../site-text.md).

**From a phone or a computer:**

1. Open [`site-text.md`](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/blob/main/site-text.md) on GitHub.
2. Tap the **pencil** (Edit) button.
3. Change the text under any `## Heading`. Keep the heading lines as they are.
4. Tap **Commit changes**, then **Commit changes** again.

The site updates in about a minute.

`main` is protected, so code changes arrive by pull request with passing tests. As the repository's
administrator you can still commit `site-text.md` edits straight to `main` this way: if GitHub offers
**Commit directly to the `main` branch** with a note about bypassing rules, that's expected. The build
checks the file before deploying.

**Tips:**
- **Formatting:** `*italic*`, `**bold**`, and `[link text](https://example.com)` work. Most sections are a single paragraph. **About story** can have several, with a blank line between them. Bullet lists aren't supported.
- **Education and Experience:** each entry is a `### When | Title` line, such as `### 2023–2027 | B.S. Computer Science`, followed by a sentence or two. Add or remove entries, keeping at least one in each.
- **Projects intro** appears under the Projects page heading. **Projects empty state** is shared by the home and Projects pages and appears when there are no projects.
- **R&D intro** appears under the R&D page heading. **R&D empty state** appears when there are no posts. Keep the Discussions link in Markdown if you want readers to follow it. **R&D how this works** can have several paragraphs. Edit individual posts in GitHub Discussions.
- **Guestbook intro** appears under the Guestbook heading. **Guestbook empty state** appears when there are no signatures.
- **Footer tagline** appears on every page with the shared footer, including articles and project write-ups.
- **Links:** leave a social link empty, with nothing after the colon, to hide it everywhere. Email is required. If you change your email, [upload a CV](#update-your-cv) with the new address at the same time, or the update stops until you do.
- **ORCID:** edit the `ORCID:` line under `## Links`. It appears below **Download CV (PDF)** on About & CV. Leave the line blank to hide it.
- **Ethics references** live under `## Ethics and professional practice`. Leave a blank line between paragraphs and use `[title](https://example.com)` for each source link.
- **If a change doesn't appear:** a mistake stops the update and your site stays as it was. Open the [Actions tab](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/actions), and the failed run says what to fix: a missing, duplicated, or misspelled heading, a bad link, or an extra paragraph. Fix it soon, because new posts, comments, and signatures also wait until the file is valid.

## At the conference: your QR card

Open **[emilianomanaloiv.github.io/card](https://emilianomanaloiv.github.io/card/)** on your phone. The footer of every page links to it as "Show my QR card".

- **Hold it up:** the QR code fills the screen and scans in light or dark mode. Turn your screen brightness up.
- **Print it:** print the page and you get a 4 × 3 in badge insert with the code, your name, and your title.
- **Stickers and slides:** download the code itself from the link on the card page, or use `/card/qr.svg`. It's a sharp SVG that scales to any size.

**Test it before you print:** scan the code from the card page with your phone's camera. It should open your site.

## Link previews and home-screen icon

Two optional images make the site look finished when it's shared or saved. Export them from the Figma file and add them to `assets/img/` on GitHub with **Add file → Upload files**.

| File | Size | What it does |
|---|---|---|
| `assets/img/share.png` | 1200 × 630 | The preview picture for pages outside individual R&D articles |
| `assets/img/apple-touch-icon.png` | 180 × 180 | The icon when someone adds your site to an iPhone home screen |

The site picks them up on the next build. You don't need to change any code.

An individual R&D article uses its first compatible image for link previews,
even if the article has no social label. Use a JPG or PNG up to 5 MB, at least
1200 × 627 and at most 4096 px on either side. A wide image around 1.91:1 crops
well. An article without a qualifying image uses a compact card.

## Update your CV

Your About & CV page has a **Download CV (PDF)** link to [`assets/cv/emiliano-manalo-cv.pdf`](../assets/cv/emiliano-manalo-cv.pdf). To replace it:

1. Export your resume as a PDF and rename the file `emiliano-manalo-cv.pdf`, exactly.
2. Open the [`assets/cv`](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/tree/main/assets/cv) folder on GitHub and choose **Add file → Upload files**.
3. Drag the PDF in, then **Commit changes**, choosing **Commit directly to the `main` branch** (the note about bypassing rules is expected, as for site text). It replaces the old one, and visitors get it within a few minutes.

**What the build checks:** the PDF is one page, under 1 MB, carries no scripts or embedded files, and its email is a link that matches the email in [`site-text.md`](../site-text.md). If any of these fails, the update stops and your site stays as it was; the failed run in the [Actions tab](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/actions) says which. Fix it soon, because new posts, comments, and signatures also wait until it passes.

**What only you can check:** the email *printed* at the top of the PDF. The build reads the link but can't read printed text, so look at it before uploading.

## Publish an R&D post

1. Open **GitHub Discussions → New discussion → R&D**.
2. Enter a title and your Markdown in **Writing**. Choose a type and growth stage or keep **Research note** and **Seed**. Add topics and sources as needed.
3. Click **Start discussion**. The form applies **garden: publish**. After the next successful build, the entry appears in the Garden, and the R&D page lists it alongside earlier articles. The list uses your recorded revision date, or the publication date when no revision is recorded.
4. For citations, withdrawal, downloads and optional announcements, see [Virtual Garden](#virtual-garden).

To choose the text on a Garden card, set the optional `summary` in the entry’s JSON front matter. When using the R&D form, you can simply write a `## Abstract` heading followed by a paragraph under **Writing**. The card previews that paragraph, or your first ordinary paragraph if there is no abstract paragraph. Automatic excerpts use the same roughly 160-character limit as older article cards.

Earlier R&D articles keep their original pages, comments and article formatting. Find them under **Virtual Garden → Recently revised** on the R&D page. Each listing shows its date and estimated reading time. Entries connected to a Discussion also show the number of visible comments and replies at build time. You do not need to migrate or relabel old posts.

### Format a new R&D post

For an essay, select **Essay** as the entry type and put the title in the Discussion title field. Copy the example below into **Writing**, replacing the prompts with your own words. Each section is optional. Leave a blank line between paragraphs.

~~~markdown
## Abstract

Summarize your question and why it matters to the reader.

## The question

Introduce your question. Use **bold** for a key phrase or *italics* for emphasis.

## Discussion

Explain your reasoning. Cite a source where you use it [@source-name].
Put a short aside in a footnote.[^1]

::: Counterargument
Describe an objection and how it affects your argument.
:::

::: Postscript
Add a later observation. Include the date if the timing matters.
:::

[^1]: Give the extra detail here.
~~~

In **Sources**, enter one reference per line. For the example above, enter `[source-name] https://example.org/article` and replace the URL with your source. The key connects the passage to its reference. The footnote definition stays in **Writing**.

| To write… | Markdown to enter in Writing |
|---|---|
| A section or subsection | `## Method` or `### Materials` |
| A bulleted or numbered list | Start each item on a new line with `- ` or `1. `. |
| A quotation | Start the line with `> `. |
| A revision with struck-through words | `~~earlier wording~~` |
| An inline code name | `` `terrainHeight()` `` |
| A code block | Put three backticks on their own lines around the code. Add `js` after the opening backticks for basic JavaScript highlighting. |
| An external link | `[Read the paper](https://example.org/article)` |
| A link to another Garden entry | `[[entry-id]]`; for a specific section, use `[[entry-id#method\|its method]]` with the target entry’s actual ID and section. |
| An image or diagram | Attach the image to the Discussion and give it descriptive alt text, e.g. `![Wireframe terrain viewed from above](attachment-url)`. Keep the GitHub attachment URL. |
| A note alongside your argument | Open with `::: Sidenote` on its own line, write the note, then close with `:::` on its own line. See [Virtual Garden](#virtual-garden) for all editorial block names. |

GitHub’s preview and the published Garden use different renderers. For a new R&D entry, use ordinary lists for tasks and attach a diagram when relationships need a visual explanation. GitHub pipe tables and task checkboxes have richer rendering in [legacy articles and Projects](#format-a-write-up).

### How R&D Markdown appears on social media

These previews use the sample above with the title **Example essay**. A longer title leaves less space for the body. The sharing label selects an entry for preview. After a successful Pages deployment, live delivery requires `GARDEN_PUBLISH=true` plus `SOCIAL_PUBLISH=true` for Buffer destinations or `DISCORD_PUBLISH=true` for Studio.

With `share: social`, LinkedIn, X and Instagram receive the title and plain-text body. For example, `Use **bold** for a key phrase` becomes “Use bold for a key phrase.” A heading such as `## Abstract` becomes a line reading “Abstract.” The Counterargument and Postscript blocks keep their labels and words. Lists keep item text, and code loses syntax coloring. A link keeps its visible words. A citation such as `[@source-name]` becomes a marker such as `[1]`; a footnote marker becomes ordinary text. Readers can follow the reference links and read the note definitions on the website.

| Destination | What readers get for the example essay |
|---|---|
| LinkedIn | The title, body and article URL, with a clickable article card by default. The sample fits in full. The publisher shortens longer text only when necessary and reserves room for the URL. |
| X | One post with the title, as much body text as fits, and the article URL. The sample ends partway through Discussion with an ellipsis before the URL. Eligible photos can accompany it. |
| Instagram | A photo or carousel with the plain-text caption, ending “Read it via the Virtual Garden on my website.” The text-only sample waits for an eligible JPEG. |
| Studio Discord | Amodeus posts a linked title and links to read and discuss the entry. An explicit entry summary can supply the embed description. The automatic Abstract excerpt on the R&D listing does not populate that description. |

For image requirements, gallery labels and publishing controls, see [Share a Garden entry](#share-a-garden-entry).

### Format a write-up

In legacy R&D articles and **Projects**, use fenced code with a language name for syntax
colors, `- [x]` and `- [ ]` for Done and Planned lists, and GitHub alerts for
labeled callouts. Tables and long code scroll within their own boxes on narrow
screens. Link to headings with their GitHub fragment and use Markdown footnotes
for references readers can jump to and back from. Attach diagrams as images with
alt text and describe the main takeaway in the write-up.

### Mark a post as opinion

For legacy R&D posts that argue a view, rants included, open the discussion and pick the **`opinion`** label in the right sidebar. The post and its R&D card show a small **Opinion** tag within a minute. Remove the label to take the tag off.

## Announce an R&D post on social media

The `share: social` label opts one of your legacy R&D articles or Projects write-ups into announcements
on LinkedIn, X, Instagram, and Studio Discord when those destinations are enabled.
LinkedIn and X link to the published write-up. A project's
`Link:` line supplies the demo or repository button on its page.
To use a photo post on LinkedIn, add `share: linkedin-gallery` before or alongside `share: social`.
The **Social announcements** workflow starts after Pages deploys. It uses the author's compatible
photos in article order, skipping duplicates and unavailable files. Put the photo you want featured first.

- **LinkedIn** uses a clickable card by default. With the gallery label it attaches up to 20 JPEGs
  or PNGs and keeps the article link in the post text. The existing limits are under 10 MB and under
  36,152,320 pixels, with alt text up to 300 characters. If no photo is available, LinkedIn uses the
  article card. Buffer's card thumbnail field accepts a URL. Uploaded photos carry their alt text.
- **X** attaches up to four JPEGs or PNGs, each up to 5 MB and up to 8192 pixels per side, with
  alt text up to 1,000 characters. The article link stays in the post. If no photo qualifies, it
  publishes the text and link.
- **Instagram** uses up to 20 JPEGs, each at least 320 px wide, up to 8 MB, and between 4:5 and
  1.91:1. With two or more photos, the first sets the carousel's aspect ratio. The caption points
  to the R&D or Projects link in your bio. Add `https://emilianomanaloiv.github.io/projects/`
  to your bio before opting in a project. If no compatible project photo is reachable, the workflow
  reports **Waiting for project photo**. Adding one lets Instagram publish after the next deploy.
  R&D posts use the branded cover when no compatible photo is available.
- **Discord** shows a short, clickable Amodeus card in `#website-updates`, with an image
  when one qualifies. Use `share: discord` by itself for a Discord-only announcement.

The workflow preview lists the format and selected photos. Published channels are tracked per
article, so changing labels later does not resend an announcement.

Instagram feed announcements use the link-in-bio prompt. To link straight to an article from
a Story, add its URL using the link sticker in the Instagram app.

Announcements use the title and the article's plain text, with paragraph breaks. Each channel gets
the full text when it fits. Longer announcements end with an ellipsis before the article link or
Instagram bio prompt. The website displays the full article and its supported attachments.

### Set it up and preview

1. Connect your LinkedIn and X profiles and your Instagram **Creator** or **Business** account to Buffer.
   Add `https://emilianomanaloiv.github.io/rd/` to your Instagram bio. Get an API key and use Buffer's API
   explorer to find your organization ID and the exact three channel IDs. [Buffer API](https://support.buffer.com/en-us/articles/using-buffers-api-GtIYIQilz5) · [Find channel IDs](https://developers.buffer.com/examples/get-channels.html)
2. In GitHub **Settings → Secrets and variables → Actions**, add the repository secret `BUFFER_API_KEY`.
   Under **Variables**, add `BUFFER_ORGANIZATION_ID` and `BUFFER_CHANNEL_IDS`. The latter is a JSON object
   such as `{"linkedin":"yourLinkedInId","x":"yourXId","instagram":"yourInstagramId"}`.
3. Create the `social-publishing-state` branch from `main`. This branch tracks submissions. Keep it after
   merging feature branches. Apply the repository's `share: social` label to the R&D article or
   project you want to announce.
4. Leave `SOCIAL_PUBLISH` unset or set it to `false` to preview Buffer. Leave `DISCORD_PUBLISH`
   unset or `false` to preview Discord as well. Check the cards and images in the **Social announcements**
   run summary. When you're ready for Buffer to send, set `SOCIAL_PUBLISH` to `true`, run **Test and deploy**
   on `main`, and check the three channels in Buffer under **Sent**. Follow the [Studio setup](#announce-a-write-up-in-discord)
   to enable Discord.

### Pause and recover

Set `SOCIAL_PUBLISH` to `false` to preview Buffer again, or set `DISCORD_PUBLISH` to `false` for Discord.
Remove `share: social` and `share: discord` if present to stop all future submissions for that article. Manage announcements already
submitted through Buffer or the destination platform. Editing or deleting the Discussion controls the website article.

The `social-publishing-state` branch has one JSON file for each Discussion number. Check the recorded
channel ID, time and article URL when looking up a submission. Each channel is
`accepted` (Buffer returned a post ID), `rejected` (the workflow could verify that no post was accepted),
`pending` (the outcome is uncertain), or `not_sent` (the final eligibility check stopped the submission).
An eligible later deployment can retry `not_sent` automatically. If Buffer accepted the announcement but delivery failed, use
Buffer's own retry. For a `rejected` entry, correct the problem and remove only that channel's entry from
the JSON file on the state branch, then run **Test and deploy** on `main`. For a `pending` entry, wait
for **Social announcements** to finish before checking Buffer's queue, Sent history, and the destination
account. If you find the announcement, change the status to `accepted`. If you confirm the request
was rejected, remove that channel's entry and rerun. Leave the claim in place while the outcome is
uncertain. Keep accepted entries so edits and renames cannot submit them a second time.

## Connect the Studio Discord server

The Discord icon in the site's social rows opens Studio's public join link.
Enter that link after `Discord:` under **Links** in `site-text.md`. A blank
entry hides the icon. Use a public `discord.gg` or `discord.com/invite`
link for Studio. The webhook URL belongs in Actions secrets.

1. In Studio, enable **Community** and follow Discord's verification, media
   filtering, rules channel, and moderator updates setup. Keep general,
   Projects, R&D, Guestbook, and voice visible to ordinary members.
2. Create **Studio Files** as a role-exclusive category with no added roles.
   Create `#file-storage` inside it and keep permissions synced. For a single
   file channel you can instead create it as a private channel with no added roles.
   Check the result from **View Server As Role** or the no-role Onboarding preview. It
   should see the public channels and be unable to see the file channel.
   Check every role members may receive. Discord administrators can bypass
   channel restrictions.
3. Keep `#website-updates` readable by members and deny posting, thread creation,
   and posting in threads for `@everyone`. Studio uses an incoming webhook named
   **Amodeus** with a mint tesseract avatar. Keep it assigned to `#website-updates`.
4. Create your public join link after the permissions check, copy it into
   `site-text.md`, and deploy. If the invite is revoked, replace the link
   or clear the entry.

[Community setup](https://support.discord.com/hc/en-us/articles/360047132851-Enabling-Your-Community-Server)
[Role preview](https://support.discord.com/hc/en-us/articles/360055709773-View-Server-As-Role-Permission-Guide)

### Welcome and moderate members

Studio's Onboarding preview shows what a newcomer without a role can see.
The Server Guide links to the rules and Guestbook and offers Projects and
R&D as public onboarding choices. Keep private channels and staff roles
out of onboarding answers.

Use Rules Screening for new members. Keep mention spam blocking and raid
protection enabled. Set up suspected spam blocking with alerts delivered
to the private `#moderator-only` channel. Keep moderation access limited
to the people who actually moderate.

Studio's rules are based on the site's [ethics and professional practice references](https://emilianomanaloiv.github.io/about/#ethics).

1. **Put people and public welfare first.** Critique ideas and work with care. Harassment, threats, hate, and personal attacks are out of bounds.
2. **Be honest about technical work.** Distinguish a demo from a verified result. Describe known limits, safety risks, and mistakes that affect someone using or learning from your work.
3. **Respect privacy and consent.** Keep credentials, private files, and other people's personal information out of public channels. Ask before recording or reposting someone's contributions.
4. **Credit creators and honor agreements.** Share work you have permission to share. Credit collaborators and sources, follow licenses, and respect the terms you agreed to.
5. **Use AI responsibly.** Disclose meaningful AI assistance when sharing technical or creative work. Check its claims and outputs, and address risks such as bias, privacy problems, or unsafe results.
6. **Keep the space usable.** Skip spam, unsolicited promotion, and mass mentions. If something goes wrong, contact the owner or a moderator with a message link so it can be reviewed privately.

[Rules Screening](https://support.discord.com/hc/en-us/articles/1500000466882-Rules-Screening-FAQ)
[Discord AutoMod](https://support.discord.com/hc/en-us/articles/4421269296535-AutoMod-FAQ)

### Announce a write-up in Discord

Apply `share: social` to include both Studio Discord and Buffer. Use `share: discord`
by itself to share only to Studio. The deploy summary previews a mint-accented
card with the title, short description, optional image, and write-up link.

Set `DISCORD_WEBHOOK_URL` as a repository **Actions secret**. Leave
`DISCORD_PUBLISH` unset or false while reviewing previews. Once ready,
set the **Actions variable** `DISCORD_PUBLISH` to `true` and run **Test and
deploy** on `main`. The workflow verifies the webhook belongs to Studio's
`#website-updates` before sending. The webhook sends without mentions. It records the
Discord message ID in the same state file as other channels, under
`discord`.

A rate limit allows a later eligible deploy to retry. For an uncertain
`pending` result, check Discord before changing the state entry. If a different
channel is recorded, look there using its channel and message IDs. Create a new
webhook if the destination changes. Replace the Actions secret after confirming
where the previous message went.
If the message exists, keep the entry and mark it accepted. Remove only the
Discord entry if you verify the request failed. Editing or deleting a
Discussion may change the website page. Manage its Discord message from
Discord.

### Set up opt-in article notifications

Members can choose **R&D articles**, **Projects**, or both under **Channels &
Roles**. The optional post-join question applies only the corresponding
subscription roles. Keep both roles non-mentionable and free of permissions
and private-channel access. Use Discord Developer Mode and **Copy Role ID** for each role.

Create or use the Studio bot named **Amodeus**. Install it in Studio with zero
guild-wide permissions and no privileged intents. In `#website-updates`, add a
member-specific override for Amodeus and allow **View Channel**, **Send Messages**,
**Embed Links**, and **Mention @everyone, @here, and All Roles** there. Before enabling
publishing, verify Amodeus has no Administrator permission and cannot mention all
roles outside `#website-updates`, including through inherited roles. Keep the
existing incoming webhook for Discord-only announcements.

Save the bot token as the repository Actions secret `DISCORD_BOT_TOKEN`. Set the
Actions variable `DISCORD_PING_ROLES` to JSON such as
`{"rd":"R_AND_D_ROLE_ID","project":"PROJECT_ROLE_ID"}`, substituting both IDs as
strings. A first announcement tagged `share: social` then mentions the role for
its category. The preview names the selected role while Discord publishing is off.
An accepted announcement will not resend after role setup or a label change.
Remove the variable to disable role mentions. Garden announcements still use Amodeus.

### Set up the Studio job feeds

**Studio job feeds** is scheduled daily at 5:00 a.m. Pacific, including daylight
saving time. If GitHub delays a run outside the 5:00 a.m. to noon Pacific
window, it skips automatic posting. You can run it manually on `main` at any
time, subject to the same UTC daily limit. By default the log shows up to five matches for each channel from
Riot Games, Naughty Dog, Sony Interactive Entertainment, Scopely, Crystal
Dynamics, and Absurd Ventures. It prioritizes internships, junior roles, and
new-grad openings in Los Angeles, Orange County, or explicitly U.S.-remote
positions. Technical game design and game VFX go to the technical art feed.
Pipeline engineering and data science go to the software feed. The filter uses
the location field on each board. A listing marked only "United States" can be
omitted even if its full description mentions remote or local work.

To publish as Amodeus, use the existing repository Actions secret
`DISCORD_BOT_TOKEN`. In **Edit Channel → Permissions**, add a member-specific
override for Amodeus in both `#software-jobs` and `#technical-art-jobs`. Allow
**View Channel** and **Send Messages** in each channel. Set the Actions variable
`STUDIO_JOBS_PUBLISH` to `true`
and run **Studio job feeds** on `main`. The first successful read of each employer
board records its existing listings. Later runs post at most one digest per
channel per UTC day and suppress all mentions. Remove the variable to return to preview.

To publish the one-time digest of jobs already open, choose **Actions → Studio job feeds → Run workflow**, select `main`, and check **Send the one-time digest of currently open jobs**. All six boards must load before it can publish. Each channel can receive this edition once, with up to five jobs and the same daily limit as the regular digest. If a channel already used its daily slot, run it again on the next UTC day. A channel that received the one-time edition will skip it. Leave the option unchecked for a normal run.

The workflow keeps `studio-jobs.json` on `social-publishing-state`. Pause
publishing before editing a pending claim. The affected feed stays paused while
its delivery is unresolved. If a receipt includes a different
channel and message ID, check there. For a missing receipt, review the intended
channel for the digest. If the claim predates the Amodeus cutover or the sender
is unknown, also check the old webhook and its possible destinations. If delivery is confirmed, keep the claim and record `status`
as `sent`, the Discord `messageId`, and `deliveredAt` as an ISO UTC timestamp.
Leave an uncertain delivery pending. If a scheduled run fails to release an
unsent claim at noon, check the run log and the channel before clearing it.
As part of the Amodeus cutover, only the
two original webhook receipts noted in task 0024 can be withdrawn. Retain each
entry and record the confirmed withdrawal time in `withdrawnAt` as an ISO UTC timestamp. Run the
current-openings option after the original delivery day in UTC. The withdrawn
receipt still counts in the daily cap and regular jobs deduplication.
Restore the state file from its history before resuming if it ever goes missing.

## Add a project

1. Open **Discussions** and click **New discussion**.
2. Pick the **Projects** category.
3. Use the project's name as the title.
4. Optionally paste a full HTTPS address in **Project URL** for the project button.
5. Optionally choose a **Project type**, enter comma-separated **Topics**, and list **Skills used**. Write in **Write-up**. To choose the card excerpt, enter **Project description**. Otherwise the card previews the first prose paragraph under an **Abstract** heading, then the first prose paragraph of the write-up.
6. Drag in a screenshot or render. The first image becomes the card picture. With no image, the first [video clip](#add-a-video-clip) is used instead, and with neither, the card shows a placeholder.
7. Click **Start discussion**.
8. If you want to announce the project, follow the separate [social sharing instructions](#announce-an-rd-post-on-social-media). Topics and skills alone publish no announcements.

When editing a submitted form, keep the generated field headings in order and leave **Write-up** last. Projects created with the previous form can keep their original fields. Older freeform projects still support an opening `Link: https://…` line.

The project shows up on your [Projects page](https://emilianomanaloiv.github.io/projects/), newest first, with its own page at `/projects/<number>-<title>/` where visitors can comment. The home page previews your two newest projects and links to the Projects page for the rest.

## Add a video clip

Use a short clip instead of a GIF in a post or a project. A clip is much smaller than the same GIF, and it pauses with the site's motion button.

1. Name the file for what it shows, for example `orbit-demo.mp4`. Screen readers read the name as the clip's label ("orbit demo"). A camera name such as `IMG_9408.MOV` becomes just "Video clip".
2. Keep it short and small: under **10 MB**, ideally under **4 MB**, since visitors are often on conference Wi-Fi. Sound is muted on the site.
3. Drag the file into the discussion, the same way as an image.

On the site, the clip plays silently on a loop while it is on screen and motion is on. It pauses when a visitor turns motion off, and stays paused for visitors who asked their device for reduced motion. They can still press play.

**Use MP4 (H.264) or WebM.** iPhones often record in HEVC, which many browsers can't play, so the site drops those clips. To fix one, export it again as H.264: on iPhone, set **Settings → Camera → Formats** to **Most Compatible** before recording, or export from Photos or your editor as H.264 MP4. A dropped clip is named in the warnings of the latest [Actions](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/actions) run.

Visitors can't add clips: videos in comments and guestbook signatures never appear.

## Skills on the About page

Enter skills in **Skills used**, for example `C++, Blender, Shader Programming`. A populated field supplies the complete list for that project. If it is empty, the build uses existing `skill: <name>` labels. Blendity and UNOverse can keep their labels.

- **On a project:** each skill appears on the card and page.
- **On the About page:** the "From my projects" list shows every skill used by at least one project. Each skill has a count, and hovering over it names the projects that use it.
- **New skill:** type its name into the field. Repeating a skill with different capitalization in one project counts once.
- **Other labels** such as `bug` or `enhancement` never appear on the site.

Edit the field in the original Discussion to correct a spelling. To remove the last skill on a project that used labels, clear the field and remove the corresponding legacy label from that Discussion. A skill disappears from About once no project uses it.

Other skill groups on the About page, such as tools or languages, are still written by hand in `about/index.html`.

## What do I edit?

| I want to… | Where to edit | Result after the next successful build |
|---|---|---|
| Add a topic | Type a comma-separated name into **Topics** on an R&D or Projects Discussion. | That page’s topic index includes the entry. To consolidate two spellings, edit the affected Discussions. |
| Add a project skill | Type it in **Skills used** on the Projects form. | The project and About page show the skill. |
| Offer a new R&D type or stage | Edit [the R&D form](../.github/DISCUSSION_TEMPLATE/r-d.yml), the accepted choices in [the Garden model](../tools/garden.mjs), and the [form checks](../test/garden-form.test.mjs). | The dropdown offers the choice for new writing and the build accepts it. |
| Offer a new project type | Edit [the Projects form](../.github/DISCUSSION_TEMPLATE/projects.yml) and its accepted types in [the form parser](../tools/writing-form.mjs). Run the [Project form checks](../test/writing-forms.test.mjs). | Projects appear under that type when an author uses it. |
| Start a separate Discussion board | On GitHub, open **Discussions → Categories → pencil icon → New category**. Choose a name, format and description. | GitHub gains a board. Publishing it on the website requires an explicit build route. |

**R&D example.** To publish a field observation, choose **R&D → Field note**, keep the **Seed** stage, and enter `Accessibility, Interaction Design` in **Topics**. Put the text in **Writing** and citations in **Sources**. To add *Methods note* as a permanent choice, append it to **Entry type** in the form and the type list in the Garden model. For a stage, edit **Growth stage** and the stage list instead. GitHub dropdown defaults are zero-based indexes. Keep **Research note** and **Seed** selected if you reorder the choices. Each new type appears in the type index automatically. **Open question** and **Reading Library** have explicit type filters, and **Retracted** triggers a notice. Adjust those rules only if the new choice should share that behavior. A growth stage describes editorial maturity; epistemic status describes the basis of a claim.

**Projects example.** For a shader tool, choose **Software tool**, enter `Computer Graphics, Creative Tools` in **Topics**, and `C++, Blender` in **Skills used**. Write a custom card description or put a paragraph under `## Abstract` in the write-up. The project appears under both topics and the selected type. About counts the two skills. To add *Installation* as a fifth type, append it to the dropdown and accepted choices, then use it in a local fixture Discussion. Keep classification optional. Open the Projects preview, expand **Installation**, and follow its project link.

**Renaming or retiring a choice.** GitHub saves the selected text in the Discussion body. To keep previously published entries readable, map the old name to its replacement in the build or keep it as an accepted historical value. Remove it from the form if new submissions should stop offering it. Add a fixture with the old spelling, and update the dropdown consistency test to distinguish historical values from current options. Check R&D defaults, special lists and notices when renaming a type or stage. Preserve the project or article address and its announcement identity.

**Adding a publishing board.** Give the category a form under `.github/DISCUSSION_TEMPLATE/`, using its GitHub category slug for the filename (for example, `studio-notes.yml`). To publish it on the site, define owner and category eligibility, the output address, and where entries appear in discovery. Add fixtures for eligible and ineligible submissions. Decide separately whether that board participates in social sharing. For ordinary project types such as *Installation*, use the existing **Projects** board. [GitHub category management](https://docs.github.com/en/discussions/managing-discussions-for-your-community/managing-categories-for-discussions-in-your-repository) · [GitHub category forms](https://docs.github.com/en/discussions/managing-discussions-for-your-community/creating-discussion-category-forms)

**Preview a change.** Run `node --test test/garden-form.test.mjs test/writing-forms.test.mjs`. For Projects, put the new choice in the [classified Projects fixture](../test/fixtures/classified-projects.json), then run `node tools/build.mjs --fixture test/fixtures/classified-projects.json`. Run `py -m http.server 8002 --directory _site` and open `/projects/`. The R&D form checks exercise the Garden choices. Complete the offline, fixture, and live-content checks before merging.

## The AI-use note

Every page's footer says "Built with AI assistance" and links to **How this site was made** on your About page. Its text is the `## How this site was made` section of [`site-text.md`](../site-text.md). Keep it true: if what you or the AI wrote changes, update it there.

## The guestbook

The [guestbook](https://emilianomanaloiv.github.io/guestbook/) is an old-internet guest list.

- **Where it lives:** the **Sign The Guestbook** discussion ([#6](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/discussions/6)) in the **Guestbook** category. It is pinned, so it's easy to find.
- **Signing:** visitors click "Sign the guestbook" on the site, which opens that discussion, and leave a comment with their GitHub account.
- **On the site:** each comment becomes a numbered signature, oldest first (#001, #002, …), with the visitor's username and date. Replies to a signature are not shown.
- **Links and images:** visitors can include links and pictures. Links are marked so search engines don't follow them, and only images hosted on GitHub are kept. Video clips in signatures are not shown.

Keep that one discussion. The site always uses your oldest discussion in the Guestbook category, so a new one wouldn't replace it, and deleting #6 would erase every signature.

## Edit, hide, or remove

These work the same for posts and projects.

| You want to… | Do this | On the site |
|---|---|---|
| Fix a typo or update content | Edit the discussion | The page updates. |
| Rename it | Edit the title | The address changes, and old links still work. |
| Take it down for now | Move it to another category, such as General | The page disappears. Moving it back restores it with its comments. |
| Remove it for good | Delete the discussion | The page, its card, and its skills disappear. **This is permanent on GitHub, comments included.** |

Only discussions you write in R&D or Projects become pages. Visitors can comment, but anything they start there never appears on the site.

After any change, browsers may show the old page for up to 10 minutes.

## Moderate comments and signatures

- **Delete a comment** to remove it from the site within a minute.
- **Hide a comment** to remove it within the hour. Hiding doesn't trigger a rebuild, so the hourly rebuild picks it up.
- **Lock a discussion** from its sidebar to stop new comments, for example a post you don't want discussed.

## If something doesn't show up

1. Open the [Actions tab](https://github.com/EmilianoManaloIV/EmilianoManaloIV.github.io/actions) and look at the latest run.
2. A failed run leaves the last good version of the site live. Open the failed step, and the log names the problem.
3. A common cause is a broken site link inside a post, such as `/no-such-page/`. Fix the link in the discussion and the site rebuilds.
4. A missing image or clip doesn't fail the run. Look for a warning that starts with "dropped", which says why, such as a clip over 10 MB or in HEVC.
5. To rebuild by hand, open the **Test and deploy** workflow and click **Run workflow**.

The hourly rebuild pauses after 60 days without any activity in the repository. Any post, comment, or manual run starts it again.


## Virtual Garden

Open **Discussions → New discussion → R&D** on GitHub. Enter a title, leave **Research note** and **Seed** selected or choose another type and stage, and write in the **Writing** box. Add optional comma-separated **Topics**. Under **Sources**, enter one formatted citation, HTTPS URL or DOI per line. For a citation with a return link, give the source a key, for example **[survey] 10.1145/1234567**, and write **[@survey]** at the relevant passage. Use your actual source details.

GitHub supplies the title, Discussion number and creation date. A Discussion titled “Field notes” with number 123 appears at **/rd/123-field-notes/**. Share **/rd/123/** for a link that follows later title changes. Existing Garden bookmarks, Markdown downloads and media links still work. Subscribe at `/rd/feed.xml`; existing `/garden/feed.xml` subscriptions keep the same entry IDs. Click **Start discussion** when ready to publish. The Garden form applies **garden: publish** automatically, and the next successful site build publishes your entry. Remove that label to withdraw the website entry. For older entries or Discussions created outside the form, add the label manually to publish. Discussions remain public on GitHub regardless of the label. External sharing requires a separate sharing label. To revise the entry, edit the Markdown answers under their original headings and keep **Writing** last.

To change the dropdown choices, edit the [R&D form](../.github/DISCUSSION_TEMPLATE/r-d.yml), the allowed values in [the Garden parser](../tools/garden.mjs), and the [dropdown tests](../test/garden-form.test.mjs). Keep existing values valid while migrating published entries.

For advanced metadata or offline authoring, use the front matter below in **content/garden/published/**. Existing front-matter Discussions remain supported. Keep private drafts outside the public repository and public Discussions.

~~~markdown
---
{
  "id": "example",
  "title": "Example entry",
  "visibility": "published",
  "created": "2026-12-02",
  "type": "Research note",
  "stage": "Seed",
  "summary": "A placeholder summary for this example.",
  "topics": ["Example"]
}
---

## A stable heading {#method}

Write in Markdown. Use [[another-entry#method|its method]] to link by ID.
Use a note here[^method].

[^method]: Footnote text goes here.

::: Sidenote
This appears alongside the text on a wide screen and in reading order on phones.
:::
~~~

Use lowercase letters, digits and hyphens for the permanent **id** and optional **slug**. The slug defaults to the ID. A file without a matching Discussion uses **/rd/<slug>/**. Reserve numbers and number-hyphen prefixes for Discussion routes. A verified companion gives the file its numbered R&D address. Keep both when retitling or migrating an entry. A Discussion can omit **title** to use the GitHub title. Use ISO dates and set **revised** when editing. Use **epistemic** for a plain-language account of the basis of a claim. Growth stages are Seed, Developing, Evergreen, Dormant, Reconsidered and Retracted. A retracted entry stays accessible at its original address with a prominent notice.

The content types are Essay, Evergreen note, Research note, Field note, Literature review, Book annotation, Aphorism, Technical experiment, Philosophical inquiry, Thought experiment, Design pattern, Open question, Creative work, Interactive explanation, Project reflection and Bibliography. Use **startingPoint: true** to feature an entry, and **trails** for an array of named research trails. Entries of type Bibliography, Book annotation and Literature review appear in the Reading Library.

Optional fields include **ai** for your AI disclosure, **related** objects such as {"id":"another-entry","relation":"Extends"}, **references** objects with title and optional author, publication, date, pages, url or doi, and **revisions** objects with date, change and optional reason, evidence, assumption or withdrawn. Set a reference’s optional **id**, such as **field-survey**, and cite it in the text with **[@field-survey]**. The reference includes a link back to each citation. Relations can be Supports, Challenges, Extends, Inspired by, Depends on, Revises, Contradicts or Related to. Contextual and typed links both create backlinks. An unavailable Garden target is reported during the build and displayed as plain text.

Supported Markdown includes paragraphs, headings, simple ordered and unordered lists, block quotes, fenced code, inline code, emphasis, strikeout, links, GitHub-hosted image attachments with alt text, and footnotes with return links. Editorial blocks take the form **::: Name** followed by paragraphs and a closing **:::**. The names are Epigraph, Marginalia, Sidenote, Endnote, Postscript, Addendum, Corrigendum, Afterword, Scholarly commentary, Glossary, Definition, Axiom, Hypothesis, Thought experiment, Counterargument, Open question, Author reflection, Retraction, Related readings, Epistemic disclosure and AI-assistance disclosure. Use a GitHub attachment for an authored diagram. Code examples are displayed as text, with basic highlighting for JavaScript fences. Use **demo: cube-projection** to include the built-in keyboard-operable example. Its static explanation is available without JavaScript. Add a new demo only as reviewed first-party code with a static explanation.

Edit an entry in its original source to update it. Remove the file or remove **garden: publish** from the source Discussion to withdraw it after the next successful deployment. To move an entry to Markdown, preserve its ID and slug, set the file's optional **discussion** to the original Discussion number if you want discussion or sharing, then remove **garden: publish**. The companion must remain an owner-authored R&D Garden entry with matching ID and slug in its public metadata. Announcements already delivered remain visible on their respective channels until moderated there.

### Capitalization in editorial blocks

Every supported `:::` block name accepts uppercase, lowercase or mixed case. For example, `::: OPEN QUESTION` and `::: Open Question` both display **Open question**. For a postscript you can write **Postscript** or **Post Script**, in any capitalization. Close each block with `:::` on its own line.

~~~markdown
::: Post Script
Add a dated follow-up here.
:::
~~~

The published label uses the standard spelling. The downloadable Markdown keeps the opening line as you wrote it.

### Share a Garden entry

Add **share: discord** for an Amodeus announcement in Studio's **#website-updates**. Use **share: social** for the existing LinkedIn, X, Instagram and Discord workflow. Add **share: linkedin-gallery** to request the existing LinkedIn gallery format. Instagram holds its delivery when there is no eligible JPEG. Other eligible destinations can still deliver. The dedicated **GARDEN_PUBLISH** Actions variable defaults to preview. Once you approve the rollout, set it to **true** along with the existing switches for the destinations you want. The existing Amodeus bot needs View Channel, Send Messages and Embed Links in the announcement channel. With the Studio update roles configured, **share: social** also mentions **@R&D Updates**. Amodeus needs Mention Everyone in that channel for this restricted role mention. Use **share: discord** alone for a quiet announcement. Adding the social label later does not repeat a delivered Discord announcement.

The workflow matches the live page revision and checks the current GitHub labels before delivering. Each destination records delivery against the permanent Garden ID. Checking the same entry again, editing it or transferring it to a file uses the same delivery identity. An ambiguous delivery is retained for review; inspect it before any manual retry.

### Find an article

On wide screens, expand a topic beside the article list to see its entries. On a phone, the topic list follows the articles. On the R&D page, type in **Search R&D** to search published Garden entries and earlier articles. All the words you enter must match. Clear the field or press Escape to return to browsing. With JavaScript disabled, use the combined article list and the topic, type and trail lists directly on R&D.

### Maintain the Garden

**tools/garden.mjs** owns the content schema, navigation and renderer. Start there when adding a metadata field or a literary component. **tools/build.mjs** owns source loading, media localization and output. **tools/social.mjs** defines the handoff and message text. **tools/publish-social.mjs** checks production eligibility, destination permissions and delivery state. The R&D landing page uses **js/gardensearch.js** to filter its prebuilt public index locally. The ordinary index, entry pages, exports and reading lists work without JavaScript.

Run the offline, fixture and live builds and their tests before shipping code. To see the Garden fixture locally, run **node tools/build.mjs --fixture test/fixtures/garden-discussions.json --out _garden-preview**. Serve that output with the usual local preview server. The fixture contains example material only. The live site will show an empty Garden until the first entry is published.
