# Typography audit

## Phase 1: before

Measured 2 December 2026 on the working tree (uncommitted redesigns of Home, About, BECON and Register included), Edge, 1440×900, API calls mocked with sample data. "Rendered" is the font the browser actually drew the most glyphs with (DevTools `getPlatformFontsForNode`), not just the first name in the CSS. **SYSTEM** marks a fallback from the operating system. Fallbacks depend on the OS; these are Windows results. Text inside CSS pseudo-elements and the share-card canvas is not measured by the browser pass and is listed separately.

### Summary per page (page content only; nav and footer excluded)

| Page | Families rendered | System fallbacks (elements) | Pixel text off the 16/24/32/48 grid | Font files | Font CDN requests |
|---|---|---|---|---|---|
| about | Source Serif 4 (39), Press Start 2P (35), Times New Roman (4) | Times New Roman (4) | 34 of 35 | 62 KB | 0 |
| admin/admin | Segoe UI (24), Segoe UI Semibold (13) | Segoe UI (24), Segoe UI Semibold (13) | 0 of 0 | 0 KB | 0 |
| becon | Cormorant Garamond Light (28), Anton (14), Press Start 2P (12), Gochi Hand (2) | none | 9 of 12 | 125 KB | 5 |
| committees | Georgia (12), Press Start 2P (7), Impact (7), Times New Roman (4) | Georgia (12), Impact (7), Times New Roman (4) | 7 of 7 | 12 KB | 5 |
| contact | Source Serif 4 (9), Press Start 2P (8), Georgia (7), Impact (5) | Georgia (7), Impact (5) | 8 of 8 | 112 KB | 3 |
| events | Georgia (14), Impact (7), Press Start 2P (3), JetBrains Mono (3), Times New Roman (1) | Georgia (14), Impact (7), Times New Roman (1) | 3 of 3 | 43 KB | 2 |
| gallery | Press Start 2P (14), Cormorant Garamond Light (12), Anton (6), Gochi Hand (2) | none | 14 of 14 | 125 KB | 5 |
| history | Cormorant Garamond Light (16), Anton (8), Press Start 2P (4), Gochi Hand (2), Segoe UI Symbol (1) | Segoe UI Symbol (1) | 4 of 4 | 125 KB | 5 |
| index | Source Serif 4 (38), Press Start 2P (25) | none | 25 of 25 | 62 KB | 0 |
| members | Arial (5), IBM Plex Mono SemiBold (4), Impact (4), Georgia (4), IBM Plex Mono (3), IBM Plex Mono Medium (2) | Arial (5), Impact (4), Georgia (4) | 0 of 0 | 71 KB | 10 |
| profile | IBM Plex Mono SemiBold (6), Arial (3), IBM Plex Mono Medium (3), IBM Plex Mono (1) | Arial (3) | 0 of 0 | 57 KB | 10 |
| register | JetBrains Mono (19), Press Start 2P (7), Source Serif 4 (1), Courier New (1) | Courier New (1) | 7 of 7 | 93 KB | 2 |
| resources | Cormorant Garamond Light (230), Anton (97), Gochi Hand (2) | none | 0 of 0 | 125 KB | 5 |
| team | Courier New (29), Press Start 2P (4), Impact (3), Georgia (3), Times New Roman (1) | Courier New (29), Impact (3), Georgia (3), Times New Roman (1) | 1 of 4 | 12 KB | 0 |
| timeline | Press Start 2P (89), Times New Roman (43), Impact (5), Georgia (5) | Times New Roman (43), Impact (5), Georgia (5) | 89 of 89 | 12 KB | 1 |
| tribunal | Press Start 2P (13), Impact (5), Georgia (4), Times New Roman (1) | Impact (5), Georgia (4), Times New Roman (1) | 13 of 13 | 12 KB | 0 |
| winners | Georgia (41), Times New Roman (17), Press Start 2P (10), Segoe UI Emoji (8), Impact (6) | Georgia (41), Times New Roman (17), Segoe UI Emoji (8), Impact (6) | 10 of 10 | 12 KB | 0 |

### Nav and footer (off-limits), as rendered

| Part | Page(s) | Rendered | Declared first | Sizes |
|---|---|---|---|---|
| nav | all with nav (15) | Times New Roman **SYSTEM** | Times New Roman | 13px |
| nav | index | Press Start 2P | Press Start 2P | 0px, 11.952px |
| footer | all with footer (16) | Press Start 2P | DebSoc Pixel | 7px, 8px, 17px |
| footer | all with footer (16) | Courier New **SYSTEM** | Courier New | 11px, 12px |

### Declarations in the source

