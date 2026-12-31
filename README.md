# oscaremoreno.github.io

My personal page: [oscaremoreno.github.io](https://oscaremoreno.github.io). Plain HTML, CSS and one JavaScript file, with no build step and no trackers.

`prs.json` has one row for each pull request in the chart:

| Column | Meaning |
|---|---|
| 1, 2 | number and title |
| 3 | days from the last approval to the merge |
| 4 | how many days before the merge the newest relevant change landed, or `null` if there was none |
| 5, 6 | the function that changed, and its file |
| 7 | the title of that change |

A pull request is red when column 4 is smaller than column 3: something it relied on changed after it was approved.

The fonts are Schibsted Grotesk and Commit Mono, both under the SIL Open Font License (see `fonts/`).
