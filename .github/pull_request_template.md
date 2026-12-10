## What this changes

<!-- One or two sentences. What is different after this merges? -->

## Quality checks

- [ ] Every regional fact or figure cites a public `https` source with its read date
- [ ] Zero em dashes or spaced en dashes anywhere
- [ ] Valid YAML in `.github/` and valid JSON across the repository

## Two things no lint catches

- [ ] No hedged source was set as an exact number in display type
- [ ] No status verb drifted under compression (for example "the brief proposes" becoming "the plan is")

## Checks

Two checks are **required** on `main`: `ci / ci-ok` and `DCO`. A red one blocks the merge.

- [ ] Every commit is signed off (`git commit -s`), or I am an org member with verified commits
- [ ] If an AI agent helped, I say so here