**@font-face rules (12)**

- `assets/css/components/footer.css:3:@font-face {`
- `assets/css/content.css:1:@font-face {`
- `assets/css/editorial.css:1:@font-face {`
- `assets/css/pages/about.css:2:@font-face{font-family:"Source Serif 4";src:url("../../fonts/source-serif-4-v15-latin-variable.woff2") format("woff2");font-weight:400 700;font-display:swap}`
- `assets/css/pages/index.css:2:@font-face{`
- `assets/css/pages/index.css:9:@font-face{`
- `assets/css/pages/links.css:1:@font-face{font-family:"DebSoc Pixel";src:url("../../fonts/press-start-2p-v16-latin-regular.woff2") format("woff2");font-display:swap}`
- `assets/css/pages/profile.css:359:@font-face {`
- `assets/css/pages/register.css:4:@font-face{font-family:"Press";src:url("../../fonts/press-start-2p-v16-latin-regular.woff2") format("woff2");font-display:swap}`
- `assets/css/pages/register.css:5:@font-face{font-family:"Source Serif 4";src:url("../../fonts/source-serif-4-v15-latin-variable.woff2") format("woff2");font-weight:400 700;font-display:swap}`
- `assets/css/pages/team.css:1:@font-face{font-family:"DebSoc Pixel";src:url("../../fonts/press-start-2p-v16-latin-regular.woff2") format("woff2");font-display:swap}`
- `assets/css/poster.css:15:@font-face{`

**@import of fonts (6)**

- `assets/css/main.css:8:@import url("https://fonts.googleapis.com/css2?family=Bitter:wght@500&display=swap");`
- `assets/css/main.css:10:@import url("https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;700&display=swap");`
- `assets/css/main.css:11:@import url("https://fonts.googleapis.com/css2?family=Lobster&display=swap");`
- `assets/css/main.css:12:@import url("https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&display=swap");`
- `assets/css/main.css:13:@import url("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&display=swap");`
- `assets/css/pages/timeline.css:1:@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;700;900&display=swap');`

**Links to font hosts (22)**

- `becon.html:22: <link rel="preconnect" href="https://fonts.googleapis.com">`
- `becon.html:23: <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`
- `becon.html:25: <link href="https://fonts.googleapis.com/css2?family=Anton&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Gochi+Hand&display=swap" rel="stylesheet">`
- `contact.html:21: <link rel="preconnect" href="https://fonts.googleapis.com">`
- `contact.html:22: <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`
- `contact.html:23: <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&display=swap" rel="stylesheet">`
- `events.html:22: <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Montserrat:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&di`
- `gallery.html:21:<link rel="preconnect" href="https://fonts.googleapis.com">`
- `gallery.html:22:<link href="https://fonts.googleapis.com/css2?family=Anton&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Gochi+Hand&display=swap" rel="stylesheet">`
- `history.html:22: <link rel="preconnect" href="https://fonts.googleapis.com">`
- `history.html:23: <link href="https://fonts.googleapis.com/css2?family=Anton&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Gochi+Hand&display=swap" rel="stylesheet">`
- `members.html:24: <link rel="preconnect" href="https://fonts.googleapis.com">`
- `members.html:25: <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`
- `members.html:26: <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">`
- `profile.html:12: <link rel="preconnect" href="https://fonts.googleapis.com">`
- `profile.html:13: <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`
- `profile.html:14: <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&display=swap" rel="stylesheet">`
- `profile.html:15: <link href="https://fonts.googleapis.com/css2?family=Anton&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Gochi+Hand&display=swap" rel="stylesheet">`
- `register.html:9: <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`
- `register.html:12: href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&display=swap"`
- `resources.html:20: <link rel="preconnect" href="https://fonts.googleapis.com">`
- `resources.html:21: <link href="https://fonts.googleapis.com/css2?family=Anton&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Gochi+Hand&display=swap" rel="stylesheet">`

**`font-family` / `font` declarations (308), by file**

