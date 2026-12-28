/* ==========================================================================
   Seal Docs — Static Search Index
   Paths are rootless relative to docs root; resolved via body[data-root]
   so links work identically on docs.tamperproof.io and tamperproof.io/docs/.
   ========================================================================== */

window.SEAL_DOCS_INDEX = [
  /* Top-level 10 pages */
  {
    title: "Overview",
    section: "Get Started",
    path: "",
    description: "Cryptographic AI model protection for ONNX, Safetensors/HuggingFace, GGUF, and native fused LLMs.",
    keywords: ["seal", "overview", "home", "white-box", "model protection", "drm", "onnx", "safetensors", "gguf"]
  },
  {
    title: "Quickstart",
    section: "Get Started",
    path: "quickstart/",
    description: "Compile an ONNX, Safetensors, or GGUF model into a .seal package and run protected inference in minutes.",
    keywords: ["quickstart", "install", "seal compile", "seal run", "onnx", "safetensors", "gguf"]
  },
  {
    title: "Architecture",
    section: "Get Started",
    path: "concepts/architecture/",
    description: "How Seal protects model weights at rest and in memory across Native Fused and Universal execution backends.",
    keywords: ["architecture", "how it works", "pipeline", "native fused", "universal", "aead", "in-memory protection"]
  },
  {
    title: "Universal Formats (ONNX, Safetensors/HF, GGUF)",
    section: "Model Formats & Guides",
    path: "formats/",
    description: "Format support matrix, automatic backend dispatch, pickle rejection policy, and quantization modes.",
    keywords: ["formats", "onnx", "safetensors", "huggingface", "hf://", "gguf", "pickle", "q8", "q4", "f32"]
  },
  {
    title: "Deployment Tiers & Hardware",
    section: "Model Formats & Guides",
    path: "guides/deployments/",
    description: "Cloud, on-premise, air-gapped, edge/Jetson, hardware security elements (Apple SEP, TPM 2.0, HSM), and A/B updates.",
    keywords: ["deployments", "air-gap", "tpm", "hsm", "apple sep", "hwid", "jetson", "edge", "export-hwid-req", "import-license", "ab-update"]
  },
  {
    title: "CLI Reference",
    section: "Reference",
    path: "reference/cli/",
    description: "Complete reference for seal compile, seal run, publish, push, export-hwid-req, import-license, and ab-update.",
    keywords: ["cli", "seal compile", "seal run", "flags", "--backend", "--quant", "--group-size", "--info", "--benchmark", "exit codes"]
  },
  {
    title: "SDK & Runtime Integrations",
    section: "Reference",
    path: "reference/sdk/",
    description: "Python (seal), Rust (seal-rs), and C (seal.h) SDKs, plus ONNX Runtime (com.seal) and GGML integrations.",
    keywords: ["sdk", "python", "rust", "seal-rs", "c", "seal.h", "com.seal", "ort", "onnx runtime", "ggml"]
  },
  {
    title: ".seal Package Overview",
    section: "Reference",
    path: "reference/containers/",
    description: "High-level overview of the .seal package format, automatic backend dispatch, quantization footprint, and hardware binding.",
    keywords: ["package", "containers", ".seal", "native fused", "universal onnx", "universal gguf", "hardware binding"]
  },
  {
    title: "Threat Model, Ring-0 & PQC",
    section: "Security",
    path: "security/threat-model/",
    description: "Honest threat model, execution tiers, Ring-0 kernel boundaries, and ML-KEM-768 / ML-DSA-65 hybrid post-quantum cryptography.",
    keywords: ["threat model", "security", "ring-0", "pqc", "post-quantum", "ml-kem-768", "ml-dsa-65", "anti-distillation", "tee"]
  },
  {
    title: "Verification & Benchmarks",
    section: "Security",
    path: "security/verification/",
    description: "Verified GPU/CPU benchmarks, 5/5 multi-format numerical parity results, automated security audits, and reproducibility.",
    keywords: ["verification", "benchmarks", "parity", "audits", "reproducibility", "latency", "memory", "overhead"]
  },

  /* Key section entries */
  {
    title: "seal compile",
    section: "CLI Reference",
    path: "reference/cli/#seal-compile",
    description: "Compile ONNX, Safetensors/HF, or GGUF models into encrypted .seal packages.",
    keywords: ["seal compile", "--backend", "--quant", "--group-size", "--task", "--sealed-hwid-bound"]
  },
  {
    title: "seal run",
    section: "CLI Reference",
    path: "reference/cli/#seal-run",
    description: "Automatically dispatch and run protected .seal packages across Native Fused, ONNX, and GGUF backends.",
    keywords: ["seal run", "--input-npy", "--output-npy", "--forward-llm", "--benchmark", "--lease-url", "--license", "--accel"]
  },
  {
    title: "SDK Lifecycle (Python, Rust & C)",
    section: "SDK & Integrations",
    path: "reference/sdk/#sdk-lifecycle",
    description: "Load, run, and close protected .seal packages using the Python, Rust, and C SDKs.",
    keywords: ["sdk", "lifecycle", "python", "rust", "seal.h", "load", "generate", "infer"]
  },
  {
    title: "ONNX Runtime & GGML Integrations",
    section: "SDK & Integrations",
    path: "reference/sdk/#runtime-integrations",
    description: "Drop-in ONNX Runtime custom operator domain (com.seal) and GGML protected backend integration.",
    keywords: ["com.seal", "ort", "onnx runtime", "ggml", "custom op"]
  },
  {
    title: "Pickle Rejection Policy",
    section: "Universal Formats",
    path: "formats/#pickle-policy",
    description: "Why unsafe pickle formats (.pt, .pth, .pkl, .pickle, legacy .bin) are rejected by the Seal compiler.",
    keywords: ["pickle", ".pt", ".pth", ".pkl", ".bin", "arbitrary code execution", "safetensors"]
  },
  {
    title: "Native Fused vs. Universal Backends",
    section: "Architecture",
    path: "concepts/architecture/#universal-vs-native",
    description: "Comparing Native Fused LLM protection with Universal ONNX and Universal GGUF execution boundaries.",
    keywords: ["native fused", "universal", "onnx", "gguf", "activation boundary"]
  },
  {
    title: "Hardware Security Elements",
    section: "Deployments",
    path: "guides/deployments/#hardware-security-elements",
    description: "Hardware-backed key binding with Apple SEP, TPM 2.0, Android StrongBox, and PKCS#11 HSMs.",
    keywords: ["hse", "apple sep", "tpm 2.0", "strongbox", "hsm", "hardware"]
  },
  {
    title: "Permanent Air-Gap Deployment (Modes A, B & C)",
    section: "Deployments",
    path: "guides/deployments/#air-gap-modes",
    description: "Offline HWID binding via export-hwid-req, import-license, and zero-network deployment modes.",
    keywords: ["air-gap", "offline", "mode a", "mode b", "mode c", "export-hwid-req", "import-license"]
  },
  {
    title: "Safe A/B Runtime Updates",
    section: "Deployments",
    path: "guides/deployments/#safe-ab-updates",
    description: "Canary rollout and atomic rollback using seal ab-update.",
    keywords: ["ab-update", "canary", "rollback", "ota", "runtime update"]
  },
  {
    title: "Ring-0 Boundaries",
    section: "Threat Model",
    path: "security/threat-model/#ring0-boundaries",
    description: "Honest security boundaries under Ring-0 kernel compromise and how HSEs and TEEs complement Seal.",
    keywords: ["ring-0", "kernel", "tee", "hse", "threat model", "boundaries"]
  },
  {
    title: "Post-Quantum Hybrid (ML-KEM-768 / ML-DSA-65)",
    section: "Threat Model",
    path: "security/threat-model/#post-quantum",
    description: "Hybrid post-quantum key encapsulation (ML-KEM-768) and signatures (ML-DSA-65).",
    keywords: ["pqc", "post-quantum", "ml-kem-768", "ml-dsa-65", "hybrid"]
  },
  {
    title: "Verified Performance Benchmarks",
    section: "Verification",
    path: "security/verification/#benchmarks",
    description: "Apple Silicon Metal, NVIDIA CUDA, and CPU latency and fidelity benchmarks.",
    keywords: ["benchmarks", "metal", "cuda", "a100", "m4", "perplexity", "latency"]
  },
  {
    title: "Multi-Format 5/5 Parity Matrix",
    section: "Verification",
    path: "security/verification/#multi-format-parity",
    description: "5/5 numerical parity results across ONNX, Safetensors/HF, and GGUF architectures.",
    keywords: ["parity", "5/5", "numerical", "onnx", "safetensors", "gguf"]
  }
];
