#!/usr/bin/env python3
"""Build AAM from src/ into dist/.

  python3 tools/build.py            -> dist/index.html (open in a browser) + dist/artifact.html (for claude.ai)
  python3 tools/build.py --check    -> fail if dist/index.html is not what src/ builds (used before a release)

The parts listed in src/manifest.json are joined exactly as they are, in that order. Nothing is minified or
rewritten, so a line in dist/index.html can always be traced back to one file in src/ (see docs/architecture.md).
After joining, every <script> block is syntax-checked with Node.js when Node is installed.
"""
import json, os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DIST = os.path.join(ROOT, "src"), os.path.join(ROOT, "dist")


def build_text():
    man = json.load(open(os.path.join(SRC, "manifest.json"), encoding="utf-8"))
    out = []
    for part in man["parts"]:
        with open(os.path.join(SRC, part), encoding="utf-8", newline="") as f:
            out.append(f.read())
    return "".join(out)


def artifact_text(html):
    # claude.ai adds <!doctype html><html><head>…<body> itself: drop the first line and the closing tags
    body = html.split("\n", 1)[1]
    return re.sub(r"</body></html>\s*$", "", body)


def syntax_check(html):
    node = shutil.which("node")
    if not node:
        print("· node not found: script syntax check skipped")
        return True
    ok = True
    for i, js in enumerate(re.findall(r"<script>([\s\S]*?)</script>", html)):
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as t:
            t.write(js)
        r = subprocess.run([node, "-e", "new Function(require('fs').readFileSync(process.argv[1],'utf8'))", t.name], capture_output=True, text=True)
        os.unlink(t.name)
        if r.returncode:
            ok = False
            print("✗ script block %d has a syntax error:\n%s" % (i + 1, r.stderr.strip().splitlines()[-1] if r.stderr else ""))
    return ok


def main():
    html = build_text()
    if "--check" in sys.argv:
        cur = open(os.path.join(DIST, "index.html"), encoding="utf-8", newline="").read() if os.path.exists(os.path.join(DIST, "index.html")) else ""
        if cur != html:
            print("✗ dist/index.html is out of date: run python3 tools/build.py"); sys.exit(1)
        print("✓ dist/index.html matches src/"); return
    if not syntax_check(html):
        sys.exit(1)
    os.makedirs(DIST, exist_ok=True)
    with open(os.path.join(DIST, "index.html"), "w", encoding="utf-8", newline="") as f:
        f.write(html)
    with open(os.path.join(DIST, "artifact.html"), "w", encoding="utf-8", newline="") as f:
        f.write(artifact_text(html))
    print("✓ built dist/index.html (%d KB) and dist/artifact.html" % (len(html.encode("utf-8")) // 1024))


if __name__ == "__main__":
    main()
