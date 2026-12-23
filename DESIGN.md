---
name: Hospitality
description: "A health policy, in triplicate: the insurer's words on white, and your own copy in plain language underneath."
colors:
  white-bond: "#fcfcff"
  pink-copy: "#ffbdd0"
  canary-copy: "#ffe76b"
  green-copy: "#b0ebc4"
  grey-board: "#c5c9d8"
  binding-tape: "#17196b"
  carbon-ink: "#14165c"
  carbon-press: "#1a1c78"
  press-text: "#ffffff"
  ballpoint: "#1c3dcd"
  stamp-green: "#07532c"
  stamp-amber: "#7a3c00"
  stamp-red: "#a60c26"
  highlighter: "#ffe45c"
  carbon-back: "#1b1f8e"
  carbon-sheen: "#5a6fe8"
  data-good: "#00846c"
  data-warn: "#bd8a12"
  data-bad: "#a8102a"
  white-bond-night: "#17182f"
  pink-copy-night: "#3d0f29"
  canary-copy-night: "#2f2704"
  green-copy-night: "#0a2d1d"
  grey-board-night: "#0e0f1c"
  binding-tape-night: "#0a0b2b"
typography:
  bill-head:
    fontFamily: "Anek Latin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "min(calc(100cqi / 6.62), 96px, 15.4svh)"
    fontWeight: 800
    lineHeight: 0.89
    letterSpacing: "-0.032em"
  headline:
    fontFamily: "Anek Latin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(38px, 5.4vw, 70px)"
    fontWeight: 760
    lineHeight: 0.96
    letterSpacing: "-0.022em"
  title:
    fontFamily: "Anek Latin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(31px, 3.5vw, 44px)"
    fontWeight: 760
    lineHeight: 1.02
    letterSpacing: "-0.022em"
  subtitle:
    fontFamily: "Anek Latin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 760
    lineHeight: 1.12
    letterSpacing: "-0.022em"
  lead:
    fontFamily: "Anek Latin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 440
    lineHeight: 1.5
  body:
    fontFamily: "Anek Latin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16.5px"
    fontWeight: 440
    lineHeight: 1.55
  small:
    fontFamily: "Anek Latin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 440
    lineHeight: 1.5
  label:
    fontFamily: "Anek Latin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 620
    lineHeight: 1.35
  print:
    fontFamily: "Times New Roman, Times, Liberation Serif, Noto Serif, serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0"
  stamp:
    fontFamily: "Anek Latin, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "0.055em"
    fontVariation: "'wdth' 86"
  pen:
    fontFamily: "Kalam, Segoe Print, Bradley Hand, cursive"
    fontSize: "21px"
    fontWeight: 400
    lineHeight: 1.15
rounded:
  field: "2px"
  stamp: "3px"
  button: "4px"
  tab: "5px"
spacing:
  gutter: "20px"
  gutter-wide: "32px"
  measure: "1320px"
components:
  button-press:
    backgroundColor: "{colors.carbon-press}"
    textColor: "{colors.press-text}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "48px"
  button-line:
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "48px"
  button-danger:
    backgroundColor: "{colors.stamp-red}"
    textColor: "{colors.white-bond}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "48px"
  clause-slip:
    backgroundColor: "{colors.white-bond}"
    textColor: "{colors.carbon-ink}"
    typography: "{typography.print}"
    padding: "1px 19px 0 9px"
    height: "32px"
  verdict-stamp:
    textColor: "{colors.stamp-red}"
    typography: "{typography.stamp}"
    rounded: "{rounded.stamp}"
    padding: "0.42em 0.62em 0.3em"
  tag:
    typography: "{typography.label}"
    padding: "0 6px"
    height: "24px"
  field:
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.field}"
    padding: "0.6rem 0.8rem"
    height: "48px"
---

# Design System: Hospitality

## Overview

**Creative North Star: "Your policy, in triplicate"**

The product is an Indian hospital bill book: coloured carbonless paper in sets, one ink, bound at the top with cloth tape. The insurer's fine print is the top sheet. Lift it and your own copy is underneath, in plain words, at the same place on the page. Everyone who has stood at a billing counter in India already knows how to read this object, so the look does a job: the colour of the paper tells you what kind of answer you are reading before you have read a word of it.

It refuses the health-insurance page of blue-green gradients, a smiling family and a row of feature cards. It equally refuses the opposite, the cream-and-serif calm of premium wellness. It is loud in colour and strict in layout, because the person using it is frightened, standing up and short of time.

