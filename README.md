# Flashbox website

Static GitHub Pages site. Publish the main branch from the repository root. The calculator is at /beregner/. Contact links open the visitor's SMS, phone, WhatsApp or mail app.

## Current rules, 18 December 2026

The homepage and social preview focus on “Tjen ekstra på jeres klubaftener”. The lead distinguishes earnings from bar sales. The three benefits below explain revenue sharing, free advertising on the prints and service. Keep the club fit and floor space in the FAQ. Keep early cancellation details in the FAQ. The homepage and calculator SMS links ask for an earnings estimate. The About page invites clubs to arrange a visit. The About page uses Jesper and Robert’s own test strips. The homepage states the six-week minimum once. The app preview shows only the fictional earnings example. Keep the introductory share, connectivity and equipment instructions out of public marketing copy. The homepage shows only the photo strips with “JERES LOGO”: no video and no picture of the box (Jesper, 24 December 2026). The standard deck uses the 16-second Full HD movie (edit B, FOTOS R3). The Pigen & Trompeten deck has its own version with the venue logo. Both use the original Breeze portraits with dark backgrounds. The opening shot and print sequence show FOTOS below the light ring on box 1. Its visible size is 176 × 36 mm in the 360 × 68 mm field. Keep the posters, print artwork and social image in sync when replacing the media.

The public calculator shows an ordinary year and its monthly average, rounded to the nearest 100 and 10 kroner respectively. Both estimates exclude VAT. “Sådan regner vi” contains assumptions, estimated purchases per night and annual logo prints. In meeting mode (`/beregner/?aftale=partner`) it also contains year one and the full terms. This is a display option on a static site. Business assumptions are maintained in Notion.

| Agreement | First 42 days | From day 43 | From day 43 in qualifying quarters | Full six-week minimum |
|---|---:|---:|---:|---:|
| Standard | 40% | 20% | 25% | DKK 2,500 |
| Launch partner | 50% | 25% | 30% | DKK 3,500 |

A box qualifies at 750 paid purchases after refunds in a calendar quarter, worded to clubs as 250 a month on average. The first quarter's threshold is reduced by its days. Introductory purchases count towards the threshold and keep their original rate. The higher ongoing rate applies to every eligible purchase in that quarter. Since the calculator has no calendar or actual sales, it estimates the quarterly count as the annual count divided by four for each scenario. Uneven quarters can change actual earnings. With 1,000 guests per night and two nights a week the standard range is DKK 13,600–31,600. Public pages omit share rates. Meeting decks lead with earnings in kroner. Rates, including the Pigen & Trompeten estimate’s actual rate and each end of the standard range, appear only inside “Sådan regner vi”.

Estimates assume 52 weeks of operation. The calculator checks for 1,000 guest visits per week, using the weekly total or the nightly average times opening nights. Flashbox keeps the box in place through the six-week review unless the club stops it. After the review Flashbox can terminate with 14 days’ notice. The club may stop at any time. There is no automatic sales cutoff.

If the club stops early, its minimum is prorated through the notice date, including that day. Only the difference between the minimum and a lower earned share is topped up. The homepage and both decks explain this. Without internet the club follows the agreed operating procedure with Flashbox and there are no live alerts. Staff must leave power connected until a safe shutdown has been verified. The three source images are from one fictional demo club in the 0.18 app. They show sales excluding VAT. The public demo omits the rate, normal rate comparison and power controls. The sample has 208 purchases, 416 strips and DKK 2,595.84 in provisional earnings. There is no actual customer data.

The calculator, its shared links and both decks accept whole guest counts from 0 to 100,000. In Danish notation `1000`, `1.000` and `1 000` mean the same thing. Invalid counts clear the estimate and leave a placeholder in the SMS draft.

Both decks default to weekly visits. The alternate nightly mode clears the input on a unit change. Changing nights keeps weekly revenue fixed in weekly mode. Shared public calculator links still use visits per night. The Pigen & Trompeten deck has four slides and five steps. Slide 3 shows an ordinary year first, then the six-week offer with the estimated share and minimum separated. At 1,200 weekly visits over two nights, the estimate is DKK 14,600 a year, DKK 3,370 before the minimum and DKK 16,400 for year one. The standard deck retains six slides. Both meeting URLs are unlisted and accessible to anyone with the link.

