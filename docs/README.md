# Seal Documentation Portal (`docs.tamperproof.io`)

Static documentation site for **Seal** by Tamperproof AI. Designed with dual-mount relative paths (`data-root`) so the exact same HTML, CSS, and JS run cleanly at both:

- **Standalone custom domain:** `https://docs.tamperproof.io/` (deployed from this repository)
- **Main-site subpath mirror:** `https://tamperproof.io/docs/` (mirrored into `tamperproofai.github.io/docs/`)

## Site Structure

- `index.html` — Overview (`Get Started`)
- `quickstart/index.html` — Quickstart (`Get Started`)
- `concepts/architecture/index.html` — Architecture (`Get Started`)
- `formats/index.html` — Universal Formats: ONNX, Safetensors/HF, GGUF (`Model Formats & Guides`)
- `guides/deployments/index.html` — Deployment Tiers & Hardware (`Model Formats & Guides`)
- `reference/cli/index.html` — CLI Reference (`Reference`)
- `reference/sdk/index.html` — SDK & Runtime Integrations (`Reference`)
- `reference/containers/index.html` — `.seal` Package Overview (`Reference`)
- `security/threat-model/index.html` — Threat Model, Ring-0 & PQC (`Security`)
- `security/verification/index.html` — Verification & Benchmarks (`Security`)
- `assets/` — `docs.css`, `docs.js`, `search-index.js`, `mark.svg`, `favicon.svg`
- `CNAME` — `docs.tamperproof.io`
- `.nojekyll` — Disables Jekyll processing on GitHub Pages

## Local Preview

```bash
python3 -m http.server 8080
# Open http://localhost:8080/
```

## GitHub Pages Deployment (`docs.tamperproof.io`)

1. **Create / push repository:** Push this directory to `https://github.com/tamperproofai/seal-docs` (default branch `main`).
2. **Enable GitHub Pages:**
   - Open **Settings → Pages** in the `tamperproofai/seal-docs` repository.
   - Under **Build and deployment**, set **Source** to **Deploy from a branch**.
   - Select branch `main` and folder `/ (root)`, then click **Save**.
3. **Configure DNS `CNAME` record (at your `tamperproof.io` DNS provider):**

   | Type | Name / Host | Target / Value | TTL |
   | --- | --- | --- | --- |
   | `CNAME` | `docs` | `tamperproofai.github.io` | Auto / `300` |

   > Note: Do **not** proxy through a third-party orange-cloud proxy until GitHub Pages finishes provisioning the TLS certificate.

4. **Verify Custom Domain & HTTPS:**
   - The root `CNAME` file already contains `docs.tamperproof.io`.
   - Confirm in **Settings → Pages → Custom domain** that `docs.tamperproof.io` passes DNS check.
   - Enable **Enforce HTTPS** once Let's Encrypt certificate provisioning completes.

## Mirroring to `tamperproof.io/docs/`

To sync the static docs into the main site repository (`tamperproofai.github.io/docs/`), exclude `design/`, `CNAME`, `README.md`, and `.git/`:

```bash
rsync -av --delete \
  --exclude='.git/' \
  --exclude='design/' \
  --exclude='CNAME' \
  --exclude='README.md' \
  ./ ../tamperproofai.github.io/docs/
```

Because every page uses relative paths rooted via `body[data-root]` (`./`, `../`, `../../`) and `assets/search-index.js` stores rootless paths, no URL rewriting is required between `docs.tamperproof.io/` and `tamperproof.io/docs/`.