Motion comes from paper too. A sheet peels where it is grabbed and follows the hand, a stamp lands, a ring is drawn round the option you pick, and finishing a screen tears it off its binding. Springs move anything a hand can hold. A press answers at once, a mark is drawn in about a third of a second, and a page turns in under half of one. With reduced motion the page never holds still for an effect, and every one of these becomes an instant change.

**Key Characteristics:**

- Four papers with four jobs, plus the cloth binding and the grey board.
- One carbon-blue ink per sheet, in three strengths.
- Rules, ruled boxes, dotted leaders and perforations do the work that cards do elsewhere.
- The insurer speaks in Times. The product speaks in Anek.
- Stamps for verdicts and deadlines, ballpoint for the reader's choices.
- No image files. The hero sheet, the stamps, the board's fibres and the share card are all drawn in code.

## Colors

Four papers bright enough to be told apart across a room, one ink dark enough to be read on all of them. `data-sheet` on any element sets the paper, the three inks, the ballpoint and the stamp pads for everything inside it, so a component never needs to know which page it is on. `app/globals.css` holds the full set for every sheet, day and night.

### Primary

- **White Bond** (`#fcfcff`): what is written down. The insurer's own words, what the insurer left unsaid, our own declaration and legal pages. Also charts, dialogs, toasts and other loose slips that belong to no sheet.
- **Pink Copy** (`#ffbdd0`): what those words mean. Coverage, the plain-language summary, the reading of a ranking, questions about the policy.
- **Canary Copy** (`#ffe76b`): what it costs. The room rate, the bill, hospitals.
- **Green Copy** (`#b0ebc4`): what to do, and by when. Deadlines and the hospital stay.

### Secondary

- **Carbon Press** (`#1a1c78`): solid buttons, the printed head of a leaf, the slider's grip.
- **Ballpoint** (`#1c3dcd`): rings, ticks, focus outlines and margin notes. The reader's hand.
- **Stamp Green, Amber and Red** (`#07532c`, `#7a3c00`, `#a60c26`): works for you, watch this, hard limit. Re-inked for each paper.
- **Highlighter** (`#ffe45c`): the exact words behind an answer, on white only.
- **Carbon Back and Sheen** (`#1b1f8e`, `#5a6fe8`): the underside of the original. Seen on the hero sheet and on the turned corner of every clause slip.

### Tertiary

- **Data Good, Warn and Bad** (`#00846c`, `#bd8a12`, `#a8102a`): fills that encode a value, and nothing else. Validated against white bond for colour-blind and normal vision; the commands are in `app/globals.css`.

### Neutral

- **Carbon Ink** (`#14165c`): all text. Two thinner strengths (`--ink-2`, `--ink-3`) are mixed for each paper. Rules are the same ink at 30% and 66%.
- **Binding Tape** (`#17196b`): the header on every screen.
- **Grey Board** (`#c5c9d8`): the footer, and the start panel at the back of the landing page.

At night each paper goes dark in its own hue (`#17182f`, `#3d0f29`, `#2f2704`, `#0a2d1d`) and its ink lights up. Pink is still pink at 3am.

### Named Rules

**The Four Papers Rule.** Paper colour answers "what kind of answer is this?" Never choose a sheet for variety, and never put a cost on green or a deadline on yellow.

**The One Ink Rule.** Text is carbon ink in one of three strengths. The first two clear 7:1 on their paper and on its fold, and the third clears 4.5:1. A colour in the text is a stamp or a pen, and it always comes with words.

**The Hatched Share Rule.** Money the reader has to find is red and hatched, on every bar and meter. Colour alone never says who pays.

## Typography

**Display and Body Font:** Anek Latin (with ui-sans-serif, system-ui), variable in weight and width
**The Insurer's Font:** Times New Roman (with Times, Liberation Serif, Noto Serif)
**The Pen:** Kalam (with Segoe Print, Bradley Hand)

Anek is one design drawn across ten Indian scripts by Ek Type in Mumbai. Its width axis is the reason it is here: a headline fills a printed measure exactly, and a figure grows heavier and wider as the amount grows. It has tabular figures and its own rupee sign. Anek Kannada and Anek Devanagari set the stage names the way Karnataka hospital signs do.

### Hierarchy

