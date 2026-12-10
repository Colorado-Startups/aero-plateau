# Security

| Report | Where |
| --- | --- |
| Preferred | [GitHub private vulnerability reporting](https://github.com/Colorado-Startups/aero-plateau/security/advisories/new) |
| Email | info@coloradostartups.org |
| Machine-readable | [`https://aeroplateau.co/.well-known/security.txt`](https://aeroplateau.co/.well-known/security.txt) (RFC 9116, planned with the site launch) |
| Never | A public issue |

No bounty. Acknowledgement within seven days is the goal.

## Risks

Aero Plateau (`aeroplateau.co`) is public regional documentation and a static website with a read-only `/mcp` endpoint: no user accounts, data-storing forms, or credentials in normal operation.

| Realistic risk, in order | Guard |
| --- | --- |
| A credential committed by accident, most likely a Cloudflare or GitHub token pasted into a note | Secret scanning with push protection |
| Operational files leaking into git | `.gitignore` and reviewer diff inspection |
| An unverified claim hardening into an asserted fact | Source URLs and reviewer checks |

## Posture

| Control | Status |
| --- | --- |
| Branch protection | Org ruleset: no deletion or force-push on `main`; every change by pull request |
| Required status checks | `ci / ci-ok` (`.github/workflows/ci.yml`) and `DCO` |
| Secret scanning | GitHub secret scanning with blocking push protection |
| Fork pull requests | Read-only token, no secrets; a new contributor's first run waits for maintainer approval |
| Dependabot security updates | Enabled with 14-day cooldown in `.github/dependabot.yml` |

## Dependencies

| What | Policy |
| --- | --- |
| GitHub Actions | SHA-pinned, not tagged, so a moved tag cannot change what runs. Bastion's `ci-standard.yml` conformance step checks every workflow |
| Dependabot | Proposes weekly `github-actions` and `npm` updates after the 14-day cooldown in `.github/dependabot.yml`, all reviewed and merged by hand |

## Secrets

No repository secrets are configured. `sync-cs-data.yml` uses the scoped `GITHUB_TOKEN` (`contents: read` and `issues: write` on the `sync` job only) to compare `https://coloradostartups.org/data/regions.json` against `data/cs-regions.json` and open one deduplicated handoff issue when upstream data changes.