| File | Count | Literal families named |
|---|---|---|
| assets/css/pages/tribunal-edition.css | 56 | (variables or inherit) |
| assets/css/pages/profile.css | 32 | Cormorant Garamond, Press |
| assets/css/main.css | 27 | Bitter, Crimson Text, Montserrat, Pixelify Sans, Playfair Display, Poppins, Space Grotesk |
| assets/css/content.css | 22 | IMAGE UNAVAILABLE, Press |
| assets/css/pages/index.css | 21 | Press Start 2P, Source Serif 4 |
| assets/css/pages/about.css | 20 | Source Serif 4 |
| assets/css/pages/register.css | 20 | Courier New, JetBrains Mono, Press, Source Serif 4 |
| assets/css/placard.css | 18 | Times New Roman |
| assets/css/poster.css | 15 | Press |
| assets/css/pages/becon.css | 10 | (variables or inherit) |
| assets/css/pages/links.css | 9 | DebSoc Pixel, Times New Roman |
| assets/css/pages/contact.css | 8 | (variables or inherit) |
| assets/css/pages/winners.css | 8 | Inter, Times New Roman |
| assets/css/components/nav.css | 6 | (variables or inherit) |
| assets/css/pages/team.css | 6 | Courier New, DebSoc Pixel, Times New Roman |
| admin/admin.css | 5 | (variables or inherit) |
| assets/css/components/footer.css | 5 | DebSoc Pixel |
| assets/css/editorial.css | 5 | Press |
| members.html | 5 | (variables or inherit) |
| assets/css/pages/timeline.css | 4 | Inter, Times New Roman |
| assets/css/pages/events.css | 3 | JetBrains Mono, Montserrat, Playfair Display |
| assets/css/components/photo-editor.css | 1 | (variables or inherit) |
| assets/css/vendor/tailwind.css | 1 | (variables or inherit) |
| assets/js/session.js | 1 | Courier New |

Not affected by CSS: `assets/js/share-card.js` draws on a canvas and names its fonts itself (Press, Anton, Cormorant Garamond, Gochi Hand, at 13, 14, 15, 24 px and computed sizes). `server.js` lists the Google font hosts in its CSP.

### Every measured combination

<details><summary>about</summary>

Loaded web fonts: Press normal normal, Source Serif 4 400 700 normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Press Start 2P | web | Press | 12px | 400 | 15 | span, li, a |
| page | Source Serif 4 | web | Source Serif 4 | 20px | 400 | 11 | p |
| page | Source Serif 4 | web | Source Serif 4 | 17.5px | 400 | 11 | p, a |
| page | Source Serif 4 | web | Source Serif 4 | 20px | 700 | 6 | strong, span |
| page | Press Start 2P | web | Press | 14px | 400 | 5 | p.ab-kicker, a |
| page | Source Serif 4 | web | Source Serif 4 | 18px | 400 | 4 | li |
| page | Press Start 2P | web | Press | 13px | 400 | 3 | a, a.ab-btn |
| page | Press Start 2P | web | Press | 25px | 400 | 2 | h2 |
| page | Times New Roman | **SYSTEM** | Source Serif 4 | 13px | 700 | 2 | span.ab-arrow |
| page | Press Start 2P | web | Press | 46.08px | 400 | 1 | h1 |
| page | Source Serif 4 | web | Source Serif 4 | 21px | 400 | 1 | p |
| page | Press Start 2P | web | Press | 15.84px | 400 | 1 | a.ab-btn |
| page | Press Start 2P | web | Press | 12.96px | 400 | 1 | a.ab-btn |
| page | Times New Roman | **SYSTEM** | Source Serif 4 | 12.96px | 700 | 1 | span.ab-arrow |
| page | Press Start 2P | web | Press | 13.4903px | 400 | 1 | p.ab-sticker |
| page | Press Start 2P | web | Press | 24.2826px | 400 | 1 | b |
| page | Source Serif 4 | web | Source Serif 4 | 18px | 700 | 1 | h2 |
| page | Source Serif 4 | web | Source Serif 4 | 20.88px | 600 | 1 | p |
| page | Press Start 2P | web | Press | 16px | 400 | 1 | a.ab-btn |
| page | Source Serif 4 | web | Source Serif 4 | 19px | 400 | 1 | p |
| page | Press Start 2P | web | Press | 31.68px | 400 | 1 | h2 |
| page | Press Start 2P | web | Press | 42px | 400 | 1 | h2 |
| page | Source Serif 4 | web | Source Serif 4 | 21.6px | 600 | 1 | p |
| page | Source Serif 4 | web | Source Serif 4 | 17px | 400 | 1 | small |
| page | Press Start 2P | web | Press | 40px | 400 | 1 | h2 |
| page | Source Serif 4 | web | Source Serif 4 | 22px | 400 | 1 | p.ab-faq-sub |
| page | Press Start 2P | web | Press | 20px | 400 | 1 | h3 |
| page | Times New Roman | **SYSTEM** | Source Serif 4 | 14px | 700 | 1 | span.ab-arrow |

</details>

<details><summary>admin/admin</summary>

