#!/usr/bin/env python3
"""Automated end-to-end verifier for Tamper Proof public website, documentation, downloads & HF demos.

Designed with zero third-party dependencies (Python 3.10+ stdlib only) so the exact same verifier
runs inside:
  1. `seal` CI & `pytest tests/test_public_website_and_demos.py`
  2. `tamperproofai.github.io` GitHub Actions (`push`, `pull_request`, and daily scheduled cron)
  3. `seal-docs` GitHub Actions (`push`, `pull_request`, and daily scheduled cron)

Layers verified:
  - Layer 1: Internal links, static assets, `#anchor` IDs (including absolute `tamperproof.io` and
             `docs.tamperproof.io` URLs), `search-index.js` targets, and `site/docs` <-> `seal-docs` parity.
  - Layer 2: Public security hygiene (zero `seal protect`/`compile`/`run`/`push`/`publish`, zero removed
             pre-`0.4.0` APIs or `v24` artifacts, zero personal `/Users/...` or `/home/...` paths).
  - Layer 3: Executable contract check of every `<pre><code>`, `<pre class="sdk-code">`, and
             `<template data-platform="...">` snippet:
               * Shell / CLI commands checked against public subcommands, real `--help` flags, and aliases.
               * Python blocks & inline `python3 -c '...'` checked via `ast.parse`, export table,
                 call signatures, dataclass field contracts (`Receipt`, `GenerationResult`,
                 `VerifiedArtifact`), and public model aliases.
               * JSON blocks (`opencode.json`, schema envelopes) parsed via `json.loads`.
  - Layer 4 (`--verify-downloads`): Verifies `downloads/*.tar.gz` & `downloads/*.whl` SHA-256 checksums
             match HTML quickstarts, unpacks the macOS arm64 CLI tarball in clean-room `env -i`, executes
             `seal doctor`, `seal models`, `seal protect` (`SEAL-E403` fail-closed), and installs the
             public `.whl` into an isolated temporary `venv` to execute `import seal` + tamper checks.
  - Layer 5 (`--live-hf`): Queries all 7 public `huggingface.co/tamperproofai/*` demo repos over HTTPS,
             verifying public visibility, required `SEALPKG1` files, zero legacy `model.seal` bloat,
             model-card `README.md` hygiene, and live 64-byte `SEALPKG1` binary header magic & flags.
"""

from __future__ import annotations

import argparse
import ast
import hashlib
import html
import json
import os
import platform
import re
import shutil
import struct
import subprocess
import sys
import sysconfig
import tarfile
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

# Canonical 7 public demo models advertised by `seal models` & `seal.list_models()`
PUBLIC_DEMO_CATALOG: tuple[dict[str, Any], ...] = (
    {
        "alias": "tiny-aya",
        "alt_aliases": ("tiny-aya-global", "tiny-aya-global-seal"),
        "hf_repo": "tamperproofai/tiny-aya-global-seal",
        "format": "seal-gguf",
    },
    {
        "alias": "marlin-4b",
        "alt_aliases": ("marlin", "marlin-4b-seal", "marlin-4b-q4_k_m-seal"),
        "hf_repo": "tamperproofai/Marlin-4B-Q4_K_M-seal",
        "format": "seal-gguf",
    },
    {
        "alias": "smollm2",
        "alt_aliases": ("smollm2-135m", "smollm2-135m-seal"),
        "hf_repo": "tamperproofai/SmolLM2-135M-seal",
        "format": "seal-gguf",
    },
    {
        "alias": "cohere-transcribe-nano",
        "alt_aliases": ("cohere-transcribe", "cohere-transcribe-2.0-nano-seal"),
        "hf_repo": "tamperproofai/cohere-transcribe-2.0-nano-seal",
        "format": "seal-safetensors",
    },
    {
        "alias": "kitten-tts",
        "alt_aliases": ("kitten-tts-mini", "kitten-tts-2-mini-seal"),
        "hf_repo": "tamperproofai/kitten-tts-2-mini-seal",
        "format": "seal-safetensors",
    },
    {
        "alias": "minilm-l6",
        "alt_aliases": ("all-minilm-l6-v2", "all-minilm-l6-v2-seal"),
        "hf_repo": "tamperproofai/all-MiniLM-L6-v2-seal",
        "format": "seal-safetensors",
    },
    {
        "alias": "vit-safeguarded",
        "alt_aliases": ("vit-base", "vit-base-patch16-224-safeguarded-seal"),
        "hf_repo": "tamperproofai/vit-base-patch16-224-safeguarded-seal",
        "format": "seal-safetensors",
    },
)

ALL_VALID_ALIASES: frozenset[str] = frozenset(
    alias
    for entry in PUBLIC_DEMO_CATALOG
    for alias in (entry["alias"], *entry["alt_aliases"])
)

PUBLIC_CLI_SUBCOMMANDS: frozenset[str] = frozenset(
    {"serve", "verify", "models", "list", "doctor", "attest", "license", "ab-update"}
)

GLOBAL_CLI_FLAGS: frozenset[str] = frozenset(
    {"--json", "--offline", "--redact", "--no-input", "--help", "-h", "--version", "-V"}
)

STATIC_SUBCOMMAND_FLAGS: dict[str, frozenset[str]] = {
    "serve": GLOBAL_CLI_FLAGS
    | {
        "--seal-file",
        "--host",
        "--port",
        "--model-name",
        "--max-context",
        "--reasoning-budget",
        "--hide-thinking",
        "--hidethinking",
        "--cache-reuse",
        "--spec-ngram",
        "--no-spec-ngram",
        "--receipt-key-file",
        "--receipt-key-hex",
        "--license",
        "--lease-url",
        "--attestation-policy-hash",
        "--no-probe-guard",
        "--no-honeypot",
    },
    "verify": GLOBAL_CLI_FLAGS | {"--expected-sha256", "--bind-hardware"},
    "models": GLOBAL_CLI_FLAGS,
    "list": GLOBAL_CLI_FLAGS,
    "doctor": GLOBAL_CLI_FLAGS,
    "attest": GLOBAL_CLI_FLAGS | {"--nonce", "--ephemeral-pubkey", "--verify-policy", "-o", "--output"},
    "license": GLOBAL_CLI_FLAGS
    | {
        "--dest",
        "--evidence",
        "--policy",
        "--expected-nonce-hex",
        "--expected-pubkey-hex",
    },
    "ab-update": GLOBAL_CLI_FLAGS | {"--base-dir", "--lib", "--sha256"},
}

# Public Python SDK exports & method contracts (excludes private/commercial `protect`)
PUBLIC_PYTHON_SEAL_EXPORTS: frozenset[str] = frozenset(
    {
        "__version__",
        "DEMO_MODELS",
        "list_models",
        "verify",
        "load",
        "serve",
        "doctor",
        "Client",
        "SealVerifiedTransport",
        "verify_receipt",
        "VerifiedArtifact",
        "ProtectOptions",
        "ServeConfig",
        "Receipt",
        "GenerationResult",
        "DoctorCheck",
        "DoctorReport",
        "ExitCode",
        "SealError",
        "SealUsageError",
        "SealIntegrityError",
        "SealRuntimeError",
        "SealPolicyError",
        "SealReceiptError",
    }
)