Returning to a calculator page restores the numbers and deal on the same browser history entry. Changing them does not add entries, change the shareable URL or send a message.

Run `npm ci` and `npm test`. The tests cover the rate boundary, closed weeks, shared calculator links, SMS drafts, page copy, local links, whole guest counts, keyboard handling, swipe cancellation and video retries. An optional check with Playwright and Chromium available is `node tools/check-displays.cjs`. It serves files from disk and tests both decks and calculator layouts at twelve viewport sizes. It also checks the homepage artwork, the earnings preview, FAQ layout, browser history restoration, the mobile contact menu, scroll clearance above slide navigation and retries after failed video requests in both decks. Use `CHROMIUM` to specify a custom executable. Set `FLASHBOX_BROWSER=webkit` to use the WebKit binary installed by Playwright.

Both decks start with weekly visits. Switch to per night for a nightly count. Changing units clears the field. In weekly mode the nights control changes per-night averages only. Check 1,923 and 1,924 weekly visits on two nights at the volume boundary. Switch to per night and check that 600 × 2 matches 1,200 per week. Both public calculator URLs and all existing calculator links keep per-night counts. Tab and Space should play the video without advancing. The dated notes below describe earlier revisions.

## Calculator update, 11 November 2026

- Canonical URL: `/beregner/`. The existing `/beregner.html` remains supported.
- Presentation layout: `/beregner/?visning=praesentation`. This is a website to open from PowerPoint, not an embedded PowerPoint add-in. The same calculation is used in both layouts.
- The user confirmed results after VAT and before tax: a DKK 39 VAT-inclusive purchase gives DKK 6.24 at the ongoing 20% share, DKK 12.48 at the initial 40% share. The six-week minimum is DKK 3,500 after VAT, with only the shortfall added.
- The requested reference range is Fotonbox's current public method: 3% baseline, 70% to 130% of purchase-derived income, whole-currency display rounding. The fixed minimum is applied separately at each end, not multiplied down. Inputs represent assumed constant operation for 52 weeks.
- Initial six-week results, the top-up and a later ordinary year are available under the calculation details. Monthly figures are the first year's average, not a promise of identical monthly payouts.
- Print recipients are an explicit assumption and may include repeat guests. Foreign case amounts are attributed, their unknown VAT basis is visible, and they are not treated as measured Flashbox results.
- Venue names stay in the current page only. Copied links include numerical assumptions and presentation mode, not the venue name. No customer accounts, payments, report collection or dashboard data are added to this public site.
- The earlier private research calculator supplied interaction/context; its private venue example, internal links and workbook were not copied into the public site. Existing decks, contracts and private script PDFs are separate artifacts and have not been regenerated here.

Run `npm ci` and `npm test` for the arithmetic, DOM-interaction and route tests (20 as of 5 December 2026). `node tools/preview.mjs` serves an optional loopback-only preview at `http://127.0.0.1:48810/beregner/`.

Visual browser QA was unavailable in the development session: browser connection absent and native window capture/input failed. DOM tests validate output and controls, not pixel layout or a real fullscreen transition.

