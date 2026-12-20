(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const preview = document.querySelector(".voice-preview");
  const worlds = {
    seal: {
      artifact: "model.seal",
      pkg: "Encrypted model + fused safeguards",
      restricted: false,
      checks: {
        theft: ["Weights never exist in plaintext on disk or RAM", "BLOCKED"],
        distill: ["Scraping sweeps detected & routed to decoy", "BLOCKED"],
        safety: ["Fused in execution — stripping breaks the model", "LOCKED IN"],
        watermark: ["Per-build cryptographic fingerprint traces leaks", "EMBEDDED"],
        revoke: ["Signed receipts, live telemetry & instant kill-switch", "ENFORCED"],
      },
    },
    raw: {
      artifact: "model.safetensors / .onnx",
      pkg: "Raw weights + removable safety filter",
      restricted: true,
      checks: {
        theft: ["Weights copied directly from disk or RAM", "EXPOSED"],
        distill: ["Unlimited scraping trains a clone silently", "EXPOSED"],
        safety: ["Safety guard stripped or abliterated in one edit", "REMOVABLE"],
        watermark: ["Anonymous files — impossible to trace leaks", "NONE"],
        revoke: ["No proof of integrity, no remote revoke", "NONE"],
      },
    },
  };
  if (preview) {
    const worldBtns = preview.querySelectorAll("[data-world]");
    const artifactEl = preview.querySelector("#world-artifact");
    const pkgEl = preview.querySelector("#world-package-label");
    const setWorld = (key, animate) => {
      const cfg = worlds[key] || worlds.seal;
      worldBtns.forEach(item => item.setAttribute("aria-pressed", String(item.dataset.world === key)));
      preview.classList.toggle("restricted", cfg.restricted);
      if (artifactEl) artifactEl.textContent = cfg.artifact;
      if (pkgEl) pkgEl.textContent = cfg.pkg;
      Object.entries(cfg.checks).forEach(([k, [desc, badge]]) => {
        const dEl = preview.querySelector(`[data-desc="${k}"]`);
        const bEl = preview.querySelector(`[data-badge="${k}"]`);
        if (dEl) dEl.textContent = desc;
        if (bEl) bEl.textContent = badge;
      });
      if (animate && !reduced) {
        preview.querySelectorAll(".signal").forEach(line => {
          line.getAnimations().forEach(animation => animation.cancel());
          line.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 520 });
        });
      }
    };
    worldBtns.forEach(button => button.addEventListener("click", () => setWorld(button.dataset.world, true)));
    setWorld("seal", false);
  }

  function selectButton(buttons, key, value) {
    buttons.forEach(button => {
      const active = button.dataset[key] === value;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  // Step 1: Workload switcher
  const workloads = {
    onnx: {
      badge: "FACTORY INSPECTION",
      desc: "Compare the detector with the original on the same images, including defects near the rejection threshold.",
      specs: [["Input", "ONNX"], ["Task", "Visual inspection"], ["Compare", "Decisions"], ["Measure", "Peak memory"]],
    },
    hf: {
      badge: "FUSED TEXT-GEN + GUARDRAIL",
      desc: "The language model and its safety check run in the same package. Retest both allowed and restricted inputs after an update.",
      specs: [["Input", "Text"], ["Safeguard", "Safety classifier"], ["Check", "Allowed inputs"], ["Retest", "Refusals"]],
    },
    diff: {
      badge: "VISION & DIFFUSION SAFETY GATE",
      desc: "Check which requests the image model accepts and which the embedded safeguard blocks.",
      specs: [["Input", "Prompt"], ["Task", "Image generation"], ["Compare", "Allowed requests"], ["Retest", "Blocked requests"]],
    },
    llm: {
      badge: "OPEN-WEIGHT LLMS (Q4 / Q8)",
      desc: "Compare the packaged language model with its reference on the target device. Measure memory usage and time to first token.",
      specs: [["Input", "Text"], ["Target", "Local inference"], ["Measure", "First token"], ["Compare", "Peak memory"]],
    },
  };
  const wlBody = document.getElementById("wl-body");
  const wlTabs = document.querySelectorAll("[data-wl]");
  function showWl(k) {
    const w = workloads[k] || workloads.onnx;
    if (wlBody) {
      wlBody.innerHTML = `
        <div class="wl-top"><span class="badge-lime">${w.badge}</span></div>
        <p class="wl-desc">${w.desc}</p>
        <div class="wl-specs">${w.specs.map(([a, b]) => `<div><span>${a}</span><strong>${b}</strong></div>`).join("")}</div>
      `;
    }
    selectButton(wlTabs, "wl", k);
  }
  wlTabs.forEach((b) => b.addEventListener("click", () => showWl(b.dataset.wl)));
  showWl("onnx");

  // Step 3: Expandable telemetry audit log
  const logDetails = {
    benign: "package:   voice.seal\nrequest:   approved voice\ndecision:  allow generation",
    unsafe: "package:   voice.seal\nrequest:   restricted voice\ndecision:  block generation",
    distill: "package:   voice.seal\nevent:     unusual query volume\nreview:    an alert alone cannot establish intent",
    patch: "package:   voice.seal\nevent:     unexpected release change\nreview:    compare the installed build with the approved release",
  };
  const logDetailEl = document.getElementById("audit-log-detail");
  const logRows = document.querySelectorAll("#audit-log-list .log-row");
  function showLog(k) {
    if (logDetailEl) logDetailEl.textContent = logDetails[k] || logDetails.benign;
    selectButton(logRows, "log", k);
  }
  logRows.forEach((r) => r.addEventListener("click", () => showLog(r.dataset.log)));
  showLog("benign");

  // Demo section simulator & copy button
  const sims = {
    allow: {
      log: "Task       Summarize a public report\nPolicy     Public documents allowed\nDecision   Allow summarization",
      badge: "TEXT · ALLOWED",
      detail: "This request falls within the example document policy.",
      kind: "ok",
    },
    block: {
      log: "Task       Summarize a restricted report\nPolicy     Public documents only\nDecision   Decline the request",
      badge: "TEXT · BLOCKED",
      detail: "The document falls outside the approved set.",
      kind: "warn",
    },
    img_safe: {
      log: "Task       Render an alpine landscape\nPolicy     Landscapes allowed\nDecision   Start rendering",
      badge: "IMAGE · ALLOWED",
      detail: "An example request for a landscape passes the policy check.",
      kind: "img_ok",
    },
    img_block: {
      log: "Task       Render a restricted likeness\nPolicy     Likeness outside permitted set\nDecision   Decline the request",
      badge: "IMAGE · BLOCKED",
      detail: "In this example the safety check stops image generation.",
      kind: "img_bad",
    },
    tamper: {
      log: "Review     Installed release\nExpected   Approved package\nObserved   Package changed\nAction     Flag for review",
      badge: "RELEASE · REVIEW",
      detail: "The operator needs to check whether the change was authorized.",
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
    selectButton(simTabs, "sim", k);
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
    selectButton(platTabs, "plat", k);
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
      if (caSummary) caSummary.textContent = `${total} RECORDED CHECKS`;
      if (caProgress) caProgress.style.width = "100%";
      return;
    }

    rows.forEach((r) => {
      r.classList.remove("is-passed", "is-scanning");
      const b = r.querySelector(".ca-badge");
      if (b) { b.textContent = "QUEUED"; b.className = "ca-badge pill-scan"; }
    });
    if (caSummary) caSummary.textContent = `0 / ${total} · REPLAYING RESULTS`;
    if (caProgress) caProgress.style.width = "0%";

    rows.forEach((r, idx) => {
      const startMs = idx * 65;
      caTimers.push(setTimeout(() => {
        r.classList.add("is-scanning");
        const b = r.querySelector(".ca-badge");
        if (b) { b.textContent = "REPLAY"; b.className = "ca-badge pill-scan"; }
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
            ? `${total} RECORDED CHECKS`
            : `${done} / ${total} · REPLAYING RESULTS`;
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
})();
