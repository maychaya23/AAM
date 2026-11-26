#!/usr/bin/env python3
"""Make a release in one command.

  python3 tools/release.py "ข้อความสรุปสั้น ๆ ของรอบนี้" [--note "- รายละเอียด"]... [--full] [--skip-tests]

Steps (stops at the first failure, nothing is half-written):
  1. build dist/ from src/
  2. run tests/run_all.py (--full also runs the long smoke test)
  3. VERSION + 1
  4. add "## V<n> · <date> · <summary>" with the notes at the top of docs/changelog.md
  5. keep a copy: releases/AAM-V<n>.html
  6. print how to publish dist/artifact.html

Publishing is the only manual step: the prototype lives as a claude.ai artifact (see README → "เผยแพร่").
"""
import datetime, os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TH_MONTH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]


def sh(cmd):
    print("$ " + " ".join(cmd), flush=True)
    return subprocess.run(cmd, cwd=ROOT).returncode == 0


def main():
    args = sys.argv[1:]
    if not args or args[0].startswith("--"):
        print(__doc__); sys.exit(2)
    summary, notes = args[0], []
    for i, a in enumerate(args):
        if a == "--note" and i + 1 < len(args):
            notes.append(args[i + 1] if args[i + 1].startswith("- ") else "- " + args[i + 1])
    if not sh([sys.executable, "tools/build.py"]):
        sys.exit("✗ build failed")
    if "--skip-tests" not in args:
        if not sh([sys.executable, "tests/run_all.py"] + (["--full"] if "--full" in args else [])):
            sys.exit("✗ tests failed: nothing was released")
    vf = os.path.join(ROOT, "VERSION")
    n = int(open(vf).read().strip()) + 1
    d = datetime.date.today()
    head = "## V%d · %d %s %d · %s\n" % (n, d.day, TH_MONTH[d.month - 1], d.year + 543, summary)
    cl = os.path.join(ROOT, "docs", "changelog.md")
    text = open(cl, encoding="utf-8").read()
    at = text.index("\n## ") + 1
    text = text[:at] + head + "".join(x + "\n" for x in notes) + "\n" + text[at:]
    open(cl, "w", encoding="utf-8").write(text)
    open(vf, "w").write(str(n) + "\n")
    os.makedirs(os.path.join(ROOT, "releases"), exist_ok=True)
    shutil.copyfile(os.path.join(ROOT, "dist", "index.html"), os.path.join(ROOT, "releases", "AAM-V%d.html" % n))
    print("\n✓ V%d ready" % n)
    print("  · changelog: docs/changelog.md")
    print("  · copy: releases/AAM-V%d.html" % n)
    print("  · publish: dist/artifact.html → the claude.ai artifact (README → เผยแพร่)")


if __name__ == "__main__":
    main()