- **Bill head** (800, `min(100cqi / 6.62, 96px, 15.4svh)`, 0.89, −0.032em): the landing headline only. Three lines, one measure, each line fitted by the width of its letters.
- **Headline** (760, `clamp(38px, 5.4vw, 70px)`, 0.96, −0.022em): the name of a section.
- **Title** (760, `clamp(31px, 3.5vw, 44px)`, 1.02, −0.022em): the name of a part of it.
- **Subtitle** (760, 28px, 1.12): slips and dialogs. A hospital's name runs from 23 to 33px at the same weight.
- **Lead** (440, 19px, 1.5): the sentence under a headline, about 48 to 56 characters wide.
- **Body** (440, 16.5px, 1.55): held to between 44 and 70 characters. A 15px step carries the detail under it.
- **Label** (620, 13px, 1.35): what a printed form calls each box. Sentence case, inside the box it names.
- **Figure** (700 and up, tabular, −0.015em): every number. `weigh()` in `components/ui/primitives.tsx` sets the weight and width of an amount the reader has to pay. A rank is the one narrow figure (width 78 to 80%), from 34px in the list to 84px on the top match.
- **Print** (Times 400, 16px and up): quotations and clause numbers. The policy viewer's title is 34px, and its line numbers, at 12px, are the smallest text in the product.
- **Stamp** (800, width 86%, capitals, 0.055em): verdicts and deadlines only.

### Named Rules

**The Insurer's Voice Rule.** Times is reserved for the insurer's words and clause numbers. If we wrote it, it is in Anek. A reader can tell who is speaking without reading a label.

**The Sentence Case Rule.** Everything is sentence case except the words inside a rubber stamp. Nothing sits above a heading to announce it.

## Layout

One centred measure of 1320px with 20px gutters, 32px from 640px up. Sections are full-width sheets, one after another, each a different paper, meeting along a torn edge. Inside a sheet the usual split is five parts heading to seven parts content, side by side from 1024px and stacked below it.

Vertical rhythm is 80px above and below a section on a phone and 112px on a desk. Rows inside a section are separated by a rule, not by a box. Breakpoints are 640, 768 and 1024px. Two long rows stay stacked until they fit: the hospital filters to 1152px and the admission form to 1280px. On a touch screen every control has at least 44px of reach, even where it is drawn smaller.

A form is a ruled grid: the gap between cells is the printed line, so any number of columns stays ruled. A list of facts is key, dotted leader, value. Four deadlines are one strip of coupons that come apart along their holes, across the page on a desk and down it on a phone.

The index tabs live in the header on a desk and at the bottom edge on a phone, where a thumb reaches. The next step follows the reader in a slim bar, and leaves the moment the real button is in view.

## Elevation & Depth

Paper lies flat. Depth means one thing: this is a separate piece of paper lying on that one. There is no glass and no blur, and shadows are ink-tinted rather than grey.

### Shadow Vocabulary

- **Lift** (`0 1px 1px rgb(15 17 70 / 0.12), 0 10px 22px -12px rgb(15 17 70 / 0.45)`): a slip resting on a sheet.
- **Drop** (`0 2px 3px rgb(15 17 70 / 0.14), 0 26px 50px -20px rgb(15 17 70 / 0.5)`): a pad, a dialog, a toast, the top match.
- **Torn edge** (`0 -10px 26px -14px rgb(15 17 70 / 0.5)`): a sheet lying over the one above it.

### Named Rules

**The Raised Is Lighter Rule.** A loose leaf is always the paler of a sheet's two shades. By day that is the cleaner stock, and at night it is the lifted one. Nothing raised is ever darker than what it lies on.

## Shapes

Print is square. Sheets, slips, boxes and dialogs have no radius at all. Only what a finger presses is eased: fields 2px, stamps 3px, buttons 4px, index tabs 5px along the top.

Borders are printed rules, 1.5px in thinned ink. The recurring forms are all paper: a perforation (1.6px holes, 10px apart), a torn edge of small tabs, a turned corner that shows the carbon back, a dotted leader. Rotation belongs to things done by hand. A stamp sits 4 or 5 degrees off square and a leaf waiting in the pad a fifth of a degree, and nothing printed is ever crooked.

## Components

### Buttons

Solid blocks of carbon blue, pressed like a key.

