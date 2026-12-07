# samu.quest

## Purpose

A personal website that helps teams evaluate Samuel Barnes for Head of Growth, Head of Community, CMO, founding-team, fractional, and project engagements. Professional experience leads. Independent music, gatherings, and botanicals remain visibly separate.

## Direction: ecological hacker zine

The previous corporate portfolio treatment was rejected. This design uses the intersection of Samuel's actual interests—networks, environmental intelligence, code, sound, and gatherings—as its visual source.

Three directions were considered:

| Direction | Strength | Risk |
| --- | --- | --- |
| Terminal dossier | Clear, compact, easy to scan | Familiar hacker cliché; can obscure the human identity |
| Cyberpunk club poster | Strong music connection and graphic energy | Can make the professional work feel secondary |
| Ecological hacker zine | Connects technology, living systems, and culture | Needs restrained navigation and concrete professional evidence |

The third direction is implemented. Following the October 11 feedback, the signature is original woven-light artwork: copper, blue, and rose filaments connect into a tactile flowing form. Layered motion gives the image depth without moving text or controls. Authentic project marks live beside their descriptions. A cut-corner SB monogram uses Samuel Barnes’s initials and reads at navigation size. Functional icons are simple vector download, pause, and expand controls. Authentic company logos appear in a compact career strip and link to the corresponding experience records.

## Visual system

- Ink black: `#090909`
- Chalk text: `#eeeee8`
- Supporting text: `#b7b7ae`
- Peach actions/contact: `#f7b79e`
- Blue engineering: `#9cc9ee`
- Mint applied systems: `#9ad3b2`
- Acid yellow (hidden network): `#e5ff52`
- Dark professional surface: `#151613`
- Light professional surface: `#dfe1d7`
- Personal section pink: `#f3a2d9`

Tektur 700 carries the name and display headings: angular cuts, compact shapes, and an explicit technology vernacular. Bricolage Grotesque 400/600 gives body text, navigation, and factual labels a warmer, less uniform rhythm. Three pairings were rendered and compared: Oxanium/Spline Sans, Syne/Hanken Grotesk, and Tektur/Bricolage Grotesque. The third pairing is implemented; former production font assets were removed. Fonts are self-hosted WOFF2 files with their OFL licenses.

