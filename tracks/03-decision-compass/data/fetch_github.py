#!/usr/bin/env python3
"""Verify GitHub stars/license/activity via public GitHub API (no auth)."""
import json, urllib.request
from datetime import date
from pathlib import Path
REPOS = [
 # document intelligence / RAG
 "docling-project/docling","microsoft/markitdown","opendatalab/MinerU",
 "Unstructured-IO/unstructured","camelot-dev/camelot","tesseract-ocr/tesseract",
 "infiniflow/ragflow","HKUDS/LightRAG","run-llama/llama_index","deepset-ai/haystack",
 "qdrant/qdrant","pgvector/pgvector","FlagOpen/FlagEmbedding",
 # forecasting / econometrics / uncertainty
 "Nixtla/statsforecast","Nixtla/mlforecast","unit8co/darts","facebook/prophet",
 "statsmodels/statsmodels","pymc-devs/pymc","sktime/sktime","microsoft/qlib",
 # data / dashboards / briefs
 "apache/superset","apache/echarts","evidence-dev/evidence","streamlit/streamlit",
 "plotly/plotly.py","duckdb/duckdb","pola-rs/polars",
]
out = {"retrieved": str(date.today()), "api": "https://api.github.com/repos/<owner>/<repo>", "repos": [], "errors": []}
for r in REPOS:
    try:
        req = urllib.request.Request(f"https://api.github.com/repos/{r}",
            headers={"User-Agent":"decision-compass-hackathon/2.0","Accept":"application/vnd.github+json"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            d = json.loads(resp.read().decode())
        out["repos"].append({"repo": r, "stars": d["stargazers_count"], "forks": d["forks_count"],
            "license": (d.get("license") or {}).get("spdx_id"), "pushed_at": d["pushed_at"],
            "archived": d["archived"], "open_issues": d["open_issues_count"],
            "description": d.get("description"), "url": d["html_url"]})
        print(r, d["stargazers_count"], (d.get("license") or {}).get("spdx_id"), d["pushed_at"][:10], flush=True)
    except Exception as e:
        out["errors"].append(f"{r}: {type(e).__name__} {e}"); print("ERR", r, e, flush=True)
Path(__file__).with_name("github_verified.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
print("saved", len(out["repos"]), "errors", out["errors"])
