# 3. Functional Requirements

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

Requirements describe what the product must do. They do not imply these capabilities exist today. Priority uses MoSCoW: **Must** is release-blocking; **Should** is expected unless deliberately renegotiated. Where formats or technology choices are unknown, the requirement states the need and leaves the choice open.

## 3.1 Functional Requirements

### FR1 — Firm workspace and access

#### FR1.1 Workspace and membership

| ID | Requirement | Priority | Source / trace |
|---|---|---|---|
| FR1.1.1 | The system shall let a firm owner/administrator establish and maintain the firm's Aetos Flow workspace. | Must | Product-owner role decision; DEC-003; GAP firm workspace |
| FR1.1.2 | The system shall let a firm owner/administrator manage member accounts and access within that firm's workspace. | Must | Product-owner role decision; DEC-003; CON-003 |
| FR1.1.3 | The system shall require an authenticated customer identity and verified firm membership before allowing access to customer or survey data. | Must | Repository access rule; CON-003; RSK-001 |
| FR1.1.4 | The system shall enforce firm boundaries for reads and changes so a member cannot access another firm's data. | Must | Repository access rule; CON-003; RSK-001 |

The sign-in and invitation method, account recovery, and detailed role permissions remain to be designed.

### FR2 — Visit preparation

#### FR2.1 Project and visit setup

| ID | Requirement | Priority | Source / trace |
|---|---|---|---|
| FR2.1.1 | The system shall let an authorized lead engineer create or select a project and prepare a site visit owned by that engineer. | Must | Confirmed engineer task; DEC-002; GAP project and visit records |
| FR2.1.2 | The system shall let the engineer provide the existing equipment information needed to prepare a visit. | Must | Confirmed engineer task; DEP equipment-list input |
| FR2.1.3 | When equipment information is imported, the system shall validate it and identify rows or fields that cannot be accepted without silently discarding them. | Must | DEP equipment-list input; RSK-003; file format remains open |
| FR2.1.4 | The system shall show which lead engineer owns the visit and make incomplete preparation information apparent. | Should | DEC-002; future workflow map |

Accepted file formats, required equipment columns, and correction/import details remain open.

### FR3 — Field evidence capture and transfer

#### FR3.1 Capture and associate evidence

| ID | Requirement | Priority | Source / trace |
|---|---|---|---|
| FR3.1.1 | The planned field app shall let the lead engineer capture photos and notes for a site visit and associate them with a known equipment item or location when possible. | Must | Confirmed workflow; DEC-002; DEC-006; RSK-003 |
| FR3.1.2 | The field app shall let the engineer save photos and notes while offline and upload them later when connectivity is available. | Must | Confirmed offline direction; DEC-006; CON-006; RSK-002 |
| FR3.1.3 | The system shall distinguish device-saved, queued, server-uploaded, processed, and reviewed evidence states. | Must | Repository product invariant; CON-002; RSK-002 |
| FR3.1.4 | The system shall identify an upload as successful only after the service confirms the evidence was stored. | Must | Repository product invariant; KPI-SVW-05; RSK-002 |
| FR3.1.5 | The system shall preserve the original evidence and its source/context when evidence is uploaded or used to support extracted or accepted information. | Must | Repository product invariant; CON-002; RSK-003 |
| FR3.1.6 | When evidence is not associated with a known equipment item, the system shall keep that evidence visibly unmatched or location-associated until a person resolves it. | Must | Workflow need; ASM-015; RSK-003 |

Supported phone platforms, file-storage provider, offline recovery after app closure/device failure, upload limits, retry policy, backup, and retention remain open.

### FR4 — Evidence and suggestion review

#### FR4.1 Engineer review

| ID | Requirement | Priority | Source / trace |
|---|---|---|---|
| FR4.1.1 | The system shall let the lead engineer review captured evidence in the context of its visit and any known equipment or location association. | Must | Confirmed workflow; DEC-002; DEP evidence review |
| FR4.1.2 | When the system presents an equipment suggestion, it shall identify the suggested information as unconfirmed and retain a link to supporting source evidence. | Must | Product/repository invariant; DEC-007; RSK-004 |
| FR4.1.3 | The system shall let the engineer accept, change, or reject each system suggestion before it is treated as an engineering conclusion. | Must | DEC-007; CON-001; RSK-004 |
| FR4.1.4 | The system shall preserve the engineer's decision and the evidence/source context for an accepted or changed suggestion. | Must | Repository product invariant; CON-002; RSK-004 |
| FR4.1.5 | The system shall distinguish **Not Observed** from confirmed missing equipment and shall require a human decision to mark equipment missing. | Must | Repository product invariant; CON-002 |

Suggestion timing, uncertainty display, and supported fields remain open for design and pilot feedback.

### FR5 — Deliverables, review, and publication

#### FR5.1 Complete and publish deliverables

| ID | Requirement | Priority | Source / trace |
|---|---|---|---|
| FR5.1.1 | The system shall let the lead engineer complete an equipment schedule and site-visit report from reviewed visit information. | Must | Confirmed product scope; OBJ-SVW-01; GAP deliverables |
| FR5.1.2 | The system shall represent work **In Review** separately from officially **Published** deliverables. | Must | DEC-005; RSK-005 |
| FR5.1.3 | Before publication, the lead engineer shall be able to review and approve the schedule and report as the official visit deliverables. | Must | Confirmed lead engineer responsibility; DEC-002; DEC-005 |
| FR5.1.4 | The system shall make published deliverables identifiable as the official output for that visit. | Must | Confirmed distinction between review and publication; RSK-005 |

Required schedule/report content, export formats, any additional approval, and post-publication correction/version behavior remain open.

### FR6 — Pilot outcome measurement

#### FR6.1 Capture success measures

| ID | Requirement | Priority | Source / trace |
|---|---|---|---|
| FR6.1.1 | The product shall make the visit-end time and completion time for the schedule and report available for the pilot time-to-deliverables measure. | Should | KPI-SVW-01; pilot baseline/target decision |
| FR6.1.2 | The product shall support recording whether a completed visit needs follow-up because required evidence was missing. | Should | KPI-SVW-02 |
| FR6.1.3 | Where system suggestions are used, the product shall support measuring suggestions accepted without correction and engineer confidence in final records/report. | Should | KPI-SVW-03 and KPI-SVW-04; rating method remains open |
| FR6.1.4 | The product shall support measuring service-confirmed evidence upload success and reported loss of evidence saved on a device. | Must | KPI-SVW-05 and KPI-SVW-06; CON-002; RSK-002 |

Measurement details must avoid collecting unnecessary sensitive customer information. The product team and pilot engineers will set numeric baselines and targets during the pilot.
