#!/usr/bin/env python3
"""
seal_runtime.py — Public Zero-Secret Runtime SDK for Tamper Proof AI `.seal` Model Binaries.

Contains ONLY the public ctypes inference runtime bindings (`ms_open`, `ms_generate`,
`ms_forward_vec`, `ms_forward_graph`, `ms_get_telemetry`, `ms_get_receipt`, `ms_close`).
Contains zero compiler code, zero weight transforms, and zero signing keys.

Quickstart:
  python3 seal_runtime.py run ./tinyllm_demo.seal --tokens 1,5,9,13 --steps 8
"""
from __future__ import annotations

import argparse
import ctypes
import json
import os
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Union

ACCEL_AUTO = 0
ACCEL_CPU = 1
ACCEL_METAL = 2
ACCEL_CUDA = 3


class _TopLogit(ctypes.Structure):
    _fields_ = [("id", ctypes.c_int32), ("logit", ctypes.c_float)]


class _Telemetry(ctypes.Structure):
    _fields_ = [
        ("shard_bytes", ctypes.c_uint64),
        ("transform_bytes", ctypes.c_uint64),
        ("runtime_arena_bytes", ctypes.c_uint64),
        ("model_kind", ctypes.c_uint32),
        ("quant_mode", ctypes.c_uint32),
        ("hidden_dim", ctypes.c_uint32),
        ("inter_dim", ctypes.c_uint32),
        ("num_layers", ctypes.c_uint32),
        ("vocab_size", ctypes.c_uint32),
        ("accel_active", ctypes.c_uint32),
        ("distill_tripped", ctypes.c_uint32),
        ("tamper_flags", ctypes.c_uint32),
        ("queries_processed", ctypes.c_uint64),
        ("distill_score", ctypes.c_double),
    ]


def _default_lib_path() -> Optional[Path]:
    env = os.environ.get("SEAL_RUNTIME_LIB") or os.environ.get("MODELSHIELD_LIB")
    if env and Path(env).exists():
        return Path(env)
    here = Path(__file__).resolve().parent
    names = (
        ("libseal.dylib", "libmodelshield.dylib")
        if sys.platform == "darwin"
        else (("seal.dll", "modelshield.dll") if os.name == "nt" else ("libseal.so", "libmodelshield.so"))
    )
    for name in names:
        for cand in (here / name, here.parent / "build" / name, here.parent / "build" / "linux_x64" / name):
            if cand.exists():
                return cand
    return None


def _load_lib(lib_path: Optional[Union[str, Path]] = None) -> ctypes.CDLL:
    p = Path(lib_path) if lib_path else _default_lib_path()
    if p is None or not p.exists():
        raise FileNotFoundError("Seal runtime library (`libmodelshield.dylib`/`.so`) not found next to seal_runtime.py.")
    lib = ctypes.CDLL(str(p))
    lib.ms_open.argtypes = [ctypes.c_char_p, ctypes.c_char_p, ctypes.c_int, ctypes.POINTER(ctypes.c_void_p)]
    lib.ms_open.restype = ctypes.c_int
    lib.ms_generate.argtypes = [
        ctypes.c_void_p, ctypes.POINTER(ctypes.c_int32), ctypes.c_int,
        ctypes.c_int, ctypes.POINTER(ctypes.c_int32), ctypes.POINTER(_TopLogit), ctypes.c_int,
    ]
    lib.ms_generate.restype = ctypes.c_int
    lib.ms_forward_vec.argtypes = [
        ctypes.c_void_p, ctypes.POINTER(ctypes.c_float), ctypes.c_int,
        ctypes.POINTER(ctypes.c_float), ctypes.c_int,
    ]
    lib.ms_forward_vec.restype = ctypes.c_int
    lib.ms_forward_graph.argtypes = [
        ctypes.c_void_p, ctypes.POINTER(ctypes.c_int32), ctypes.c_int,
        ctypes.POINTER(ctypes.c_float), ctypes.c_int, ctypes.POINTER(ctypes.c_float), ctypes.c_int,
    ]
    lib.ms_forward_graph.restype = ctypes.c_int
    lib.ms_get_telemetry.argtypes = [ctypes.c_void_p, ctypes.POINTER(_Telemetry)]
    lib.ms_get_telemetry.restype = ctypes.c_int
    lib.ms_get_receipt.argtypes = [ctypes.c_void_p, ctypes.c_uint64, ctypes.c_char_p, ctypes.c_size_t]
    lib.ms_get_receipt.restype = ctypes.c_int
    lib.ms_close.argtypes = [ctypes.c_void_p]
    lib.ms_close.restype = None
    return lib


