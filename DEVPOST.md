# AfterPlow

**The road is clear. Is the route?**

AfterPlow lets winter response teams compare snow-clearing schedules and see when a wheelchair user can reach a warming center.

[Try the simulator](https://kushagradeepsinha617-cpu.github.io/Hackstead-Winterfest-AfterPlow/) · [Watch the 3:55 demo](https://kushagradeepsinha617-cpu.github.io/Hackstead-Winterfest-AfterPlow/AfterPlow.mp4) · [View the code](https://github.com/kushagradeepsinha617-cpu/Hackstead-Winterfest-AfterPlow)

## Inspiration

I wanted to know how a road crew and a sidewalk crew could both finish their jobs and still leave someone stranded. Ithaca describes how plows can leave deep snow at street corners, blocking crossings for people with mobility impairments. That led to a timing question. What happens if a crew clears a ramp five minutes before the plow arrives? [Ithaca Snow Angels](https://www.cityofithacany.gov/703/Ithaca-Snow-Angels)

## What it does

Meet Maya. Her building has lost heat, and she needs East Ramp to reach a warming center. Two synchronized maps show the same fictional storm, plow and sidewalk crew. The crew on the left starts at East Ramp. On the right it starts at West Ramp, beside a bus stop.

Press **Play** and watch the left map at 08:15. The road opens, and the ramp Maya needs disappears under snow again. **Follow Maya** shows when her route opens, closes and stays open. Change the crew order or where the plow deposits snow to test a different decision.

## How it works

The simulator uses React, TypeScript, Vite and the Canvas API. After each event, it checks which starting points have a complete step-free path to the warming center. The planner evaluates all 27 combinations of three crew slots. Each slot can go to East Ramp, West Ramp or idle time.

Each minute a journey is blocked adds one disconnected journey-minute. The planner minimizes that total, breaking ties by repeat clearing, time to full restoration and total assignments. The recommendation is computed in the browser. No account or external service is needed during the simulation.

## What changed

In the default storm, both schedules finish with both routes open. The revised schedule reduces disruption from **55 to 35 disconnected journey-minutes** and avoids one repeat clearing job.

There’s a trade-off. Maya gets a brief opening at 08:10 in the original plan. The revised plan makes her wait until 08:25 for the first opening, but that route stays available through the end of the scenario. The original route only stays open from 08:35.

## What I learned

Counting open routes at the end hides the twenty minutes Maya loses after the plow passes. A second lesson came from testing different snow placement. When snow lands on both ramps, the optimizer can tie the original schedule. A useful tool needs to show when changing the order has little benefit.

## My contribution and tools

I chose the plow and curb-ramp conflict, the two-timeline comparison and the goal of following Maya’s journey. I directed the scope, design priorities and acceptance criteria for the submission. I used ChatGPT and OpenAI Codex for research, planning and implementation. Codex wrote the application code, automated tests, workflows and demo scripts and helped draft this description. The walkthrough uses a Playwright screen capture, FFmpeg and a synthetic Kokoro voice. The interface uses Lucide icons and Inter and Space Grotesk through Fontsource.

## What’s next

Northfield is fictional. Snow placement, job lengths and journeys are explicit assumptions. The score measures modeled route disruption. A pilot would need feedback from wheelchair users and public works crews, local travel times and checks that the ramp actually stayed clear.
