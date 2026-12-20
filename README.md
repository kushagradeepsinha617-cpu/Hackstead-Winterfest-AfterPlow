# AfterPlow

**The road is clear. Is the route?**

[Open the live simulator](https://kushagradeepsinha617-cpu.github.io/Hackstead-Winterfest-AfterPlow/)

AfterPlow is a winter response simulator built for Hackstead Winterfest. Compare two clearing schedules in the same fictional neighborhood and see when Maya can reach a warming center after a plow buries a recently cleared curb ramp.

## Try it locally

Use Node.js 22.14 or newer. Run `npm ci`, then `npm run dev` and open the URL printed by Vite. Run `npm test` to check the simulator, and `npm run build` to type-check and bundle the React interface.

## Demo

1. Play the original schedule until the road plow passes at 08:15. East Ramp closes again.
2. Select **Follow Maya** to track her route. Schedule B starts with the recommendation. Use **Edit schedule** to try another order and **Suggest schedule** to compare it with the optimum.
3. Scrub through both plans. The revised plan reduces disconnected journey-minutes from 55 to 35 and avoids one repeated clearing job. Maya first gets a brief opening at 08:10 in the original plan and lasting access at 08:25 in the revised plan.

## Model

The simulation processes scheduled events and checks connectivity between the journey origins and the warming center after each event. The optimizer evaluates valid assignments of the two ramp jobs to three crew slots. It minimizes cumulative disconnected journey-minutes, then repeat jobs, then the time when all journeys are restored.

Northfield, Maya, crew duration, and snow displacement are modeled assumptions. A disconnected journey-minute measures modeled route availability, and the prototype has no municipal dispatch integration.

The project concept and demo direction were developed with the entrant. OpenAI Codex generated the simulation code, interface, automated tests, and project documentation from the agreed specification.

The physical problem was documented by [Ithaca Snow Angels](https://www.cityofithacany.gov/703/Ithaca-Snow-Angels).