Loaded web fonts: none

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| page | Segoe UI | **SYSTEM** | -apple-system | 12px | 400 | 7 | span, div.m |
| page | Segoe UI Semibold | **SYSTEM** | -apple-system | 14px | 600 | 5 | div.err, button.btn |
| page | Segoe UI Semibold | **SYSTEM** | -apple-system | 13px | 600 | 4 | a, button.btn |
| page | Segoe UI Semibold | **SYSTEM** | -apple-system | 14px | 500 | 4 | span |
| page | Segoe UI | **SYSTEM** | -apple-system | 25.6px | 700 | 4 | b |
| page | Segoe UI | **SYSTEM** | -apple-system | 16px | 700 | 3 | h3 |
| page | Segoe UI | **SYSTEM** | -apple-system | 15px | 700 | 2 | div.t |
| page | Segoe UI | **SYSTEM** | -apple-system | 16.8px | 700 | 1 | strong |
| page | Segoe UI | **SYSTEM** | -apple-system | 10px | 700 | 1 | span.tag |
| page | Segoe UI | **SYSTEM** | -apple-system | 14px | 700 | 1 | span |
| page | Segoe UI | **SYSTEM** | -apple-system | 24px | 700 | 1 | h2 |
| page | Segoe UI | **SYSTEM** | -apple-system | 13px | 400 | 1 | p |
| page | Segoe UI | **SYSTEM** | -apple-system | 64px | 700 | 1 | b |
| page | Segoe UI | **SYSTEM** | -apple-system | 14px | 400 | 1 | div.empty |
| page | Segoe UI | **SYSTEM** | -apple-system | 11px | 400 | 1 | footer |

</details>

<details><summary>becon</summary>

Loaded web fonts: Anton 400 normal, Cormorant Garamond 500 italic, Cormorant Garamond 600 italic, Cormorant Garamond 500 normal, Cormorant Garamond 600 normal, Cormorant Garamond 700 normal, Gochi Hand 400 normal, Press normal normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 19px | 500 | 12 | p, a |
| page | Anton | web | Anton | 25px | 400 | 7 | summary |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 24px | 600 | 5 | li |
| page | Press Start 2P | web | Press | 31.68px | 400 | 5 | b |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 24.64px | 600 | 4 | p |
| page | Press Start 2P | web | Press | 16px | 400 | 3 | p.bc-meta |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 29.568px | 600 | 3 | p.bc-lead, p.bc-quote |
| page | Anton | web | Anton | 72px | 400 | 2 | h2, span |
| page | Gochi Hand | web | Gochi Hand | 22px | 400 | 2 | p.pl-sign |
| page | Anton | web | Anton | 267.52px | 400 | 1 | h1.bc-title |
| page | Press Start 2P | web | Press | 16.896px | 400 | 1 | p.bc-edition |
| page | Cormorant Garamond Light | web | Press | 14.3616px | 400 | 1 | a.bc-btn |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 18px | 700 | 1 | small |
| page | Press Start 2P | web | Press | 14.3616px | 400 | 1 | a.bc-btn |
| page | Anton | web | Anton | 225.28px | 400 | 1 | h2.bc-title |
| page | Anton | web | Anton | 157.696px | 400 | 1 | h2.bc-title |
| page | Press Start 2P | web | Press | 14px | 400 | 1 | p.history-kicker |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 23.04px | 500 | 1 | p.history-intro |
| page | Press Start 2P | web | Press | 14.4px | 400 | 1 | a.bc-btn |
| page | Anton | web | Anton | 14px | 400 | 1 | p.pl-kicker |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 48px | 700 | 1 | h2.pl-title |
| page | Anton | web | Anton | 18px | 400 | 1 | a |

</details>

<details><summary>committees</summary>

