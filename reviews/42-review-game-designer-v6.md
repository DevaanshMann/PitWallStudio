# Review 42 — game-designer v6

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/41-game-designer-revise-design-v10.md`  
**Files reviewed:** `reviews/36-review-game-designer-v5.md`, `output/game-designer/design-doc-v9.md`, `output/game-designer/design-doc-v10.md`, `output/developer/BUILD_NOTES.md`, `output/developer/tools/accept-weekend.log`, `output/race-engineer/model-spec-v7.md`.

## Verdict

**APPROVED**

The review 36 wording fix is present, all W9 bullets align with §3.2b, and the v9→v10 diff contains no unrelated design changes.

## Checklist

| Criterion | Result | Evidence |
|---|---|---|
| Review 36 fix #1: correct W9 bullet 2 to the §3.2b forced-SC template, quoting both lines in the header | PASS | V10 quotes the template `Deployed — incident on track. Pit loss {M5b} s.` and the corrected expected line `L20 SAFETY CAR Deployed — incident on track. Pit loss {M5b} s.`. A forced SC has `slot: null`, so the non-car-specific “Otherwise” template applies. |
| Task 41: re-check every W9 bullet against the same URL and §3.2b | PASS | The lap-15 retirement sorts above seven PIT entries and remains visible at line 1 under the 7-line limit. The lap-19 SC line is the top flag entry and now matches the template. At lap 25 PIT remains above PUNCTURE. SC-stop suffix, no-fastest-lap-before-lap-3, newest-first ordering, and the 7-line cap all match §3.2b and the cited build log. |
| Task 41: no other changes | PASS | `diff -u output/game-designer/design-doc-v9.md output/game-designer/design-doc-v10.md` shows only the v10 header and the W9 bullet-2 wording change. V9 remains unchanged. |

## V9 → v10 diff summary

The diff has two hunks: `@@ -1,5 +1,49 @@` adds the v10 header, quoted template/expected strings, W9 walk-through and diff summary; `@@ -2240,7 +2284,7 @@` changes only W9 bullet 2:

```diff
-  - At the lap-19 boundary, `L20 SAFETY CAR Deployed. Pit loss {M5b} s.` sits above the older lines.
+  - At the lap-19 boundary, `L20 SAFETY CAR Deployed — incident on track. Pit loss {M5b} s.` sits above the older lines.
```

No unrelated changes appear in the diff. The former W9 text no longer conflicts with the unchanged §3.2b template, and the build log independently shows the corrected line with the expected 12.0-second SC loss.

## Fixes

None.
