# Trace

What an AI agent did, told as a record people can check: the request in its author's words, the run as a log of steps with what each read and how long it took, the one decision a person made, and what went wrong shown as a diff. For reviews of automation and agents in front of the people who must trust them.

**Density:** medium, one step of the story per slide · **Suits:** operations reviews of an AI agent or automation, incident and audit write-ups, proposals to widen what an agent may do, explaining a workflow to managers or a board · **Less suited to:** selling a product (see Spotlight), long processes with dozens of steps (summarise to five to seven), purely numeric results (see Tickover)

## What it believes
- Trust comes from seeing the sources, not from being told it worked.
- The human decision is the most important moment in an agent's run. Give it the deck's only warm colour.
- Show mistakes as precisely as successes.

## Design lessons
- **Quote the brief exactly.** Slide 2 shows the request as typed, large, with who and when. Everything after is measured against it, and the room sees how little the agent was told.
- **A run is a log.** One line a step: what it did in bold, what it read in grey, how long it took. Readers check an agent's work by its sources; a box saying "AI analysed the data" gives them nothing to check.
- **Draw durations to scale.** 15 px a second puts the 41 seconds spent waiting for the mills in plain sight. Where the time went is usually the surprise.
- **Draw the decision as the card the person saw.** Full size, both buttons, the total at 120 px (60 pt). Amber appears on this slide only, so the approval is the deck's warm moment.
- **Show a correction as a diff.** The old line struck in red, the new one in green, one line of what was changed so it cannot recur. It is shorter than an explanation and exact.
- **Compare on one scale even when one bar nearly disappears.** Forty minutes against forty-nine seconds at 40 px a minute: the agent's bar is 33 px. Its smallness is the argument.
- **An editorial record, not a software template.** Caladea (Cambria) headings at 66 px (33 pt), Open Sans for the log, a 6 px radius and hairline borders. A tighter radius and a serif heading make the same cards read as a report instead of an app.

## Adapting it
- Keep: the brief verbatim, one log line a step with source and duration, the decision as its own slide in the one warm colour, mistakes as a diff.
- Change freely: the job (reordering, triage, scheduling, research), the number of steps (three to seven; group the rest), the limit that sends a step to a person.
- Take the steps, sources and durations from the agent's real run log. Never invent a timing; if one is missing, leave its bar out and say so.
- Durations under a second are drawn as a 15 px stub with "<1 s".
- In both templates the bars are plain rectangles: width = seconds × 15 px (7.5 pt). Change the scale for longer runs and say so in the notes.

**The palette:** paper `#F7F5F0`, ink `#1D1B18`, grey `#6B665E`, hairline `#E3DED4`, agent green `#2F5D50`, human amber `#B5651D`, diff red `#A4332A` on `#F6DEDA`, green on `#DCEBDD`. Caladea (Cambria) and Open Sans (Segoe UI).