SEAL_CALL_CONTRACTS: dict[str, tuple[int, frozenset[str]]] = {
    # func_name: (max_positional_args, allowed_keyword_args)
    "verify": (1, frozenset({"path", "expected_sha256", "bind_hardware", "offline"})),
    "load": (
        1,
        frozenset({"artifact", "model", "expected_sha256", "bind_hardware", "require_verified"}),
    ),
    "list_models": (0, frozenset()),
    "doctor": (0, frozenset()),
    "Client": (
        1,
        frozenset(
            {
                "base_url",
                "receipt_key",
                "expected_seal_sha256",
                "expected_attestation_policy_hash",
                "max_age_seconds",
                "timeout",
                "allow_unverified",
            }
        ),
    ),
    "SealVerifiedTransport": (
        0,
        frozenset(
            {
                "receipt_key",
                "expected_seal_sha256",
                "expected_attestation_policy_hash",
                "max_age_seconds",
                "inner",
            }
        ),
    ),
    "verify_receipt": (
        0,
        frozenset(
            {
                "headers",
                "body_bytes",
                "receipt_key",
                "expected_seal_sha256",
                "expected_attestation_policy_hash",
                "max_age_seconds",
                "body_sha256",
            }
        ),
    ),
}

CLIENT_METHOD_CONTRACTS: dict[str, tuple[int, frozenset[str]]] = {
    "generate": (1, frozenset({"prompt", "model", "system", "max_tokens", "temperature"})),
    "stream_generate": (1, frozenset({"prompt", "model", "system", "max_tokens", "temperature"})),
    "chat": (1, frozenset({"messages", "model", "max_tokens", "temperature"})),
    "stream_chat": (1, frozenset({"messages", "model", "max_tokens", "temperature"})),
    "models": (0, frozenset()),
    "close": (0, frozenset()),
}

DATACLASS_ATTRS: dict[str, frozenset[str]] = {
    "VerifiedArtifact": frozenset(
        {
            "path",
            "pkg_path",
            "sha256",
            "format",
            "backend",
            "tensor_count",
            "size_bytes",
            "portable",
            "verified_at",
            "is_verified",
            "artifact_id",
            "to_dict",
            "to_public_dict",
        }
    ),
    "Receipt": frozenset(
        {
            "token",
            "seal_sha256",
            "backend",
            "model",
            "endpoint",
            "request_sha256",
            "response_sha256",
            "latency_ms",
            "issued_at",
            "key_id",
            "attestation_policy_hash",
            "to_dict",
        }
    ),
    "GenerationResult": frozenset(
        {"text", "model", "receipt", "usage", "raw", "verified", "to_dict"}
    ),
}

FORBIDDEN_PUBLIC_STRINGS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("private_cmd_seal_protect", re.compile(r"\bseal\s+protect\b")),
    ("private_cmd_seal_compile", re.compile(r"\bseal\s+compile\b")),
    ("private_cmd_seal_run", re.compile(r"\bseal\s+run\b")),
    ("private_cmd_seal_push", re.compile(r"\bseal\s+push\b")),
    ("private_cmd_seal_publish", re.compile(r"\bseal\s+publish\b")),
    ("private_py_seal_protect", re.compile(r"\bseal\.protect\s*\(")),
    ("removed_py_seal_open", re.compile(r"\bseal\.open\s*\(")),
    ("removed_py_seal_protector", re.compile(r"\bSealProtector\b")),
    ("removed_cli_export_hwid", re.compile(r"\bexport-hwid-req\b")),
    ("removed_cli_import_license", re.compile(r"\bimport-license\b")),
    ("removed_cli_issue_license", re.compile(r"\bissue-license\b")),
    ("legacy_wheel_0_1_0", re.compile(r"\bseal_(?:ai|runtime)-0\.1\.0\b")),
    ("legacy_v24_demo_tarball", re.compile(r"tamperproof-seal-demo-(?:linux|macos)")),
    ("legacy_v24_seal_cli", re.compile(r"\./seal_cli\b")),
    ("legacy_v24_label", re.compile(r"\bSeal\s+v24\b")),
    ("personal_macos_home_path", re.compile(r"/Users/[A-Za-z0-9._-]+/")),
    ("personal_linux_home_path", re.compile(r"/home/[A-Za-z0-9._-]+/")),
)


@dataclass
class CodeSnippet:
    kind: str  # "bash" | "python" | "json" | "rust" | "c" | "unknown"
    text: str
    line: int


@dataclass
class ParsedHtmlDoc:
    ids: set[str] = field(default_factory=set)
    links: list[tuple[str, str, int]] = field(default_factory=list)  # (tag_attr, url, line)
    snippets: list[CodeSnippet] = field(default_factory=list)


