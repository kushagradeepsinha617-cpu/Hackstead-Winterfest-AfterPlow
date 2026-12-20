# AfterPlow

**The road is clear. Is the route?**

[Launch the simulator](https://kushagradeepsinha617-cpu.github.io/Hackstead-Winterfest-AfterPlow/) · [Under 3 min for judges (2:52)](https://kushagradeepsinha617-cpu.github.io/Hackstead-Winterfest-AfterPlow/AfterPlow-Judges-Under-3-Min.mp4) · [Full demo (3:55)](https://kushagradeepsinha617-cpu.github.io/Hackstead-Winterfest-AfterPlow/AfterPlow.mp4) · [Read the project story](./DEVPOST.md)

AfterPlow is a winter response simulator for Hackstead Winterfest. Compare two clearing schedules in the same fictional neighborhood and see when Maya can reach a warming center after a plow buries a freshly cleared curb ramp.

[![Same storm at 08:15. The road has opened, East Ramp is blocked and the revised plan keeps West Stop connected.](./public/gallery/01-plow-pass.jpg)](https://kushagradeepsinha617-cpu.github.io/Hackstead-Winterfest-AfterPlow/)

## Try it

1. The comparison opens at **08:12**. Press Play and watch the truck at 08:15. The road opens as Maya’s route closes in schedule A.
2. Choose **Follow Maya** to trace her step-free path and compare the times it first opens, closes and stays open.
3. Choose **Edit schedule** to test other assignments in B. Try leaving the 08:15 slot idle, then use **Suggest schedule** to see and apply the best order.
4. Change where the plow leaves snow. A second storm can change which ramp to clear first. Reset restores East Ramp as the landing zone and rewinds to 08:00.

Use the arrow keys on the time slider for one-minute steps. Home and End jump to the start and finish. The maps have text alternatives, and the tracer respects reduced-motion settings.

## What the default scenario shows

| Measure | A · Original | B · Suggested |
|---|---:|---:|
| Disconnected journey-minutes | 55 | 35 |
| Repeat clearing jobs | 1 | 0 |
| Maya’s first opening | 08:10 | 08:25 |
| Maya’s lasting access | 08:35 | 08:25 |
| Routes open at 08:40 | 2/2 | 2/2 |

Northfield is fictional. One crew takes ten minutes per job. A plow passes at 08:15. Snow placement, crew times and the two journeys are explicit assumptions. The metric sums the minutes that each modeled origin lacks a step-free path to the warming center. It does not estimate exposure, ridership or health risk.

## Implementation

The [event engine](./src/simulation.ts) updates a pedestrian graph at every clearing completion and plow pass. One traversal from the warming center identifies which origins are connected. A shared playback clock reads the resulting history for both maps, including after a backward scrub.

Each of three non-overlapping crew slots can clear East, clear West or stay idle. The planner evaluates all 27 assignments. It minimizes total disconnected journey-minutes, breaking ties by repeat clearings, time to full restoration and total assignments. React and TypeScript drive the controls, and the neighborhood is drawn with the Canvas API.

## Run and verify

With Node.js 22.14 or newer, run `npm ci`, then `npm run dev`. Run `npm test` for the simulation and `npm run build` for type checking and the production bundle. For browser tests, run `npx playwright install chromium` and `npx playwright test`.

The simulation tests independently reconstruct all 27 schedules in each of four snow placements. They check both routes at 41 points from 08:00 through 08:40, including the exact plow and job completion times. They also check all four scoring criteria and count tied winners.

[GitHub Actions](https://github.com/kushagradeepsinha617-cpu/Hackstead-Winterfest-AfterPlow/actions) checks the production build, tests layouts from 320 to 1440 pixels, runs automated accessibility checks, deploys to GitHub Pages, and checks the live URL across Chromium, Firefox and WebKit. Each browser test run compares the served MP4 with the committed recording. Chrome also plays and seeks through the video.

## Credits

I selected the winter crossing scenario, Maya’s story and the comparison goals. OpenAI Codex generated the code, tests, workflows, documentation and demo capture scripts from that brief. The [walkthrough](./demo/script.json) uses Playwright to record the app, FFmpeg to encode the video and Kokoro to generate the English narration. Fonts are Inter and Space Grotesk via Fontsource. Icons are from Lucide.

Ithaca’s account of blocked curb cuts informed the project. [Ithaca Snow Angels](https://www.cityofithacany.gov/703/Ithaca-Snow-Angels)

## Hackstead materials

[Submission checklist and judging criteria](./SUBMISSION.md) · [Download the full submission kit](https://kushagradeepsinha617-cpu.github.io/Hackstead-Winterfest-AfterPlow/AfterPlow-submission.zip) · [English captions](./public/AfterPlow.vtt)

The kit contains both MP4s, their timed captions, project story, checklist, gallery cover and three screenshots. The [gallery script](./demo/gallery.mjs) captures images from the production build using Playwright.

## Reproducing the walkthrough

The [recording workflow](./.github/workflows/demo.yml) builds the app, renders the script with Kokoro, and captures timed Playwright interactions. It validates the MP4 and saves it as a GitHub Actions artifact. To replace the video after review, put the successful main-branch walkthrough run ID in [reviewed-run.txt](./demo/reviewed-run.txt). The save workflow verifies that run before committing its MP4 under `public/`. Run the Verify AfterPlow workflow to publish an updated video.
