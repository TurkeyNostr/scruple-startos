# Security Policy

## Reporting a vulnerability

If you find a security vulnerability in this package (the StartOS wrapper: entrypoint, StartOS integration code, CI, or packaging scripts), please report it privately using **GitHub's private vulnerability reporting**: open this repository on GitHub → **Security** tab → **Report a vulnerability**. Reports there reach the maintainers directly and are visible to no one else.

Please do not open a public GitHub issue for security reports. You can expect an initial response within 7 days. If a fix ships, we will credit reporters by handle on request, or keep the report anonymous on request.

No email contact is published yet; a dedicated security mailbox will be added before the package is distributed through a public registry.

## Scope

- **In scope:** everything in this repository — `docker_entrypoint.sh`, `startos/` (TypeScript package code), workflows, Makefile, and Dockerfile.
- **Out of scope (report upstream):** the Scruple application itself (node, wallet, miner). This repository only packages a pinned upstream release (see the `SCRUPLE_REF` build arg in the Dockerfile). Vulnerabilities in the application belong in the upstream project's tracker, so its maintainers and users find them first. If you are unsure which side a bug belongs to, report it here and we will route it.

## Coordinated disclosure

We ask for a reasonable window (90 days by default) before public disclosure, and we will not pursue good-faith researchers who follow this policy.

## Verifying releases

Do not trust package files on their own. Verify signer fingerprints against the independently published note described in [VERIFY.md](VERIFY.md). Reports about a failed fingerprint match on a release built from this repo's CI are security reports — include the fingerprint you observed.
