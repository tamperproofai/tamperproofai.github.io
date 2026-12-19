# Seal Anti-Tamper Cryptanalysis Audit — Inkling-2-Mini

- **Date Executed (UTC):** `2026-12-19T02:01:18Z`
- **Target Architecture:** `Inkling-2-Mini (Looped Mixture-of-Experts Transformer Architecture)`
- **Result:** `PASS (0 BREAKS FOUND)` (`104.98s` total runtime)

## Static Attacks

| Attack Vector | Measured Outcome | Verdict |
| :--- | :--- | :--- |
| ArrowMatch & Gram Spectrum Alignment | `max cos = 0.01592 (gram 0.10786)` | **BLOCKED** |
| BGE Nullspace & Nonlinear Procrustes Unscrambling | `OOS Procrustes cos = 0.07075` | **BLOCKED** |
| Algebraic Key Inversion & Parameter Memory Dump | `0 / 8 tensors exposed` | **BLOCKED** |
| 2,000-Block Ciphertext DCA & Cross-Build Transfer | `DCA max |r| = 0.07302 · Build A->B cos = 0.02117` | **BLOCKED** |

## Dynamic Attacks

| Attack Vector | Measured Outcome | Verdict |
| :--- | :--- | :--- |
| Sparse MoE Router Dispatch Side-Channel | `Surrogate Top-K = 0.275 (vs 0.25 random)` | **BLOCKED** |
| Looped-Layer 3-Pass GPU Driver OLS Regression | `Pooled Frobenius error = 1.19767 (threshold >= 0.70)` | **BLOCKED** |
| 600-Trace Live Power/CPA & TVLA Timing Attack | `Live CPA |r| = 0.140497 · TVLA |t| = 0.423` | **BLOCKED** |
| Latency & Memory Decoy Side-Channel Oracle | `Latency Welch |t| = 0.414 · RSS Welch |t| = 1.652` | **BLOCKED** |

## Distillation Attacks

| Attack Vector | Measured Outcome | Verdict |
| :--- | :--- | :--- |
| Automated Uniform & Natural Token Stealing Sweep | `Detected at query 25 (0 benign false positives)` | **DETECTED** |
| SPSA & Boundary Perturbation Stealing Probes | `Detected at query 4` | **DETECTED** |
| PEFT / LoRA Adapter Surrogate Recovery (400 Queries) | `Extracted init cos = 0.1771 vs random 0.17162` | **BLOCKED** |
| Refusal / Safety Direction Abliteration Extraction | `Direction cosine = 0.06067 (noise floor)` | **BLOCKED** |
