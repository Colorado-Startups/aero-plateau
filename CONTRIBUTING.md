# Contributing

```mermaid
flowchart LR
  F["Fork and branch"] --> C["git commit -s"]
  C --> P["Pull request to main"]
  P --> K{"ci / ci-ok and DCO"}
  K -- red --> C
  K -- green --> R["A maintainer reads the whole diff"]
  R --> M["Squash merge"]
  M --> W["Live site builds from Colorado-Startups/website"]
```

Aero Plateau (`aeroplateau.co`) is open to everyone. Corrections, sources, organisations, tooling fixes and good questions all count. You do not need to be an engineer to help.

Active work is tracked on [Board #25](https://github.com/orgs/Colorado-Startups/projects/25).

## Ways to help

[SUPPORT.md](SUPPORT.md) lists where each question, issue form and security concern goes. A change ready to go is a pull request, below.

Issues labelled `good first issue` are a good place to start.

## Making a pull request

1. Fork the repository and clone your fork.
2. Create a branch, make your changes, and commit with a sign-off: `git commit -s`.
3. Push to your fork and open a pull request against `main`. Fill in the pull request template.
4. Watch the checks (`ci / ci-ok` and `DCO`), and fix anything red.

### Sources and read dates

| Rule | Checked by |
| --- | --- |
| Every source is an `https` URL with its publisher | Reviewer |
| `read` is the ISO date you read it, never a future one | Reviewer |
| Quotes are concise (15 words or fewer) | Reviewer |
| Zero em dashes or spaced en dashes in prose | `.github/workflows/ci.yml` |
| Valid workflow and Dependabot YAML, plus valid JSON across the repo | `.github/workflows/ci.yml` |
| Valid YAML in issue forms, discussion forms, and `.github/dco.yml` | Reviewer |

## Who decides

Paul (`@paul-co-startups`), founder of Colorado Startups, sets the product and the vision. The maintainers review and merge. A pull request merges when `ci / ci-ok` and `DCO` pass and a maintainer has read the whole diff. Disagreement goes to [Discussions](https://github.com/Colorado-Startups/aero-plateau/discussions), and Paul makes the final call on product and vision.
