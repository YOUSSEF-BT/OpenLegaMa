# Security Policy

## Supported Release

OpenLegaMa v1.0 is the current stable MVP release. Security fixes are evaluated
for the current `main` branch.

## Reporting a Security Issue

Do not publish API keys, personal data, exploit details or sensitive legal
documents in a public GitHub Issue.

Report security concerns privately to the project owner through one of the
verified profiles listed in the repository README:

- GitHub: <https://github.com/YOUSSEF-BT>
- LinkedIn: <https://www.linkedin.com/in/youssef-bouzit-74863239b>

Include a concise description, affected component, reproduction steps and
potential impact. Remove or redact credentials, identity documents and client
information before sending any report.

## Secrets and Environment Variables

- Secrets must be supplied through environment variables.
- `.env.local` and other local environment files must never be committed.
- `.env.example` contains placeholders only.
- API keys exposed in logs, screenshots, commits or messages must be revoked
  and replaced.
- Release preparation includes scanning the current tree and Git history for
  credential patterns.
- GitHub Push Protection must never be bypassed.

## Legal and Personal Data

Do not upload or publish legal documents containing personal, confidential or
client-identifying information. Document Analysis is not available in
OpenLegaMa v1.0, and user documents must not be added to the official legal
corpus.

The active corpus is reserved for selected official Moroccan legal sources.
User content must never be represented as legislation or authoritative legal
evidence.

## Operational Scope

OpenLegaMa is a demonstrable legal-information MVP, not a production law firm
system. A public deployment requires additional server-side identity,
authorization, retention controls, monitoring, backups, incident response and
formal security review.

## Disclosure

Please allow reasonable time to investigate and correct a reported issue
before public disclosure. No permission to test third-party systems, access
other users' data or exceed applicable authorization is granted by this
policy.