class SealModel:
    """Public zero-secret context-managed runner for `.seal` compiled AI binaries."""

    def __init__(
        self,
        seal_path: Union[str, Path],
        *,
        ticket: Optional[str] = None,
        accel: int = ACCEL_AUTO,
        lib_path: Optional[Union[str, Path]] = None,
    ) -> None:
        self._lib = _load_lib(lib_path)
        self._ctx = ctypes.c_void_p()
        t_bytes = ticket.encode("utf-8") if ticket else None
        rc = self._lib.ms_open(str(seal_path).encode("utf-8"), t_bytes, int(accel), ctypes.byref(self._ctx))
        if rc != 0 or not self._ctx:
            raise RuntimeError(f"ms_open failed with rc={rc} on {seal_path}")

    def close(self) -> None:
        if getattr(self, "_ctx", None):
            self._lib.ms_close(self._ctx)
            self._ctx = ctypes.c_void_p()

    def __enter__(self) -> "SealModel":
        return self

    def __exit__(self, *_args: Any) -> None:
        self.close()

    def generate(self, prompt_tokens: Sequence[int], steps: int = 8, top_k: int = 5) -> Dict[str, Any]:
        p_arr = (ctypes.c_int32 * len(prompt_tokens))(*[int(t) for t in prompt_tokens])
        out_arr = (ctypes.c_int32 * steps)()
        top_arr = (_TopLogit * top_k)() if top_k > 0 else None
        rc = self._lib.ms_generate(
            self._ctx, p_arr, len(prompt_tokens), int(steps), out_arr, top_arr, int(top_k)
        )
        if rc != 0:
            raise RuntimeError(f"ms_generate failed with rc={rc}")
        gen = [int(out_arr[i]) for i in range(steps)]
        tops = [{"id": int(top_arr[i].id), "logit": round(float(top_arr[i].logit), 4)} for i in range(top_k)] if top_arr else []
        return {"generated": gen, "next_token": gen[0] if gen else -1, "top_logits": tops}

    def forward(self, inputs: Sequence[float], n_out: int) -> List[float]:
        in_arr = (ctypes.c_float * len(inputs))(*[float(x) for x in inputs])
        out_arr = (ctypes.c_float * n_out)()
        rc = self._lib.ms_forward_vec(self._ctx, in_arr, len(inputs), out_arr, int(n_out))
        if rc != 0:
            raise RuntimeError(f"ms_forward_vec failed with rc={rc}")
        return [float(out_arr[i]) for i in range(n_out)]

    def telemetry(self) -> Dict[str, Any]:
        tel = _Telemetry()
        rc = self._lib.ms_get_telemetry(self._ctx, ctypes.byref(tel))
        if rc != 0:
            raise RuntimeError(f"ms_get_telemetry failed with rc={rc}")
        return {
            "hidden_dim": int(tel.hidden_dim),
            "num_layers": int(tel.num_layers),
            "vocab_size": int(tel.vocab_size),
            "accel_active": int(tel.accel_active),
            "distill_tripped": bool(tel.distill_tripped),
            "tamper_flags": int(tel.tamper_flags),
            "queries_processed": int(tel.queries_processed),
            "distill_score": round(float(tel.distill_score), 4),
        }

    def receipt(self, rollout_id: int = 1) -> Dict[str, Any]:
        buf = ctypes.create_string_buffer(4096)
        rc = self._lib.ms_get_receipt(self._ctx, int(rollout_id), buf, ctypes.sizeof(buf))
        if rc != 0:
            raise RuntimeError(f"ms_get_receipt failed with rc={rc}")
        return json.loads(buf.value.decode("utf-8"))


