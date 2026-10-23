# 1. Executive Summary & Business Context

> **Historical — superseded 2026-10-23.** This describes the earlier visit-first product. The current direction is the record-first MEP project workspace in [../../../product-direction.md](../../../product-direction.md). Site-visit content here is kept for history and for supporting evidence intake (INC-009).

> **Part of:** [Aetos Flow — Site visit workflow enhancement spec](../../../../.framework-output/requirements/site-visit-workflow/site-visit-workflow-enhancement-spec.md)

## 1.1 Executive Summary

Aetos Flow’s site-visit workflow will help mechanical engineering firms prepare equipment surveys, capture and review field evidence, and complete equipment schedules and site-visit reports. One lead engineer owns each visit. The web app supports preparation and review; a planned field app supports on-site capture, including offline saving and later upload.

This work is intended to reduce time from a site visit to completed deliverables, reduce follow-up visits caused by missing evidence, and keep evidence and engineering suggestions reviewable. The engineer remains in control of technical decisions. The current app does not yet provide these capabilities, so this package defines what must be built and checked.

## 1.2 Current State

The repository currently contains a local web preview with sample projects, status counts, search, and filters. Its Convex backend reports service health but does not store survey information. Customer sign-in and firm authorization are not configured. There is no visit preparation, equipment import, field app, evidence upload/review, suggestion review, schedule/report generation, or publication workflow.

How firms currently conduct surveys outside this preview has not been documented in enough detail to claim that they use a particular paper, spreadsheet, or software process. That should be explored with pilot engineers.

## 1.3 Pain Points

These are the problems this feature is intended to address. The current app cannot yet measure how often they occur or their present cost.

| # | Pain point to address | Intended impact | Affected stakeholders |
|---|---|---|---|
| 1 | Evidence can be missed or disconnected from the equipment it describes. | Fewer visits requiring follow-up because information is missing. | Lead engineer / site assessor |
| 2 | Survey evidence, equipment records, and deliverables need to be reconciled into a trustworthy final report. | Less time from visit end to completed deliverables; greater confidence in records. | Lead engineer / site assessor |
| 3 | The current preview does not support real visit work or protected customer data. | A secure, usable path from firm setup through published deliverables. | Firm administrator and lead engineer |

## 1.4 Business Drivers

- Establish a usable first workflow for mechanical equipment surveys.
- Design the home screen around the real visit journey rather than the current sample dashboard.
- Prepare for a pilot that measures delivery time, evidence-related follow-up, suggestion quality, confidence, and evidence reliability.
- Keep customer information protected and engineering decisions under human control as product capabilities are added.

## 1.5 Success Metrics

Numeric baselines and targets will be set during the pilot by the Aetos Flow product team with pilot engineers. No current baseline or target is asserted here.

| ID / metric | Current baseline | Target | Measurement approach |
|---|---|---|---|
| KPI-SVW-01 — Time from end of site visit to completed deliverables | To be measured in pilot | Set during pilot | Compare visit-end and deliverable-completion timestamps. |
| KPI-SVW-02 — Visits needing follow-up because evidence was missing | To be measured in pilot | Set during pilot | Record evidence-related follow-up visits and the reason. |
| KPI-SVW-03 — Equipment suggestions accepted without correction | Not available today | Set during pilot | Compare suggestion outcomes with engineer changes/rejections. |
| KPI-SVW-04 — Engineer confidence in final records and report | Not available today | Set during pilot | Collect a defined engineer confidence rating at completion. |
| KPI-SVW-05 — Successful evidence uploads | Not available today | Set during pilot | Compare upload attempts with successful server-confirmed uploads. |
| KPI-SVW-06 — Saved photos or notes lost before safe storage | Not available today | Target set during pilot; loss should be prevented | Record confirmed loss incidents against evidence saved on device or queued for upload. |