class _DocHtmlParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=False)
        self.doc = ParsedHtmlDoc()
        self._capture_stack: list[tuple[str, str, int, list[str]]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        line = self.getpos()[0]

        elem_id = attr_map.get("id", "").strip()
        if elem_id:
            self.doc.ids.add(elem_id)

        if tag in ("a", "link", "use") and "href" in attr_map:
            self.doc.links.append((f"{tag}[href]", html.unescape(attr_map["href"]).strip(), line))
        if tag in ("script", "img", "source") and "src" in attr_map:
            self.doc.links.append((f"{tag}[src]", html.unescape(attr_map["src"]).strip(), line))

        cls = attr_map.get("class", "")
        if tag == "template" and "data-platform" in attr_map:
            plat = attr_map["data-platform"].strip().lower()
            # In developers/index.html, `data-platform="rust"` is the Python X-Seal-Receipt snippet
            kind = "python" if plat == "rust" else "bash"
            self._capture_stack.append((tag, kind, line, []))
        elif tag == "pre" and "sdk-code" in cls.split():
            self._capture_stack.append((tag, "bash", line, []))
        elif tag == "code":
            parent_is_pre = any(t == "pre" for t, _, _, _ in self._capture_stack)
            lang = ""
            for token in cls.split():
                if token.startswith("language-"):
                    lang = token[len("language-") :].strip().lower()
            if lang or parent_is_pre:
                self._capture_stack.append((tag, lang or "unknown", line, []))
        elif tag == "pre":
            self._capture_stack.append((tag, "__pre_container__", line, []))

    def handle_endtag(self, tag: str) -> None:
        if not self._capture_stack:
            return
        for idx in range(len(self._capture_stack) - 1, -1, -1):
            open_tag, kind, line, chunks = self._capture_stack[idx]
            if open_tag == tag:
                self._capture_stack.pop(idx)
                if kind != "__pre_container__":
                    raw = html.unescape("".join(chunks))
                    self.doc.snippets.append(CodeSnippet(kind=kind, text=raw, line=line))
                break

    def handle_data(self, data: str) -> None:
        if self._capture_stack:
            top_tag, top_kind, _, top_chunks = self._capture_stack[-1]
            if top_kind != "__pre_container__":
                top_chunks.append(data)

    def handle_entityref(self, name: str) -> None:
        self.handle_data(f"&{name};")

    def handle_charref(self, name: str) -> None:
        self.handle_data(f"&#{name};")


def _parse_html_file(path: Path) -> ParsedHtmlDoc:
    parser = _DocHtmlParser()
    parser.feed(path.read_text(encoding="utf-8"))
    parser.close()
    return parser.doc


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        while True:
            chunk = fh.read(1 << 20)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def _load_live_cli_flags(seal_bin: Path | None) -> dict[str, set[str]]:
    flags_map: dict[str, set[str]] = {k: set(v) for k, v in STATIC_SUBCOMMAND_FLAGS.items()}
    if seal_bin is None or not seal_bin.is_file():
        return flags_map
    for cmd in PUBLIC_CLI_SUBCOMMANDS:
        if cmd == "list":
            continue
        proc = subprocess.run([str(seal_bin), cmd, "--help"], capture_output=True, text=True, check=False)
        if proc.returncode == 0:
            found = set(re.findall(r"(?<!\w)(--[a-z0-9][a-z0-9-]*|-[a-zA-Z])\b", proc.stdout))
            flags_map[cmd] = found | set(GLOBAL_CLI_FLAGS)
    for parent, child in (
        ("license", "import"),
        ("license", "verify-attestation"),
        ("ab-update", "stage"),
        ("ab-update", "status"),
        ("ab-update", "record-failure"),
        ("ab-update", "record-success"),
    ):
        proc = subprocess.run(
            [str(seal_bin), parent, child, "--help"], capture_output=True, text=True, check=False
        )
        if proc.returncode == 0:
            found = set(re.findall(r"(?<!\w)(--[a-z0-9][a-z0-9-]*|-[a-zA-Z])\b", proc.stdout))
            flags_map[parent] |= found
    flags_map["list"] = set(flags_map["models"])
    return flags_map


def _validate_python_snippet(code: str, loc: str) -> list[str]:
    errors: list[str] = []
    try:
        tree = ast.parse(code, filename=loc)
    except SyntaxError as exc:
        return [f"{loc}: Python SyntaxError: {exc}"]

    var_types: dict[str, str] = {}
    client_vars: set[str] = set()

    def infer_call_return_type(call_node: ast.Call) -> str | None:
        if (
            isinstance(call_node.func, ast.Attribute)
            and isinstance(call_node.func.value, ast.Name)
            and call_node.func.value.id == "seal"
        ):
            fn = call_node.func.attr
            if fn == "verify":
                return "VerifiedArtifact"
            if fn == "verify_receipt":
                return "Receipt"
            if fn == "Client":
                return "Client"
        if (
            isinstance(call_node.func, ast.Attribute)
            and isinstance(call_node.func.value, ast.Name)
            and call_node.func.value.id in client_vars
            and call_node.func.attr in ("generate", "chat")
        ):
            return "GenerationResult"
        return None

    for stmt in ast.walk(tree):
        if isinstance(stmt, ast.Assign) and len(stmt.targets) == 1 and isinstance(stmt.targets[0], ast.Name):
            tname = stmt.targets[0].id
            if isinstance(stmt.value, ast.Call):
                rtype = infer_call_return_type(stmt.value)
                if rtype == "Client":
                    client_vars.add(tname)
                elif rtype:
                    var_types[tname] = rtype
        elif isinstance(stmt, ast.With):
            for item in stmt.items:
                if (
                    isinstance(item.context_expr, ast.Call)
                    and isinstance(item.optional_vars, ast.Name)
                    and infer_call_return_type(item.context_expr) == "Client"
                ):
                    client_vars.add(item.optional_vars.id)

    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom) and node.module == "seal":
            for alias in node.names:
                if alias.name not in PUBLIC_PYTHON_SEAL_EXPORTS:
                    errors.append(
                        f"{loc}: `from seal import {alias.name}` is not a public Seal SDK export"
                    )
        elif (
            isinstance(node, ast.Attribute)
            and isinstance(node.value, ast.Name)
            and node.value.id == "seal"
            and not node.attr.startswith("_")
            and node.attr not in PUBLIC_PYTHON_SEAL_EXPORTS
        ):
            errors.append(f"{loc}: `seal.{node.attr}` is not a public Seal SDK export")

        # Validate call signatures on `seal.<fn>(...)`, `SealVerifiedTransport(...)`, and `client.<method>(...)`
        if isinstance(node, ast.Call):
            contract_name: str | None = None
            contracts_table = SEAL_CALL_CONTRACTS
            if (
                isinstance(node.func, ast.Attribute)
                and isinstance(node.func.value, ast.Name)
                and node.func.value.id == "seal"
                and node.func.attr in SEAL_CALL_CONTRACTS
            ):
                contract_name = node.func.attr
            elif isinstance(node.func, ast.Name) and node.func.id in SEAL_CALL_CONTRACTS:
                contract_name = node.func.id
            elif (
                isinstance(node.func, ast.Attribute)
                and isinstance(node.func.value, ast.Name)
                and node.func.value.id in client_vars
                and node.func.attr in CLIENT_METHOD_CONTRACTS
            ):
                contract_name = node.func.attr
                contracts_table = CLIENT_METHOD_CONTRACTS

            if contract_name is not None:
                max_pos, allowed_kw = contracts_table[contract_name]
                if len(node.args) > max_pos:
                    errors.append(
                        f"{loc}: `{contract_name}()` accepts at most {max_pos} positional arg(s), got {len(node.args)}"
                    )
                for kw in node.keywords:
                    if kw.arg is not None and kw.arg not in allowed_kw:
                        errors.append(
                            f"{loc}: `{contract_name}()` got unexpected keyword argument `{kw.arg}=` "
                            f"(allowed: {sorted(allowed_kw)})"
                        )
                # Catch `client.chat("...")` passing a str instead of `messages=[...]`
                if (
                    contracts_table is CLIENT_METHOD_CONTRACTS
                    and contract_name in ("chat", "stream_chat")
                    and node.args
                    and isinstance(node.args[0], ast.Constant)
                    and isinstance(node.args[0].value, str)
                ):
                    errors.append(
                        f"{loc}: `client.{contract_name}()` expects `messages: list[dict]`, not a `str` "
                        f"(use `client.generate(...)` for string prompts)"
                    )
                # Validate model alias string literals in `seal.verify("<alias>")` / `seal.load("<alias>")`
                if (
                    contracts_table is SEAL_CALL_CONTRACTS
                    and contract_name in ("verify", "load")
                    and node.args
                    and isinstance(node.args[0], ast.Constant)
                    and isinstance(node.args[0].value, str)
                ):
                    lit = node.args[0].value.strip()
                    is_path_or_uri = (
                        "/" in lit
                        or "\\" in lit
                        or lit.startswith(".")
                        or lit.endswith((".sealpkg", ".seal.gguf", ".onnx", ".safetensors"))
                    )
                    if not is_path_or_uri and lit.lower() not in ALL_VALID_ALIASES:
                        errors.append(
                            f"{loc}: `{contract_name}({lit!r})` references unknown demo alias "
                            f"(valid aliases: {sorted(ALL_VALID_ALIASES)})"
                        )

        # Validate dataclass field accesses (`art.<field>`, `reply.<field>`, `reply.receipt.<field>`)
        if isinstance(node, ast.Attribute) and isinstance(node.value, ast.Name):
            vtype = var_types.get(node.value.id)
            if vtype and node.attr not in DATACLASS_ATTRS[vtype]:
                errors.append(f"{loc}: `{vtype}` has no attribute `.{node.attr}`")
        if (
            isinstance(node, ast.Attribute)
            and isinstance(node.value, ast.Attribute)
            and isinstance(node.value.value, ast.Name)
            and var_types.get(node.value.value.id) == "GenerationResult"
            and node.value.attr == "receipt"
            and node.attr not in DATACLASS_ATTRS["Receipt"]
        ):
            errors.append(f"{loc}: `Receipt` (`reply.receipt`) has no attribute `.{node.attr}`")

        # Catch `reply.receipt["..."]` subscripting on `Receipt` dataclass
        if isinstance(node, ast.Subscript):
            val = node.value
            if (isinstance(val, ast.Name) and var_types.get(val.id) in DATACLASS_ATTRS) or (
                isinstance(val, ast.Attribute)
                and isinstance(val.value, ast.Name)
                and var_types.get(val.value.id) == "GenerationResult"
                and val.attr == "receipt"
            ):
                errors.append(
                    f"{loc}: `Receipt` / `VerifiedArtifact` is a frozen dataclass, not subscriptable with `[...]`"
                )

    return errors


