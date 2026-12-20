# AfterPlow

**The road is clear. Is the route?**

AfterPlow is a winter response simulator built for Hackstead Winterfest. Compare two clearing schedules in the same fictional neighborhood and see when Maya can reach a warming center after a plow buries a recently cleared curb ramp.

## Try it locally

Run `npm start` with Node.js 22 or newer, then open http://127.0.0.1:4173. Run `npm test` to check the simulation. The app has no third-party runtime dependencies.

## Demo

1. Play the original schedule until the road plow passes at 08:15. East Ramp closes again.
2. Select **Follow Maya** to track her route. Select **Suggest schedule** to move West Ramp ahead of East.
3. Scrub through both plans. The revised plan reduces disconnected journey-minutes from 55 to 35 and avoids one repeated clearing job. Maya first gets a brief opening at 08:10 in the original plan and lasting access at 08:25 in the revised plan.

## Model

The simulation processes scheduled events and checks connectivity between the journey origins and the warming center after each event. The optimizer evaluates valid assignments of the two ramp jobs to three crew slots. It minimizes cumulative disconnected journey-minutes, then repeat jobs, then the time when all journeys are restored.

Northfield, Maya, crew duration, and snow displacement are modeled assumptions. A disconnected journey-minute measures modeled route availability, and the prototype has no municipal dispatch integration.

The project concept and demo direction were developed with the entrant. OpenAI Codex generated the simulation code, interface, automated tests, and project documentation from the agreed specification.

The physical problem was documented by [Ithaca Snow Angels](https://www.cityofithacany.gov/703/Ithaca-Snow-Angels).
