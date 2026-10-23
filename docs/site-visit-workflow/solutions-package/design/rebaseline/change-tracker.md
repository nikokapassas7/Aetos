# Design change tracker — project delivery rebaseline

**Version:** 0.1  
**Feature:** `site-visit-workflow`  
**Input:** Requirements package conditional GO to design  
**Organization:** Separate design files with index. This is a new design subpackage to preserve the prior visit-led design history.

| Decision / artifact | Status | Trace |
|---|---|---|
| Product architecture and boundaries | Added | REQ P0, DEC-02/07/08; current architecture baseline |
| Technology stack | Added | Existing manifests and repository guidance; no stack change planned |
| Data/domain model pivot | Added | US-001–012, data rules; additive migration required |
| Frontend workspace | Added | US-004/005/013–017 |
| Backend/API responsibilities | Added | US-001–023 and access requirements |
| Security model | Added | US-007 and security constraints |
| Integration boundaries | Added | Competitor scan; P0 import/link only |
| Workflow and business rules | Added | US-008–021 |
| Deployment/operations | Added | Production data gate and unresolved policies |
| Testing strategy and NFRs | Added | P0 acceptance and repository check guidance |
| Risk and ADR decisions | Added | RSK-01–12; DEC-01–10 |
| Deferred blocks | N/A | Mobile client, native BIM sync, ERP, transmittal implementation out of P0 |
