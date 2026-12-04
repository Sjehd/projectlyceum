# Security Policy

Project Lyceum takes reports involving account safety, private data, project ownership, or production infrastructure seriously.

## Reporting a vulnerability

Please report suspected vulnerabilities through a **GitHub Private Security Advisory** for `projectlyceum/projectlyceum`. Do not open a public issue, pull request, or discussion for an unpatched security vulnerability. Include steps to reproduce, impact, affected routes or components, and any relevant logs with secrets removed.

If Private Vulnerability Reporting is unavailable, contact the repository maintainers privately through an established project channel and request a secure reporting route. Do not publish exploit details while a report is under review.

## Scope

Reports are welcome for issues affecting Project Lyceum, particularly:

- Supabase Row Level Security, authorization, and role boundaries.
- Authentication, OAuth redirect handling, and session management.
- Storage bucket access, upload validation, and cross-user isolation.
- Cross-site scripting, CSRF, injection, and unsafe URL handling.
- Exposure of credentials, personal information, or private submissions.

Third-party service vulnerabilities should be reported to the relevant provider unless the issue is caused by Project Lyceum's integration.

## Response

Maintainers aim to acknowledge a report within **72 hours** and provide an initial assessment or status update within **7 calendar days**. Remediation timelines depend on severity, reproducibility, and coordination with affected providers. Please allow maintainers reasonable time to investigate and release a fix before public disclosure.

Do not include real credentials, private user data, or production access tokens in a report.
