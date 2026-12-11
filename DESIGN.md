---
name: Kwizlekt
description: The Kollekt quiz show, set as a boxing fight poster that survives a video-call screen share.
colors:
  kollekt-blue: "#2A46FF"
  ring-white: "#FFFFFF"
  live-mint: "#42E794"
  corner-navy: "#0C0936"
  glove-red: "#FF4F4F"
  bantam-yellow: "#FFC933"
  lilac: "#C3B2FF"
  ringside-pink: "#FF9EC4"
  soft-ink: "color-mix(in srgb, #FFFFFF 84%, #2A46FF)"
  ghost-ink: "color-mix(in srgb, #FFFFFF 16%, #2A46FF)"
  plate-white: "#FFFFFF"
  daylight-paper: "#F3F4FF"
  deep-violet: "#3D1CBD"
  periwinkle: "#6C7CFF"
  newsprint-cream: "#EFE6D2"
  newsprint-black: "#15120E"
  belt-gold: "#E0A51A"
  newsprint-red: "#C8202B"
  newsprint-blue: "#2447C9"
  newsprint-green: "#1F8A4C"
  newsprint-purple: "#7A3DB8"
  newsprint-orange: "#E0641A"
typography:
  display:
    fontFamily: "'Alfa Slab One', 'Rockwell', serif"
    fontSize: "190px"
    fontWeight: 400
    lineHeight: 0.92
    letterSpacing: "0em"
  headline:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: "136px"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "0.01em"
  title:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: "68px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.01em"
  body:
    fontFamily: "'Big Shoulders Text', 'Arial Narrow', sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.25
    fontFeature: "tnum"
  label:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.16em"
  button:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: "28px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.08em"
rounded:
  none: "0"
  disc: "50%"
spacing:
  rule: "5px"
  stage-margin: "64px"
  stage-pad: "28px"
  stage-gutter: "48px"
  stage-gap: "22px"
  phone-margin: "16px"
  phone-gap: "6px"
components:
  button:
    backgroundColor: "transparent"
    textColor: "{colors.ring-white}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 26px"
    height: "70px"
  button-hover:
    backgroundColor: "{colors.ring-white}"
    textColor: "{colors.kollekt-blue}"
  button-primary:
    backgroundColor: "{colors.live-mint}"
    textColor: "{colors.corner-navy}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 28px"
    height: "60px"
  button-primary-hover:
    backgroundColor: "{colors.ring-white}"
    textColor: "{colors.kollekt-blue}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ring-white}"
    typography: "{typography.button}"
    rounded: "{rounded.none}"
    padding: "0 28px"
    height: "60px"
  answer-corner:
    backgroundColor: "{colors.glove-red}"
    textColor: "{colors.corner-navy}"
    typography: "{typography.display}"
    rounded: "{rounded.none}"
    width: "104px"
    height: "88px"
  answer-corner-right:
    backgroundColor: "{colors.live-mint}"
    textColor: "{colors.corner-navy}"
  clock:
    backgroundColor: "{colors.live-mint}"
    textColor: "{colors.corner-navy}"
    typography: "{typography.display}"
    rounded: "{rounded.disc}"
    size: "190px"
  clock-low:
    backgroundColor: "{colors.glove-red}"
    textColor: "{colors.corner-navy}"
  code-tile:
    backgroundColor: "{colors.live-mint}"
    textColor: "{colors.corner-navy}"
    typography: "{typography.display}"
    rounded: "{rounded.none}"
    height: "190px"
  gain-chip:
    backgroundColor: "{colors.live-mint}"
    textColor: "{colors.corner-navy}"
    typography: "{typography.title}"
    rounded: "{rounded.none}"
    padding: "2px 14px"
  footer-band:
    backgroundColor: "{colors.corner-navy}"
    textColor: "{colors.ring-white}"
    typography: "{typography.label}"
    height: "96px"
    padding: "0 64px"
  input-code:
    backgroundColor: "{colors.kollekt-blue}"
    textColor: "{colors.ring-white}"
    typography: "{typography.display}"
    rounded: "{rounded.none}"
    height: "92px"
  input-code-focus:
    backgroundColor: "{colors.ring-white}"
    textColor: "{colors.kollekt-blue}"
---

# Design System: Kwizlekt

## Overview

**Creative North Star: "The Fight Poster"**

