# Design review 4 — Edge cases

**Verdict: PASS WITH OBSERVATIONS**

Major design boundaries are named: duplicate tags, conflicting source revisions, units, concurrency, unavailable files, project member removal, partial imports, stale approvals, historical snapshots, and reissues.

**Implementation details to settle before affected increments:** project archive/delete behavior; cascading relations; value type/unit conversions; conflicting documents of equal authority; rollback of wrong approval; project/team timezone display; import schema drift; record deletion vs supersession; local file downloads after member removal; stage template edits after a project starts.