Loaded web fonts: Press normal normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Georgia | **SYSTEM** | Georgia | 19px | 500 | 11 | p, a |
| page | Press Start 2P | web | Press | 17px | 400 | 6 | h2.font-[Times, h3.font-[Times, h3.font-[Playfair |
| page | Impact | **SYSTEM** | Impact | 25px | 400 | 5 | summary |
| page | Times New Roman | **SYSTEM** | Forward Serif | 14px | 400 | 2 | p.font-[Times |
| page | Times New Roman | **SYSTEM** | Forward Serif | 14px | 600 | 2 | p.font-[Times |
| page | Press Start 2P | web | Press | 28px | 400 | 1 | h1.font-display |
| page | Impact | **SYSTEM** | Impact | 14px | 400 | 1 | p.pl-kicker |
| page | Georgia | **SYSTEM** | Georgia | 48px | 700 | 1 | h2.pl-title |
| page | Impact | **SYSTEM** | Impact | 18px | 400 | 1 | a |

</details>

<details><summary>contact</summary>

Loaded web fonts: Source Serif 4 400 italic, Source Serif 4 400 normal, Press normal normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Georgia | **SYSTEM** | Georgia | 19px | 500 | 6 | p, a |
| page | Press Start 2P | web | Press | 10px | 400 | 5 | p.contact-kicker, small |
| page | Source Serif 4 | web | Source Serif 4 | 17px | 400 | 5 | p.contact-lead, a |
| page | Source Serif 4 | web | Source Serif 4 | 15px | 400 | 3 | p |
| page | Impact | **SYSTEM** | Impact | 25px | 400 | 3 | summary |
| page | Press Start 2P | web | Press | 28px | 400 | 2 | h2 |
| page | Press Start 2P | web | Press | 30px | 400 | 1 | h1.contact-title |
| page | Source Serif 4 | web | Source Serif 4 | 24px | 400 | 1 | h3 |
| page | Impact | **SYSTEM** | Impact | 14px | 400 | 1 | p.pl-kicker |
| page | Georgia | **SYSTEM** | Georgia | 48px | 700 | 1 | h2.pl-title |
| page | Impact | **SYSTEM** | Impact | 18px | 400 | 1 | a |

</details>

<details><summary>events</summary>

Loaded web fonts: JetBrains Mono 400 normal, Press normal normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Georgia | **SYSTEM** | Georgia | 19px | 500 | 13 | p, a |
| page | Impact | **SYSTEM** | Impact | 25px | 400 | 5 | summary |
| page | JetBrains Mono | web | JetBrains Mono | 10px | 400 | 2 | div.absolute, span.text-[10px] |
| page | Press Start 2P | web | Press | 28px | 400 | 1 | h1.text-3xl |
| page | JetBrains Mono | web | JetBrains Mono | 11px | 400 | 1 | div.text-[11px] |
| page | Press Start 2P | web | Press | 17px | 400 | 1 | h3.text-lg |
| page | Times New Roman | **SYSTEM** | Forward Serif | 12px | 300 | 1 | p.text-xs |
| page | Press Start 2P | web | Press | 9px | 600 | 1 | button.register-btn |
| page | Impact | **SYSTEM** | Impact | 14px | 400 | 1 | p.pl-kicker |
| page | Georgia | **SYSTEM** | Georgia | 48px | 700 | 1 | h2.pl-title |
| page | Impact | **SYSTEM** | Impact | 18px | 400 | 1 | a |

</details>

<details><summary>gallery</summary>

Loaded web fonts: Anton 400 normal, Cormorant Garamond 500 italic, Cormorant Garamond 500 normal, Cormorant Garamond 700 normal, Gochi Hand 400 normal, Press normal normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Press Start 2P | web | Press | 8px | 400 | 7 | p.history-kicker, p.entry-meta |
| page | Press Start 2P | web | Press | 9px | 400 | 7 | button.gallery-chip |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 44px | 700 | 6 | h2 |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 19px | 500 | 4 | p, a |
| page | Anton | web | Anton | 30px | 400 | 2 | h1, span |
| page | Anton | web | Anton | 25px | 400 | 2 | summary |
| page | Gochi Hand | web | Gochi Hand | 22px | 400 | 2 | p.pl-sign |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 17px | 400 | 1 | p.history-intro |
| page | Anton | web | Anton | 14px | 400 | 1 | p.pl-kicker |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 48px | 700 | 1 | h2.pl-title |
| page | Anton | web | Anton | 18px | 400 | 1 | a |

</details>

<details><summary>history</summary>

Loaded web fonts: Anton 400 normal, Cormorant Garamond 500 italic, Cormorant Garamond 500 normal, Cormorant Garamond 700 normal, Gochi Hand 400 normal, Press normal normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 19px | 500 | 9 | p, a |
| page | Press Start 2P | web | Press | 8px | 400 | 4 | p.history-kicker, p.entry-meta, p.section-label |
| page | Anton | web | Anton | 25px | 400 | 3 | summary |
| page | Anton | web | Anton | 30px | 400 | 2 | h1, span |
| page | Gochi Hand | web | Gochi Hand | 22px | 400 | 2 | p.pl-sign |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 17px | 400 | 1 | p.history-intro |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 44px | 700 | 1 | h2 |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 18px | 500 | 1 | p.entry-description |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 13px | 400 | 1 | p.award-count |
| page | Anton | web | Anton | 22px | 400 | 1 | b |
| page | Segoe UI Symbol | **SYSTEM** | Cormorant Garamond | 20px | 400 | 1 | span.award-mark |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 13px | 700 | 1 | b |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 12px | 400 | 1 | small |
| page | Anton | web | Anton | 14px | 400 | 1 | p.pl-kicker |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 48px | 700 | 1 | h2.pl-title |
| page | Anton | web | Anton | 18px | 400 | 1 | a |

</details>

<details><summary>index</summary>

Loaded web fonts: Source Serif 4 400 700 normal, Press Start 2P normal normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Press Start 2P | web | Press Start 2P | 11.952px | 400 | 5 | a.site-nav-link |
| nav | Press Start 2P | web | Press Start 2P | 0px | 400 | 1 | a.site-nav-link |
| page | Source Serif 4 | web | Source Serif 4 | 18px | 400 | 13 | p, a.link, span.sr |
| page | Press Start 2P | web | Press Start 2P | 14px | 400 | 8 | h2.path, span, p.path |
| page | Press Start 2P | web | Press Start 2P | 12px | 400 | 7 | span, h2 |
| page | Source Serif 4 | web | Source Serif 4 | 17px | 400 | 7 | p.welcome-text, div.faq-body |
| page | Source Serif 4 | web | Source Serif 4 | 18px | 600 | 7 | a.link, button.faq-btn |
| page | Press Start 2P | web | Press Start 2P | 13px | 400 | 4 | li |
| page | Source Serif 4 | web | Source Serif 4 | 26px | 700 | 4 | h3, h2 |
| page | Press Start 2P | web | Press Start 2P | 13.608px | 400 | 2 | span |
| page | Source Serif 4 | web | Source Serif 4 | 16px | 400 | 2 | p.next-session, span |
| page | Press Start 2P | web | Press Start 2P | 158.256px | 400 | 1 | p.wordmark |
| page | Source Serif 4 | web | Source Serif 4 | 22px | 700 | 1 | h1 |
| page | Press Start 2P | web | Press Start 2P | 26px | 400 | 1 | span.register-title |
| page | Source Serif 4 | web | Source Serif 4 | 16px | 600 | 1 | span.register-sub |
| page | Source Serif 4 | web | Source Serif 4 | 16px | 700 | 1 | strong |
| page | Press Start 2P | web | Press Start 2P | 16.56px | 400 | 1 | h2 |
| page | Source Serif 4 | web | Source Serif 4 | 16.56px | 400 | 1 | p |
| page | Press Start 2P | web | Press Start 2P | 89.28px | 400 | 1 | span.big-number |
| page | Source Serif 4 | web | Source Serif 4 | 18px | 700 | 1 | strong |

</details>

<details><summary>members</summary>

Loaded web fonts: IBM Plex Mono 400 normal, IBM Plex Mono 500 normal, IBM Plex Mono 600 normal, IBM Plex Mono 700 normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Arial | **SYSTEM** | Arial | 11px | 700 | 3 | i |
| page | IBM Plex Mono SemiBold | web | IBM Plex Mono | 14px | 600 | 3 | a |
| page | Georgia | **SYSTEM** | Georgia | 19px | 500 | 3 | p, a |
| page | IBM Plex Mono | web | IBM Plex Mono | 14px | 700 | 2 | span, span.m-avatar |
| page | IBM Plex Mono Medium | web | IBM Plex Mono | 14px | 500 | 2 | span, input |
| page | Impact | **SYSTEM** | Impact | 25px | 400 | 2 | summary |
| page | IBM Plex Mono SemiBold | web | IBM Plex Mono | 13px | 600 | 1 | span |
| page | Arial | **SYSTEM** | Arial | 14px | 700 | 1 | span.m-name |
| page | IBM Plex Mono | web | IBM Plex Mono | 12px | 400 | 1 | span.m-user |
| page | Arial | **SYSTEM** | Arial | 12px | 400 | 1 | span.m-nolinks |
| page | Impact | **SYSTEM** | Impact | 14px | 400 | 1 | p.pl-kicker |
| page | Georgia | **SYSTEM** | Georgia | 48px | 700 | 1 | h2.pl-title |
| page | Impact | **SYSTEM** | Impact | 18px | 400 | 1 | a |

</details>

<details><summary>profile</summary>

Loaded web fonts: IBM Plex Mono 500 normal, IBM Plex Mono 600 normal, IBM Plex Mono 700 normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 10 | a.site-nav-link, button.site-nav-trigger, a |
| page | IBM Plex Mono SemiBold | web | IBM Plex Mono | 14px | 600 | 4 | a |
| page | Arial | **SYSTEM** | Arial | 11px | 700 | 3 | i |
| page | IBM Plex Mono Medium | web | IBM Plex Mono | 14px | 500 | 2 | span, input |
| page | IBM Plex Mono SemiBold | web | IBM Plex Mono | 13px | 600 | 1 | span |
| page | IBM Plex Mono SemiBold | web | IBM Plex Mono | 11px | 600 | 1 | button.theme-toggle |
| page | IBM Plex Mono | web | IBM Plex Mono | 14px | 700 | 1 | span |
| page | IBM Plex Mono Medium | web | IBM Plex Mono | 13px | 500 | 1 | div.cell |

</details>

<details><summary>register</summary>

Loaded web fonts: JetBrains Mono 400 normal, JetBrains Mono 600 normal, JetBrains Mono 700 normal, Press normal normal, Source Serif 4 400 700 normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | JetBrains Mono | web | JetBrains Mono | 15px | 400 | 5 | span, p, a.auth-link |
| page | JetBrains Mono | web | JetBrains Mono | 13px | 600 | 5 | label, button.rg-show, span.rg-sr |
| page | JetBrains Mono | web | JetBrains Mono | 16px | 400 | 4 | li, input.auth-input |
| page | JetBrains Mono | web | JetBrains Mono | 13px | 700 | 2 | span.window-button |
| page | JetBrains Mono | web | JetBrains Mono | 15px | 600 | 2 | button |
| page | JetBrains Mono | web | JetBrains Mono | 14px | 600 | 1 | p.rg-kicker |
| page | Press Start 2P | web | Press | 59.04px | 400 | 1 | p.rg-join |
| page | Source Serif 4 | web | Source Serif 4 | 25px | 400 | 1 | p.rg-lead |
| page | Press Start 2P | web | Press | 13px | 400 | 1 | span |
| page | Courier New | **SYSTEM** | JetBrains Mono | 13px | 700 | 1 | span.window-button |
| page | Press Start 2P | web | Press | 27px | 400 | 1 | h1 |
| page | Press Start 2P | web | Press | 18px | 400 | 1 | button.auth-button |
| page | Press Start 2P | web | Press | 14px | 400 | 1 | button.auth-switch |
| page | Press Start 2P | web | Press | 11.22px | 400 | 1 | p.rg-sticker |
| page | Press Start 2P | web | Press | 18.36px | 400 | 1 | b |

</details>

<details><summary>resources</summary>

Loaded web fonts: Anton 400 normal, Cormorant Garamond 500 italic, Cormorant Garamond 600 italic, Cormorant Garamond 500 normal, Cormorant Garamond 700 normal, Gochi Hand 400 normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 19px | 500 | 190 | p, a, li |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 19px | 700 | 37 | strong |
| page | Anton | web | Anton | 17px | 400 | 33 | dt |
| page | Anton | web | Anton | 19px | 400 | 17 | h3 |
| page | Anton | web | Anton | 15px | 400 | 15 | a.pl-mini |
| page | Anton | web | Anton | 13px | 400 | 15 | p.pl-art-no |
| page | Anton | web | Anton | 38px | 400 | 15 | h2.pl-art-title |
| page | Cormorant Garamond Light | web | Cormorant Garamond | 21px | 500 | 3 | p.pl-lede, a |
| page | Gochi Hand | web | Gochi Hand | 22px | 400 | 2 | p.pl-sign |
| page | Anton | web | Anton | 14px | 400 | 1 | p.pl-kicker |
| page | Anton | web | Anton | 76px | 400 | 1 | h1.pl-h1 |

</details>

<details><summary>team</summary>

Loaded web fonts: DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Courier New | **SYSTEM** | Courier New | 11px | 700 | 29 | figcaption.pool-label, span |
| page | Press Start 2P | web | DebSoc Pixel | 16px | 400 | 3 | h2.batch-title |
| page | Georgia | **SYSTEM** | Georgia | 19px | 500 | 2 | p, a |
| page | Press Start 2P | web | DebSoc Pixel | 38px | 400 | 1 | h1.team-title |
| page | Impact | **SYSTEM** | Impact | 14px | 400 | 1 | p.pl-kicker |
| page | Georgia | **SYSTEM** | Georgia | 48px | 700 | 1 | h2.pl-title |
| page | Impact | **SYSTEM** | Impact | 25px | 400 | 1 | summary |
| page | Impact | **SYSTEM** | Impact | 18px | 400 | 1 | a |
| page | Times New Roman | **SYSTEM** | Times New Roman | 28px | 400 | 1 | button.modal-close |

</details>

<details><summary>timeline</summary>

Loaded web fonts: Press normal normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Press Start 2P | web | Press | 17px | 400 | 39 | div.etitle |
| page | Times New Roman | **SYSTEM** | Forward Serif | 15.2px | 300 | 39 | p.ebody |
| page | Press Start 2P | web | Press | 8px | 900 | 36 | div.etag |
| page | Press Start 2P | web | Press | 30px | 400 | 13 | div.year-num |
| page | Times New Roman | **SYSTEM** | Forward Serif | 12px | 900 | 4 | div.leg |
| page | Georgia | **SYSTEM** | Georgia | 19px | 500 | 4 | p, a |
| page | Impact | **SYSTEM** | Impact | 25px | 400 | 3 | summary |
| page | Press Start 2P | web | Press | 28px | 400 | 1 | div.ch-h |
| page | Impact | **SYSTEM** | Impact | 14px | 400 | 1 | p.pl-kicker |
| page | Georgia | **SYSTEM** | Georgia | 48px | 700 | 1 | h2.pl-title |
| page | Impact | **SYSTEM** | Impact | 18px | 400 | 1 | a |

</details>

<details><summary>tribunal</summary>

Loaded web fonts: DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Press Start 2P | web | DebSoc Pixel | 9px | 400 | 6 | a.arrow, span.arrow |
| page | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 3 | h2 |
| page | Impact | **SYSTEM** | Impact | 25px | 400 | 3 | summary |
| page | Georgia | **SYSTEM** | Georgia | 19px | 500 | 3 | p |
| page | Press Start 2P | web | DebSoc Pixel | 10px | 400 | 1 | p.tr-kicker |
| page | Press Start 2P | web | DebSoc Pixel | 44px | 400 | 1 | h1.tr-title |
| page | Times New Roman | **SYSTEM** | Times New Roman | 19px | 400 | 1 | p.tr-sub |
| page | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | span |
| page | Press Start 2P | web | DebSoc Pixel | 22px | 400 | 1 | h2.tr-issues-title |
| page | Impact | **SYSTEM** | Impact | 14px | 400 | 1 | p.pl-kicker |
| page | Georgia | **SYSTEM** | Georgia | 48px | 700 | 1 | h2.pl-title |
| page | Impact | **SYSTEM** | Impact | 18px | 400 | 1 | a |

</details>

<details><summary>winners</summary>

Loaded web fonts: Press normal normal, DebSoc Pixel normal normal

| Part | Rendered | Kind | Declared first | Size | Weight | Elements | Examples |
|---|---|---|---|---|---|---|---|
| footer | Courier New | **SYSTEM** | Courier New | 12px | 700 | 9 | a |
| footer | Press Start 2P | web | DebSoc Pixel | 7px | 400 | 4 | span |
| footer | Press Start 2P | web | DebSoc Pixel | 17px | 400 | 2 | div.df-headline, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 400 | 2 | address.df-address, span |
| footer | Courier New | **SYSTEM** | Courier New | 11px | 700 | 2 | a.df-mail, a.df-signin |
| footer | Courier New | **SYSTEM** | Courier New | 12px | 400 | 1 | div.df-blurb |
| footer | Press Start 2P | web | DebSoc Pixel | 8px | 400 | 1 | a.df-cta |
| nav | Times New Roman | **SYSTEM** | Times New Roman | 13px | 400 | 9 | a.site-nav-link, button.site-nav-trigger, a |
| page | Georgia | **SYSTEM** | Georgia | 15.2px | 400 | 26 | div.mention-name, span.ml-1.5 |
| page | Segoe UI Emoji | **SYSTEM** | Forward Serif | 22px | 400 | 8 | div.award-icon |
| page | Times New Roman | **SYSTEM** | Forward Serif | 9.92px | 900 | 8 | div.award-rank |
| page | Georgia | **SYSTEM** | Georgia | 17.6px | 700 | 8 | div.award-name |
| page | Times New Roman | **SYSTEM** | Forward Serif | 12.48px | 500 | 8 | div.award-role |
| page | Press Start 2P | web | Press | 8px | 900 | 6 | span.tier-label-pill |
| page | Georgia | **SYSTEM** | Georgia | 19px | 500 | 6 | p, a |
| page | Impact | **SYSTEM** | Impact | 25px | 400 | 4 | summary |
| page | Press Start 2P | web | Press | 9px | 900 | 2 | button.tab-btn |
| page | Press Start 2P | web | Press | 30px | 400 | 2 | div.committee-name, span |
| page | Times New Roman | **SYSTEM** | Forward Serif | 12.8px | 700 | 1 | div.committee-desc |
| page | Impact | **SYSTEM** | Impact | 14px | 400 | 1 | p.pl-kicker |
| page | Georgia | **SYSTEM** | Georgia | 48px | 700 | 1 | h2.pl-title |
| page | Impact | **SYSTEM** | Impact | 18px | 400 | 1 | a |

</details>
