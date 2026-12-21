(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cliPanel = document.getElementById("cli-panel");
  const cliStatus = document.getElementById("cli-status");
  const cliTabs = document.querySelectorAll("[data-cli-tab]");
  const command = document.getElementById("cli-command");
  const copyCommand = document.getElementById("copy-cli-btn");
  if (cliPanel && command && cliTabs.length) {
    const lines = [...cliPanel.querySelectorAll(".cli-line")];
    const demo = './tinyllm_demo.seal --prompt "The sky is blue" --steps 6 --accel cpu';
    const demoRows = [["Directory", "Unpacked demo bundle"], ["Model", "tinyllm_demo.seal"], ["Runtime", "Local CPU · 6 steps"]];
    const cliViews = {
      compile: {
        status: cliStatus.textContent,
        command: command.textContent,
        rows: lines.map(line => [...line.children].map(span => span.textContent))
      },
      cli: { status: "Public demo · CLI", command: "./seal_cli --seal-file " + demo, rows: demoRows },
      python: { status: "Public demo · Python", command: "python3 seal_runtime.py run " + demo, rows: demoRows },
    };
    const showCli = (tab) => {
      const view = cliViews[tab.dataset.cliTab];
      cliTabs.forEach(button => {
        button.setAttribute("aria-selected", String(button === tab));
        button.tabIndex = button === tab ? 0 : -1;
      });
      cliPanel.setAttribute("aria-labelledby", tab.id);
      command.textContent = view.command;
      lines.forEach((line, i) => {
        line.firstElementChild.textContent = view.rows[i][0];
        line.lastElementChild.textContent = view.rows[i][1];
      });
      cliStatus.textContent = view.status;
    };
    cliTabs.forEach((tab, i) => {
      tab.addEventListener("click", () => showCli(tab));
      tab.addEventListener("keydown", event => {
        const n = cliTabs.length;
        const next = { ArrowLeft: (i + n - 1) % n, ArrowRight: (i + 1) % n, Home: 0, End: n - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        cliTabs[next].focus();
        showCli(cliTabs[next]);
      });
    });
    showCli(cliTabs[0]);
    if (copyCommand) {
      copyCommand.hidden = false;
      copyCommand.addEventListener("click", () => copyElementText(command, copyCommand));
    }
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

    const fpChunks = ["-0.418", "0.910", "-0.027", "1.384", "-0.884", "0.652", "-0.219", "0.774", "-1.105", "0.339"];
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
      goeticText.textContent = slots.join(" · ") + " · ";
    };

    const setPhaseState = (phase) => {
      if (goeticStage) goeticStage.dataset.phase = String(phase);
      if (phase === 0) {
        // Revoked / Kill-Switch state: all 0x0000 and nodes wiped white
        slots = fpChunks.map(() => "0x0000");
        isHex = fpChunks.map(() => true);
        if (goeticPhase) goeticPhase.textContent = "REVOCATION EXAMPLE";
        if (goeticSub) goeticSub.textContent = "Device receives the update and stops";
      } else if (phase === 1) {
        slots = fpChunks.slice();
        isHex = fpChunks.map(() => false);
        setGeometry(false);
        if (goeticPhase) goeticPhase.textContent = "1 / TRAINING CHECKPOINT";
        if (goeticSub) goeticSub.textContent = "In your build environment";
      } else if (phase === 2) {
        setGeometry(true);
        if (goeticPhase) goeticPhase.textContent = "2 / COMPILING .SEAL BINARY";
        if (goeticSub) goeticSub.textContent = "White-box hardening";
      } else if (phase === 3) {
        for (let i = 0; i < slots.length; i++) {
          if (!isHex[i]) { slots[i] = randHex(); isHex[i] = true; }
        }
        if (goeticPhase) goeticPhase.textContent = "3 / SEALED · READY TO DEPLOY";
        if (goeticSub) goeticSub.textContent = "Local inference package with safety checks";
      }
      renderRing();
    };

    setPhaseState(1);

    let tick = 0;
    if (revokeBtn) {
      revokeBtn.addEventListener("click", () => {
        revoked = !revoked;
        revokeBtn.setAttribute("aria-pressed", String(revoked));
        revokeBtn.textContent = revoked ? "Reset example" : "Simulate revocation";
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
    if (simOut) {
      // Allow each value to wrap independently while preserving the plain-text copy.
      const rows = s.log.split("\n").map(line => {
        const row = document.createElement("span");
        row.className = "sim-row";
        const label = document.createElement("span");
        const value = document.createElement("span");
        label.textContent = line.match(/^\S+\s+/)?.[0] || "";
        value.textContent = line.slice(label.textContent.length) + "\n";
        row.append(label, value);
        return row;
      });
      simOut.replaceChildren(...rows);
    }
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
    btn.textContent = ok ? "Copied ✓" : "Copy manually";
    setTimeout(() => { btn.textContent = orig; }, 1500);
  }

  // Platform quickstart switcher (Linux / Docker / macOS / Rust SDK)
  const platCmds = {
    linux:  "curl -fsSL https://tamperproof.io/downloads/tamperproof-seal-demo-linux-x86_64.tar.gz | tar -xz\ncd seal_demo_linux_x86_64\n./seal_cli --seal-file ./tinyllm_demo.seal --prompt \"The sky is blue\" --steps 6 --accel cpu",
    docker: "docker build -t seal-demo https://github.com/tamperproofai/seal-docker.git\ndocker run --rm seal-demo",
    macos:  "curl -fsSL 'https://tamperproof.io/downloads/tamperproof-seal-demo-macos-arm64.tar.gz?v=3b382d3bd9' -o seal-mac.tar.gz &&\necho '3b382d3bd91ea176df5b96f2f1add0da15dd7df8de357016c58011ca95ec3a9d  seal-mac.tar.gz' | shasum -a 256 -c - &&\ntar -xzf seal-mac.tar.gz &&\ncd seal_demo_macos_arm64 &&\nshasum -a 256 -c SHA256SUMS &&\n./seal_cli --seal-file ./tinyllm_demo.seal --prompt \"The sky is blue\" --steps 6 --accel cpu",
    rust:   "# Inside an unpacked demo directory (uses ./seal_cli or SEAL_RUNTIME_LIB):\ngit clone https://github.com/tamperproofai/seal-rs.git\ncargo run --manifest-path seal-rs/Cargo.toml --example run_sealed_llm -- ./tinyllm_demo.seal \"The sky is blue\"",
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

})();