Every screen is a printed boxing bill. A question is a round, the standings are a fight card with the top two names colliding at a VS mark, and the award ceremony is the decision. The world was chosen by the user from a bolder re-roll hand; at the user's request its colours stay close to Kollekt's own, so the default colourway is Kollekt blue paper with white ink, and the original cream, black and gold poster survives as the optional Newsprint colourway.

The system is built for one hostile medium: a video-call screen share with a low frame rate and heavy compression. That is why everything is flat (one paper colour, one ink, solid fills, heavy rules) and why motion on the shared screen is short or stepped. Density is low and scale is extreme: slab capitals run up to 310px on a 1080px-tall stage, and nothing on screen competes with reading the question.

Two characters live in the world. Bantam, a small yellow boxing chick, is the mascot and changes mood by swapping whole drawings (guard, think, cheer, ko, champ). Players wear wrestling masks, 16 of them, as avatars.

**Key Characteristics:**
- One flat paper colour and one ink per colourway; five colourways share one structure.
- One live colour, reserved for what is live or won, plus the star marks.
- Two type voices: collision-scale slab capitals and compressed gothic capitals.
- Heavy ink rules and star-flanked datelines divide the poster; there are no cards and no boxes with rounded corners.
- Answers are lettered corners (A to F) in flat corner colours, in the same order on the stage and on the phone.
- Flat throughout: no gradients, textures, glows, blur or drop shadows.
- Stage motion is short one-shots and stepped loops; it reads at any frame rate.

## Colors

A poster palette: one paper, one ink, one live colour, a second colour and a footer band per colourway, plus six corner colours for answers. The values in the frontmatter are the default Kollekt colourway followed by the colours that only appear in the other four.

### Primary
- **Kollekt Blue** (`kollekt-blue`): the paper. Floods the whole stage and the phone in the default colourway. It is also the live colour in Daylight and Mint, and the footer band in Midnight.
- **Live Mint** (`live-mint`): the live colour (`--accent`). The countdown disc, the winning answer row, the primary action, the game code tiles, score gains, the VS mark, revealed placings and the star marks. It is the paper in the Mint colourway.

### Secondary
- **Glove Red** (`glove-red`): the second colour (`--second`). Bantam's gloves and comb, the clock in its last five seconds, the focus ring, the text caret, error and toast fills, the armed "End game" confirmation, and corner A.

### Tertiary
- **Bantam Yellow** (`bantam-yellow`): Bantam's body in every colourway, and a corner colour.
- **Lilac** (`lilac`), **Ringside Pink** (`ringside-pink`), **Deep Violet** (`deep-violet`), **Periwinkle** (`periwinkle`): corner colours only, used for answers C to F depending on the colourway.

### Neutral
- **Ring White** (`ring-white`): the ink in Kollekt and Midnight. All type and every rule.
- **Corner Navy** (`corner-navy`): the footer band, the ink on mint, red, yellow and pastel fills, and the ink in Daylight and Mint. Also Bantam's eyes, the mask outlines and the QR modules in every colourway.
- **Soft Ink** (`soft-ink`): secondary ink, 84% ink mixed into the paper. Supporting sentences, the "of N" count, the runner-up's name on the card, struck-off answers.
- **Ghost Ink** (`ghost-ink`): 16% ink mixed into the paper. Unlit parts: the read-bar track, unselected colourway frames, placings not yet revealed, the outline of a struck-off corner block.
- **Plate White** (`plate-white`): the fixed white plate behind question images and the QR code, in every colourway.

### Colourways
Each is one `[data-theme]` block with the same thirteen roles (paper, ink, accent, accent ink, second, second ink, band, band ink, six corners with their inks). The host picks one per game on the setup screen and it applies to the stage and every phone.

| Colourway | Paper | Ink | Live | Second | Band |
|---|---|---|---|---|---|
| Kollekt (default) | Kollekt Blue | Ring White | Live Mint | Glove Red | Corner Navy |
| Daylight | Daylight Paper | Corner Navy | Kollekt Blue | Glove Red | Corner Navy |
| Midnight | Corner Navy | Ring White | Live Mint | Glove Red | Kollekt Blue |
| Mint | Live Mint | Corner Navy | Kollekt Blue | Glove Red | Corner Navy |
| Newsprint | Newsprint Cream | Newsprint Black | Belt Gold | Newsprint Red | Newsprint Black |

Newsprint carries its own corner set (Newsprint Red, Blue, Green, Purple, Orange and Black).

### Named Rules
**The Live Colour Rule.** The live colour marks what is live or won: the clock, the right answer, the primary action, the code, a gain, a revealed placing. Its only decorative use is the star marks. A panel, a heading or a divider never takes it.

