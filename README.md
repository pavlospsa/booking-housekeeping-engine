# Booking & Housekeeping Engine

When a guest checks out on Thursday morning, a new guest can arrive that afternoon. The room becomes available, but housekeeping needs to know about the short turnaround. This small JavaScript app makes both decisions from the same reservation.

[Open the live demo](https://pavlospsa.github.io/booking-housekeeping-engine/)

![A July booking request beside the staff list of same-day cleans](preview.png)

## Try it in a minute

Select **Room 04** and **2 nights**. The first guest leaves on July 15.

| Arrival | Booking decision | Staff impact |
|---|---|---|
| July 14 | Blocked because the 14th is occupied | No task |
| July 15 | Available on checkout day | Confirm to add a July 15 clean |
| July 16 | Available with a vacant night in between | Regular schedule |

Confirm the July 15 stay and mark Room 04 ready in the staff list. Try the same dates again to see the overlap check. **Reset demo** restores the fictional reservations and the original Room 05 task.

## Design

- [Booking rules](booking-rules.mjs) validate calendar dates, compare stays within the same room and detect adjacent reservations. Each stay occupies the nights in `[arrival, departure)`. Local calendar dates avoid time-zone shifts.
- [Schedule](schedule.mjs) checks availability again on confirmation. A successful booking can add a cleaning task at either end of the stay. A rejected request leaves both lists unchanged. Each task contains only the room, turnover date and completion state.
- [Interface](app.mjs) previews requests in a fixed July 2027 calendar and updates the staff list after confirmation. The layout adapts to a phone or desktop.

## Run locally

The demo has no third-party dependencies. From the project folder run `python -m http.server 8000 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8000/). Any static server supporting JavaScript modules also works.

Run `node --test` with Node.js 20 or newer. Tests cover overlaps, leap days, invalid dates, double submissions, turnovers at both ends of a stay, task completion and reset.

All data stays in browser memory. Reloading clears changes. The staff panel simulates a second view in the same window. Real multi-user deployment would require access controls, shared storage and a transactional check when reserving a room.
