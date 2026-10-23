# Risk register

| ID | Risk | Likelihood / impact | Mitigation / gate |
|---|---|---|---|
| RSK-01 | Users will not curate a duplicate project record if Revit/document tools already contain the data | High / high | Validate whether companion is reference-only, curated, or synchronized before building broad data-entry flows; test a clickable prototype and representative files |
| RSK-02 | “Current/approved” becomes untrustworthy when a newer source arrives outside the product | High / high | Display source revision/date and freshness; distinguish current record, pending review, and source not checked; never imply sync completeness |
| RSK-03 | Wrong equipment/spec value drives a design decision | Medium / very high | Require unit, source citation, reviewer/approval, revision history, and human confirmation; keep stale/superseded values visible as history |
| RSK-04 | Change-impact links fail to identify every affected drawing or calculation | Medium / high | Label as “potentially affected”; require owner confirmation and completion; do not claim exhaustive automated propagation |
| RSK-05 | Cross-firm variation makes stage templates too generic or prescriptive | High / medium | Configurable templates; support project-specific overrides; validate templates with multiple firms |
| RSK-06 | Integration expectations (Revit/ACC/SharePoint/ERP) exceed a solo MVP | High / high | Begin with manual import/document links; do not promise bidirectional sync; add one integration only after a paid/committed pilot need |
| RSK-07 | Migration from visit-scoped equipment loses source rows, duplicate distinctions, evidence, or decisions | Medium / high | Additive migration, preserve IDs/lineage, human review for ambiguous matches, rollback path, sample-data rehearsal |
| RSK-08 | Sensitive drawings or infrastructure details are exposed across firms/projects | Medium / very high | Convex server-side firm/project access checks, secure file authorization, audit, production auth/recovery review, policy/security gate before real data |
| RSK-09 | AI extraction is wrong or hides uncertainty | Medium / high | AI suggestions cite page/region and confidence; reviewer accepts/edits/rejects; keep raw source; AI never approves |
| RSK-10 | Product expands into ERP, generic PM, BIM, document management, and transmittal before core value is proven | High / high | Prioritize active register first; enforce explicit out-of-scope list and pilot gates |
| RSK-11 | User’s two evaluation projects are not representative of ordinary MEP design work | High / high | Treat site workflow as supporting; validate central design lookup with target MEP project walkthrough |
| RSK-12 | Product is compared unfavorably to established PIM/BIM/ERP products if positioning is vague | Medium / high | Position around engineering equipment/spec truth and linked design deliverables; clarify complement/replacement boundary |

## Release gates

- No real customer drawings until production identity, access, account recovery, data handling, and file authorization are reviewed.
- No design-stage/task expansion before the active equipment record passes a representative engineer workflow.
- No transmittal automation until package revision, approval authority, recipients, delivery evidence, and retention policy are defined.
- No AI extraction treated as authoritative; preserve source and human decision state.