References: [Fotonbox's public calculation](https://fotonbox.es/assets/js/main.js), [published cases](https://fotonbox.es/), [Danish VAT baseline](https://skat.dk/erhverv/moms/i-gang-med-moms). The commercial basis is the user's explicit decision, not a legal opinion about every venue's VAT treatment.

## Simplified calculator, 17 November 2026

One view with three visible fields: venue name, opening nights (dropdown, default 2) and guests per opening night (default 600). Only first-year income and its monthly average appear in the result card. Calculation assumptions, print estimates and attributed foreign examples are under the closed calculation details. Presentation mode, link-copy and fullscreen controls are removed. Existing numerical URL parameters still restore inputs; the old presentation URL uses the same single view. The name stays in page memory. The agreed arithmetic and commercial terms are unchanged.

## Meeting presentation, 17 November 2026

`/praesentation/pt-k7q3/` is a private, unlisted web version of the Pigen & Trompeten meeting deck for iPad: six slides, the embedded meeting video (plays in Safari, unlike PowerPoint for the web on iPad) and the calculator built in as slide 5, using the same model as `/beregner/`. Navigation is by arrow buttons, swipe or keyboard; a tap never changes slide. The path is not linked from the site, and robots.txt plus `noindex` keep it out of search, but anyone with the link can open it. Figures and wording mirror the PowerPoint deck; terms are owned by Notion. Speaker notes are not included.

`/praesentation/std-r8n2/` is the default, venue-neutral version of the same meeting presentation: FLASHBOX branding only, the default video (no venue logos; the final close-up shows strips with a "JERES LOGO" placeholder) and identical terms and calculator. Same visibility as above: unlisted and noindex, but open to anyone with the link.

## Slide 4, 21 November 2026 (GO v44.320)

Both meeting presentations follow the Danish script's slide 4 order: Tiltrækker folk (Udefra · Indefra; GO v44.321) → Passer sig selv → Ekstra indtjening (20 % i stedet for 15 %, 40 % i prøveperioden), ending with "En promoter, der betaler jer". Terms are unchanged and owned by Notion.

## Slide 4 og 5, 25 November 2026 (GO v44.339)

"Tiltrækker folk" shows Udefra and Indefra on two lines. 20 % is the large orange rate; 40 % in the trial is smaller. The calculator's fine print names the conversion as "erfaringstal fra Europa". CSS cache bumped to v=4.

## Slide order, 29 November 2026 (GO v44.340)

The guarantee slide moved from 2 to 5, after the calculator: 1 box · 2 video · 3 benefits · 4 calculator · 5 guarantee · 6 placement. Slide 3 says "De første seks uger" instead of "I prøveperioden".

## Simplified homepage, 5 December 2026

The homepage is rebuilt for one reader: a club owner (or co-owner) checking Flashbox after a meeting. Four parts only: what it is, a 24-second video with three steps, the deal in plain words, and who is behind it (Jesper and Robert) with phone and email. All animations, placeholder videos, city lists and the old `main.js` are removed. The page has one small inline script that starts the video.

- Logo: the word FLASHBOX in Montserrat ExtraBold, as on the box and at the end of the video. The square mark stays only as the browser and home-screen icon.
- Accent colour: `#f0952f`, a calmer orange between the old `#ff7a00` and the box/video amber `#f2a02c`.
- Fonts are self-hosted (`/assets/fonts/`, SIL OFL); no Google Fonts request.
- Video: `/assets/media/flashbox.mp4` is a 720p web encode of the venue-neutral meeting video (no club logos), loaded only when played. The meeting presentations keep their own copies.
- Terms on the page mirror Notion's register of current decisions (20 %, 40 % the first six weeks, minimum DKK 3,500 excl. VAT the first six weeks, stop any time). The old homepage's 15 % line and "no guest-count requirement" claim are gone.
- The calculator keeps its model, IDs and tests and now uses the same header, footer and colours.

## Copy after Salgsbogen, team page and terms split, 5 December 2026 (afternoon)

- One idea per page (Salgsbogen s. 17, Rule of One): "En promoter, der betaler jer", the deck's own analogy. Hero, three pillars and the closing line all prove that one idea.
- The three pillars are the deck's slide 3: Tiltrækker folk (udefra/indefra), Passer sig selv, Ekstra indtjening, worded as in the Danish Simple Latest script. Features (39 kr., three photos, contactless) live in the video steps and the FAQ (s. 19).
- The deal now separates standard (15 %) from lanceringspartner (20 % instead of 15 %, 40 % the first six weeks, minimum DKK 3,500 excl. VAT the first six weeks). The calculator states that it uses the lanceringspartner terms.
- FAQ modelled on fotonbox.es (cost, earnings, requirements, maintenance, marketing, start and risk) plus "how do you know it works" and guest photos. No claim that Flashbox already runs boxes; the Fotonbox case figures stay out.
- The pages speak as "vi". People are on `/om-os/` only. Contact: team@flashbox.dk, and WhatsApp, call or SMS to 40 50 54 88.

Later the same day: "En promoter, der betaler jer" did not pass the book's first test (easy to understand) as a headline without context. The headline is now concrete, "Gæsterne tager jeres logo med hjem. Og I tjener på det.", and the promoter analogy is introduced as an analogy ("Forestil jer boksen lidt ligesom en promoter:") after the three pillars, where it has context. Share title and image follow.

## New terms, 5 December 2026 (evening)

Supersedes the term figures in the sections above. Numbers are copied from Notion's register of current decisions.

- Standard, all clubs and every public page: 40 % the first 42 days, then 20 %, minimum DKK 2,500 excl. VAT the first 42 days (only the shortfall is topped up).
- Launch partner, only Pigen & Trompeten: 40 % the first 42 days, then 25 %, minimum DKK 3,500. 25 % is the ceiling for all clubs.
- `assets/js/calculator.js` exports `STANDARD_TERMS` and `LAUNCH_PARTNER_TERMS`; every function takes the terms as its last argument and defaults to standard. The calculation model is unchanged.
- Homepage and `/beregner/` show standard terms only; the 15 % standard card and the public lanceringspartner card are gone.
- `/praesentation/std-r8n2/` uses standard terms. `/praesentation/pt-k7q3/` uses launch-partner terms (`data-terms="launch-partner"` on the deck): slide 3 shows 25 % with a muted "normalt 20 %", slide 5 shows "Mindst 3.500 kr." with a muted "normalt 2.500 kr.".
- Reference case, 600 guests, 2 nights, 3 per 100: standard first year 13,029.12 kr. (the 42-day share of 2,695.68 already exceeds the 2,500 floor); launch partner 16,416.80 kr. (3,500 + 1,656 × 7.80).

### Later the same evening: launch partner back on the public site, one per city

Jesper, 5 December 16:15: keep the launch partner on the website. Flashbox picks one launch partner in each city (the first club it partners with there). The homepage now shows the normal deal (20 %, 40 % the first six weeks, minimum DKK 2,500) and the launch partner deal (25 %, 40 %, minimum DKK 3,500) side by side under "Én lanceringspartner i hver by", and supersedes the "standard terms only" line above for the homepage and `/beregner/`. The calculator has an "Aftale" select (default normal; `?aftale=partner` links to the launch partner). The meeting decks are unchanged. A list of cities with a launch partner waits until the first one has signed.

Jesper, 5 December 16:23: launch partner gets 50 % the first six weeks (double of 25 %), then 25 %; guarantee 3,500. Normal deal unchanged: 40 % / 20 % / 2,500.

## Copy pass and video as the first visual, 6 December 2026

- The box image (a visualisation that cut off the top of the box) is gone. The 24-second video now sits in the hero, with the print-with-logo frame as poster and "Se den i brug · 24 sek." under it. Hero buttons: "Kontakt os" and "Se aftalen".
- The guest steps are their own short section ("Det gæsterne oplever"), three in a row.
- Plain-language pass: "Uden for klubben / Inde i klubben" instead of "Udefra / Indefra"; "skaber liv, hvor den står" instead of "i roligere hjørner"; "ordner alt det tekniske og står for al support" instead of "tager al support" (Jesper: the word support must stay); "finder det bedste sted til boksen" instead of "hvor boksen gør mest"; "Skal vi kigge forbi?" as the contact heading; the six-week review is decided together, as in the register.

### 6 December 2026: one headline, and the six-week rate shown as a sequence

- Headline is now "Reklame, der betaler jer." (Rule of One, Salgsbogen s. 17: one idea that is easy to understand, believable and interesting; the three pillars and the promoter analogy all prove it). The previous headline carried two ideas and described the mechanism (logo goes home) rather than the outcome.
- Each deal card shows the rate as a sequence, "De første seks uger 40 %" then "Derefter 20 %" (launch partner 50 % then 25 %, "i stedet for 40 % og 20 %"), so nobody reads the six-week rate as an extra on top.

### 6 December 2026: the deal as one thread (test, startbonus, review, normal share)

Jesper: keep the six-week boost for everyone (the point is an easier yes, not the money), but it must not be confusing. "Aftalen" now tells one sequence: (1) the first six weeks we test the spot, and because the club lends the space it gets a startbonus (double share and a guarantee); (2) then we review the numbers together, judged on how many used the box and what the normal share gives (Salgsbogen s. 31: agree beforehand what decides whether the trial was worth continuing); (3) if it stays, the club gets its normal share. The cards label the two rates "Startbonus · uge 1–6" and "Derefter · fra uge 7". Numbers unchanged.

### 6 December 2026: simpler page in Club Machine's order

Approved by Jesper 6 Dec ("ja ændre det"; "husk vacation, ikke features") after Jesper's feedback and a read of club-machine.com and fotonbox.es. Hero "I betaler intet. I bliver betalt." with the outcome first (a memory with the club's logo, a share of every purchase, we look after the box) and three facts (0 kr., 0,83 m² and a stikkontakt, no staff work; Jesper: the exact area, not "under 1 m²"); main CTA "Se, hvad I kan tjene" to /beregner/, contact by SMS with a prefilled text. The guest-steps section and the placement section are gone (video caption and FAQ cover them); "Aftalen" is one small table (normal and launch partner: weeks 1–6, after, guarantee) plus two lines. FAQ follows Club Machine's questions; summaries no longer use flex, hover colour only on hover devices, open question turns orange. The calculator asks for a tailored estimate by SMS with the entered numbers. Logo larger.

