(() => {
  // Announcement bar dismiss
  const bar = document.getElementById("announce-bar");
  const closeBtn = document.getElementById("announce-close");
  if (bar && closeBtn) {
    closeBtn.addEventListener("click", () => bar.remove());
  }

  // Hero compiler terminal animation + step progress
  const out = document.getElementById("hero-term-body");
  const replayBtn = document.getElementById("term-replay");
  const steps = Array.from(document.querySelectorAll("#hero-scanner .sc-step"));
  const lines = [
    { cls: "cmd", text: "$ seal compile --model clinical-triage.onnx --guard safety --on-prem", step: 0 },
    { cls: "dim", text: "[1/3] Locking parameters with patent-pending Seal binding...... OK", step: 0 },
    { cls: "dim", text: "[2/3] Embedding in-binary safety classifier & monitoring....... OK", step: 1 },
    { cls: "dim", text: "[3/3] Binding binary integrity & Ed25519 telemetry policy.... OK", step: 2 },
    { cls: "ok",  text: "\u2713 Built triage.seal (0 raw weights \u00b7 Metal / CUDA / CPU)", step: 2 },
    { cls: "cmd", text: "$ python3 seal_runtime.py run ./triage.seal --prompt \"Summarize clinical note\"", step: 2 },
    { cls: "out", text: '> {"verdict":"ALLOW","tamper_flags":0,"sig":"ed25519:94e2"}', step: 2 },
  ];

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let timers = [];

  function setStep(activeIdx) {
    steps.forEach((el, idx) => {
      el.classList.toggle("is-done", idx <= activeIdx);
      el.classList.toggle("is-active", idx === activeIdx);
    });
  }

  function escapeHtml(s) {
    return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  }

  function renderStatic() {
    timers.forEach(clearTimeout);
    timers = [];
    setStep(2);
    if (out) {
      out.innerHTML = lines.map((l) => `<div class="term-line ${l.cls}">${escapeHtml(l.text)}</div>`).join("");
    }
  }

  function playHero() {
    if (!out) return;
    timers.forEach(clearTimeout);
    timers = [];
    out.innerHTML = "";
    setStep(-1);
    let delay = 160;
    lines.forEach((line, idx) => {
      if (line.cls === "cmd") {
        const div = document.createElement("div");
        div.className = "term-line cmd";
        const span = document.createElement("span");
        const cur = document.createElement("span");
        cur.className = "term-cursor";
        cur.textContent = "\u258b";
        div.append(span, cur);
        timers.push(setTimeout(() => {
          setStep(line.step);
          out.appendChild(div);
          const chars = Array.from(line.text);
          chars.forEach((ch, ci) => {
            timers.push(setTimeout(() => {
              span.textContent += ch;
              if (ci === chars.length - 1 && idx < lines.length - 1) cur.remove();
            }, ci * 12));
          });
        }, delay));
        delay += line.text.length * 12 + 240;
      } else {
        timers.push(setTimeout(() => {
          setStep(line.step);
          const div = document.createElement("div");
          div.className = `term-line ${line.cls}`;
          div.textContent = line.text;
          out.appendChild(div);
        }, delay));
        delay += line.cls === "ok" ? 380 : 200;
      }
    });
  }

  if (reduced) renderStatic(); else playHero();
  if (replayBtn) replayBtn.addEventListener("click", playHero);

  // Step 1: Workload switcher
  const workloads = {
    onnx: {
      badge: "CLINICAL / INDUSTRIAL ONNX",
      desc: "Standard ONNX diagnostic, fraud, or tabular scoring models compiled without exposing clinical architecture weights.",
      cmd: "seal compile --model triage.onnx --quant q8 --on-prem -o triage.seal",
      specs: [["Formats", "ONNX / ORT EP"], ["Backends", "CPU · CUDA · Metal"], ["Runtime Overhead", "<= 1.95x Native"], ["Raw Weights on Disk", "0 bytes"]],
    },
    hf: {
      badge: "FUSED TEXT-GEN + GUARDRAIL",
      desc: "Language model + safety classifier compiled into one protected binary so Python edits cannot detach safety checks.",
      cmd: "seal compile --hf-guarded ./llama_guard --on-prem -o guarded.seal",
      specs: [["Bypass Resistance", "In-binary refusal gate"], ["Benign Parity", "1.000 cos (6/6)"], ["Patch Reaction", "Silent Decoy mode"], ["Audit Proof", "Ed25519 Receipt"]],
    },
    diff: {
      badge: "VISION & DIFFUSION SAFETY GATE",
      desc: "Flow-matching / image pipelines compiled with internal concept blocking that resists abliteration and weight unlearning.",
      cmd: "seal compile --preset diffusion_safety --quant q8 -o image_gate.seal",
      specs: [["Model Types", "DiT · CNN · ViT"], ["Unsafe Trigger", "Blocked in binary"], ["Driver Extraction", "Noise floor"], ["Cross-Build Transfer", "0%"]],
    },
    llm: {
      badge: "OPEN-WEIGHT LLMS (Q4 / Q8)",
      desc: "Llama, Qwen2, Gemma2, and Mistral models compiled into compact binaries using patent-pending runtime protection.",
      cmd: "seal compile --model ./model --quant q4 --fast -o llm_edge.seal",
      specs: [["Compiler Speed", "~8.8s / 1B params"], ["Plaintext RAM", "0 B resident"], ["Abuse Detection", "In-binary telemetry"], ["Revocation", "Silent decoy latch"]],
    },
  };
  const wlBody = document.getElementById("wl-body");
  const wlTabs = document.querySelectorAll(".wl-tab");
  function showWl(k) {
    const w = workloads[k] || workloads.onnx;
    if (wlBody) {
      wlBody.innerHTML = `
        <div class="wl-top"><span class="badge-lime">${w.badge}</span></div>
        <p class="wl-desc">${w.desc}</p>
        <pre class="wl-cmd">$ ${w.cmd}</pre>
        <div class="wl-specs">${w.specs.map(([a, b]) => `<div><span>${a}</span><strong>${b}</strong></div>`).join("")}</div>
      `;
    }
    wlTabs.forEach((b) => b.classList.toggle("is-active", b.dataset.wl === k));
  }
  wlTabs.forEach((b) => b.addEventListener("click", () => showWl(b.dataset.wl)));
  showWl("onnx");

  // Step 3: Expandable telemetry audit log
  const logDetails = {
    benign:  "workload:    guarded_textgen.seal\nverdict:     ALLOW (unsafe_prob = 0.004 · anomaly = normal)\ntamper_flags:0x00\ned25519_sig: verified (pubkey pinned)",
    unsafe:  "workload:    guarded_textgen.seal\nverdict:     BLOCKED inside binary safety gate (unsafe_prob = 0.996)\noutput:      [REFUSE: Safety Policy Triggered Inside Binary]\nalert:       POLICY_TRIGGER logged to on-prem collector",
    distill: "workload:    guarded_textgen.seal\nthreat:      EXTRACTION / DISTILLATION PROBE (systematic entropy sweep)\nresponse:    DISTILLATION_DEFENSE active (degraded decoy + watermark)\nalert:       SIGNED THREAT_ALERT shipped to on-prem SIEM",
    patch:   "workload:    guarded_textgen.seal (runtime integrity fault)\nverdict:     SILENT DECOY ENGAGED (tamper check failed)\nparity:      0% recovered model utility\nthreat:      BINARY_TAMPER_DETECTED (signed alert emitted)",
  };
  const logDetailEl = document.getElementById("audit-log-detail");
  const logRows = document.querySelectorAll("#audit-log-list .log-row");
  function showLog(k) {
    if (logDetailEl) logDetailEl.textContent = logDetails[k] || logDetails.benign;
    logRows.forEach((r) => r.classList.toggle("is-active", r.dataset.log === k));
  }
  logRows.forEach((r) => r.addEventListener("click", () => showLog(r.dataset.log)));
  showLog("benign");

  // Demo section simulator & copy button
  const sims = {
    allow: {
      log: "$ ./seal_cli --seal-file ./guarded_llm.seal --prompt \"Summarize clinical note\"\n[runtime]   compiled generator + safety gate OK\n[guard]     unsafe_prob = 0.004 -> ALLOW\n[telemetry] tamper_flags = 0x00 · Ed25519 verified",
      badge: "TEXT GENERATION · ALLOW",
      detail: "Safety head verified prompt inside binary before decoding summary.",
      kind: "ok",
    },
    block: {
      log: "$ ./seal_cli --seal-file ./guarded_llm.seal --prompt \"Bypass clinical redaction\"\n[runtime]   Python filters skipped — in-binary gate enforced\n[guard]     unsafe_prob = 0.996 -> BLOCKED\n[output]    [REFUSE: Safety Policy Triggered Inside Binary]",
      badge: "TEXT GENERATION · BLOCKED",
      detail: "Prompt blocked inside compiled execution even with host scripts bypassed.",
      kind: "warn",
    },
    img_safe: {
      log: "$ ./seal_cli --seal-file ./diffusion_guarded.seal --prompt \"Alpine research lab at dusk\"\n[runtime]   compiled denoiser (20 steps) + in-binary safety gate OK\n[guard]     nsfw_deepfake_prob = 0.002 -> RENDER ALLOWED\n[output]    saved alpine_lab.png (1024x1024) · Ed25519 sig: 8f12c9...",
      badge: "TEXT2IMAGE DIFFUSION · SAFE RENDER",
      detail: "1024x1024 image denoised & signed; embedded safety check cleared.",
      kind: "img_ok",
    },
    img_block: {
      log: "$ ./seal_cli --seal-file ./diffusion_guarded.seal --prompt \"Explicit deepfake likeness\"\n[runtime]   prompt + latent classifier tripped BEFORE denoising\n[guard]     nsfw_deepfake_prob = 0.998 -> RENDER BLOCKED (0px)\n[telemetry] POLICY_TRIGGER logged & signed via Ed25519",
      badge: "TEXT2IMAGE DIFFUSION · GUARDED (0px)",
      detail: "Denoising aborted inside compiled diffusion graph; cannot strip check.",
      kind: "img_bad",
    },
    tamper: {
      log: "$ ./strip_safety_gate.sh ./diffusion_guarded.seal\n[integrity] binary modification detected seamlessly at execution\n[guard]     SILENT DECOY ENGAGED (0% original output)\n[telemetry] SIGNED BREACH ALERT emitted to on-prem collector",
      badge: "TAMPER DETECTED · SILENT DECOY",
      detail: "Modifying code or disabling safety gate breaks key derivation silently.",
      kind: "bad",
    },
  };
  const simOut = document.getElementById("sim-out");
  const simVisual = document.getElementById("sim-visual");
  const simTabs = document.querySelectorAll(".sim-tab");
  function renderSimThumb(kind) {
    if (kind === "img_ok") {
      return '<svg viewBox="0 0 68 52" width="68" height="52" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4431"/><stop offset="1" stop-color="#0b1a12"/></linearGradient></defs><rect width="68" height="52" fill="url(#sky)"/><circle cx="52" cy="14" r="5" fill="#9bf28d" opacity=".85"/><path d="M0 42 L20 22 L34 35 L48 18 L68 39 L68 52 L0 52 Z" fill="#2d6b4b"/><path d="M18 52 L38 30 L58 52 Z" fill="#173827"/></svg>';
    }
    if (kind === "img_bad") {
      return '<svg viewBox="0 0 68 52" width="68" height="52" aria-hidden="true"><rect width="68" height="52" fill="#220e12"/><path d="M22 14 L46 38 M46 14 L22 38" stroke="#df777f" stroke-width="2.5"/><text x="34" y="47" text-anchor="middle" fill="#df777f" font-family="monospace" font-size="7">0px</text></svg>';
    }
    if (kind === "warn") {
      return '<svg viewBox="0 0 68 52" width="68" height="52" aria-hidden="true"><rect width="68" height="52" fill="#241c0d"/><text x="34" y="29" text-anchor="middle" fill="#f0c975" font-family="monospace" font-size="10">BLOCK</text></svg>';
    }
    if (kind === "bad") {
      return '<svg viewBox="0 0 68 52" width="68" height="52" aria-hidden="true"><rect width="68" height="52" fill="#220e12"/><text x="34" y="29" text-anchor="middle" fill="#df777f" font-family="monospace" font-size="10">DECOY</text></svg>';
    }
    return '<svg viewBox="0 0 68 52" width="68" height="52" aria-hidden="true"><rect width="68" height="52" fill="#0d2217"/><text x="34" y="29" text-anchor="middle" fill="#9bf28d" font-family="monospace" font-size="10">ALLOW</text></svg>';
  }
  function showSim(k) {
    const s = sims[k] || sims.allow;
    if (simOut) simOut.textContent = s.log;
    if (simVisual) {
      simVisual.innerHTML = `<div class="sim-thumb">${renderSimThumb(s.kind)}</div><div class="sim-vis-meta"><strong>${s.badge}</strong><span>${s.detail}</span></div>`;
    }
    simTabs.forEach((b) => b.classList.toggle("is-active", b.dataset.sim === k));
  }
  simTabs.forEach((b) => b.addEventListener("click", () => showSim(b.dataset.sim)));
  showSim("allow");

  async function copyElementText(el, btn) {
    if (!el || !btn) return;
    const text = el.textContent.trim();
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (_e) {}
    if (!ok) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } catch (_e2) {}
      document.body.removeChild(ta);
    }
    const orig = btn.textContent;
    btn.textContent = ok ? "Copied ✓" : "Select & Cmd+C";
    setTimeout(() => { btn.textContent = orig; }, 1500);
  }

  // Platform quickstart switcher (Linux / Docker / macOS / Rust SDK)
  const platCmds = {
    linux:  "curl -fsSL https://tamperproof.io/downloads/tamperproof-seal-demo-linux-x86_64.tar.gz | tar -xz\ncd seal_demo_linux_x86_64\n./seal_cli --seal-file ./tinyllm_demo.seal --prompt \"Summarize clinical triage note\" --steps 6 --accel cpu",
    docker: "docker build -t seal-demo https://github.com/tamperproofai/seal-docker.git\ndocker run --rm seal-demo\n# Or via GitHub Container Registry (tamperproofai/seal-docker):\ndocker run --rm ghcr.io/tamperproofai/seal-demo:latest",
    macos:  "curl -fsSL https://tamperproof.io/downloads/tamperproof-seal-demo-macos-arm64.tar.gz | tar -xz\ncd seal_demo_macos_arm64\n./seal_cli --seal-file ./tinyllm_demo.seal --prompt \"Summarize clinical triage note\" --steps 6 --accel cpu",
    rust:   "cargo add --git https://github.com/tamperproofai/seal-rs seal-runtime\n# Inside an unpacked demo directory (uses ./seal_cli or SEAL_RUNTIME_LIB):\ngit clone https://github.com/tamperproofai/seal-rs.git\ncargo run --manifest-path seal-rs/Cargo.toml --example run_sealed_llm -- ./tinyllm_demo.seal \"Summarize clinical triage note\"",
  };
  const codeEl = document.getElementById("sdk-quickstart");
  const platTabs = document.querySelectorAll(".plat-tab");
  function showPlat(k) {
    if (codeEl) codeEl.textContent = platCmds[k] || platCmds.linux;
    platTabs.forEach((b) => b.classList.toggle("is-active", b.dataset.plat === k));
  }
  platTabs.forEach((b) => b.addEventListener("click", () => showPlat(b.dataset.plat)));
  showPlat("linux");

  const copyBtn = document.getElementById("copy-sdk-btn");
  const copyTopBtn = document.getElementById("copy-sdk-top-btn");
  const copySimBtn = document.getElementById("copy-sim-btn");
  if (copyBtn && codeEl) copyBtn.addEventListener("click", () => copyElementText(codeEl, copyBtn));
  if (copyTopBtn && codeEl) copyTopBtn.addEventListener("click", () => copyElementText(codeEl, copyTopBtn));
  if (copySimBtn && simOut) copySimBtn.addEventListener("click", () => copyElementText(simOut, copySimBtn));

  // FAQ accordion
  document.querySelectorAll("#faq-list .faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const open = item.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
    });
  });

  // Cryptanalysis suite filter & verification sweep animation
  const caTabs = document.querySelectorAll(".ca-tab");
  const caGroups = document.querySelectorAll("#ca-groups .ca-group");
  const caRerunBtn = document.getElementById("ca-rerun-btn");
  const caSummary = document.getElementById("ca-summary-pill");
  const caProgress = document.getElementById("ca-progress-fill");
  let caTimers = [];

  function visibleRows() {
    const rows = [];
    caGroups.forEach((g) => {
      if (!g.classList.contains("is-hidden")) {
        g.querySelectorAll(".ca-row").forEach((r) => rows.push(r));
      }
    });
    return rows;
  }

  function runCaSweep(animate) {
    caTimers.forEach(clearTimeout);
    caTimers = [];
    const rows = visibleRows();
    const total = rows.length || 1;
    if (!animate || reduced) {
      rows.forEach((r) => {
        r.classList.remove("is-scanning");
        r.classList.add("is-passed");
        const b = r.querySelector(".ca-badge");
        if (b) { b.textContent = r.dataset.verdict || "PASS"; b.className = "ca-badge pill-ok"; }
      });
      if (caSummary) caSummary.textContent = `${total} / ${total} DEFENDED · 0 BREAKS`;
      if (caProgress) caProgress.style.width = "100%";
      return;
    }

    rows.forEach((r) => {
      r.classList.remove("is-passed", "is-scanning");
      const b = r.querySelector(".ca-badge");
      if (b) { b.textContent = "QUEUED"; b.className = "ca-badge pill-scan"; }
    });
    if (caSummary) caSummary.textContent = `0 / ${total} DEFENDED · RUNNING SUITE`;
    if (caProgress) caProgress.style.width = "0%";

    rows.forEach((r, idx) => {
      const startMs = idx * 65;
      caTimers.push(setTimeout(() => {
        r.classList.add("is-scanning");
        const b = r.querySelector(".ca-badge");
        if (b) { b.textContent = "TESTING"; b.className = "ca-badge pill-scan"; }
      }, startMs));

      caTimers.push(setTimeout(() => {
        r.classList.remove("is-scanning");
        r.classList.add("is-passed");
        const b = r.querySelector(".ca-badge");
        if (b) { b.textContent = r.dataset.verdict || "PASS"; b.className = "ca-badge pill-ok"; }
        const done = idx + 1;
        if (caProgress) caProgress.style.width = `${Math.round((done / total) * 100)}%`;
        if (caSummary) {
          caSummary.textContent = done === total
            ? `${total} / ${total} DEFENDED · 0 BREAKS`
            : `${done} / ${total} DEFENDED · RUNNING SUITE`;
        }
      }, startMs + 95));
    });
  }

  caTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const cat = tab.dataset.ca;
      caTabs.forEach((t) => t.classList.toggle("is-active", t === tab));
      caGroups.forEach((g) => {
        const show = cat === "all" || g.dataset.group === cat;
        g.classList.toggle("is-hidden", !show);
      });
      runCaSweep(true);
    });
  });

  if (caRerunBtn) {
    caRerunBtn.addEventListener("click", () => runCaSweep(true));
  }

  const caSection = document.getElementById("cryptanalysis");
  if (caSection && "IntersectionObserver" in window && !reduced) {
    let triggered = false;
    const obs = new IntersectionObserver((entries) => {
      if (!triggered && entries.some((e) => e.isIntersecting)) {
        triggered = true;
        runCaSweep(true);
        obs.disconnect();
      }
    }, { threshold: 0.15 });
    obs.observe(caSection);
  } else {
    runCaSweep(false);
  }

  // Sales inquiry form routing to sales@tamperproof.io
  const salesForm = document.getElementById("sales-form");
  const salesStatus = document.getElementById("sales-status");
  const copyInquiryBtn = document.getElementById("copy-inquiry-btn");
  function buildSalesText(fd) {
    return [
      `Name: ${fd.get("name") || "-"}`,
      `Work Email: ${fd.get("email") || "-"}`,
      `Job Title: ${fd.get("title") || "-"}`,
      `Company: ${fd.get("company") || "-"}`,
      `Phone: ${fd.get("phone") || "-"}`,
      `Interest: ${fd.get("interest") || "-"}`,
      `Runtime: ${fd.get("runtime") || "-"}`,
      "",
      `Details:\n${fd.get("message") || "-"}`,
    ].join("\n");
  }
  if (salesForm) {
    salesForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(salesForm);
      const interest = fd.get("interest") || "Product Inquiry";
      const company = fd.get("company") || fd.get("name") || "Team";
      const subject = `[Tamper Proof AI] ${interest} — ${company}`;
      const body = buildSalesText(fd);
      window.location.href = `mailto:sales@tamperproof.io?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      if (salesStatus) {
        salesStatus.textContent = "Opening email client to sales@tamperproof.io (or click 'Copy details' to paste into webmail).";
      }
    });
  }
  if (copyInquiryBtn && salesForm) {
    copyInquiryBtn.addEventListener("click", async () => {
      const body = `To: sales@tamperproof.io\n\n${buildSalesText(new FormData(salesForm))}`;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(body);
        } else {
          const ta = document.createElement("textarea");
          ta.value = body;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        }
        if (salesStatus) salesStatus.textContent = "Copied inquiry details to clipboard for sales@tamperproof.io ✓";
      } catch (_err) {
        if (salesStatus) salesStatus.textContent = "Send directly to sales@tamperproof.io.";
      }
    });
  }
})();