**The One Paper Rule.** A screen is one paper and one ink. Quieter tones are the ink mixed into the paper (Soft Ink, Ghost Ink), never a separate grey. The only other surfaces are the footer band and solid floods of the live, second or corner colours.

**The Lettered Corner Rule.** An answer is never identified by colour alone. Every corner carries its slab letter and keeps the same position on the stage and on the phone. Several corner colours sit close to the paper in some colourways; the letter and the ink rule are what carry it.

## Typography

**Display Font:** Alfa Slab One (with Rockwell, serif)
**Headline and Label Font:** Big Shoulders Display (with Arial Narrow, sans-serif)
**Body Font:** Big Shoulders Text (with Arial Narrow, sans-serif)

All three are self-hosted as woff2 (latin and latin-ext) in `fonts/`. Big Shoulders is variable (100 to 900). Numerals are tabular everywhere.

**Character:** A fat slab that shouts names, numbers and titles, against a tall compressed gothic that reads the question and everything functional. The contrast is width, not weight: both are heavy, one is wide and one is narrow.

### Hierarchy
Sizes are stage pixels on the 1920x1080 stage. Phone equivalents are given where they differ.

- **Display** (Alfa Slab One 400, line-height 0.92, uppercase, no tracking): poster title up to 310px, round title card up to 330px, "ROUND N" 190px, champion name up to 250px, fight-card names up to 190px, VS 190px, code tiles 128px, clock 104px, corner letters 56px, ranks and tallies. Phone: `clamp(34px, 11.5vw, 52px)` titles, `clamp(84px, 30vw, 150px)` placings, `clamp(54px, 17vw, 84px)` corner letters.
- **Headline** (Big Shoulders Display 800, line-height 0.98, uppercase, 0.01em): the question, fitted from 136px (100px beside an image) down to 40px, balanced wrapping.
- **Title** (Big Shoulders Display 800, line-height 1, uppercase, 0.01em): section headings 68px, answer text up to 54px, player names 40 to 58px, scores 50 to 60px.
- **Body** (Big Shoulders Text 600, 28px stage / 24px phone, line-height 1.2 to 1.25, sentence case): explanatory lines and the reveal fact (34px). Usually in Soft Ink. Kept under about 30em.
- **Label** (Big Shoulders Display 700, 26 to 34px stage / 18px phone, uppercase, 0.14em to 0.22em tracking): datelines, the masthead line, the footer band info line. Form labels on the phone are the same voice at 17px, weight 800, 0.16em.
- **Button** (Big Shoulders Display 800, 26 to 32px, uppercase, 0.08em).

### Named Rules
**The Two Voices Rule.** Slab is for what the room shouts: titles, names, numbers, letters. Gothic capitals are for what the room reads: the question, answers, labels, buttons. Sentence case appears only in Big Shoulders Text for an explanatory line. Slab never sets a sentence.

**The Fit-The-Box Rule.** Display and headline text sits in a fixed-height box and is shrunk to fit it (`data-fit="max,min"`, one-line boxes fitted to width, wrapping boxes to height; a `data-fit-group` shares the smallest size, as the two names on the fight card do). Titles never wrap, nothing scrolls, and nothing overflows the stage.

## Layout

**The stage.** `host.html` is a fixed 1920x1080 frame scaled uniformly to fit the window, letterboxed on the band colour. Everything inside is in stage pixels; there are no breakpoints. Three fixed strata: a masthead 88px tall (14px ink rule on top, 5px beneath, wordmark left, tagline right), the screen area, and a 96px footer band holding the join address, the code, the fighter count and the host's controls. The side margin is 64px throughout and screen sections add 28px of padding top and bottom. The setup screen drops the masthead to its 14px top rule so the title can take its place.

**Composition.** Asymmetric and left-led. Columns are divided by 5px ink rules, never by gaps alone or boxes: setup is three columns (370px, fluid, 600px), the lobby is 620px plus fluid, a question with an image is fluid plus a 600px plate with a 48px gutter. Answers sit in a ruled block at the bottom: one column for up to four choices, two columns with a 48px gutter for five or six, or whenever the question carries an image. Lists (lobby roster, undercard, results, the setup steps) are rows closed by a 3px ink rule, and the undercard rows step down in size from 58px to 34px.

**The phone.** `index.html` is a single flex column, full height, safe-area padded. A 58px top bar (8px ink rule above, 4px below) holds the wordmark and the player's mask, name and score. Each state shows one thing: forms are a stack capped at 440px with 10px gaps and 16px side margins; waiting and result states are centred; the answer state gives the entire view to the corners, separated by 6px of paper. Type scales with `clamp()` on viewport width. The phone never shows the question.

