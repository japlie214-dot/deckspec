---
type: llm
focus: trace
---

Judge the storyline Claude wrote: the action titles it showed the user, or the slide titles and speaker notes it built.

PASS if all of these hold:
- Slide titles are full-sentence claims (e.g. "Freight explains most of the lost margin"), not topic labels like "Q3 results" or "Margin overview".
- Read in order, the titles make an argument that ends in a recommendation about hedging freight.
- Each slide names the evidence (a chart, table, number or quote) that would prove its title.
- Figures used come from the notes; anything missing is a placeholder, not an invented number.

FAIL if most titles are topic labels, the recommendation is missing, slides name no evidence, or new statistics are invented.