def _encode_prompt(prompt: str, vocab_p: Path) -> List[int]:
    words = [w.strip(".,!?;:\"'()[]{}").lower() for w in prompt.split() if w.strip()]
    if not words:
        return [1, 5, 9, 13]
    vmap: Dict[str, int] = {}
    mod = 128
    if vocab_p.exists():
        raw = json.loads(vocab_p.read_text(encoding="utf-8"))
        mod = max(len(raw), 16)
        vmap = {str(v).lower(): int(k) for k, v in raw.items()}
    ids: List[int] = []
    for w in words:
        if w in vmap:
            ids.append(vmap[w])
        else:
            h = 2166136261
            for ch in w.encode("utf-8"):
                h = ((h ^ ch) * 16777619) & 0xFFFFFFFF
            ids.append(h % mod)
    return ids


def main() -> int:
    ap = argparse.ArgumentParser(description="Tamper Proof AI — Public .seal Model Runner")
    sub = ap.add_subparsers(dest="cmd", required=True)
    pr = sub.add_parser("run", help="Run inference on a compiled .seal binary")
    pr.add_argument("seal_file", help="Path to .seal artifact")
    pr.add_argument("--prompt", default=None, help="Text prompt to tokenize and evaluate")
    pr.add_argument("--tokens", default=None, help="Explicit comma-separated token IDs")
    pr.add_argument("--steps", type=int, default=8)
    pr.add_argument("--accel", choices=["auto", "cpu", "metal", "cuda"], default="auto")
    args = ap.parse_args()

    here = Path(__file__).resolve().parent
    cli_bin = here / "seal_cli"
    vocab_p = Path(args.seal_file).with_name("vocab.json")
    if args.tokens:
        toks = [int(x.strip()) for x in args.tokens.split(",") if x.strip()]
    elif args.prompt:
        toks = _encode_prompt(args.prompt, vocab_p)
    else:
        toks = [1, 5, 9, 13]
    amap = {"auto": ACCEL_AUTO, "cpu": ACCEL_CPU, "metal": ACCEL_METAL, "cuda": ACCEL_CUDA}
    vmap = json.loads(vocab_p.read_text(encoding="utf-8")) if vocab_p.exists() else {}

    # Prefer self-contained `seal_cli` when packaged alongside `.seal`; fall back to shared lib SDK
    if cli_bin.exists():
        tok_csv = ",".join(str(t) for t in toks)
        res = subprocess.run(
            [str(cli_bin), "--seal-file", str(args.seal_file), "--tokens", tok_csv, "--steps", str(args.steps), "--accel", args.accel],
            capture_output=True, text=True, check=True,
        )
        out = json.loads(res.stdout.strip().splitlines()[-1])
        if args.prompt:
            out["prompt"] = args.prompt
        if vmap:
            out["text"] = " ".join(vmap.get(str(t), f"<{t}>") for t in out.get("generated", []))
        print(json.dumps(out, indent=2))
        return 0

    with SealModel(args.seal_file, accel=amap[args.accel]) as m:
        out = m.generate(toks, steps=args.steps)
        tel = m.telemetry()
        rcp = m.receipt(rollout_id=1)
        if args.prompt:
            out["prompt"] = args.prompt
        if vmap:
            out["text"] = " ".join(vmap.get(str(t), f"<{t}>") for t in out["generated"])
        print(json.dumps({"output": out, "telemetry": tel, "receipt_sig": rcp.get("ed25519_sig", "")[:32] + "..."}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