def _validate_shell_snippet(
    code: str,
    loc: str,
    cli_flags: dict[str, set[str]],
    recorded_shas: list[tuple[str, str, str]],
) -> list[str]:
    errors: list[str] = []

    # Track `file=...` and `sha=...` pairs inside download snippets
    m_file = re.search(r"(?:^|\n)\s*file=([A-Za-z0-9._-]+)", code)
    m_sha = re.search(r"(?:^|\n)\s*sha=([0-9a-fA-F]{64})\b", code)
    if m_file and m_sha:
        recorded_shas.append((loc, m_file.group(1), m_sha.group(1).lower()))

    # Validate inline `python3 -c '...'` or `python3 -c "..."` blocks inside shell examples
    for m_py in re.finditer(r"python3?\s+-c\s+'([^']+)'|python3?\s+-c\s+\"([^\"]+)\"", code, re.DOTALL):
        py_src = m_py.group(1) if m_py.group(1) is not None else m_py.group(2)
        if py_src and "$(" not in py_src:
            errors.extend(_validate_python_snippet(py_src, f"{loc} (inline python -c)"))

    joined = re.sub(r"\\\n\s*", " ", code)
    for raw_line in joined.splitlines():
        # Handle `&&`-chained commands on single or multi-line quickstarts
        for segment in raw_line.split("&&"):
            stripped = re.sub(r"^\$\s+", "", segment.strip())
            if not stripped or stripped.startswith("#"):
                continue
            m = re.match(r"^(?:\./(?:bin/)?)?seal\s+([a-z][a-z0-9-]*)\b(.*)$", stripped)
            if not m:
                continue
            subcmd, rest = m.group(1), m.group(2)
            if subcmd not in PUBLIC_CLI_SUBCOMMANDS:
                errors.append(
                    f"{loc}: non-public or unknown CLI subcommand `seal {subcmd}` in `{stripped}`"
                )
                continue
            seal_part, _, _ = rest.partition(" -- ")
            seal_part = re.sub(r"\s+#.*$", "", seal_part)
            valid_flags = cli_flags.get(subcmd, set(GLOBAL_CLI_FLAGS))
            for flag in re.findall(r"(?:^|\s)(--[a-z0-9][a-z0-9-]*|-[a-zA-Z])\b", seal_part):
                if flag not in valid_flags:
                    errors.append(
                        f"{loc}: unsupported flag `{flag}` for `seal {subcmd}` in `{stripped}`"
                    )

            # Validate short demo model aliases passed to `seal verify <target>` or `seal serve <target>`
            if subcmd in ("verify", "serve"):
                tokens = seal_part.strip().split()
                # Find first positional token (skipping flags and flag values)
                value_flags = {
                    "--seal-file",
                    "--host",
                    "--port",
                    "--model-name",
                    "--max-context",
                    "--reasoning-budget",
                    "--cache-reuse",
                    "--receipt-key-file",
                    "--receipt-key-hex",
                    "--license",
                    "--lease-url",
                    "--attestation-policy-hash",
                    "--expected-sha256",
                }
                idx = 0
                pos_target: str | None = None
                while idx < len(tokens):
                    tok = tokens[idx]
                    if tok in value_flags:
                        idx += 2
                        continue
                    if tok.startswith("-"):
                        idx += 1
                        continue
                    pos_target = tok.strip("\"'")
                    break
                if pos_target:
                    looks_like_path_or_placeholder = (
                        "/" in pos_target
                        or "\\" in pos_target
                        or pos_target.startswith((".", "~", "$", "<", "{"))
                        or pos_target.endswith((".sealpkg", ".seal.gguf"))
                    )
                    if not looks_like_path_or_placeholder and pos_target.lower() not in ALL_VALID_ALIASES:
                        errors.append(
                            f"{loc}: `seal {subcmd} {pos_target}` is not a valid public demo alias "
                            f"(expected one of {sorted(ALL_VALID_ALIASES)})"
                        )
    return errors


def _validate_json_snippet(code: str, loc: str) -> list[str]:
    stripped = code.strip()
    if not stripped:
        return []
    # Allow illustrative `"..."` inside documented JSON output envelopes while enforcing strict syntax
    normalized = re.sub(r":\s*\.\.\.(\s*[,}\]])", r': "..."\1', stripped)
    try:
        parsed = json.loads(normalized)
    except json.JSONDecodeError as exc:
        return [f"{loc}: invalid JSON block: {exc}"]
    if isinstance(parsed, dict) and parsed.get("$schema") == "https://opencode.ai/config.json":
        prov = parsed.get("provider", {}).get("seal-local", {})
        base_url = prov.get("options", {}).get("baseURL", "")
        if not base_url.endswith("/v1") or not prov.get("models"):
            return [f"{loc}: OpenCode config block missing `/v1` baseURL or `models` map"]
    return []