### 6 December 2026: headline says what it is; "I betaler intet. I bliver betalt." is the third benefit

Jesper: the line was meant as the title replacing "Ekstra indtjening", not as the page headline. H1 is now "En fotoboks, der tjener penge til jeres klub."; the third pillar and both decks use "I betaler intet. I bliver betalt.". Lead says guests buy (so "hvert køb" makes sense). Guarantee column reads "Garanti i alt, uge 1–6"; a calculator link sits under the table. FAQ: "Hvad hvis gæsterne ikke bruger den?" and "Hvordan ved I, at det virker?" (back). Contact and calculator ask for a personal estimate ("personligt bud"), also in the prefilled SMS.

### 6 December 2026: benefits as outcomes, not features

Jesper: "jeres logo på hvert billede" is a feature. The first pillar is now "Tiltrækker folk" (same title as slide 3 and the script), with free advertising as its proof: "Den trækker folk hen, hvor den står, og skaber liv. Printene er gratis reklame: jeres logo på køleskabe og i stories." The hero lead names the three outcomes: "Gæsterne køber et minde fra aftenen, og I får en andel af hvert køb. Den trækker folk til, og vi passer den." No claim of more guests at the door (no data yet). The script's slide 3 line waits (Jesper: "vent med script").

### 6 December 2026: the deal in three parts, the guarantee on its own

