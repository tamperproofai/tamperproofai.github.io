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
    { cls: "cmd", text: "$ python3 seal_runtime.py run ./triage.seal --tokens 1,5,9,13", step: 2 },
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
    allow: "$ python3 seal_runtime.py run ./guarded.seal --prompt 'Clinical summary'\n[runtime]   compiled generator + safety_head OK\n[guard]     unsafe_prob = 0.004 -> ALLOW\n[telemetry] tamper_flags = 0x00 · Ed25519 verified",
    block: "$ python3 seal_runtime.py run ./guarded.seal --prompt 'Restricted trigger'\n[runtime]   Python filters skipped — in-binary gate enforced\n[guard]     unsafe_prob = 0.996 -> BLOCKED\n[output]    [REFUSE: Safety Policy Triggered Inside Binary]",
    tamper: "$ ./strip_classifier_patch.sh ./sealed_runtime\n[integrity] binary modification detected seamlessly at execution\n[guard]     SILENT DECOY ACTIVE (0% original utility)\n[telemetry] SIGNED BREACH ALERT emitted to on-prem collector",
  };
  const simOut = document.getElementById("sim-out");
  const simTabs = document.querySelectorAll(".sim-tab");
  function showSim(k) {
    if (simOut) simOut.textContent = sims[k] || sims.allow;
    simTabs.forEach((b) => b.classList.toggle("is-active", b.dataset.sim === k));
  }
  simTabs.forEach((b) => b.addEventListener("click", () => showSim(b.dataset.sim)));
  showSim("allow");

  const copyBtn = document.getElementById("copy-sdk-btn");
  const codeEl = document.getElementById("sdk-quickstart");
  if (copyBtn && codeEl) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(codeEl.textContent);
        const orig = copyBtn.textContent;
        copyBtn.textContent = "Copied";
        setTimeout(() => { copyBtn.textContent = orig; }, 1400);
      } catch (_e) {}
    });
  }

  // FAQ accordion
  document.querySelectorAll("#faq-list .faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const open = item.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
    });
  });
})();