def _resolve_internal_target(
    url: str,
    source_html: Path,
    site_root: Path | None,
    docs_root: Path | None,
) -> tuple[Path | None, str | None, str | None]:
    """Return `(resolved_file_path, fragment, immediate_error)` for internal links, or `(None, None, None)` if external."""
    if not url or url.startswith(("mailto:", "tel:", "data:", "javascript:")):
        return None, None, None

    split = urllib.parse.urlsplit(url)
    frag = split.fragment or None
    path_part = urllib.parse.unquote(split.path)

    base_dir: Path | None = None
    # Ignore external `tamperproof.io` links when running standalone in `seal-docs` without `site_root`
    if split.scheme in ("http", "https"):
        host = (split.hostname or "").lower()
        if host == "tamperproof.io":
            if site_root is None:
                return None, None, None
            base_dir = site_root
            path_part = path_part if path_part.startswith("/") else f"/{path_part}"
        elif host == "docs.tamperproof.io":
            base_dir = docs_root if docs_root is not None else (site_root / "docs" if site_root else None)
            if base_dir is None:
                return None, None, None
            path_part = path_part if path_part.startswith("/") else f"/{path_part}"
        else:
            return None, None, None

    if not path_part:
        # Pure `#fragment` on current page
        return source_html, frag, None

    # Determine which repo root owns `source_html`
    owner_root: Path
    if docs_root is not None and (source_html == docs_root or docs_root in source_html.parents):
        owner_root = docs_root
    elif site_root is not None:
        owner_root = site_root
    else:
        assert docs_root is not None
        owner_root = docs_root

    effective_root = base_dir if base_dir is not None else owner_root
    if path_part.startswith("/"):
        candidate = (effective_root / path_part.lstrip("/")).resolve()
        # Note: in `seal-docs`, root-relative `/docs/errors/...` is not valid unless on `tamperproof.io`,
        # whereas `/contact/` etc. use `https://tamperproof.io/...`.
    else:
        candidate = (source_html.parent / path_part).resolve()

    if candidate.is_dir():
        index_cand = candidate / "index.html"
        if index_cand.is_file():
            return index_cand, frag, None
        return None, frag, f"directory `{path_part}` has no `index.html`"
    if candidate.is_file():
        return candidate, frag, None
    if not candidate.suffix and (candidate / "index.html").is_file():
        return candidate / "index.html", frag, None
    return None, frag, f"target `{path_part}` does not exist ({candidate})"


def verify_static_repos(
    *,
    site_root: Path | None,
    docs_root: Path | None,
    seal_bin: Path | None,
) -> tuple[list[str], dict[str, Any]]:
    errors: list[str] = []
    cli_flags = _load_live_cli_flags(seal_bin)
    recorded_shas: list[tuple[str, str, str]] = []

    roots: list[tuple[str, Path]] = []
    if site_root is not None:
        roots.append(("site", site_root.resolve()))
    if docs_root is not None:
        roots.append(("docs", docs_root.resolve()))

    parsed_html: dict[Path, ParsedHtmlDoc] = {}
    scanned_text_files = 0
    checked_links = 0
    checked_snippets = 0

    for label, root in roots:
        if not root.is_dir():
            errors.append(f"[{label}] root directory not found: {root}")
            continue
        for fpath in sorted(root.rglob("*")):
            if any(part.startswith(".git") or part == "node_modules" for part in fpath.parts):
                continue
            if not fpath.is_file():
                continue
            rel = f"{label}:{fpath.relative_to(root).as_posix()}"

            if fpath.suffix.lower() in {".html", ".js", ".css", ".md", ".xml", ".json"}:
                scanned_text_files += 1
                text = fpath.read_text(encoding="utf-8")
                # Skip scanning this verifier script itself if placed inside `scripts/`
                if fpath.name not in {"verify_site.py", "verify_docs.py", "verify_public_website_and_demos.py"}:
                    for rule_name, pat in FORBIDDEN_PUBLIC_STRINGS:
                        m = pat.search(text)
                        if m:
                            errors.append(f"{rel}: matched forbidden public pattern `{rule_name}` (`{m.group(0)}`)")

            if fpath.suffix.lower() == ".html":
                parsed = _parse_html_file(fpath)
                parsed_html[fpath.resolve()] = parsed

                for idx, snip in enumerate(parsed.snippets, start=1):
                    checked_snippets += 1
                    sloc = f"{rel}:{snip.line} (block #{idx} [{snip.kind}])"
                    if snip.kind == "python":
                        errors.extend(_validate_python_snippet(snip.text, sloc))
                    elif snip.kind == "json":
                        errors.extend(_validate_json_snippet(snip.text, sloc))
                    elif snip.kind in ("bash", "sh", "shell", "unknown"):
                        # Heuristic: if an unlabeled block starts with `{` and ends with `}`, parse as JSON
                        st = snip.text.strip()
                        if snip.kind == "unknown" and st.startswith("{") and st.endswith("}"):
                            errors.extend(_validate_json_snippet(snip.text, sloc))
                        elif snip.kind == "unknown" and st.startswith("import seal"):
                            errors.extend(_validate_python_snippet(snip.text, sloc))
                        else:
                            errors.extend(_validate_shell_snippet(snip.text, sloc, cli_flags, recorded_shas))

    # Second pass: resolve all links & `#fragment` IDs across parsed HTML pages
    s_root = site_root.resolve() if site_root and site_root.is_dir() else None
    d_root = docs_root.resolve() if docs_root and docs_root.is_dir() else None

    for html_path, doc in parsed_html.items():
        owner = s_root if (s_root and (html_path == s_root or s_root in html_path.parents)) else d_root
        rel = html_path.relative_to(owner).as_posix() if owner else str(html_path)
        for attr_name, url, line in doc.links:
            target_file, frag, err = _resolve_internal_target(url, html_path, s_root, d_root)
            if err is not None:
                # If `docs_root` standalone points to `https://tamperproof.io/...` without `site_root` checked out, skip external domain
                errors.append(f"{rel}:{line}: broken {attr_name}=`{url}` -> {err}")
                continue
            if target_file is None:
                continue
            checked_links += 1
            if frag and target_file.suffix.lower() == ".html":
                target_doc = parsed_html.get(target_file.resolve())
                if target_doc is None and target_file.is_file():
                    target_doc = _parse_html_file(target_file)
                    parsed_html[target_file.resolve()] = target_doc
                if target_doc is not None and frag not in target_doc.ids:
                    errors.append(
                        f"{rel}:{line}: broken anchor `#{frag}` in `{url}` "
                        f"(target `{target_file.name}` has ids: {sorted(target_doc.ids)[:12]})"
                    )

    # Validate `search-index.js` entries resolve to real HTML files & real `#anchor` IDs
    search_roots: list[Path] = []
    if s_root and (s_root / "docs" / "assets" / "search-index.js").is_file():
        search_roots.append(s_root / "docs")
    if d_root and (d_root / "assets" / "search-index.js").is_file():
        search_roots.append(d_root)

    for sdoc_root in search_roots:
        idx_js = (sdoc_root / "assets" / "search-index.js").read_text(encoding="utf-8")
        paths_in_idx = re.findall(r'path:\s*"([^"]*)"', idx_js)
        if len(paths_in_idx) < 10:
            errors.append(f"{sdoc_root}/assets/search-index.js: expected >=10 indexed entries, got {len(paths_in_idx)}")
        for raw_p in paths_in_idx:
            p_part, _, frag_part = raw_p.partition("#")
            page_file = (sdoc_root / p_part / "index.html").resolve() if p_part else (sdoc_root / "index.html").resolve()
            if not page_file.is_file():
                errors.append(f"search-index.js: indexed path `{raw_p}` missing file `{page_file}`")
                continue
            if frag_part:
                tdoc = parsed_html.get(page_file) or _parse_html_file(page_file)
                if frag_part not in tdoc.ids:
                    errors.append(f"search-index.js: indexed anchor `#{frag_part}` missing in `{p_part}index.html`")

    # Verify `tamperproofai.github.io/docs` and `seal-docs` are 100% synchronized when both are present
    if s_root is not None and d_root is not None and (s_root / "docs").is_dir():
        site_docs = s_root / "docs"
        ignore_names = {"CNAME", "README.md", ".nojekyll"}
        site_files = {
            p.relative_to(site_docs).as_posix(): p
            for p in site_docs.rglob("*")
            if p.is_file() and p.name not in ignore_names and ".git" not in p.parts
        }
        standalone_files = {
            p.relative_to(d_root).as_posix(): p
            for p in d_root.rglob("*")
            if p.is_file()
            and p.name not in ignore_names
            and ".git" not in p.parts
            and ".github" not in p.parts
            and "scripts" not in p.parts
        }
        only_in_site = sorted(set(site_files) - set(standalone_files))
        only_in_docs = sorted(set(standalone_files) - set(site_files))
        if only_in_site:
            errors.append(f"Docs mirror drift — files in tamperproof.io/docs missing from seal-docs: {only_in_site}")
        if only_in_docs:
            errors.append(f"Docs mirror drift — files in seal-docs missing from tamperproof.io/docs: {only_in_docs}")
        for shared_rel in sorted(set(site_files) & set(standalone_files)):
            if site_files[shared_rel].read_bytes() != standalone_files[shared_rel].read_bytes():
                errors.append(f"Docs mirror drift — content mismatch on `{shared_rel}`")

    # Verify every `sha=<64-hex>` in HTML snippets matches actual `downloads/<file>` SHA-256
    if s_root is not None:
        dl_dir = s_root / "downloads"
        for loc, fname, expected_sha in recorded_shas:
            fpath = dl_dir / fname
            if not fpath.is_file():
                errors.append(f"{loc}: referenced download `{fname}` missing in `{dl_dir}`")
            else:
                actual_sha = _sha256_file(fpath)
                if actual_sha != expected_sha:
                    errors.append(
                        f"{loc}: SHA-256 mismatch for `{fname}`: HTML has `{expected_sha}`, file has `{actual_sha}`"
                    )

    stats = {
        "html_pages": len(parsed_html),
        "scanned_text_files": scanned_text_files,
        "checked_internal_links": checked_links,
        "checked_code_snippets": checked_snippets,
        "checked_download_shas": len(recorded_shas),
    }
    return errors, stats