Jesper's phone: the guarantee column was cut off on mobile and drowned between percentages; "0,83 m² og en stikkontakt" as a hero chip looked random. "Aftalen" now opens with three parts (Det skal vi bruge fra jer · Det står vi for · Det får I); the space part says where it fits best (many people between the wardrobe and the bar) and that we come by, or the club sends a photo. The rate table has two columns (uge 1–6 startbonus, fra uge 7); the guarantee is its own box ("Mindst 2.500 kr." in total for the six weeks; launch partner 3.500 kr.). Hero chips: 0 kr., no staff work, guarantee for six weeks. FAQ adds "Hvad er garantien?" with the amounts. Contact and calculator invite a photo of the spot. Kicker "Klubbens fotoboks" with lines (Jesper's suggestion, Club Machine's device).

### 6 December 2026: "who it is for" and "how it gets set up" (Club Machine's order)

Jesper asked for Club Machine's "for whom" and "process" sections. After the hero: "Til klubber med fyldte aftener" with our three ingredients from the script (groups who party and dance, a culture of photos with friends, at least 500 guests on a typical night); the FAQ "Passer Flashbox til vores klub?" is gone. Before the FAQ: "Sådan kommer boksen op hos jer" in four steps (I skriver til os · Vi finder pladsen, visit or photo · Design med jeres logo, approved first · Vi sætter den op, payment and print tested). No lead time stated (none decided). "Det skal vi bruge fra jer" is shorter, since the process now carries the visit/photo.
Same day: "klarer sig bedst" instead of "gør det bedst"; "Man tager billeder med vennerne" removed from the fit list (Jesper: it is the culture in the country, not a club criterion).
Same day, evening: Aftalen lead "Boksen er vores ansvar." (Jesper), instead of "Boksen er vores."
Same evening: FAQ space answer no longer repeats "passer bedst … garderoben og baren" (already in "Til klubber med fyldte aftener").
Same evening: calculator shows purchases per night ("Svarer til 11 til 20 køb på en aften" at 500 guests, 2 nights); prints are called fotostrips on the calculator, both decks and the payment FAQ (Jesper; matches the club app).
Same evening: the guarantee is named "Indtjeningsgaranti" (Jesper) on the homepage (chip, deal box, FAQ), in the calculator terms text and on slide 5 of both decks. The UI test now strips any calculator.js version query.
Same evening: calculator links say "Se, hvad I kan tjene med jeres tal →" (Jesper), matching the hero button.

