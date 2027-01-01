/* ==========================================================================
   Seal Docs — Static Search Index (0.4.0 Public Runtime)
   Paths are rootless relative to docs root; resolved via body[data-root]
   so links work identically on docs.tamperproof.io and tamperproof.io/docs/.
   ========================================================================== */

window.SEAL_DOCS_INDEX = [
  /* Top-level pages */
  {
    title: "Overview",
    section: "Get Started",
    path: "",
    description: "Run and verify pre-sealed SEALPKG1 AI models across GGUF LLMs, Safetensors/MLX/PyTorch, and ONNX Runtime.",
    keywords: ["seal", "overview", "home", "sealpkg1", "model protection", "onnx", "safetensors", "gguf", "mlx"]
  },
  {
    title: "60-Second Quickstart",
    section: "Get Started",
    path: "quickstart/",
    description: "Install the Seal 0.4.0 Public Runtime, browse seal models, verify integrity, and serve local LLMs in 60 seconds.",
    keywords: ["quickstart", "install", "seal models", "seal verify", "seal serve", "tiny-aya", "marlin-4b", "smollm2"]
  },
  {
    title: "Architecture (0.4.0 Hybrid Stack)",
    section: "Get Started",
    path: "concepts/architecture/",
    description: "Memory-safe Rust verifier & streaming proxy paired with C++17/Metal/CUDA register-only split-share kernels and SD-WHT basis rotation.",
    keywords: ["architecture", "how it works", "libseal_plugin", "sd-wht", "split shares", "chacha8", "rust", "register-only"]
  },
  {
    title: "Universal Formats (SEALPKG1)",
    section: "Model Formats & Guides",
    path: "formats/",
    description: "Unified SEALPKG1 dispatch across GGUF LLMs, Safetensors (Voice, ASR, Vision, Diffusion), and ONNX Runtime, plus zero-pickle safety.",
    keywords: ["formats", "sealpkg1", "onnx", "safetensors", "huggingface", "hf://", "gguf", "pickle", "SEAL-E102"]
  },
  {
    title: "Local Clients & OpenCode",
    section: "Model Formats & Guides",
    path: "guides/local-clients/",
    description: "Connect OpenCode, Open WebUI, LM Studio, Built-In Web Chat UI, and Python OpenAI clients to seal serve.",
    keywords: ["opencode", "open webui", "lm studio", "chat ui", "openai", "x-seal-receipt", "--hide-thinking", "local clients"]
  },
  {
    title: "Deployment Tiers & Hardware",
    section: "Model Formats & Guides",
    path: "guides/deployments/",
    description: "Zero-phone-home offline mode, online leasing, Apple SEP / TPM 2.0 HSEs, Mode C-Lite Confidential Compute TEEs, and A/B updates.",
    keywords: ["deployments", "air-gap", "--offline", "tpm", "apple sep", "mode c-lite", "sev-snp", "tdx", "seal license", "seal attest", "ab-update"]
  },
  {
    title: "CLI Reference (0.4.0 Public Runtime)",
    section: "Reference",
    path: "reference/cli/",
    description: "Complete reference for seal serve, seal verify, seal models, seal doctor, seal attest, seal license, and seal ab-update.",
    keywords: ["cli", "seal serve", "seal verify", "seal models", "seal doctor", "--json", "--offline", "--hide-thinking", "exit codes"]
  },
  {
    title: "SDK & Runtime Integrations",
    section: "Reference",
    path: "reference/sdk/",
    description: "Two-line Python seal.verify() & seal.load(), verified seal.Client, Rust seal-verified, C ABI, MLX, PyTorch, and ONNX Runtime.",
    keywords: ["sdk", "python", "seal.load", "seal.verify", "seal.Client", "SealVerifiedTransport", "rust", "seal_plugin_abi.h", "com.seal", "mlx"]
  },
  {
    title: "SEALPKG1 Package Overview",
    section: "Reference",
    path: "reference/containers/",
    description: "64-byte SEALPKG1 container header, ChaCha20-Poly1305 AEAD tensor directory, 8.00 b/B split shares, and SHA-256 pinning.",
    keywords: ["package", "containers", "sealpkg1", ".sealpkg", ".seal.gguf", "aead", "sha256", "entropy"]
  },
  {
    title: "Error Codes (SEAL-E###)",
    section: "Reference",
    path: "errors/",
    description: "Deterministic SEAL-E101 through SEAL-E501 error catalog, structured JSON schema v1 envelopes, and exit codes 0, 2, 3, 4, 5.",
    keywords: ["errors", "SEAL-E101", "SEAL-E102", "SEAL-E202", "SEAL-E203", "SEAL-E205", "SEAL-E401", "SEAL-E403", "exit codes"]
  },
  {
    title: "Threat Model, Ring-0 & PQC",
    section: "Security",
    path: "security/threat-model/",
    description: "Kerckhoffs' Principle, Ring-0 boundaries, Hardware Security Elements, Mode C-Lite TEEs, and ML-KEM-768 / ML-DSA-65 hybrid PQC.",
    keywords: ["threat model", "security", "ring-0", "pqc", "post-quantum", "ml-kem-768", "ml-dsa-65", "kerckhoffs", "tee"]
  },
  {
    title: "Benchmarks & Formal Verification",
    section: "Security",
    path: "security/verification/",
    description: "Measured Apple M4 0.4.0 benchmarks (247 tok/s LLM, 11.8x RT Voice, 10.1x RT ASR, <5 ms CLI, 594 us SSE) and 424 Lean 4 theorems.",
    keywords: ["verification", "benchmarks", "lean 4", "formal verification", "424 theorems", "tok/s", "apple m4", "cryptanalysis", "red-team"]
  },

  /* Key section entries */
  {
    title: "seal serve",
    section: "CLI Reference",
    path: "reference/cli/#seal-serve",
    description: "Verify a SEALPKG1 LLM and launch the streaming Rust OpenAI/Web UI receipt supervisor + llama-server.",
    keywords: ["seal serve", "--port", "--max-context", "--reasoning-budget", "--hide-thinking", "--receipt-key-hex", "--lease-url", "--license"]
  },
  {
    title: "seal verify",
    section: "CLI Reference",
    path: "reference/cli/#seal-verify",
    description: "Cryptographically verify SEALPKG1 magic, bounds, Poly1305 AEAD tag, and SHA-256 digest fail-closed.",
    keywords: ["seal verify", "--expected-sha256", "--json", "SEAL-E203", "SEAL-E204"]
  },
  {
    title: "seal models",
    section: "CLI Reference",
    path: "reference/cli/#seal-models",
    description: "List curated public pre-sealed SEALPKG1 demo models on Hugging Face and their short aliases.",
    keywords: ["seal models", "seal list", "tiny-aya", "marlin-4b", "smollm2", "kitten-tts", "cohere-transcribe-nano", "minilm-l6", "vit-safeguarded"]
  },
  {
    title: "Lean 4 Formal Proofs (424 Theorems)",
    section: "Verification",
    path: "security/verification/#formal-verification",
    description: "21 Lean 4 modules proving modular split-share uniformity, counter disjointness, SD-WHT RMSNorm commutation, and parser bounds.",
    keywords: ["lean 4", "theorems", "formal verification", "0 sorry", "sd-wht", "rmsnorm"]
  },
  {
    title: "Safe-Format Policy (Zero Pickle Execution)",
    section: "Universal Formats",
    path: "formats/#pickle-policy",
    description: "Why unsafe pickle formats (.pt, .pth, .pkl) are rejected fail-closed with SEAL-E102.",
    keywords: ["pickle", ".pt", ".pth", ".pkl", "SEAL-E102", "safetensors"]
  },
  {
    title: "Mode C-Lite Confidential Compute",
    section: "Deployments",
    path: "guides/deployments/#confidential-compute",
    description: "Pair commodity Intel TDX or AMD SEV-SNP CPU-TEEs with standard L4/L40S/RTX GPUs at 74%–88% lower cost than H100 CC.",
    keywords: ["mode c-lite", "confidential compute", "tdx", "sev-snp", "l4", "seal attest"]
  },
  {
    title: "Atomic A/B Runtime Updates",
    section: "Deployments",
    path: "guides/deployments/#safe-ab-updates",
    description: "Stage, SHA-256 verify, activate, and atomically roll back libseal_plugin updates using seal ab-update.",
    keywords: ["ab-update", "rollback", "stage", "activate", "runtime update"]
  }
];