The opening composition pairs oversized SAMU typography with woven-light artwork. The professional section uses a raised dark surface by default and a paper surface in light mode, with readable records: company, role, dates, scope, and expandable detail. Symbai Studio and Overshoot use their official brand marks in spacious dark panels, with external links. Refinery’s modular mark replaces the former infrastructure image, and the GAIA AI detail page uses the official GAIA logo. Artwork is sourced from the projects’ own sites: Symbai’s logo.png, Overshoot’s overshoot-lockup.png, Refinery’s header SVG, and gaiaai.xyz/gaia-logo.png. Overshoot’s black wordmark receives a monochrome white CSS treatment on the dark panel; source artwork remains unchanged. These records describe the projects without inventing an unconfirmed personal title or contribution. The UN talk is embedded directly on the homepage, with the verified event date (18 September 2025), descriptive frame title, explicit referrer policy, and direct YouTube link. The creative section uses varied image proportions and authentic project artwork. The biography uses the third photograph from Samuel’s 9 September 2026 wedding carousel on Instagram (https://www.instagram.com/p/DdFjdGAGSXK/?img_index=3). The portrait shows his family together in golden-hour light, preserving the full 3:4 composition on desktop and mobile. The 1080×1440 JPEG is hosted locally; its natural colors and faces are unaltered. The caption links to the original post. The final peach section offers separate employment and project contact actions.

Dark is the default theme. A persistent header control switches between dark and light across all portfolio pages, and the independent Sacred/Saucy page shares the same saved preference while retaining its own visual system. The light palette uses deep terracotta, blue, green, and pink link text to preserve contrast. The hero image blends into the dark canvas and occupies a deliberate dark photographic field in light mode. Brand panels stay dark in both themes so the marks retain a consistent presentation.

Motion uses native browser animation APIs and CSS, with shared easing and duration tokens. The first session introduces the name over 600ms with 50ms letter intervals, followed by context, actions, and artwork using 400ms entrances with 60ms intervals. Sections and individual project records reveal once with 8px of travel. Native experience records interpolate measured heights on opening and closing, preserving keyboard use and supporting rapid reversals. Hover transitions, directional arrows, theme icons, and native dialogs keep interaction feedback responsive.

The hero has three independently moving visual layers with slow 12–18 second cycles, a shallow pointer perspective on fine pointers, and a restrained scroll offset. An explicit keyboard-accessible pause control remembers the visitor’s choice for the session. Ambient motion stops when the artwork is off-screen or the tab is hidden; there is no continuous JavaScript rendering loop. Without JavaScript the artwork is static. Reduced-motion preferences disable every animated layer, perspective, transition, entrance, and scroll effect. Reading progress, existing Easter eggs, and native scrolling remain available as appropriate to the preference.

Three deliberate Easter eggs keep playful interaction separate from professional copy: the hero name opens a Sun Rose music panel; the contact mark opens an interactive network garden; typing SAMU switches a constellation treatment. Panels use native dialogs, keyboard focus containment, Escape dismissal, and focus restoration. Network growth is available by pointer and by a labelled button. Keyboard discovery ignores editable fields and open dialogs. With JavaScript disabled, the name links directly to the music page and ordinary navigation, CV access, and work records remain usable.

## Copy and evidence

The opening states “Growth, marketing, and community leadership for the agentic era.” It connects commercial leadership to hands-on agentic engineering, with a dedicated professional section showing concrete public repositories and production interfaces. Primary actions lead to professional experience and a CV download. Section labels use plain terms: professional experience, professional projects, personal projects, background, and contact. Professional detail pages use the same factual tone. The approved colors, fonts, family photography, and section structure are preserved. The homepage uses actual roles and concrete responsibilities. Worldcoin audience growth is explicitly attributed to the small marketing team during Samuel's tenure. The collapsed Worldcoin record names global community leadership during the launch. Audience results and personal responsibility are explained inside the record. Forta audience sizes are not framed as incremental acquisition. GAIA's five-figure monthly engagement is attributed to Samuel's commercial work. CMO is a target role, not a previous title.

Facts are grounded in the supplied September 2026 CV, matching `samuel-barnes-cv.pdf`. No testimonials, revenue amounts, acquisition results, senior engineering titles, or institutional endorsements are invented. Overlapping engagements are disclosed.

The inactive writing projects and their detail page have been removed at Samuel’s request. Unfurl has a full professional project entry linking to the supplied app.unfurl.trade destination, with a factual research, risk, and authorized-execution description. No personal title or contribution is invented. The former Symbiocene Labs domain did not resolve; functioning project destinations and email replace it.

## Implementation

Directly navigable HTML pages and shared CSS. Small scripts separate theme initialization, navigation/theme controls, motion, and Easter eggs. Changed assets use content-derived version parameters so an existing preview receives the latest files. No new libraries are introduced. A standard-library Python script and hourly GitHub Action maintain a public project feed; the website reads that feed from GitHub’s raw-content CDN. A separate Codex heartbeat checks public LinkedIn announcements through the existing browser session. Publishing criteria, attribution, source-error behavior, and operational limits are documented in SYNC.md. Native details support work records with keyboard and without JavaScript. The mobile menu exposes state, closes on Escape or selection, and returns focus on Escape. The skip link targets a focusable main element. The obsolete recruiter page was removed in the preceding pass; the homepage is canonical.

Sacred/Saucy remains an independent event and production site. Its separate layout and concurrent workspace work are preserved.

## Artwork provenance

The rejected chrome sculpture has been removed from the site and social preview. The share image is a typographic composition using the site’s existing fonts, monogram, palette, and exact approved positioning.

Project descriptions were checked against the live Symbai site and the Overshoot README/live atlas. Symbai’s About page currently uses a different founder name; a user question is pending for the exact portfolio credit. Samuel’s public Overshoot launch post confirms his role building the atlas. Engineering examples were inspected against the public Overshoot and GHG Calculator repositories. GHG Calculator exposes eight MCP tools in source. Regen Heartbeat was removed at Samuel’s request. GAIA AI Web was removed from the production feed and its repository received the existing portfolio-hidden topic to prevent future automatic inclusion. No rankings or unsupported productivity claims are added.

## October 2026 refinement

The copy leads with teams, products, launches, and specific technical examples. Shorter introductions reduce repetition while preserving the exact approved subheading, professional/personal distinction, team attribution, fonts, palette, family photograph, and Easter eggs.

gAIas is included as an AI builder community, linking to https://gaias.symbai.studio. Its public site confirms news sharing, project feedback, launch support, member/project directories, and guided intake. The orbital galaxy mark is sourced from that site’s header asset, locally stored at 256px (17KB). The portfolio describes the project without inventing an unconfirmed personal title.

### Company artwork provenance

- Worldcoin: official World RGB logomark from https://world.org/brand, downloaded from the linked Logomark archive. Current guidelines explicitly allow the World mark to represent Worldcoin. The SVG path is preserved; its viewBox is trimmed to the visible artwork bounds to eliminate the source canvas padding. The visible company name remains Worldcoin, matching the CV.
- Daylight: official header wordmark at https://godaylight.com/_next/static/media/logo-main.417b1780.svg. The source SVG is unchanged; CSS uses monochrome presentation per theme.
- Power Finance: official mark at https://powerfinance.io/logo/static-logo-red-round.svg. The red original is retained.
- Forta: official inline header wordmark from https://forta.org/. Its vector paths are preserved, with a monochrome CSS treatment.

No new dependencies or compatibility layers were added. The obsolete sigil asset and hook were removed.

### October 8 identity and project refinement

The rejected signal-path S and chrome hero have been replaced throughout. Company marks now use consistent optical proportions, with each previous role shown underneath. Professional projects include two concise capability rows and explicit exploration links. Existing section order, routes, family photo, CV, UN video, and Easter eggs remain intact. Native HTML links and CSS power the work map; no library or additional interactive state is needed.

### October 8 spectrum, texture, and motion

Samuel requested less lime and a more joyful visit. Peach now anchors actions/contact; blue marks engineering, mint marks applied systems, and pink carries community/personal work. The monogram is chalk; the favicon is peach. Fine static grain gives the surfaces a tactile character, with faint contour lines behind the hero. No texture overlays sit above readable text or controls.

The first-visit name arrives letter by letter. Hover choreography adds a small colored wave across the name. Project connections draw on hover and keyboard focus, coordinated with each node’s color and lift. Decorative orbit rings rotate with the hero’s scroll progress; personal imagery settles into its section using CSS view timelines. Brand panels use subtle corner rings that respond to interaction. Native scrolling, stable content, and all existing contact/navigation paths remain intact. Reduced motion disables every new animation while keeping all content and feedback available. No new dependencies, pointer polling, continuous animation loop, or autoplay media are added.


## October 11 artwork and recent projects

The hero replaces the project-map composition with an original image generated for this portfolio using the built-in image-generation tool. Its specification uses fine woven optical filaments, a dark open aperture, and restrained copper/blue/rose color. No stock photograph or generic chrome sculpture is used. The original remains outside the repository; production uses 1536px and 960px WebP encodings (330KB and 131KB), explicit dimensions, responsive selection, and high-priority loading.

NOOG and Unfurl have complete project entries. NOOG’s official wordmark comes from https://noog.symbai.studio/assets/noog-wordmark.png; the experimental alpha and local-processing descriptions were checked against its live site. Unfurl's current approved sculptural mark comes from the supplied https://unfurl-brand.gaiaai.chatgpt.site/brand/ reference. The obsolete SVG mark has been removed. No unverified role or trading result is claimed.

Cosmic Conference links to https://cosmic.symbai.studio with its authentic logo, confirmed October 31, 2026 event date, and the digital work Samuel publicly announced. The logo is saved as a new portfolio-specific asset, preserving the separate event site’s existing file. Sacred/Saucy links directly to https://saucy.samu.quest and uses its existing identity artwork. Alchememes appears in a restrained publishing row linking to the verified daily publication at https://alchememes.vercel.app; no audience size is inferred.

The automatic project feed suppresses duplicates by curated source ID and normalized live URL. Distinct projects on another path of the same host remain eligible. LinkedIn announcements remain visible even when their projects have static entries. If a remote feed expands above a visible hash-linked section, the page preserves that section’s position instead of shifting the visitor’s reading location.

## October 12 Unfurl and daylight artwork

Unfurl spans the product grid with its approved botanical winged U on the reference site's graphite mineral stage. The mark retains its original proportions and transparent background, encoded at 800px for this surface. The source material plate is preserved unchanged. Portfolio typography and factual copy describe quantitative research, allocation, execution, review, and invitation-based access. The app link remains https://app.unfurl.trade. No investment-return claim is repeated. NOOG and gAIas now form a paired row, avoiding an empty grid cell around the full-width Unfurl feature.

The hero's dark image, crop, and motion controller remain unchanged. A daylight edit of the same weave supplies copper, slate-blue, and rose filaments on the light page's pale background. Both versions use the existing radial edge mask. CSS selects the image using the current theme; the daylight image loads lazily and has 1536px and 960px encodings. No additional state controller, animation loop, or dependency is introduced. Motion controls, saved-theme behavior, and reduced-motion handling apply to both artworks.

## December 2026 CV

The CV lives at /cv/ as one HTML page with inline styles and the site fonts: a paper sheet on the dark canvas on screen, plain white in print. `samuel-barnes-cv.pdf` is rendered from that page by `scripts/render_cv.py`, so the page and the PDF always carry the same text; edit the page, then re-render. Navigation and footer "CV" links open /cv/; "Download CV" actions still download the PDF.

Facts come from the October 2026 CV and this site's approved copy. Dates match the experience section, Worldcoin audience growth stays attributed to the marketing team, and Daylight results stay framed as results during Samuel's tenure. The PDF is two Letter pages with real text and live links. The focus line and section labels turn off kerning so applicant-tracking systems extract whole words.

## December 2026 Fractalize

Fractalize, Samuel's open-source audio instrument, has a page at /jams/fractalize/ inside the Jam Sessions listening room. It is built from the room's own pieces: the mast, glass surfaces and player styles from `great-gifts/player.css`, the type and cards from `jams/archive.css`, and Instrument Serif over Bricolage. The archive lists it on a new Instruments shelf below Albums, using the album card, so the instrument is found from inside the room. Vercel routes /jams/fractalize/ and, for when those hosts get DNS, /fractalize on jam.samu.quest and jams.samu.quest.

The hero is real-time glass, drawn by one WebGL2 shader in `jams/fractalize/glass.js` to stand beside the room's own glass wave. It raymarches a fluted sheet curled into a logarithmic spiral, so each coil is the wave again, smaller, and from the front it reads as a 9. Light refracts through the flutes as small lenses, red and blue part at the edges, a rose-lavender tint deepens with the distance light travels in the glass, and the sheet throws rainbow caustics and a reflection onto a glossy floor under the room's warm light and shafts. It runs at 30 fps only while on screen, blends jittered frames over time so fine flutes don't shimmer, trades resolution to hold its frame rate, and falls back to its still on devices that can't keep up, for reduced motion, and without WebGL2. On phones the glass gets its own band above the words. The demo's sleeve is a small live copy that glows with the music and folds further inward when you switch to 9D. The stills (`art/glass.webp`, `art/sleeve.webp`, `art/og.jpg`) come from the same shader through `scripts/fractalize-art.html` and `scripts/render-fractalize-art.mjs`, so after changing the shader, re-render them.

The deck holds five demos, each an excerpt played as the original and as its 9D version: Everflowing by Hanna Leigh, shared with her permission and linked to her Bandcamp, and four recordings that are free to remix: Grieg's Morning and Dvořák's Lento from Musopen's public-domain recordings, Bach's Aria from Kimiko Ishizaka's Open Goldberg Variations (CC0), and Night Owl by Broke For Free (CC BY 3.0, so its 9D version carries the same license). Each credit names the performer, the license and the source. `scripts/make-fractalize-demos.py` builds them from full renders: fractalize hears the whole piece and writes a time map (`--map`), the excerpt is cut from both versions at the same untouched moment, and both get one gain to a shared -18 LUFS so the comparison stays fair. The A/B switch follows the map and crossfades over 0.35 s, and `#demo-<id>` opens a given demo. Unlike the rest of /jams, this page is indexable, with a canonical URL, an Open Graph image and SoftwareSourceCode data, because it exists to be found and starred. Star counts appear only when GitHub returns a number above zero. Page copy went through Samuel's reword voice check for web copy.