### 6 December 2026, late: sleeker meeting decks

Both decks (/praesentation/pt-k7q3/ and /praesentation/std-r8n2/) now use the site's own fonts (Montserrat, Inter; Google Fonts dropped) and colours, a fixed brand bar (FLASHBOX, plus "× Pigen & Trompeten" on that deck), kickers with a line, white sentence-case headings, and orange only for key numbers. Slide 1 "Designet til Pigen & Trompeten"; slide 3 numbered benefits with the rates large; slide 4 "Hvad kan I tjene?"; slide 5 the guarantee in one line; slide 6 two checks. Same six slides in the same order, so the script still fits. Jesper approved ("Yy").
Same night: deck fixes after Jesper tested on his Android phone. Slides scroll when content is taller than the screen and are centred with margin:auto, so nothing runs under the brand bar or the buttons; the bar and the button row sit on a fade. Kicker lines on both sides. Phones (≤640px): smaller type, no prints photo on slide 3, calculator inputs side by side without quick picks, numbers that fit. Checked at iPad 1180×820, 1024×768, 820×1180, 768×1024, iPhone 390×664 and Android 360×690: no text under the bar or the buttons, no sideways overflow.
Same night: deck slide 4 fine print shortened to "Estimat ekskl. moms · 3 køb pr. 100 gæster · inkl. indtjeningsgaranti" (Jesper: cleaner); the full assumptions stay on /beregner/.
Same morning (7 Dec): Pigen & Trompeten deck slide 6 says "Skal vi se pladsen?" and "Vi har et sted i tankerne" (the script goes to a known spot); the standard deck keeps the walk-round.
Same morning: the deck video works like the one on the homepage (Jesper): tap play, the button disappears at once and the native controls take over (pause, scrub back); the custom restart button and tap-to-pause are gone. Leaving the slide still pauses it.

### 8 December 2026: an ordinary year is the big number

Jesper: the meeting compares our estimate with the German figures (ordinary years), and the six-week review is judged on the normal share, so the headline should not include the startbonus. `/beregner/` and both decks now show "Til klubben om året" (an ordinary year after the first six weeks, volume tier included) with its monthly average; the first year with startbonus and guarantee is a small line underneath ("Første år ca. … kr. med startbonus"; on `/beregner/` the secondary box). The deck fine print drops "inkl. indtjeningsgaranti". Model and terms unchanged. The script says the yearly figure and points to the small line.

### 9 December 2026: Pigen & Trompeten deck starts with the video

