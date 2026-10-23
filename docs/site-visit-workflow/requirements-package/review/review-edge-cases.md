# Review 11 — Edge-case review

**Verdict: PASS WITH OBSERVATIONS**

The package handles key boundaries: ambiguous imports, missing source, proposed vs. approved values, later source arrival, access denial, unresolved location, failed upload, not observed vs. missing, and immutable reissues.

**Design cases to specify:** duplicate tags across buildings; units and incompatible unit conversions; conflicting documents of equal revision; stale source dates; deletion/withdrawal of a proposal; concurrent reviewer decisions; project member removal; inaccessible/deleted source file; partially failed import; project/archive deletion; and a changed deliverable after accepted review. Keep all as explicit design criteria before implementation.
