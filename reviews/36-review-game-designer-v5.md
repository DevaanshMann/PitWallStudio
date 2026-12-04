# Review 36 — game-designer v5

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/35-game-designer-revise-design-v9.md`  
**Inputs:** `output/game-designer/design-doc-v8.md`, `output/game-designer/design-doc-v9.md`, `tasks/done/23-developer-build-weekend.md` blocker 3, `output/race-engineer/model-spec-v7.md`, and `output/developer/BUILD_NOTES.md` / `tools/accept-weekend.log`.

## Verdict

**CHANGES REQUESTED**

V9 resolves W9 bullet 1 with its new race-control order, and the diff contains no unrelated design changes. W9 bullet 2 still specifies text that contradicts the §3.2b SC template and the built log output.

## Checklist

| Task 35 criterion | Result | Evidence |
|---|---|---|
| One fan-facing ruling: change §3.2b or W9, with a reason | PASS | V9 changes the within-boundary order to FASTEST LAP, flag, RETIRED, PIT, PUNCTURE, leaving W9 unchanged. It explains that a retirement is race-changing news and should not be hidden by routine stops; model v7 retires after lap accounting. |
| If W9 changes, use model-v7 override names and show visibility | PASS | W9 is unchanged. Its URL still uses `?sc=20`, `?dnf=6@15`, `?puncture=1@25`, `?incidents=off`, all in model-v7's override transport. The existing build evidence reports seven lap-15 PIT entries and one RETIRED entry. With v9 order, RETIRED is first; the 7-line cap shows it plus six PIT lines. |
| List every other test depending on §3.2b order and keep them consistent | PASS | V9 lists W9 bullets 2, 3 and the last bullet, W8, rewritten v4 test 8, and confirms no other W/v4/B test reads the order. Bullets 2 and 3 remain consistent with the flag-first and PIT-before-PUNCTURE rules. Bullet 2's message text discrepancy is separately a W9 acceptance failure below. |
| No other changes | PASS | `diff -u output/game-designer/design-doc-v8.md output/game-designer/design-doc-v9.md` has only two hunks: the v9 header/ruling/diff summary at the top and the §3.2b order sentence. There are no unrelated design changes. |

## V8 → v9 diff summary

The command output has two hunks (`@@ -1,5 +1,57 @@` and `@@ -720,8 +772,10 @@`):

```diff
-# Pit Wall — Game Design Doc (v8: race weekend, revised after review 30)
+# Pit Wall — Game Design Doc (v9: race weekend, log-order correction)
+[v9 header: task 35, inputs, blocker, ruling, fan/model rationale, dependent-test list, and diff summary]
 ...
- Top to bottom: FASTEST LAP, SAFETY CAR / VSC / GREEN FLAG, PIT, PUNCTURE, RETIRED.
+ Top to bottom: FASTEST LAP, SAFETY CAR / VSC / GREEN FLAG, RETIRED, PIT, PUNCTURE.
+ The model retires a car only after that lap's lap-time and pit accounting are complete.
```

Confirmed: the v9 header is the first hunk; the sole normative change is the log ordering in §3.2b. W9 itself is unchanged, as v9 states.

## W9 boundary walk

For `?seed=42&sc=20&dnf=6@15&puncture=1@25&incidents=off`, the developer's model run reports seven pit stops on lap 15 plus BAT's retirement. Under v9 order, the boundary starts with `L15 RETIRED BAT Batista — mechanical. Out on lap 15.` followed by PIT entries. The 7-line view keeps the retirement at the top and drops the oldest/lowest entry at the bottom. **W9 bullet 1 can now pass.**

At the lap-19 boundary, the forced SC has no car-specific incident slot. Section 3.2b therefore requires:

```text
L20 SAFETY CAR Deployed — incident on track. Pit loss 12.0 s.
```

The build log records exactly that template at `output/developer/tools/accept-weekend.log`; W9 instead requires this literal text:

```text
L20 SAFETY CAR Deployed. Pit loss {M5b} s.
```

Those strings differ: W9 omits `— incident on track`. Since the task asks whether W9 **as written** can pass under §3.2b, bullet 2 is a **FAIL**. The current build's W9 browser check asserts the §3.2b template (`Deployed — incident on track…`) and passes, but that does not make the design's stated W9 expected text pass.

The remaining tested boundaries are coherent: the lap-20 stop includes `(SC)`; at lap 25 the PIT entry remains above the PUNCTURE consequence; newest-boundary-first ordering and the 7-line cap are unaffected. W9's bullet-2 text must be corrected to the normative template for the forced, non-car-specific SC.

## Fixes

1. In a v10 revision, change W9 bullet 2 to the §3.2b forced-SC line: `L20 SAFETY CAR Deployed — incident on track. Pit loss {M5b} s.` Keep the §3.2b template and build behavior unchanged, then verify the exact expected line and the other W9 bullets against the same forced-event URL.
