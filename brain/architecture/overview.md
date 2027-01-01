# Overview

peeksafe is a zero-dependency TypeScript library (ESM, Node 22 or newer) that decides whether an eval suite regressed, in a way that stays valid however often the caller looked at the data before stopping. Package metadata is in `package.json`; the public surface is `src/index.ts`.

## The problem it exists for

Running each non-deterministic case until it looks decided and then applying Benjamini-Hochberg has no error control: a p-value taken at a stopping boundary is not a p-value, and BH assumes it is. A thin baseline treated as a known rate adds a second source of false alarms. peeksafe replaces the p-value with an e-value and BH with e-BH (Wang and Ramdas). `README.md` measures what the broken construction costs, and `RESEARCH-NOTES.md` records which parts of that argument are known in the literature.

## Layers

`src/index.ts` exports four groups, and the README "API" section names them the same way.

| Layer | Exports | Source |
| --- | --- | --- |
| The decision | `gate`, `shouldStop`, baselines | `src/gate.ts`, `src/stop.ts`, `src/baseline.ts`, `src/evidence.ts` |
| The budget | `makePlan`, `planCase`, `affordabilityGrid`, `computeFrontier`, `enumerateFrontier` | `src/plan.ts`, `src/frontier.ts` |
| The check | `typeOneError`, `certifyProbability` | `src/check.ts` |
| The statistics | special functions, intervals, SPRT, e-values, e-BH, paired designs, clustering | `src/stats.ts`, `src/cluster.ts` |

Errors are `PeeksafeError` with a `PEEKSAFE_E_*` code (`src/errors.ts`). Randomness for the simulations is a fixed LCG in `src/rand.ts`, kept in the tree because replacing it would move every published number.

## Invariants

- **Refuse rather than guess.** A gate that fails open produces a green check nobody reads. Bad counts, an `mde` or `fdr` outside `(0, 1)`, duplicate ids and a suite with no baseline all throw (README, "What it refuses to do"; `test/gate.test.ts`). Many of the fixes merged since the initial commit are this rule applied to an entry point that missed it, for example #21, #27 and the cluster fixes #23 and #25. The exported intervals follow it too: `wilsonInterval` and `diffInterval` refuse a negative or non-finite `z`, and `betaCredibleInterval` a `level` outside `(0, 1)`, where they used to return swapped, NaN or `[0, 1]` bounds, `normalQuantile` and `betaQuantile` refuse a NaN probability, `sampleSizeTwoProportion` a NaN `delta` (`test/stats.test.ts`), `gammaP` a shape that is not finite and positive, where it answered a negative probability (`test/exports.test.ts`), and `logGamma`, and so `logBeta`, an `x` that is not finite and positive, where it answered a finite number at a pole (`test/stats.test.ts`). `betaPosterior` refuses a prior shape that is not finite and positive, where an infinite one answered `NaN` moments (`test/stats.test.ts`). A refusal names the function the caller called, not a helper beneath it: `erf`, `normalCdf`, `logBetaPdf`, the evidence ceilings, `expectedLogE`, `expectedLogEExact`, `samplesForEvidence` and `mcnemarSamplesForEvidence` check their own arguments before `gammaP`, `logGamma`, `twoSamplePriors`, `twoSampleLogE`, `evidenceCeilingLogE` or `pairedDiscordance` runs, and `betaCredibleInterval` and `betaMassBetween` check the posterior's shapes before `betaQuantile` or `ibeta` sees them (`test/exports.test.ts`). `groupByCluster`, `clusterRobustMean`, `randomEffectsMean`, `clusteredEffect` and `clusterKeyDiagnostic` refuse a non-finite value in their own names through one internal grouping step, and `clusteredEffect` checks its `level` before `clusterRobustMean` does (#137, `test/exports.test.ts`). `clusterKeyDiagnostic` also refuses two groupings whose values differ, in any order, where it compared only their lengths (#169, `test/cluster.test.ts`). The naive `iidMean` refuses a value that is not finite, as the clustered estimators already did through `groupByCluster`, where it used to answer `NaN` bounds (`test/cluster.test.ts`).
- **Every number is reproducible.** Figures in the README, doc comments and commit messages must come from something in `test/` (`CONTRIBUTING.md`, "Numbers in prose"). `test/readme.test.ts` runs every README example and asserts its output. See [[development/testing]].
- **No runtime dependencies.** CI packs the tarball, installs it in a scratch project and fails if more than two packages resolve (`.github/workflows/ci.yml`). See [[development/ci]].
- **Counts in, statistics out.** A runner, graders, a baseline store, CI adapters and a CLI are explicitly not planned (`ROADMAP.md`, "Not planned").

## Error codes

`PeeksafeErrorCode` in `src/errors.ts` lists exactly the codes `src/` throws: `PEEKSAFE_E_CONFIG`, `PEEKSAFE_E_CASE_DUPLICATE`, `PEEKSAFE_E_SUITE_EMPTY`, `PEEKSAFE_E_BASELINE_MISSING` and `PEEKSAFE_E_STAT_DOMAIN`. The prototype's store, harness and runner codes were removed before the first release, and `test/exports.test.ts` fails if a listed code has no `new PeeksafeError('<code>'` in `src/`. Adding a code means throwing it. It also means a row in the README table under "What it refuses to do": `test/readme.test.ts` fails if the table misses a declared code or names one the type does not declare (#200).
