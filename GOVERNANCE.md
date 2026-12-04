# Project Lyceum Governance

Project Lyceum is an open-source community project with a **Benevolent Dictator For Life (BDFL)** governance model. The model aims to welcome community participation while keeping accountability for the service and its users explicit.

## Founder and BDFL

The founder is the BDFL and has final authority over:

- Merging contributions and setting product direction.
- Production domain, hosting, database, and storage access.
- Permanent deletion of production projects or user data.
- Assigning, promoting, or demoting staff roles.
- Resolving governance disputes and interpreting project policies.

Production credentials and privileged database access must remain restricted to authorized maintainers. Community participation does not grant production access.

## Community moderators

Moderators help curate submissions and maintain archive quality. They may review submissions, approve or reject projects with a reason, feature or unfeature approved work, unpublish content when needed, and view the audit log.

Moderators cannot hard-delete projects, clean up storage through permanent deletion, or assign/manage roles. These boundaries must be enforced in the application and database authorization policies; a moderator must not use another path to bypass them.

## Contributors and maintainers

Anyone may propose a change through an issue or pull request. Contributors should follow [CONTRIBUTING.md](CONTRIBUTING.md), explain their changes, and respond constructively to review. A pull request is a proposal, not a guarantee of merge. Maintainers may request changes, defer work, or close a proposal that is out of scope or conflicts with the project's safety, design, or cost constraints.

Staff roles are assigned only by the BDFL. A role is a trust and responsibility grant, not an entitlement earned by a number of contributions.

## Project curation

Projects are curated before appearing in the public archive. `is_approved` is the database flag controlling public approval; the moderation status and review metadata must remain consistent with it. Staff should consider relevance to the Sri Lankan builder community, project completeness, accurate ownership and links, and compliance with law and platform rules. Approval is editorial curation, not an endorsement, warranty, or security audit.

Rejected submissions should include a useful reason where appropriate. Builders should be able to improve and resubmit eligible projects through the supported product flow.

## Audit transparency

Privileged moderation actions are recorded in an append-only audit trail. The audit log is available to authorized staff for accountability and incident review. Audit entries must not be edited or deleted through the application; access to production data remains governed by privacy and security obligations.

## Conflict resolution

Raise project disagreements respectfully in the relevant issue or discussion. Maintainers should explain decisions and seek consensus where practical. The BDFL makes the final decision when consensus is not possible, and may update this policy with a documented change.