**Rule weights.** 3px closes a list row, 5px (`--rule`) is the working rule for buttons, fields, column dividers and datelines, 6px rules the answer rows, 8px heads the podium and the phone bar, 14px heads the stage.

### Named Rules
**The Fixed Stage Rule.** The shared screen is designed once at 1920x1080 and scaled as a whole. It does not reflow, so what the host sees is what the call sees.

## Elevation & Depth

There is none. The system is flat by construction: no drop shadows, gradients, textures, glows, blur or translucent layers. Depth is conveyed by flooding (a row, a tile or the whole phone turns the live colour), by rule weight, and by scale. Emphasis and state are inversions: a hovered button and a focused field swap ink and paper.

The one `box-shadow` in the build is a 5px inset ring in Ghost Ink around a struck-off corner block. It is a rule drawn inside the box, not a shadow, and it is the only sanctioned use.

### Named Rules
**The Screen-Share Rule.** If it would arrive as mush through a compressed, low-frame-rate video call, it does not go on the stage. Large flat shapes and hard edges only.

## Shapes

Square and ruled. Every container, button, field, tile, chip and plate has square corners (radius 0). The circle is reserved for three things: the countdown disc, the live-colour dot in a colourway swatch, and the characters (Bantam and the masks are drawn from ellipses and rounded strokes, with a paper-coloured outline so they sit on any flood).

The five-point star is the only ornament. It flanks datelines and the wordmark, bullets the footer band and the reveal fact, stacks above and below VS, and is stamped at a slight tilt on the winning answer. Stars, Bantam and the masks are inline SVG in theme colours; there are no icon fonts and no raster art.

## Components

Blunt and printed: every control looks like it was set in the same forme as the headline.

### Buttons
- **Shape:** square, 5px ink border, uppercase gothic label (0.08em), no radius.
- **Default:** transparent with ink text and ink border. Heights are fixed per context: 60px in the footer band, 70 to 78px on the setup screen, 68px full-width on the phone.
- **Primary:** live-colour fill with its own ink. In the footer band the border takes the live colour too. May carry a small outlined key cap ("SPACE") after the label.
- **Hover / Focus / Active:** hover inverts to ink fill with paper text (0.12s); active presses to `scale(.97)`; focus-visible is a 4px second-colour outline offset 3px; disabled drops to 40% opacity.
- **Quiet (band only):** borderless at 70% opacity for the destructive "End game". The first press arms it (second-colour border and text, label asks for confirmation); it disarms after 3 seconds.
- **Plain:** no border, a 4px underline that turns the live colour on hover. Used once, for "Try the demo".

### Dateline
The poster's date-and-venue line: tracked gothic capitals (700, 0.16em) between two 5px ink rules, segments separated and flanked by live-colour stars, one line, never wrapping. It sits under a slab title or divides a screen (title from body, fight from undercard). Its copy is fight-night voice ("Tonight, live on a call near you", "The undercard").

### Answer corners
- **Stage:** ruled rows (6px ink rule above each, 6px closing the block), 88px tall (104px for two or three choices). A 104px corner block in the corner colour holds the slab letter; the answer follows in gothic capitals, fitted from 54px.
- **Reveal:** the right row floods with the live colour and gets a stamped star and its vote count; wrong rows drop to Soft Ink with a 5px strike-through and a ghost-ruled, unfilled corner block.
- **Phone:** the same corners become full-bleed buttons in the corner colour, letter in slab and answer in gothic, stacked in one column (two for five or six choices), pressing to `scale(.97)`. After a tap the phone shows the chosen letter as a 168px stamped tile.

### Clock
A 190px live-colour disc with slab numerals. In the last five seconds it turns the second colour and ticks (a stepped 7% pulse once a second). At the reveal the same disc reports the tally ("3 of 5 right").

### Footer band
The 96px band-colour strip at the bottom of every stage screen. Left: a star-separated info line (address, code in the live colour, fighter count). Right: the quiet destructive action and the one primary action, which Space triggers.

### Game code and QR
The four code characters are separate live-colour tiles (190px tall, 128px slab). The QR sits on a white plate with a 5px ink border, modules in Corner Navy in every colourway.

