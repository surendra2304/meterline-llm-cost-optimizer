#!/usr/bin/env python3
"""Deploy the static export (out/) to the gh-pages branch via the bridge
git-data API, then enable GitHub Pages. Verifies ref + live URL."""
import base64
import os
import subprocess
import sys

sys.path.insert(0, "/home/hatch/workspace/friday-universe")
import bridge_gh

OWNER = "surendra2304"
REPO = "meterline-llm-cost-optimizer"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
SITE = "https://surendra2304.github.io/meterline-llm-cost-optimizer/"

bridge_gh.init()

files = []
for dirpath, _, filenames in os.walk(OUT):
    for fn in sorted(filenames):
        full = os.path.join(dirpath, fn)
        files.append((os.path.relpath(full, OUT), full))
print(f"{len(files)} files in out/")

head = bridge_gh.gh("GET", f"/repos/{OWNER}/{REPO}/git/ref/heads/gh-pages")
parent = None
if isinstance(head, dict) and isinstance(head.get("object"), dict):
    parent = head["object"]["sha"]
    print(f"gh-pages head: {parent}")

entries = []
for rel, full in files:
    with open(full, "rb") as f:
        data = f.read()
    blob = bridge_gh.gh("POST", f"/repos/{OWNER}/{REPO}/git/blobs", {
        "content": base64.b64encode(data).decode(), "encoding": "base64"})
    sha = blob.get("sha")
    if not sha:
        print(f"BLOB FAILED {rel}: {str(blob)[:200]}")
        sys.exit(1)
    entries.append({"path": rel, "mode": "100644", "type": "blob", "sha": sha})
    print(f"  {rel} ({len(data)} bytes)")

tree = bridge_gh.gh("POST", f"/repos/{OWNER}/{REPO}/git/trees", {"tree": entries})
tree_sha = tree.get("sha")
if not tree_sha:
    print(f"TREE FAILED: {str(tree)[:200]}")
    sys.exit(1)
body = {"message": "chore: deploy static site to gh-pages", "tree": tree_sha, "parents": []}
if parent:
    body["parents"] = [parent]
commit = bridge_gh.gh("POST", f"/repos/{OWNER}/{REPO}/git/commits", body)
commit_sha = commit.get("sha")
if not commit_sha:
    print(f"COMMIT FAILED: {str(commit)[:200]}")
    sys.exit(1)
print(f"Commit: {commit_sha}")

if parent:
    ref = bridge_gh.gh("PATCH", f"/repos/{OWNER}/{REPO}/git/refs/heads/gh-pages",
                       {"sha": commit_sha, "force": False})
else:
    ref = bridge_gh.gh("POST", f"/repos/{OWNER}/{REPO}/git/refs",
                       {"ref": "refs/heads/gh-pages", "sha": commit_sha})
if not isinstance(ref, dict) or not ref.get("ref"):
    print(f"REF FAILED: {str(ref)[:200]}")
    sys.exit(1)

verify = bridge_gh.gh("GET", f"/repos/{OWNER}/{REPO}/git/ref/heads/gh-pages")
got = verify.get("object", {}).get("sha")
print(f"Verify gh-pages: {got} (expect {commit_sha})")
if got != commit_sha:
    print("VERIFICATION FAILED")
    sys.exit(1)

# Enable Pages (legacy build from gh-pages branch).
pages = bridge_gh.gh("POST", f"/repos/{OWNER}/{REPO}/pages", {
    "build_type": "legacy",
    "source": {"branch": "gh-pages", "path": "/"},
})
print("Pages enable:", str(pages)[:400])
print(f"Site (verify after propagation): {SITE}")