def verify_download_artifacts_e2e(site_root: Path, *, test_wheel_venv: bool = True) -> tuple[list[str], dict[str, Any]]:
    """Unpack and execute the actual website `downloads/*` tarball & wheel in clean-room temp dirs."""
    errors: list[str] = []
    dl_dir = site_root.resolve() / "downloads"
    tar_path = dl_dir / "seal-0.4.0-aarch64-apple-darwin.tar.gz"
    whl_path = dl_dir / "tamperproof-0.4.0-cp310-abi3-macosx_15_0_arm64.whl"

    for req in (tar_path, whl_path):
        if not req.is_file():
            errors.append(f"Missing public download artifact: {req}")
    if errors:
        return errors, {}

    # Reject any unexpected/legacy files in `downloads/`
    allowed_downloads = {tar_path.name, whl_path.name}
    extra_downloads = sorted(p.name for p in dl_dir.iterdir() if p.is_file() and not p.name.startswith(".") and p.name not in allowed_downloads)
    if extra_downloads:
        errors.append(f"Unexpected or legacy files in `downloads/`: {extra_downloads}")

    info: dict[str, Any] = {
        "tarball_sha256": _sha256_file(tar_path),
        "wheel_sha256": _sha256_file(whl_path),
        "executed_native_macos_arm64": False,
    }

    if platform.system() != "Darwin" or platform.machine() != "arm64":
        return errors, info

    info["executed_native_macos_arm64"] = True
    with tempfile.TemporaryDirectory(prefix="seal_site_dl_e2e_") as tmp_str:
        tmp = Path(tmp_str)
        unpack_dir = tmp / "cli_unpack"
        unpack_dir.mkdir()
        with tarfile.open(tar_path, "r:gz") as tf:
            tf.extractall(unpack_dir)

        seal_cli = unpack_dir / "bin" / "seal"
        seal_lib = unpack_dir / "lib" / "libseal_plugin.dylib"
        if not seal_cli.is_file() or not seal_lib.is_file():
            errors.append(f"Tarball `{tar_path.name}` missing `bin/seal` or `lib/libseal_plugin.dylib`")
            return errors, info

        clean_env = {
            "PATH": "/usr/bin:/bin:/usr/sbin:/sbin",
            "HOME": os.environ.get("HOME", str(tmp)),
            "TMPDIR": str(tmp),
        }

        # 1. `seal --version`
        v_res = subprocess.run([str(seal_cli), "--version"], env=clean_env, capture_output=True, text=True, check=False)
        if v_res.returncode != 0 or "0.4.0" not in v_res.stdout:
            errors.append(f"Public tarball `seal --version` failed: {v_res.stdout} {v_res.stderr}")

        # 2. `seal doctor --json --redact`
        d_res = subprocess.run(
            [str(seal_cli), "doctor", "--json", "--redact"], env=clean_env, capture_output=True, text=True, check=False
        )
        if d_res.returncode != 0:
            errors.append(f"Public tarball `seal doctor` failed (rc={d_res.returncode}): {d_res.stdout} {d_res.stderr}")
        else:
            d_json = json.loads(d_res.stdout)
            if not d_json.get("ok"):
                errors.append(f"Public tarball `seal doctor` reported ok=False: {d_json}")

        # 3. `seal models --json` matches all 7 catalog entries
        m_res = subprocess.run(
            [str(seal_cli), "models", "--json"], env=clean_env, capture_output=True, text=True, check=False
        )
        if m_res.returncode != 0:
            errors.append(f"Public tarball `seal models --json` failed: {m_res.stderr}")
        else:
            m_data = json.loads(m_res.stdout).get("data", {})
            got_aliases = [entry["alias"] for entry in m_data.get("models", [])]
            exp_aliases = [entry["alias"] for entry in PUBLIC_DEMO_CATALOG]
            if got_aliases != exp_aliases:
                errors.append(f"`seal models` aliases mismatch: got {got_aliases}, expected {exp_aliases}")

        # 4. `seal protect` MUST fail closed with `SEAL-E403` (exit code 5)
        p_res = subprocess.run(
            [str(seal_cli), "protect", "dummy.safetensors", "-o", "out.sealpkg", "--json"],
            env=clean_env,
            capture_output=True,
            text=True,
            check=False,
        )
        if p_res.returncode != 5 or '"SEAL-E403"' not in p_res.stdout:
            errors.append(
                f"Public tarball `seal protect` did not fail closed with SEAL-E403/exit 5: rc={p_res.returncode}, out={p_res.stdout}"
            )

        # 5. If any complete `0.4.0` `SEALPKG1` demo (`snapshots/*/model.sealpkg`) is cached locally,
        #    verify it with the unpacked public binary AND run the 1-bit tamper `SEAL-E203` test!
        hf_hub = Path(clean_env["HOME"]) / ".cache" / "huggingface" / "hub"
        for entry in PUBLIC_DEMO_CATALOG:
            cached_alias = entry["alias"]
            slug = entry["hf_repo"].split("/", 1)[1]
            snaps_dir = hf_hub / f"models--tamperproofai--{slug}" / "snapshots"
            has_040_pkg = snaps_dir.is_dir() and any(
                (rev / "model.sealpkg").is_file() for rev in snaps_dir.iterdir() if rev.is_dir()
            )
            if has_040_pkg:
                vfy = subprocess.run(
                    [str(seal_cli), "verify", cached_alias, "--json"],
                    env=clean_env,
                    capture_output=True,
                    text=True,
                    check=False,
                )
                if vfy.returncode != 0:
                    errors.append(f"Public tarball `seal verify {cached_alias}` failed: {vfy.stdout} {vfy.stderr}")
                else:
                    vfy_payload = json.loads(vfy.stdout)
                    vfy_data = vfy_payload.get("data", vfy_payload)
                    pkg_p = Path(vfy_data["pkg_path"])
                    tampered = tmp / "tampered.sealpkg"
                    raw_b = bytearray(pkg_p.read_bytes())
                    raw_b[-1] ^= 0x01
                    tampered.write_bytes(bytes(raw_b))
                    bad_vfy = subprocess.run(
                        [str(seal_cli), "verify", str(tampered), "--json"],
                        env=clean_env,
                        capture_output=True,
                        text=True,
                        check=False,
                    )
                    if bad_vfy.returncode != 3 or '"SEAL-E203"' not in bad_vfy.stdout:
                        errors.append(
                            f"1-bit tamper test failed to return SEAL-E203/exit 3: rc={bad_vfy.returncode} {bad_vfy.stdout}"
                        )
                    else:
                        info["verified_cached_demo"] = cached_alias
                break

        # 6. Clean-room isolated `venv` install & execution of public `.whl`
        if test_wheel_venv and sys.version_info >= (3, 10):
            venv_dir = tmp / "wheel_venv"
            subprocess.run([sys.executable, "-m", "venv", str(venv_dir)], check=True)
            vpy = venv_dir / "bin" / "python"
            vpip = venv_dir / "bin" / "pip"
            online_inst = subprocess.run(
                [str(vpip), "install", "--quiet", "--disable-pip-version-check", str(whl_path)],
                capture_output=True,
                text=True,
                check=False,
            )
            if online_inst.returncode != 0:
                # Offline sandbox fallback: seed ONLY 3rd-party core runtime deps (`numpy`, `cryptography`)
                sp_proc = subprocess.run(
                    [str(vpy), "-c", "import sysconfig; print(sysconfig.get_paths()['purelib'])"],
                    capture_output=True,
                    text=True,
                    check=True,
                )
                venv_sp = Path(sp_proc.stdout.strip())
                seed_pkgs = ("numpy", "cryptography", "cffi", "_cffi_backend", "pycparser")
                for host_sp in {
                    Path(sysconfig.get_paths()["purelib"]).resolve(),
                    Path(sysconfig.get_paths()["platlib"]).resolve(),
                }:
                    if not host_sp.is_dir():
                        continue
                    for item in host_sp.iterdir():
                        if any(
                            item.name == p or item.name.startswith((f"{p}-", f"{p}.", f"{p}_"))
                            for p in seed_pkgs
                        ):
                            dst = venv_sp / item.name
                            if not dst.exists():
                                if item.is_dir():
                                    shutil.copytree(
                                        item, dst, ignore=shutil.ignore_patterns("__pycache__", "*.pyc")
                                    )
                                elif item.is_file():
                                    shutil.copy2(item, dst)
                subprocess.run(
                    [
                        str(vpip),
                        "install",
                        "--quiet",
                        "--disable-pip-version-check",
                        "--no-index",
                        str(whl_path),
                    ],
                    check=True,
                )
            py_test_code = """
import json, seal
from seal.errors import SealError

models = seal.list_models()
assert len(models) == 7, f"Expected 7 public demo models, got {len(models)}"
rep = seal.doctor()
assert rep.version == "0.4.0", rep
pub_dict = rep.to_public_dict()
assert pub_dict["version"] == "0.4.0"

# Confirm `seal.protect` fails closed with SEAL-E403 in the public wheel
try:
    seal.protect("a.safetensors", "b.sealpkg")
    raise AssertionError("seal.protect unexpectedly succeeded in public wheel!")
except SealError as exc:
    assert exc.code == "SEAL-E403", f"Expected SEAL-E403, got {exc.code}"

print(json.dumps({"wheel_ok": True, "models": len(models), "protect_blocked": "SEAL-E403"}))
"""
            venv_env = dict(clean_env)
            venv_env["PATH"] = f"{venv_dir / 'bin'}:{clean_env['PATH']}"
            w_res = subprocess.run(
                [str(vpy), "-c", py_test_code],
                cwd=str(tmp),
                env=venv_env,
                capture_output=True,
                text=True,
                check=False,
            )
            if w_res.returncode != 0:
                errors.append(f"Public wheel isolated venv test failed:\n{w_res.stdout}\n{w_res.stderr}")
            else:
                info["wheel_venv"] = json.loads(w_res.stdout.strip())

    return errors, info