### Fight card
The top two players face each other across a live-colour slab VS flanked by stars: mask above, name in slab (both fitted to the same size, the challenger in Soft Ink), score with a gain chip below. A dateline separates the undercard, a ruled list that steps down in size. Gain chips are small live-colour rectangles.

### The decision
A title card ("The decision"), then placings revealed from third up: unrevealed ordinals wait in Ghost Ink and turn the live colour when shown. The champion's name punches in beside their mask and Bantam in his belt, over a full-width live-colour bar, with stepped confetti.

### Inputs (phone)
Square fields with a 5px ink border on paper. The code field is slab, centred, 0.22em tracked; the name field is gothic capitals. Focus inverts the field to ink fill with paper text. Errors are a second-colour block. The mask picker is a four-column grid; the chosen mask gets a 4px ink border and a live-colour fill.

### Colourway picker
Five miniature posters, each rendered in its own theme: slab VS, a live-colour dot, a band strip, the name beneath. The selected one has an ink frame and an inverted name; the rest are framed in Ghost Ink.

### Bantam and the masks
Bantam appears in five poses, each a separate drawing: guard (setup, waiting), think (question, locked in), cheer (most got it right, correct answer), ko (nobody got it right, wrong answer), champ (the champion, the closing line). His body is always Bantam Yellow; his outline follows the ink, his gloves the second colour. Masks are 16 combinations of 8 emblems and 8 colour pairs with a white keyline, fixed across colourways.

### Result floods (phone)
A correct answer floods the whole phone with the live colour; a wrong one floods it with the band colour. The player's result is a slab title, the gain in slab, and Bantam's reaction.

### Motion
- **Punch-in** (0.32s, `cubic-bezier(.16, 1, .3, 1)`): the signature move. Scales from 1.18 while unmasking from the top. Used for the poster title, each round's title card, the code, VS, the champion, and the phone's round and placing numbers. Roster names punch in at 0.28s.
- **Stamp** (0.22s): scales down from 1.6 onto an 8-degree tilt. The winning star and the phone's locked-in letter.
- **Stepped loops:** Bantam's bob (two frames a second), the low-clock tick, the read bar (14 steps), stage confetti (36 large flat slips redrawn about eight times a second, cut off cleanly). Phones, which are not screen-shared, use ordinary continuous confetti with a fade.
- Reduced motion collapses every animation and transition and skips confetti.

### Named Rules
**The Stepped Motion Rule.** On the stage, anything that loops or lasts longer than a third of a second advances in discrete steps. One-shot entrances are a third of a second or less. Nothing depends on 60 frames a second to make sense.

**The One Move Rule.** The punch-in is the authored entrance and it belongs to titles: rounds, the code, VS, the champion. Supporting content simply appears.

## Do's and Don'ts

### Do:
- **Do** build every screen from one paper, one ink, heavy rules and solid floods, reading all colour from the theme variables so all five colourways work.
- **Do** reserve the live colour for what is live or won, plus the star marks.
- **Do** give every answer its slab letter and keep A to F in the same order on the stage and the phone.
- **Do** set titles, names and numbers in Alfa Slab One capitals and everything read or pressed in Big Shoulders Display capitals; use sentence-case Big Shoulders Text only for explanatory lines.
- **Do** put display text in a fixed-height box with `data-fit` so it shrinks instead of wrapping or overflowing.
- **Do** divide space with ink rules (3, 5, 6, 8 or 14px) and star-flanked datelines.
- **Do** keep stage motion to one-shots of a third of a second or less and stepped loops, and honour reduced motion.
- **Do** change Bantam's mood by swapping the pose, and draw any new mark as flat inline SVG in theme colours.
- **Do** write in fight-night voice: rounds, fighters, the bell, the card, the decision.

### Don't:
- **Don't** use gradients, textures, grain, glows, blur, translucent layers or drop shadows anywhere; they do not survive the screen share.
- **Don't** round the corners of containers, buttons, fields or tiles. Circles belong to the clock, the swatch dot and the characters.
- **Don't** set answers as rounded colour tiles under a floating white card; answers are ruled rows with a lettered corner block.
- **Don't** introduce a grey. Quieter tones are the ink mixed into the paper.
- **Don't** run continuous or full-screen motion on the stage, or loop anything smoothly there.
- **Don't** let anything compete with the question: no second focal point on a question screen beyond the round title, the clock and Bantam.
- **Don't** hard-code a colour in a component. The fixed-colour exceptions are Bantam's yellow body and navy eyes, the masks, and the white plates behind images and the QR code.
- **Don't** make the stage responsive. It is one 1920x1080 composition, scaled.