- **Shape:** 4px corners. 40, 48 or 56px tall with 16, 20 or 24px at the sides. The smallest grows to 44px on touch.
- **Press:** carbon blue with white text. The thing to do here.
- **Line:** a 1.5px ink outline on the bare sheet, filling with the paper's fold on hover. The alternative.
- **Text:** underlined. The minor action.
- **Danger:** the red stamp pad, only for what cannot be taken back.
- **Tear-off:** for moving to the next screen, and only for that. The arrow is a counterfoil behind a perforation. It starts to come away on hover and pulls further on press.
- **States:** scales to 0.975 the moment it is pressed. Focus is a 2.5px ballpoint outline 3px clear. Disabled drops to 45%. Loading puts a spinner in the counterfoil, or before the label.

### Clause slip

The signature. Every citation is a corner of the insurer's own white sheet, set in Times, dog-eared so its carbon back shows. The corner turns further on hover and press, and pressing it opens the policy at that line with the words highlighted. A quote that could not be found in the document says so on the slip itself.

### Stamps and tags

- **Stamp:** a verdict, a checked fact or a deadline. Red, amber or green ink, slightly crooked, unevenly inked. Deadlines and headline verdicts have a double border. It lands in 300ms, held at its right edge so that it never pushes the page sideways.
- **Tag:** an ordinary fact in a small printed box, 24px tall with a 1.5px border. Never crooked.

A page has one headline stamp. When the policy has run out it says Expired, and how sure the reading is becomes a tag.

### Choices

Picking one of a few options draws a ballpoint ring round it, in 340ms. Letting go is instant, so only the new choice is ever being drawn. Turning a filter on ticks a printed box.

### Inputs

- **Field:** a paler box on the same stock, 48px tall, 1.5px border, 2px corners. Hover darkens the border to full ink; focus turns it ballpoint blue and doubles it. An error turns it stamp red and says what to do about it.
- **Range:** a ruler with the policy's limit printed on it, and a 30 by 38px grip.

### Navigation

Index tabs cut from the paper they open. The current tab is longer and runs into its page. A finished step carries a pen tick. On a phone the same three tabs stand up from the bottom edge.

### The original

The hero. A real sheet of the policy, rendered in WebGL, curls off the pink copy. It can be grabbed anywhere and thrown. It follows scrolling, the button and the hand, whichever came last. Without WebGL, or with reduced motion, it is a flat folded sheet and the same button lifts it.

### The pad

The hospital stay is a pad of four leaves. Moving on tears off the top one, and the leaves still to come show underneath, one fewer each time.

### A policy that has run out

A slip of the sheet's own stock with a 3px stamp-red border, under the title of every screen that relies on the policy. It gives the day the cover ended and what to do about it, with a stamp up to 68px and the clause slip that proves the date. If the document doesn't bear the date out, border and stamp turn amber, the stamp says Check the date, and the heading says "may have ended". It can't be closed.

### Waiting and failing

A form with blank dotted lines where the words will go, and a line saying what is being worked out. If an answer is cut off, the part that arrived stays on the page, with what is missing and a way to try again.

### High contrast

When the reader's system supplies its own colours, the sheets give up theirs. Every button, tab, slip and ruled cell gets a drawn border instead of a filled one, and the current tab's is thicker. Bars keep their colour and hatching, the highlighter becomes the system's own mark colour, rings and ticks take the colour of the words beside them, and the curling sheet is not started.

### On real paper

A page prints as a plain form: one ink on white, whichever theme is on screen. Controls, navigation and unpicked rings are left out, bars stay filled, and the full caveat is printed open at the top. A notice that the policy has run out prints too.

## Do's and Don'ts

### Do:

- **Do** choose the sheet by the kind of answer: white quotes, pink explains, yellow costs, green instructs.
- **Do** give every statement about cover its clause slip, next to the statement.
- **Do** use rules, ruled boxes and dotted leaders to group things on the same sheet.
- **Do** say a status in words every time it is shown in colour.
- **Do** keep figures tabular, and let the amount the reader pays be the heaviest thing near it.
- **Do** keep the disclosure on every screen, and the caveat under every generated answer.
- **Do** start entry animations with `backwards`, so nothing is left with a transform on it.

### Don't:

- **Don't** set anything we wrote in Times, or anything the insurer wrote in Anek.
- **Don't** put a small label above a heading.
- **Don't** make a grid of cards with an icon, a heading and a sentence each.
- **Don't** use a stamp for decoration, or for a fact nobody checked.
- **Don't** write a figure in the pen face.
- **Don't** go below 12px. Sentences are 15px and up; 13px is for labels and the disclosure strip.
- **Don't** use gradients, glass or blur on a surface. Paper has none.
- **Don't** hold the page still for an effect when the reader has asked for less motion.
