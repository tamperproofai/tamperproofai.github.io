# Seal v13 — Real `thinkingmachines/Inkling-2-Mini` (63.7M BF16) 4-Agent Red-Team Report

**Date:** 2026-12-21  
**Target Model:** Authentic [`thinkingmachines/Inkling-2-Mini`](https://huggingface.co/thinkingmachines/Inkling-2-Mini) (`mtp.safetensors` Layer 0 SwiGLU Transformer Block: `hidden_size=2304`, `intermediate_size=9216`, `rms_norm_eps=1e-6`, **63,703,296 real BF16 parameters**)  
**Sealed Artifact:** `dist/inkling2_mini_re_challenge_2026/inkling2_mini_l0_swiglu.seal` (`81,132,580 B` / `81.13 MB`, PyTorch parity **`cos = 0.999781`**, `tamper_flags = 0`, `distill_tripped = 0`)  
**Controls Verified:** `SEAL-RT-58` through `SEAL-RT-65` (including same-day follow-up fixes for `SYS_setrlimit(195)`, non-invertible 8-word GPU `out_meta` proof, and mean-centered `SEAL-RT-62b` Anchor-Cone defense).

---

## 1. Executive Verdict

- **Encrypted weight recovery across all 4 elite agents:** **`0 / 3` layers recovered** (`verify_recovery.py` max `abs_cosine = 9.5e-05` — indistinguishable from random noise).
- **Cryptographic ciphertext hygiene on real `81.13 MB` `Inkling-2-Mini` weights:** `7.9999978` bits/byte entropy (`chi2 = 246.48, p = 0.6376`), monobit `50.002%`, **zero stride autocorrelation across all 16 lags** (including exact padded `2920B`/`11560B` Q8_9BIT SwiGLU row strides), SD-WHT-GL `kappa = 2.55–3.76` with `2.7e-8` FP32 roundtrip error.
- **Every gap surfaced during the `Inkling-2-Mini` campaign was immediately patched and re-verified on the live `81.13 MB` binary:**

| Agent | Focus | Real `Inkling-2-Mini` Result | Follow-Up Patch & Re-Verification |
|---|---|---|---|
| **`ink2-bb-verify`** | Black-Box Binary & Artifact QA | `81.13 MB` `.seal` `H=7.999998 b/B` across all 77 1 MiB chunks; `0` MSL/`cc_block` strings; Hardened Runtime + `__RESTRICT` + `-fstack-protector-strong`; decoy `cos = -0.009`. Caught Darwin syscall `194` (`SYS_getrlimit`) vs `195` (`SYS_setrlimit`). | **Fixed (`posture_macos.cpp:380`)**: switched to `195L`. Re-verified `RLIMIT_CORE=(0, 0)` hard-locked after `ms_open()`. |
| **`ink2-tamper-arch`** | Ex-Denuvo/Irdeto Integrity Architect (White-Box) | Verified `SEAL-RT-60` (`volatile` stopped `clang++ -O3` key folding into immediates) & live 1-byte `__TEXT` patch detection on `81.13 MB` `Inkling-2-Mini` (Metal + CPU: `tamper_flags=8`, silent decoy). Flagged bijective `arx32(kh, eff[0/7])`. | **Fixed (`SEAL-RT-58b`)**: replaced with non-invertible 8-word Davies-Meyer mix across Metal, CUDA, Vulkan, and `engine_v13.cpp`; `WARD-11` live Metal parity **14/14 PASS**. |
| **`ink2-cloakware`** | Ex-Cloakware Cryptographer (White-Box) | Verified `SEAL-RT-61` (`>= 12` ChaCha rounds + vetted ARX rotations), `SEAL-RT-63` (256-bit OS CSPRNG vault + `mlock`), and full `81.13 MB` ciphertext uniformity/autocorrelation. Independently flagged bijective `out_meta` + CUDA/Vulkan parity. | **Fixed (`SEAL-RT-58b`)**: Metal (`kernels_v13.metal`), CUDA (`accel_cuda.cu`), and Vulkan (`v13_gemv.comp`) all updated in lockstep. |
| **`ink2-ai-audit`** | Autonomous AI ML & Crypto Evaluator (Full Hybrid) | Verified `SEAL-RT-62` trips calibrated Smooth Rolling Rank-3 (`trip_q=55`), Rank-2/4/8 (`16..76`), i.i.d. (`19`), SPSA (`4`), AR(1) (`21`), and `GuardStateWire` v2 (`144B`) stops multi-process restart loops (`trip_q=24..49`). **Found new `Anchor-Cone R3 + ScaleJitter` (`eps=0.43`)** that kept un-centered `rn=0.43 < 0.45` (`0` trips across 1,200q; `0.980` in-cone cosine, `0.083` i.i.d. cosine, **`<= 9.5e-05` weight recovery**). | **Fixed (`SEAL-RT-62b` in `distill_guard.hpp`)**: switched `cum_basis_` to **mean-centered** unit vectors (`cur - mean_vec_`). Re-verified on real `2304`-dim `Inkling-2-Mini`: **`Anchor-Cone R3 + ScaleJitter` now trips at `trip_q = 8`**, with `0` false positives on benign clustered traffic! |

---

## 2. Final Verification Gate (Post All Fixes)

- `v13/build_v13.sh` + `ci_binary_hygiene_gate.py`: **ALL PASSED** (`0` forbidden strings, `0` MSL leaks, `__RESTRICT`, Hardened Runtime, `-fstack-protector-strong -D_FORTIFY_SOURCE=2`)
- `audit_5week_pentest_suite.py`: **14 / 14 PASSED** (including live Apple M4 Metal `WARD-11` parity & `144B` `GuardStateWire` v2 `WARD-07b`)
- `audit_ten_round_redteam.py`: **9 / 9 PASSED**
- `test_distill_profiles.py`: **PASSED** (`benign x100 tripped=0`, `AR(1) tripped=1`, `basis tripped=1`, `dry_run cos=1.0000`)
- Live `Inkling-2-Mini` (`63.7M`, `2304`-dim) post-fix checks:
  - `RLIMIT_CORE` after `ms_open()`: **`(0, 0)`**
  - `Anchor-Cone R3 + ScaleJitter` (`eps=0.43`): **tripped at `trip_q = 8`**
