# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
The Kollekt team (the software team behind DK Company's B2B ordering platform), playing together on a video call. One person hosts and shares their screen; everyone else answers on their own phone or laptop. The host is usually Markos, who also writes the quizzes.

## Product Purpose
A live multiple-choice quiz for team moments such as Friday Fun. Success is a game that starts in under a minute, never stalls, and ends with a moment people react to: the award ceremony.

## Positioning
A quiz show the team owns: its own name, its own look, quizzes written as plain JSON files and kept private, no player cap and no subscription.

## Operating Context
- The shared screen travels over a video-call screen share (Teams/Meet). Frame rate is low and compression is heavy: fine textures, grain and continuous full-screen motion arrive as mush; large flat shapes and short, discrete transitions arrive intact.
- Players look at the shared screen for the question and image, and at their own device only for the answer buttons and their own result.
- The host drives everything with Space from the same tab that is being shared.

## Capabilities and Constraints
- Static site on GitHub Pages, no build step, plain HTML/CSS/ES modules. Supabase Realtime broadcast carries messages; the host tab holds all game state.
- Flow: setup, lobby (code + QR), question intro, question, reveal, leaderboard, award ceremony, final standings.
- Phones never receive question text or images, and learn the right answer only at the reveal.
- Quizzes are `quiz.json` files (format 1), loaded from a local folder on the host screen. Multiple choice only for now, 2 to 6 choices.
- Themes: the host picks a theme on the setup screen for each game. Quiz files do not carry a theme.
- Shared screen is a fixed 1920x1080 stage scaled to fit.

## Brand Commitments
- Name: Kwizlekt, "The Kollekt quiz show".
- A Kwizlekt mascot is to be invented for the product; no existing Kollekt or DKC character exists.
- Kollekt's own identity (blue #2A46FF, Montserrat, a three-bar mark) is the product's origin. The user did not make it binding for the redesign.

## Evidence on Hand
- A working, deployed version: https://merkourio.github.io/kwizlekt/
- Demo quiz at `quizzes/demo/quiz.json`.
- No photography or illustration assets exist; everything visual is authored in code.

## Product Principles
1. The question is the star. Nothing on screen competes with reading it.
2. Built for a screen share: bold flat shapes, discrete motion, nothing that needs 60 fps to make sense.
3. Fun, not corporate. It should feel like a game show the team made for itself.
4. The host never has to think. One key advances; state survives a refresh.
5. A new quiz is a new file, never a code change.

## Accessibility & Inclusion
Answer choices are identified by letter and position as well as colour. Motion respects the reduced-motion setting.