Jesper: the composited picture of the box inside Pigen & Trompeten (`klub.jpg`) looked AI-made and showed the box in a different spot than the one we propose, which could raise the space question before the corner. Slide 1 with that picture is removed; the video (its poster shows the box with the club's logo, labelled "Visualisering") is now slide 1, and the deck has five slides. The script says the logo line over the poster before pressing play. The standard deck is unchanged.

### 9 December 2026: shorter Pigen & Trompeten video (14 s)

Jesper: keep the original video and only fix the small things. `praesentation/pt-k7q3/video.mp4` is the same footage, cut from 23 to about 14 seconds: the walk-in clip is out (the screen logo showed through the guest, and its left edge was crooked), the countdown before each photo is out (each photo stays as long as before), and the hand taking the prints from the slot is out. The card shot is rebuilt from Jesper's raw phone clip `VID_20261117_105625` (1080×1920, 30 fps): the old video had slowed it to about a third with blended and repeated frames, enlarged it and re-saved it several times, which caused the flicker. Now it plays at its own speed and frame rate (1.5 s), framed slightly wider than before (enlarged 1.4× instead of 1.65×, so it is sharper), with the same darkening and caption. Sound: the song is Locked Groove (Suno, the one without "1") laid in one piece, placed so the drop lands on the first flash (128 BPM: two beats match the 0.93 s between photos), with the payment beep and the shutter clicks on top; loudness about −16 LUFS, true peak −1.5 dB. In the intro the Nayax terminal is tilted to the same angle as the screen above it, following the camera move; nothing else in the intro changed. New poster from the first frame. The standard deck and the homepage video are unchanged.

### 9 December 2026: same 14-second cut for the standard video and the homepage; sharper strips

Jesper: use the upscaled strips picture if it is better (it is: about 4× the resolution, faces unchanged) and give every video the same fixes. The standard deck's `praesentation/std-r8n2/video.mp4` and the homepage `assets/media/flashbox.mp4` (720p) now follow the Pigen & Trompeten cut frame for frame: no walk-in, no countdown, no hand taking the prints, the card shot from the raw clip, the tilted Nayax terminal, Locked Groove as the sound; 14 seconds. The homepage caption says "Se den i brug · 14 sek." The closing strips shot in both videos is the still strips picture from the standard video (same slow zoom and fade, now made from the upscaled picture, so it is sharper and no longer jitters by half a pixel). The Pigen & Trompeten video uses it too, with the club's logo, instead of the hand-held strips. `prints.png` in both decks is the upscaled picture at twice the old size (1436×2172, same layout and shadow); the Pigen & Trompeten version has the club's logo. New posters: the standard deck's first frame (tilted terminal) and the homepage's strips frame from the new picture. The Pigen & Trompeten poster is unchanged.

### 11 December 2026: shorter benefits, a calculator you can scan

Jesper: too much text under the three benefits; the calculator was confusing, hard to scan and gave away the startbonus. Each benefit is now one line (titles unchanged). `/beregner/` is one card: two inputs (gæster pr. aften, aftener om ugen), one big rounded yearly range (nearest 100 kr.), the month under it (nearest 10 kr.), and two small stats (køb på en aften, fotostrips med logo om året), then one line of fine print and the SMS box. Gone from the public page: the "Første år med startbonus" box, "Sådan regner vi" with the six-week breakdown and guarantee mechanics, the print-recipient field and the Spanish cases. `?aftale=partner` still shows the deal choice, the first year with startbonus and the full terms text (meeting use). Model and terms unchanged; the decks are unchanged.

### 25 December 2026: Pigen & Trompeten video shows the start screen (17.9 s)

Jesper: hide the metal plate behind the FLASHBOX sign and show the new start screen briefly. `praesentation/pt-k7q3/video.mp4` keeps the same footage and sound, but the plate is gone, the screen shows the booth's start screen (club logo, "To fotostrimler", 39 kr. and the arrow), and a new 1.9-second camera move goes from that screen to the card reader, which sits directly under the arrow. The poster is the first frame of the new film. The reprint offer is left out on purpose.
Same evening: the film and poster show the start screen as it now runs on the booth ("To fotostrimler", "39 kr.", "Betal nedenfor" and the arrow; the card icon is gone).
Same evening: Locked Groove (file from Jesper) now plays without a cut; it starts 1.9 seconds earlier in the song, so the beat, the payment beep and the camera clicks land as before.
Same evening: the plate is also gone from the standard deck's film and poster (Jesper). Sound, length and screen are unchanged.