def verify_live_hf_demo_repos(*, timeout_sec: float = 20.0) -> tuple[list[str], list[dict[str, Any]]]:
    """Verify all 7 `huggingface.co/tamperproofai/*` demo repos live over HTTPS."""
    errors: list[str] = []
    checked: list[dict[str, Any]] = []

    for entry in PUBLIC_DEMO_CATALOG:
        alias = entry["alias"]
        hf_repo = entry["hf_repo"]
        exp_fmt = entry["format"]
        api_url = f"https://huggingface.co/api/models/{hf_repo}"

        try:
            req = urllib.request.Request(api_url, headers={"User-Agent": "seal-public-docs-verifier/0.4.0"})
            with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                meta = json.loads(resp.read().decode("utf-8"))
        except Exception as exc:
            errors.append(f"[live-hf] `{hf_repo}` ({alias}) metadata fetch failed: {exc}")
            continue

        if meta.get("private") is True:
            errors.append(f"[live-hf] `{hf_repo}` is marked private!")

        siblings = {s.get("rfilename", "") for s in meta.get("siblings", []) if isinstance(s, dict)}
        if "model.sealpkg" not in siblings:
            errors.append(f"[live-hf] `{hf_repo}` missing `model.sealpkg` (files: {sorted(siblings)})")
        if exp_fmt == "seal-gguf" and "model.seal.gguf" not in siblings:
            errors.append(f"[live-hf] `{hf_repo}` missing `model.seal.gguf` (files: {sorted(siblings)})")
        if "README.md" not in siblings:
            errors.append(f"[live-hf] `{hf_repo}` missing `README.md`")

        for forbidden_file in ("model.seal", "seal-manifest.json"):
            if forbidden_file in siblings:
                errors.append(f"[live-hf] `{hf_repo}` still contains legacy pre-0.4.0 `{forbidden_file}`")
        for fname in siblings:
            if fname.endswith((".pt", ".pth", ".pkl", ".key", "_keys.json")):
                errors.append(f"[live-hf] `{hf_repo}` contains forbidden file `{fname}`")

        # Fetch README.md and check hygiene + quickstart alias presence
        readme_url = f"https://huggingface.co/{hf_repo}/resolve/main/README.md"
        try:
            r_req = urllib.request.Request(readme_url, headers={"User-Agent": "seal-public-docs-verifier/0.4.0"})
            with urllib.request.urlopen(r_req, timeout=timeout_sec) as r_resp:
                readme_text = r_resp.read().decode("utf-8")
            for rule_name, pat in FORBIDDEN_PUBLIC_STRINGS:
                m = pat.search(readme_text)
                if m:
                    errors.append(f"[live-hf] `{hf_repo}/README.md` matched forbidden `{rule_name}` (`{m.group(0)}`)")
            if alias not in readme_text:
                errors.append(f"[live-hf] `{hf_repo}/README.md` does not mention its short alias `{alias}`")
        except Exception as exc:
            errors.append(f"[live-hf] `{hf_repo}/README.md` fetch failed: {exc}")

        # Fetch 96-byte prefix of `model.sealpkg` via HTTP Range and verify `SEALPKG1` binary header
        pkg_url = f"https://huggingface.co/{hf_repo}/resolve/main/model.sealpkg"
        try:
            p_req = urllib.request.Request(
                pkg_url,
                headers={
                    "User-Agent": "seal-public-docs-verifier/0.4.0",
                    "Range": "bytes=0-95",
                },
            )
            with urllib.request.urlopen(p_req, timeout=timeout_sec) as p_resp:
                hdr = p_resp.read(96)
            if len(hdr) < 64 or hdr[:8] != b"SEALPKG1":
                errors.append(f"[live-hf] `{hf_repo}/model.sealpkg` invalid magic: {hdr[:8]!r}")
            else:
                ver, flags = struct.unpack("<II", hdr[8:16])
                payload_ct_len = struct.unpack("<Q", hdr[56:64])[0]
                # kFlagKekWrapped (1<<2) | kFlagPortable (1<<3) == 0x0C
                if ver != 1 or (flags & 0x0C) != 0x0C or payload_ct_len == 0:
                    errors.append(
                        f"[live-hf] `{hf_repo}/model.sealpkg` unexpected header: ver={ver}, flags=0x{flags:x}, ct_len={payload_ct_len}"
                    )
                else:
                    checked.append(
                        {
                            "alias": alias,
                            "hf_repo": hf_repo,
                            "format": exp_fmt,
                            "sealpkg_version": ver,
                            "portable": True,
                            "directory_ct_bytes": payload_ct_len,
                            "file_count": len(siblings),
                        }
                    )
        except urllib.error.HTTPError as exc:
            errors.append(f"[live-hf] `{hf_repo}/model.sealpkg` Range check HTTP {exc.code}: {exc}")
        except Exception as exc:
            errors.append(f"[live-hf] `{hf_repo}/model.sealpkg` Range check failed: {exc}")

    return errors, checked


