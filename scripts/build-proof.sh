#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"; B="$ROOT/node_modules/.bin"; mkdir -p proof
RUN=$(mktemp -d "$ROOT/.knolo-run.XXXXXX"); PUB="$RUN/publisher"; RECV="$RUN/receiver"; OUT="$RUN/proof"; mkdir -p "$PUB/managed-skills" "$RECV/image" "$RECV/audit" "$OUT" "$PUB/export"
CLEAN=(env -i PATH="$PATH" LANG=C.UTF-8)
"${CLEAN[@]}" HOME="$PUB" "$B/knolo-box" init --config "$PUB/box.config.json" --skills "$ROOT/skills" --managed-skills "$PUB/managed-skills" --agent publisher > "$OUT/init.log"
"${CLEAN[@]}" HOME="$PUB" "$B/knolo-box" build --config "$PUB/box.config.json" > "$OUT/build.log"
"${CLEAN[@]}" HOME="$PUB" "$B/knolo-box" status --config "$PUB/box.config.json" > "$OUT/status.log"
"${CLEAN[@]}" HOME="$PUB" "$B/knolo" verify "$PUB/.knolo/box/skills.v5" > "$OUT/image.verify.json"
"${CLEAN[@]}" HOME="$PUB" "$B/knolo-box" export --config "$PUB/box.config.json" --out "$PUB/export" --license Apache-2.0 > "$OUT/export.json"
cp "$PUB/export/skills.v5" "$OUT/skills.v5"; cp "$PUB/.knolo/box/pins.json" "$OUT/pins.json"; cp "$PUB/.knolo/box/policy.json" "$OUT/policy.json"
node --input-type=module - "$OUT" <<'JS'
import assert from 'node:assert/strict';import fs from 'node:fs';const d=process.argv[2],p=JSON.parse(fs.readFileSync(d+'/pins.json')), e=JSON.parse(fs.readFileSync(d+'/export.json')),policy=JSON.parse(fs.readFileSync(d+'/policy.json'));assert.deepEqual(Object.keys(p.scopes),['skills']);assert.equal(e.ok,true);assert.deepEqual(e.images.map(x=>x.scope),['skills']);assert.equal(e.images[0].sha256,p.scopes.skills.sha256);assert.equal(e.images[0].stateRoot,p.scopes.skills.stateRoot);assert.equal(policy.default,'deny');assert.ok(policy.rules.every(x=>x.principal==='box:reader'));
JS
cmp "$PUB/.knolo/box/skills.v5" "$OUT/skills.v5"; cp "$OUT/skills.v5" "$RECV/image/skills.v5"; cp "$OUT/policy.json" "$RECV/image/policy.json"
PIN=$(node -p "require('$OUT/pins.json').scopes.skills.sha256")
"${CLEAN[@]}" HOME="$RECV" "$B/knolo" mount add "sha256:$PIN" --path "$RECV/image/skills.v5" --policy "$RECV/image/policy.json" --config "$RECV/knolo-mcp.json" --id skills --agent receiver --audit-dir "$RECV/audit" > "$OUT/mount.log"
"${CLEAN[@]}" HOME="$RECV" "$B/knolo" verify "$RECV/image/skills.v5" > "$OUT/copied-image.verify.json"
node scripts/mcp-smoke.mjs "$RECV/knolo-mcp.json" "$RECV" "$OUT" > "$OUT/mcp.log"
while IFS=$'\t' read -r caseid receipt; do
  "${CLEAN[@]}" HOME="$RECV" "$B/knolo" receipt export "$receipt" --config "$RECV/knolo-mcp.json" --out "$OUT/$caseid.receipt.json" --redact > "$OUT/$caseid.export.log"
  "${CLEAN[@]}" HOME="$RECV" "$B/knolo" receipt verify "$OUT/$caseid.receipt.json" --pack "$OUT/skills.v5" > "$OUT/$caseid.verify.json"
  "${CLEAN[@]}" HOME="$RECV" "$B/knolo" receipt cite "$OUT/$caseid.receipt.json" --pack "$OUT/skills.v5" > "$OUT/$caseid.cite.json"
done < <(node -e "for(const r of require('$OUT/mcp-results.json'))console.log(r.id+'\\t'+r.receiptId)")
python3 - "$OUT/skills.v5" "$RUN/tampered.v5" <<'PY'
from pathlib import Path
import sys
b=bytearray(Path(sys.argv[1]).read_bytes()); b[len(b)//2]^=1; Path(sys.argv[2]).write_bytes(b)
PY
set +e
"${CLEAN[@]}" HOME="$RECV" "$B/knolo" receipt verify "$OUT/series-inductive.receipt.json" --pack "$RUN/tampered.v5" > "$OUT/tampered.verify.stdout" 2> "$OUT/tampered.verify.stderr"; V=$?
"${CLEAN[@]}" HOME="$RECV" "$B/knolo" receipt cite "$OUT/series-inductive.receipt.json" --pack "$RUN/tampered.v5" --out "$RUN/rejected-cite.json" > "$OUT/tampered.cite.stdout" 2> "$OUT/tampered.cite.stderr"; C=$?
set -e
[[ $V -ne 0 && $C -ne 0 && ! -s "$OUT/tampered.cite.stdout" && ! -e "$RUN/rejected-cite.json" ]]
printf 'one byte flipped; verify exit=%s; cite exit=%s; cite stdout bytes=0; cite output absent\n' "$V" "$C" > "$OUT/tampered.result.txt"
# Do not publish temporary trees; copy only explicit reviewed public proof outputs.
cp "$OUT/"* proof/; echo "Proof files generated locally in proof/"
