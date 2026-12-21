(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cliPanel = document.getElementById("cli-panel");
  const cliStatus = document.getElementById("cli-status");
  const cliTabs = document.querySelectorAll("[data-cli-tab]");
  const cliViews = {
    compile: {
      status: "ZERO PLAINTEXT WEIGHTS ON DISK OR RAM",
      html: `
        <div class="cli-cmd"><span class="cli-prompt">$</span>seal compile ./model.onnx --guard ./safety.onnx --out model.seal</div>
        <div class="cli-line" style="animation-delay:0.06s"><span class="cli-ok">&#10003;</span><span>Weights encrypted &amp; split <span class="cli-dim">(0 B plaintext on disk or RAM)</span></span></div>
        <div class="cli-line" style="animation-delay:0.20s"><span class="cli-ok">&#10003;</span><span>Safety classifier fused into encrypted execution graph</span></div>
        <div class="cli-line" style="animation-delay:0.34s"><span class="cli-ok">&#10003;</span><span>Birthmark + watermark + Ed25519 receipt key bound</span></div>
        <div class="cli-line" style="animation-delay:0.48s"><span class="cli-ok">&#10003;</span><span>Remote revocation lease &amp; optional TEE gate attached</span></div>
        <div class="cli-line" style="animation-delay:0.62s"><span class="cli-ok">&rarr;</span><span><strong>Ready:</strong> <code>model.seal</code> <span class="cli-dim">(runs on standard CPU/GPU or optional TEE)</span></span></div>
      `,
    },
    attacks: {
      status: "ALL LIVE STATIC, DYNAMIC & DISTILLATION ATTACKS BLOCKED",
      html: `
        <div class="cli-cmd"><span class="cli-prompt">$</span>seal-redteam attack ./model.seal --all</div>
        <div class="cli-line" style="animation-delay:0.06s"><span class="cli-blk">BLOCKED</span><span>Weight dump &amp; RAM scrape <span class="cli-dim">&rarr; 0 B plaintext recovered</span></span></div>
        <div class="cli-line" style="animation-delay:0.20s"><span class="cli-blk">BLOCKED</span><span>Distillation / scraping sweep <span class="cli-dim">&rarr; tripped @ q=4, routed to decoy</span></span></div>
        <div class="cli-line" style="animation-delay:0.34s"><span class="cli-blk">BLOCKED</span><span>Safety guard strip / patch <span class="cli-dim">&rarr; integrity fails, decoy output</span></span></div>
        <div class="cli-line" style="animation-delay:0.48s"><span class="cli-blk">BLOCKED</span><span>Debugger / ptrace / LD_PRELOAD <span class="cli-dim">&rarr; raw-syscall posture tripped</span></span></div>
        <div class="cli-line" style="animation-delay:0.62s"><span class="cli-blk">BLOCKED</span><span>Expired / copied deployment <span class="cli-dim">&rarr; revoked via remote kill-switch</span></span></div>
      `,
    },
    compare: {
      status: "WITHOUT SEAL (RAW WEIGHTS) VS. WITH SEAL (.SEAL BINARY)",
      html: `
        <ul class="cli-cmp-list">
          <li><strong>Model theft</strong><span class="cli-cmp-tags"><span class="tag-bad">RAW: EXPOSED</span><span class="tag-good">SEAL: BLOCKED</span></span></li>
          <li><strong>Distillation &amp; threat detection</strong><span class="cli-cmp-tags"><span class="tag-bad">RAW: SILENT CLONE</span><span class="tag-good">SEAL: DECOYED</span></span></li>
          <li><strong>Safety guard removal</strong><span class="cli-cmp-tags"><span class="tag-bad">RAW: 1-EDIT STRIP</span><span class="tag-good">SEAL: LOCKED IN</span></span></li>
          <li><strong>Birthmarking &amp; watermarking</strong><span class="cli-cmp-tags"><span class="tag-bad">RAW: NONE</span><span class="tag-good">SEAL: EMBEDDED</span></span></li>
          <li><strong>Attestation &amp; remote revoke</strong><span class="cli-cmp-tags"><span class="tag-bad">RAW: NONE</span><span class="tag-good">SEAL: ENFORCED</span></span></li>
        </ul>
      `,
    },
  };
  if (cliPanel && cliTabs.length) {
    const showCli = (key) => {
      const v = cliViews[key] || cliViews.compile;
      cliTabs.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.cliTab === key)));
      cliPanel.innerHTML = v.html;
      if (cliStatus) cliStatus.textContent = v.status;
    };
    cliTabs.forEach((b) => b.addEventListener("click", () => showCli(b.dataset.cliTab)));
    showCli("compile");
  }

  // Goetic Outer Seal Ring + Iconic DNN 4-Phase Choreographed Animation:
  // Phase 1 (2.8s): Exposed FP32 weights + clean orderly 3->4->4->2 DNN
  // Phase 2 (2.8s): Add decoy neurons + scramble hidden neurons & rewire edges + start flipping FP32 -> hex
  // Phase 3 (2.4s): Complete FP32 -> hex swap & permute ring + lock fused safety output gate
  // Phase 4 (3.0s): Hold glowing sealed state with animated inference pulses, then loop
  const goeticText = document.getElementById("goetic-ring-text");
  const goeticPhase = document.getElementById("goetic-phase");
  const goeticSub = document.getElementById("goetic-sub");
  const goeticStage = document.querySelector(".goetic-stage");
  const edgesG = document.getElementById("dnn-edges");
  const pulsesG = document.getElementById("dnn-pulses");
  const nodesG = document.getElementById("dnn-nodes");

  if (goeticText && edgesG && nodesG) {
    const svgNS = "http://www.w3.org/2000/svg";
    const mk = (tag, attrs) => {
      const el = document.createElementNS(svgNS, tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
      return el;
    };

    // Base clean DNN nodes (3 -> 4 -> 4 -> 2) + 3 decoy neurons (hidden in Phase 1, materialized in Phase 2+)
    const baseNodes = [
      // Layer 0 (Input, 0..2)
      { x: 76, y: 100, r: 4.8, layer: 0, decoy: false },
      { x: 76, y: 130, r: 4.8, layer: 0, decoy: false },
      { x: 76, y: 160, r: 4.8, layer: 0, decoy: false },
      // Layer 1 (Hidden 1, 3..6)
      { x: 112, y: 84, r: 4.8, layer: 1, decoy: false },
      { x: 112, y: 114, r: 4.8, layer: 1, decoy: false },
      { x: 112, y: 146, r: 4.8, layer: 1, decoy: false },
      { x: 112, y: 176, r: 4.8, layer: 1, decoy: false },
      // Layer 2 (Hidden 2, 7..10)
      { x: 148, y: 84, r: 4.8, layer: 2, decoy: false },
      { x: 148, y: 114, r: 4.8, layer: 2, decoy: false },
      { x: 148, y: 146, r: 4.8, layer: 2, decoy: false },
      { x: 148, y: 176, r: 4.8, layer: 2, decoy: false },
      // Layer 3 (Output, 11..12)
      { x: 184, y: 112, r: 5.4, layer: 3, decoy: false, out: true },
      { x: 184, y: 148, r: 5.4, layer: 3, decoy: false, out: true },
      // Decoy / transformed virtual neurons (13..15)
      { x: 130, y: 74, r: 4.2, layer: 1, decoy: true },
      { x: 130, y: 130, r: 4.2, layer: 2, decoy: true },
      { x: 130, y: 186, r: 4.2, layer: 2, decoy: true },
    ];

    // Scrambled coordinates for hidden layers (illustrating non-isometric mixing + permutation)
    const scrambledCoords = [
      [76, 100], [76, 130], [76, 160],
      [118, 152], [106, 92], [122, 118], [104, 168],
      [142, 164], [156, 94], [140, 108], [154, 146],
      [184, 112], [184, 148],
      [128, 76], [132, 134], [128, 184],
    ];

    const edgePairs = [
      [0,3],[0,4],[0,5],[1,3],[1,4],[1,5],[1,6],[2,4],[2,5],[2,6],
      [3,7],[3,8],[4,7],[4,8],[4,9],[5,8],[5,9],[5,10],[6,9],[6,10],
      [7,11],[7,12],[8,11],[8,12],[9,11],[9,12],[10,11],[10,12],
      // Decoy cross-edges (active in Phase 2+)
      [0,13],[13,8],[4,14],[14,9],[14,11],[6,15],[15,10],[15,12],
    ];

    const lineEls = edgePairs.map(([a, b]) => {
      const isDecoyEdge = baseNodes[a].decoy || baseNodes[b].decoy;
      const el = mk("line", {
        x1: baseNodes[a].x, y1: baseNodes[a].y,
        x2: baseNodes[b].x, y2: baseNodes[b].y,
        class: isDecoyEdge ? "dnn-edge decoy-edge" : "dnn-edge",
      });
      edgesG.appendChild(el);
      return { el, a, b, isDecoyEdge };
    });

    const nodeEls = baseNodes.map((n) => {
      const el = mk("circle", {
        cx: n.x, cy: n.y, r: n.r,
        class: n.decoy ? "dnn-node decoy-node" : (n.out ? "dnn-node out-node" : "dnn-node"),
      });
      nodesG.appendChild(el);
      return el;
    });

    const pulsePaths = [
      mk("path", { class: "dnn-pulse p1", pathLength: "1" }),
      mk("path", { class: "dnn-pulse p2", pathLength: "1" }),
    ];
    if (pulsesG) pulsePaths.forEach((p) => pulsesG.appendChild(p));

    const setGeometry = (scrambled) => {
      const pts = scrambled ? scrambledCoords : baseNodes.map((n) => [n.x, n.y]);
      nodeEls.forEach((el, i) => {
        el.setAttribute("cx", pts[i][0]);
        el.setAttribute("cy", pts[i][1]);
      });
      lineEls.forEach(({ el, a, b }) => {
        el.setAttribute("x1", pts[a][0]);
        el.setAttribute("y1", pts[a][1]);
        el.setAttribute("x2", pts[b][0]);
        el.setAttribute("y2", pts[b][1]);
      });
      if (pulsesG) {
        pulsePaths[0].setAttribute("d", `M ${pts[0][0]} ${pts[0][1]} L ${pts[4][0]} ${pts[4][1]} L ${pts[9][0]} ${pts[9][1]} L ${pts[11][0]} ${pts[11][1]}`);
        pulsePaths[1].setAttribute("d", `M ${pts[2][0]} ${pts[2][1]} L ${pts[5][0]} ${pts[5][1]} L ${pts[8][0]} ${pts[8][1]} L ${pts[12][0]} ${pts[12][1]}`);
      }
    };

    const fpChunks = ["-0.418", "0.910", "-0.027", "1.384", "-0.884", "0.652", "-0.219", "0.774", "-1.105", "0.339", "-0.541", "0.806"];
    const hexChars = "0123456789ABCDEF";
    const randHex = () => {
      let s = "0x";
      for (let i = 0; i < 4; i++) s += hexChars[(Math.random() * 16) | 0];
      return s;
    };
    let slots = fpChunks.slice();
    let isHex = fpChunks.map(() => false);
    let revoked = false;
    const revokeBtn = document.getElementById("goetic-revoke-btn");

    const renderRing = () => {
      goeticText.textContent = "[" + slots.join(" · ") + "]";
    };

    const setPhaseState = (phase) => {
      if (goeticStage) goeticStage.dataset.phase = String(phase);
      if (phase === 0) {
        // Revoked / Kill-Switch state: all 0x0000 and nodes wiped white
        slots = fpChunks.map(() => "0x0000");
        isHex = fpChunks.map(() => true);
        if (goeticPhase) goeticPhase.textContent = "REVOKED · KILL-SWITCH TRIGGERED";
        if (goeticSub) goeticSub.textContent = "All keys zeroed (0x00) · inference halted";
      } else if (phase === 1) {
        slots = fpChunks.slice();
        isHex = fpChunks.map(() => false);
        setGeometry(false);
        if (goeticPhase) goeticPhase.textContent = "1 / RAW MODEL · EXPOSED FP32";
        if (goeticSub) goeticSub.textContent = "Plaintext weights & orderly neural graph";
      } else if (phase === 2) {
        setGeometry(true);
        if (goeticPhase) goeticPhase.textContent = "2 / TRANSFORM · DECOY NEURONS + SCRAMBLE";
        if (goeticSub) goeticSub.textContent = "Injecting decoy units & permuting hidden space";
      } else if (phase === 3) {
        for (let i = 0; i < slots.length; i++) {
          if (!isHex[i]) { slots[i] = randHex(); isHex[i] = true; }
        }
        if (goeticPhase) goeticPhase.textContent = "3 / SEALED · ENCRYPTED HEX + FUSED GUARD";
        if (goeticSub) goeticSub.textContent = "0 B plaintext on disk or RAM · tamper-locked";
      }
      renderRing();
    };

    setPhaseState(1);

    let tick = 0;
    if (revokeBtn) {
      revokeBtn.addEventListener("click", () => {
        revoked = !revoked;
        revokeBtn.setAttribute("aria-pressed", String(revoked));
        revokeBtn.textContent = revoked ? "Restore seal" : "Revoke binary";
        if (revoked) {
          setPhaseState(0);
        } else {
          tick = 0;
          setPhaseState(1);
        }
      });
    }

    if (!reduced) {
      // 350ms tick -> 32 ticks (~11.2s full story loop)
      // ticks 0..7   (2.8s): Phase 1 — hold raw FP32 + clean DNN so viewers clearly see exposed model
      // ticks 8..16  (3.1s): Phase 2 — add decoy neurons, scramble DNN, flip 1-2 FP32 -> hex per tick
      // ticks 17..31 (5.3s): Phase 3 — fully sealed hex ring, periodic hex swap + active inference pulses
      setInterval(() => {
        if (revoked) return;
        tick = (tick + 1) % 32;
        if (tick === 0) {
          setPhaseState(1);
        } else if (tick === 8) {
          setPhaseState(2);
        } else if (tick > 8 && tick < 17) {
          const unsealed = isHex.map((v, i) => (!v ? i : -1)).filter((i) => i >= 0);
          for (let k = 0; k < 2 && unsealed.length > 0; k++) {
            const idx = (Math.random() * unsealed.length) | 0;
            const pick = unsealed.splice(idx, 1)[0];
            slots[pick] = randHex();
            isHex[pick] = true;
          }
          renderRing();
        } else if (tick === 17) {
          setPhaseState(3);
        } else if (tick > 17 && tick % 2 === 0) {
          // Subtle hex re-permutation while sealed
          const a = (Math.random() * slots.length) | 0;
          const b = (Math.random() * slots.length) | 0;
          const tmp = slots[a];
          slots[a] = slots[b];
          slots[b] = tmp;
          slots[a] = randHex();
          renderRing();
        }
      }, 350);
    }
  }

  // Continuous Red-Teaming Animated Pipeline Loop
  const rtSteps = document.querySelectorAll("#rt-pipeline [data-rt-step]");
  if (rtSteps.length && !reduced) {
    let idx = 0;
    setInterval(() => {
      idx = (idx + 1) % rtSteps.length;
      rtSteps.forEach((el, i) => el.classList.toggle("is-active", i === idx));
    }, 2400);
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
