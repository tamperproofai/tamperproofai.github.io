(() => {
  const out = document.getElementById("hero-term-body");
  const replayBtn = document.getElementById("term-replay");
  if (!out) return;

  const lines = [
    { cls: "cmd", text: "$ seal compile --model clinical-triage.onnx --guard safety-clf --on-prem -o triage.seal" },
    { cls: "dim", text: "[1/4] Reparameterizing & splitting weights (SD-WHT-GL + ephemeral CPU/GPU shares)... OK" },
    { cls: "dim", text: "[2/4] Fusing in-binary safety classifier & DistillGuard hooks...                 OK" },
    { cls: "dim", text: "[3/4] Entangling binary integrity + Ed25519 telemetry key...                     OK" },
    { cls: "ok",  text: "✓ Built triage.seal (0 plaintext weights · CPU / Metal / CUDA / Vulkan ready)" },
    { cls: "cmd", text: "$ python3 seal_runtime.py run ./triage.seal --tokens 1,5,9,13" },
    { cls: "out", text: '> {"verdict": "ALLOW", "tamper_flags": 0, "receipt": "ed25519:94e2c1a8...verified"}' },
  ];

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let timerIds = [];

  function clearTimers() {
    for (const id of timerIds) clearTimeout(id);
    timerIds = [];
  }

  function renderAllStatic() {
    clearTimers();
    out.innerHTML = lines
      .map((l) => `<div class="term-line ${l.cls}">${escapeHtml(l.text)}</div>`)
      .join("");
  }

  function escapeHtml(s) {
    return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  }

  function playAnimation() {
    clearTimers();
    out.innerHTML = "";
    let delay = 180;
    lines.forEach((line, idx) => {
      if (line.cls === "cmd") {
        const div = document.createElement("div");
        div.className = "term-line cmd";
        const span = document.createElement("span");
        const cur = document.createElement("span");
        cur.className = "term-cursor";
        cur.textContent = "▋";
        div.append(span, cur);
        timerIds.push(setTimeout(() => {
          out.appendChild(div);
          const chars = Array.from(line.text);
          chars.forEach((ch, ci) => {
            timerIds.push(setTimeout(() => {
              span.textContent += ch;
              if (ci === chars.length - 1 && idx < lines.length - 1) cur.remove();
            }, ci * 14));
          });
        }, delay));
        delay += line.text.length * 14 + 260;
      } else {
        timerIds.push(setTimeout(() => {
          const div = document.createElement("div");
          div.className = `term-line ${line.cls}`;
          div.textContent = line.text;
          out.appendChild(div);
        }, delay));
        delay += line.cls === "ok" ? 420 : 210;
      }
    });
  }

  if (reduced) {
    renderAllStatic();
  } else {
    playAnimation();
  }

  if (replayBtn) {
    replayBtn.addEventListener("click", () => {
      playAnimation();
    });
  }
})();
