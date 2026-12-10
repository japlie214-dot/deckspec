# Storyline sample: Architecture review

*Dense, live, bring them along. All companies and figures are fictional.*

**Audience:** engineering leads · **Use:** live, 30 minutes
**Decision:** adopt an event bus for order processing
**Argument:** *Situation:* order processing works today. *Complication:* 14 point-to-point integrations make every change slow and risky. *Resolution:* move to one event bus in three phases.

| # | Action title | Evidence the audience sees |
| -: | :-- | :-- |
| 1 | One event bus makes order changes safe to ship weekly | the claim alone |
| 2 | Fourteen point-to-point links now connect six services | Today's 14 links between six services |
| 3 | Two-thirds of order incidents start at an integration seam | Incidents by root cause, integration seams singled out |
| 4 | An event bus cuts the links from 14 to 6 | The target: six services on one bus |
| 5 | The bus beats an API gateway on coupling and cost | Bus vs gateway on coupling and cost, with the verdict |
| 6 | Three phases move traffic without a big-bang cutover | Three phases with their gates |
| 7 | Phase one needs two engineers for one quarter | The ask: 2 engineers, 1 quarter |

Why it works: it brings engineers along from today's pain to the design, and each claim is something an engineer could check.
