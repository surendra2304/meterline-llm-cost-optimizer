#!/usr/bin/env python3
"""Create the initial commit in an empty repo via the contents API
(the git-data blob API refuses empty repos with 409)."""
import base64
import sys

sys.path.insert(0, "/home/hatch/workspace/friday-universe")
import bridge_gh

OWNER = "surendra2304"
REPO = "meterline-llm-cost-optimizer"

bridge_gh.init()
with open("README.md", "rb") as f:
    content = base64.b64encode(f.read()).decode()

res = bridge_gh.gh("PUT", f"/repos/{OWNER}/{REPO}/contents/README.md", {
    "message": "feat: scaffold Meterline LLM Cost Optimizer with deterministic cost engine",
    "content": content,
    "branch": "main",
})
print(str(res)[:600])
commit = res.get("commit", {}) if isinstance(res, dict) else {}
print("COMMIT:", commit.get("sha"))
print("URL:", commit.get("html_url"))