def _autodetect_default_paths() -> tuple[Path | None, Path | None, Path | None]:
    here = Path(__file__).resolve()
    for repo_root in here.parents:
        # Case 1: Running from `seal/scripts/verify_public_website_and_demos.py`
        if (repo_root / "Cargo.toml").is_file() and (repo_root / "src" / "seal").is_dir():
            parent = repo_root.parent
            s_root = parent / "tamperproofai.github.io"
            d_root = parent / "seal-docs"
            pub_bin = repo_root / "target" / "public-target" / "release" / "seal"
            dev_bin = repo_root / "seal"
            sbin = pub_bin if pub_bin.is_file() else (dev_bin if dev_bin.is_file() else None)
            return (
                s_root if s_root.is_dir() else None,
                d_root if d_root.is_dir() else None,
                sbin,
            )

        # Case 2: Running from `tamperproofai.github.io/.github/scripts/verify_site.py`
        if (repo_root / "developers" / "index.html").is_file() and (repo_root / "docs").is_dir():
            sib_docs = repo_root.parent / "seal-docs"
            return repo_root, (sib_docs if sib_docs.is_dir() else None), None

        # Case 3: Running from `seal-docs/.github/scripts/verify_docs.py`
        if (repo_root / "quickstart" / "index.html").is_file() and (
            repo_root / "assets" / "search-index.js"
        ).is_file():
            sib_site = repo_root.parent / "tamperproofai.github.io"
            return (sib_site if sib_site.is_dir() else None), repo_root, None

    return None, None, None


def main() -> int:
    def_site, def_docs, def_bin = _autodetect_default_paths()
    ap = argparse.ArgumentParser(description="Verify Tamper Proof public website, documentation & demo bundles.")
    ap.add_argument("--site-root", type=Path, default=def_site, help="Path to tamperproofai.github.io checkout.")
    ap.add_argument("--docs-root", type=Path, default=def_docs, help="Path to seal-docs checkout.")
    ap.add_argument("--seal-bin", type=Path, default=def_bin, help="Optional live `seal` binary for `--help` cross-check.")
    ap.add_argument(
        "--verify-downloads",
        action="store_true",
        help="Verify `downloads/*` SHA-256 and execute tarball + isolated wheel venv tests on macOS arm64.",
    )
    ap.add_argument(
        "--skip-wheel-venv",
        action="store_true",
        help="Skip creating a temporary Python venv when `--verify-downloads` is enabled.",
    )
    ap.add_argument(
        "--live-hf",
        action="store_true",
        help="Query all 7 live `huggingface.co/tamperproofai/*` demo repos over HTTPS.",
    )
    ap.add_argument("--json", action="store_true", help="Emit JSON summary on stdout.")
    args = ap.parse_args()

    if args.site_root is None and args.docs_root is None:
        print("[public-verify] FAIL: neither `--site-root` nor `--docs-root` found.", file=sys.stderr)
        return 2

    all_errors: list[str] = []
    static_errs, stats = verify_static_repos(
        site_root=args.site_root,
        docs_root=args.docs_root,
        seal_bin=args.seal_bin,
    )
    all_errors.extend(static_errs)

    dl_report: dict[str, Any] = {}
    if args.verify_downloads:
        if args.site_root is None:
            all_errors.append("--verify-downloads requires `--site-root`.")
        else:
            dl_errs, dl_report = verify_download_artifacts_e2e(
                args.site_root, test_wheel_venv=not args.skip_wheel_venv
            )
            all_errors.extend(dl_errs)

    hf_report: list[dict[str, Any]] = []
    if args.live_hf:
        hf_errs, hf_report = verify_live_hf_demo_repos()
        all_errors.extend(hf_errs)

    summary = {
        "ok": len(all_errors) == 0,
        "error_count": len(all_errors),
        "static": stats,
        "downloads": dl_report,
        "live_hf_repos": hf_report,
        "errors": all_errors,
    }

    if args.json:
        print(json.dumps(summary, indent=2))
    else:
        if all_errors:
            for err in all_errors:
                print(f"[public-verify] FAIL: {err}", file=sys.stderr)
            print(f"[public-verify] FAILED with {len(all_errors)} error(s).", file=sys.stderr)
        else:
            print(
                f"[public-verify] PASS: pages={stats['html_pages']}, "
                f"links={stats['checked_internal_links']}, "
                f"snippets={stats['checked_code_snippets']}, "
                f"downloads_e2e={bool(dl_report)}, "
                f"live_hf_repos={len(hf_report)}"
            )

    return 0 if not all_errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
