# Phasor Proof Lab / 相量验算实验室

An anonymous candidate for Knolo Open-Source Challenge, Lane 3. This project uses fictional ideal series and parallel RLC circuits, a deterministic Node calculator, and an actual pinned Knolo Knowledge Image. No user courseware, transcripts, recordings, private repository or model key is included. The work has not been submitted to the contest. AI-assisted creation is disclosed; any eventual human entrant must approve the submission and Apache-2.0 contribution.

## The problem

A plausible explanation can still be numerically wrong: mixing hertz with radians per second reverses the sign of the series example's reactance. A capacitor-sign error also changes the answer. An agent can retrieve a local rule from a pinned knowledge image, but the rule retrieval must be verified separately from the circuit computation.

## Reproduce (Node 22+; tested Node 24.24.0)

1. `npm ci --ignore-scripts --no-audit --no-fund` obtains the pinned published `@knolo/cli@6.2.11`, `@knolo/box@0.1.2`, `@knolo/mcp@0.2.4`. See lockfile (core 6.2.7). No cloud account is required.
2. `node --test tests/solver.test.mjs` checks analytic equations, independent KVL/KCL consistency, phase, SI input validation and two numerical negative controls.
3. `node src/demo.mjs` prints three synthetic cases and the query key associated with each.
4. `bash scripts/build-proof.sh` reproduces a real skills-only image, pins, export report, local second-home mount, stdio MCP search/get/verify/status, and portable receipts for three query keys. It uses isolated temporary HOME trees under the candidate, never passes `--allow-private`, never publishes and never invokes a model. It needs Bash and Python 3 for the one-byte tamper control. Fresh build timestamps and receipt IDs may differ; re-run verification against the image from that run. For the frozen snapshot, use the existing proof image and receipts without rebuilding:

```sh
./node_modules/.bin/knolo verify proof/skills.v5
for name in series-inductive parallel-capacitive reject-ambiguous; do
  ./node_modules/.bin/knolo receipt verify "proof/$name.receipt.json" --pack proof/skills.v5
  ./node_modules/.bin/knolo receipt cite "proof/$name.receipt.json" --pack proof/skills.v5
done
```

## Observed snapshot (not a promise of physical measurement)

The original image SHA-256 is `5784a158e3e45067a4363331ada915312136211afbf81efc967a2efca3079687`, stateRoot `sha256-1a7df989aa43990b11645d0a14900dbc3075bdfd4bef2eb4ad4f84f449625362`. Export: skills only, 12 chunks, no findings or overrides. Both source and copied image verify. Three actual local MCP searches retrieved the expected rule token; the documented `knolo_get`, `knolo_verify`, and `knolo_status` responses bound the same stateRoot. The verified and cited receipts are redacted for caller only (query text intentionally remains synthetic).

* Series inductive: Z = 10 + j11.1733 Ω, I ≈ 1.0674 − j1.1927 A, complex KVL residual [0,0]. The current angle is approximately −48.17° relative to 0° voltage. Wrongly using 60 as ω would imply negative, not positive, reactance.
* Parallel capacitive: Z ≈ 12.1196 − j9.7728 Ω; I ≈ 0.2777 + j0.7190 A, complex KCL residual [0,0]. The source current phase is approximately 68.88°, leading its 30° voltage by 38.88°.
* Ambiguous input: frequency supplied as a string rather than a finite number; rejected rather than silently coerced.

The official CLI rejected a copy with one flipped byte: `receipt verify` exit 1, `receipt cite` exit 1, no citation output. The original remained unchanged. See proof files.

**Limit:** Knolo's portable receipt verifies retrieval integrity, the pinned image, and authorization replay—not that the retrieved electrical rule or a downstream number is physically true. The separate analytic tests cover the numerical model. This is software practice for an ideal passive steady-state network, not equipment design, safety advice, or measured data.

## Attribution

Original rules and fixtures authored for this demo with AI assistance. The original official upstream `examples/pack-share/smoke.mjs` and its license/notice are in `vendor/knolo`, from commit `386962ea771253944ed2f33ac99b098270770d76`; stdio helpers are reused verbatim in `scripts/mcp-smoke.mjs`. Published package executables implement build, mount, retrieval, hashing and receipt verification; there is no custom Knolo verifier. The candidate follows the official [pack-share-mount guide](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md) and [receipt-bundle guide](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md).
