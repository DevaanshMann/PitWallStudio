# Review 10 — Game Designer v2 cross-check against model v3

**Reviewer:** Race Steward  
**Task reviewed:** `tasks/done/07-game-designer-revise-v2.md` cross-check row from review 08  
**Files reviewed:** `output/game-designer/design-doc-v2.md`, `output/race-engineer/model-spec-v3.md`, `output/race-engineer/params-v2.json`

## Verdict
APPROVED

## Checklist
| Criterion | Result | Evidence |
|---|---|---|
| Review 08 cross-check: player compound-rule behavior agrees with model v3 | PASS | Model v3 says the race runs to completion and tracks each car's compounds; a player finishing on fewer than two is classified last (`model-spec-v3.md:38`). Design v2 has the same result rule (`design-doc-v2.md:469-473,552-554`). Model also confirms the five AI rivals always obey; design supplies a rule stop (`design-doc-v2.md:393-419`). |
| Every params key named in design v2 exists in the params file named by model v3 | PASS | Model v3 explicitly says to use unchanged `params-v2.json` (`model-spec-v3.md:6`). Appendix A lists 16 key paths (`design-doc-v2.md:563-586`); the audit command below resolves each path, including nested compound fields, against that JSON. Output reports no missing keys. |

**Parameter-key audit command:**

```sh
python3 -c 'import json,re,pathlib; p=json.loads(pathlib.Path("output/race-engineer/params-v2.json").read_text()); t=pathlib.Path("output/game-designer/design-doc-v2.md").read_text(); rows=re.findall(r"^\| `([^`]+)` \|",t,re.M); missing=[]
for key in rows:
 cur=p
 for part in key.split("."):
  part={"<c>":"soft","<difficulty>":"normal"}.get(part,part)
  if part.startswith("["): part=part[1:-1]
  if isinstance(cur,list): cur=cur[int(part)] if part.isdigit() else None
  elif isinstance(cur,dict): cur=cur.get(part)
  else: cur=None
  if cur is None: missing.append(key); break
print("Appendix keys:",len(rows)); print("Missing:",missing); raise SystemExit(bool(missing))'
```

Output: `Appendix keys: 16`, `Missing: []`.

## Fixes
None.
