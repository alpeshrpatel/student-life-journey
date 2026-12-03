#!/usr/bin/env python3
"""Execution tracker helper for docs/plan/00_PROGRESS_LOG.md, section 5.

Standard library only. It reads and edits the tracker table so that an executor
agent never has to hand-edit a 250-row table or compute which story is next.

Usage (run from the repository root):
  python3 docs/plan/tools/tracker.py summary
  python3 docs/plan/tools/tracker.py next [--maxtier 2] [--release R1] [--only S-R1-018]
  python3 docs/plan/tools/tracker.py set S-R0-001 "IN PROGRESS"
  python3 docs/plan/tools/tracker.py set S-R0-001 DONE --commit abc1234567
  python3 docs/plan/tools/tracker.py pending-pr
  python3 docs/plan/tools/tracker.py pr https://github.com/OWNER/REPO/pull/12
  python3 docs/plan/tools/tracker.py sync
  python3 docs/plan/tools/tracker.py check
  python3 docs/plan/tools/tracker.py batch-new --release R1 --branch exec/batch-10-r1 --base main
  python3 docs/plan/tools/tracker.py render [--offline]   (ledger, PROGRESS_LOG.md blocks, human-task index, story status lines)
  python3 docs/plan/tools/tracker.py init            (only when section 5 does not exist yet)

Files this tool writes (nothing else):
  docs/plan/00_PROGRESS_LOG.md  section 5, the tracker (status, commit, PR per story)
  docs/plan/EXECUTION_LOG.md    the ledger: one row per story, grouped by batch (fully generated)
  PROGRESS_LOG.md               only the blocks between <!-- BEGIN GENERATED:name --> and <!-- END GENERATED:name -->
  docs/human-tasks/             README.md (index) and a seed guide for each human story that has none
  docs/plan/stories/**          only the "**Status:**" line, and the "12. Execution record" section's History

Set TRACKER_ROOT to run against a copy of the repository (used for testing).

Add --file PATH to work on a copy (used by the tests of this script).
"""
import argparse
import datetime
import os
import re
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("TRACKER_ROOT") or os.path.abspath(os.path.join(HERE, "..", "..", ".."))
DEFAULT_LOG = os.path.join(ROOT, "docs", "plan", "00_PROGRESS_LOG.md")
STORIES_DIR = os.path.join(ROOT, "docs", "plan", "stories")
LEDGER = os.path.join(ROOT, "docs", "plan", "EXECUTION_LOG.md")
PROGRESS = os.path.join(ROOT, "PROGRESS_LOG.md")
HUMAN_DIR = os.path.join(ROOT, "docs", "human-tasks")
RECORD_HEAD = "## 12. Execution record"
BLOCKS = ["status", "inflight", "blockers", "human", "batches"]

HEADER = "## 5. Execution tracker"
STATUSES = ["TODO", "IN PROGRESS", "DONE", "DONE*", "WAITING HUMAN", "BLOCKED"]
SATISFIED = {"DONE", "DONE*"}
ID_RE = r"S-R\d-\d{3}"
ROW_RE = re.compile(
    r"^\| (" + ID_RE + r") \| (.*?) \| (1|2|3|HUMAN) \| (XS|S|M|L) \| (.*?) \| "
    r"(TODO|IN PROGRESS|DONE\*?|WAITING HUMAN|BLOCKED) \| (.*?) \| (.*?) \|\s*$"
)
EMPTY = "—"

LEGEND = """\
Written and updated by the executor agent through `docs/plan/tools/tracker.py` (see `docs/plan/EXECUTOR_PROMPT.md`).
Do not edit by hand unless you are the founder marking a human chore.

| Status | Meaning |
|---|---|
| `TODO` | Not started |
| `IN PROGRESS` | An executor is working on it (or died while doing so: resume it) |
| `DONE` | Every acceptance criterion was demonstrated and the story's commit exists |
| `DONE*` | Done locally; at least one acceptance criterion needs a human, an account or a deployment (see the story's section 12). Counts as satisfied for dependants |
| `WAITING HUMAN` | A person must act (HUMAN-tier story, or a human step named by the log). Founder sets `DONE` when finished |
| `BLOCKED` | Stopped on a stop condition or a failure the executor could not resolve; reason in the story's section 12 |

Columns: story · title · executor tier (`1`, `2`, `3`, `HUMAN`) · size · dependencies · status · commit (short hash of the story's code commit) · PR (link of the pull request that carries it).
"""


def die(msg, code=2):
    print("ERROR: " + msg, file=sys.stderr)
    sys.exit(code)


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write_atomic(path, text):
    d = os.path.dirname(path)
    fd, tmp = tempfile.mkstemp(prefix=".tracker-", dir=d)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(tmp, path)


def release_of(story_id):
    return "R" + story_id.split("-")[1][1]


def story_file(story_id):
    rel = release_of(story_id)
    d = os.path.join(STORIES_DIR, rel)
    if not os.path.isdir(d):
        return None
    for name in sorted(os.listdir(d)):
        if name.startswith(story_id + "-") and name.endswith(".md"):
            return os.path.join(d, name)
    return None


def rel_path(p):
    return os.path.relpath(p, ROOT)


def parse_story(path, story_id):
    """Return dict(title, tier, size, deps) from a story file."""
    text = read(path)
    m = re.search(r"^# " + re.escape(story_id) + r" — (.+)$", text, re.M)
    title = m.group(1).strip() if m else "?"
    size = re.search(r"^\| Size \| (XS|S|M|L)\b", text, re.M)
    tier = re.search(r"^\| Executor tier \| (Tier-([123])|HUMAN)", text, re.M)
    deps_line = re.search(r"^\| Depends on \| (.*) \|\s*$", text, re.M)
    deps = []
    if deps_line:
        for tok in re.findall(ID_RE + r"|\b\d{3}\b", deps_line.group(1)):
            deps.append(tok if tok.startswith("S-") else "S-%s-%s" % (story_id.split("-")[1], tok))
    return {
        "title": title,
        "size": size.group(1) if size else "S",
        "tier": ("HUMAN" if tier and tier.group(1) == "HUMAN" else (tier.group(2) if tier else "2")),
        "deps": deps,
    }


def parse_manifest(log_text):
    """Rows of the section 4 manifest: id, title, size, tier, deps."""
    rows = []
    for line in log_text.splitlines():
        m = re.match(r"^\| (" + ID_RE + r") \| (.*?) \| (.*?) \| (.*?) \| (XS|S|M|L) \| (1|2|3|HUMAN) \| (.*?) \|\s*$", line)
        if not m:
            continue
        sid = m.group(1)
        deps = []
        for tok in re.findall(ID_RE + r"|\b\d{3}\b", m.group(7)):
            deps.append(tok if tok.startswith("S-") else "S-%s-%s" % (sid.split("-")[1], tok))
        rows.append({"id": sid, "title": m.group(2), "size": m.group(5), "tier": m.group(6), "deps": deps})
    return rows


def row_text(r):
    deps = ", ".join(r["deps"]) if r["deps"] else EMPTY
    return "| %s | %s | %s | %s | %s | %s | %s | %s |" % (
        r["id"], r["title"].replace("|", "/"), r["tier"], r["size"], deps, r["status"], r["commit"], r["pr"])


def load(path):
    text = read(path)
    lines = text.split("\n")
    rows = []
    for i, line in enumerate(lines):
        m = ROW_RE.match(line)
        if not m:
            continue
        # only rows after the section 5 header
        rows.append({
            "line": i, "id": m.group(1), "title": m.group(2), "tier": m.group(3), "size": m.group(4),
            "deps": [] if m.group(5).strip() in (EMPTY, "", "-") else [d.strip() for d in m.group(5).split(",")],
            "status": m.group(6), "commit": m.group(7), "pr": m.group(8),
        })
    start = next((i for i, l in enumerate(lines) if l.startswith(HEADER)), None)
    if start is None:
        return lines, [], None
    rows = [r for r in rows if r["line"] > start]
    return lines, rows, start


def save(path, lines, rows):
    for r in rows:
        lines[r["line"]] = row_text(r)
    write_atomic(path, "\n".join(lines))


def by_id(rows):
    return {r["id"]: r for r in rows}


# ---------------------------------------------------------------- commands

def cmd_init(a):
    text = read(a.file)
    if HEADER in text:
        die("section 5 already exists; use `sync` to refresh it")
    manifest = parse_manifest(text)
    if len(manifest) < 200:
        die("manifest looks incomplete (%d rows found)" % len(manifest))
    out = []
    for m in manifest:
        p = story_file(m["id"])
        if p:
            d = parse_story(p, m["id"])
            title, tier, size, deps = d["title"], d["tier"], d["size"], d["deps"]
        else:
            title, tier, size, deps = m["title"], m["tier"], m["size"], m["deps"]
        out.append(row_text({"id": m["id"], "title": title, "tier": tier, "size": size, "deps": deps,
                             "status": "TODO", "commit": EMPTY, "pr": EMPTY}))
    section = ["", "---", "", HEADER, "", LEGEND, "",
               "| ID | Title | Tier | Size | Depends on | Status | Commit | PR |",
               "|---|---|---|---|---|---|---|---|"] + out + [""]
    write_atomic(a.file, text.rstrip("\n") + "\n" + "\n".join(section))
    print("tracker written: %d rows" % len(out))


def cmd_sync(a):
    lines, rows, start = load(a.file)
    if start is None:
        die("section 5 not found; run `init`")
    changed = 0
    for r in rows:
        p = story_file(r["id"])
        if not p:
            continue
        d = parse_story(p, r["id"])
        new = (d["title"], d["tier"], d["size"], d["deps"])
        old = (r["title"], r["tier"], r["size"], r["deps"])
        if new != old:
            r["title"], r["tier"], r["size"], r["deps"] = new
            changed += 1
    save(a.file, lines, rows)
    print("synced from story files: %d rows updated (status, commit and PR untouched)" % changed)


def cmd_check(a):
    lines, rows, start = load(a.file)
    if start is None:
        die("section 5 not found")
    ids = by_id(rows)
    problems = []
    if len(ids) != len(rows):
        problems.append("duplicate IDs in the tracker")
    for r in rows:
        for d in r["deps"]:
            if d not in ids:
                problems.append("%s depends on unknown %s" % (r["id"], d))
        if r["id"] in r["deps"]:
            problems.append("%s depends on itself" % r["id"])
    # cycle check (Kahn)
    indeg = {i: 0 for i in ids}
    for r in rows:
        for d in r["deps"]:
            if d in ids:
                indeg[r["id"]] += 1
    queue = [i for i, n in indeg.items() if n == 0]
    seen = 0
    kids = {i: [] for i in ids}
    for r in rows:
        for d in r["deps"]:
            if d in ids:
                kids[d].append(r["id"])
    while queue:
        x = queue.pop()
        seen += 1
        for k in kids[x]:
            indeg[k] -= 1
            if indeg[k] == 0:
                queue.append(k)
    if seen != len(ids):
        problems.append("dependency cycle among %d stories" % (len(ids) - seen))
    missing = [r["id"] for r in rows if not story_file(r["id"])]
    for r in rows:
        if r["status"] in SATISFIED and r["tier"] != "HUMAN" and r["commit"] == EMPTY:
            problems.append("%s is %s without a commit hash" % (r["id"], r["status"]))
    for r in rows:
        sp = story_file(r["id"])
        if not sp:
            continue
        if r["tier"] == "HUMAN":
            if not os.path.exists(os.path.join(HUMAN_DIR, r["id"] + ".md")):
                problems.append("%s has no guide in docs/human-tasks/ (run `render`)" % r["id"])
        elif r["status"] in SATISFIED or r["status"] == "BLOCKED":
            t = read(sp)
            if RECORD_HEAD not in t:
                problems.append("%s is %s but its story has no section 12 (Execution record)" % (r["id"], r["status"]))
            elif "_pending_" in t.split(RECORD_HEAD, 1)[1].split("### History")[0]:
                problems.append("%s is %s but its section 12 still has _pending_ fields" % (r["id"], r["status"]))
    led = {lr["id"] for b in ledger_read() for lr in b["rows"]}
    for r in rows:
        if r["tier"] != "HUMAN" and r["status"] in SATISFIED | {"BLOCKED"} and r["id"] not in led:
            problems.append("%s is %s but missing from EXECUTION_LOG.md (run `render`)" % (r["id"], r["status"]))
    if os.path.exists(PROGRESS):
        pt = read(PROGRESS)
        for name in BLOCKS:
            if "<!-- BEGIN GENERATED:%s" % name not in pt:
                problems.append("PROGRESS_LOG.md lacks the generated block %r" % name)
        if "**Active release:**" not in pt:
            problems.append("PROGRESS_LOG.md lacks the line **Active release:** Rn")
    else:
        problems.append("PROGRESS_LOG.md is missing")
    print("rows: %d, story files missing: %d" % (len(rows), len(missing)))
    if missing:
        print("missing files: " + ", ".join(missing))
    if problems:
        for p in problems:
            print("PROBLEM: " + p)
        sys.exit(1)
    print("tracker OK")


def cmd_summary(a):
    lines, rows, start = load(a.file)
    if start is None:
        die("section 5 not found")
    print("TOTAL %d" % len(rows))
    for rel in ["R0", "R1", "R2", "R3", "R4"]:
        rr = [r for r in rows if release_of(r["id"]) == rel]
        parts = ["%s=%d" % (s, len([r for r in rr if r["status"] == s])) for s in STATUSES]
        print("%s (%d): %s" % (rel, len(rr), "  ".join(parts)))
    print("ALL: " + "  ".join("%s=%d" % (s, len([r for r in rows if r["status"] == s])) for s in STATUSES))
    rem = [r for r in rows if r["status"] in ("TODO", "IN PROGRESS")]
    print("REMAINING BY TIER: " + "  ".join("%s=%d" % (t, len([r for r in rem if r["tier"] == t])) for t in ["1", "2", "3", "HUMAN"]))
    ip = [r["id"] for r in rows if r["status"] == "IN PROGRESS"]
    if ip:
        print("IN PROGRESS: " + ", ".join(ip))
    wh = [r["id"] for r in rows if r["status"] == "WAITING HUMAN"]
    if wh:
        print("WAITING HUMAN: " + ", ".join(wh))
    bl = [r["id"] for r in rows if r["status"] == "BLOCKED"]
    if bl:
        print("BLOCKED: " + ", ".join(bl))


def cmd_next(a):
    lines, rows, start = load(a.file)
    if start is None:
        die("section 5 not found")
    ids = by_id(rows)
    maxtier = int(a.maxtier)
    human_ready, tier_skipped, dep_wait, missing = [], 0, 0, []
    in_progress = [r for r in rows if r["status"] == "IN PROGRESS"]
    chosen = None
    candidates = in_progress + [r for r in rows if r["status"] == "TODO"]
    if a.only:
        if a.only not in ids:
            die("unknown story " + a.only)
        t = ids[a.only]
        why = None
        if t["status"] not in ("TODO", "IN PROGRESS"):
            why = "status is %s" % t["status"]
        elif t["tier"] == "HUMAN":
            why = "it is a HUMAN story"
        elif int(t["tier"]) > maxtier:
            why = "tier %s is above maxtier %d" % (t["tier"], maxtier)
        else:
            open_deps = [d for d in t["deps"] if ids[d]["status"] not in SATISFIED]
            if open_deps:
                why = "waiting on " + ", ".join("%s (%s)" % (d, ids[d]["status"]) for d in open_deps)
        if why:
            print("NOT-ELIGIBLE %s: %s" % (a.only, why))
            sys.exit(1)
        candidates = [t]
    for r in candidates:
        if a.release and release_of(r["id"]) != a.release:
            continue
        ok = all(ids[d]["status"] in SATISFIED for d in r["deps"] if d in ids)
        unknown = [d for d in r["deps"] if d not in ids]
        if unknown:
            die("%s depends on unknown story %s" % (r["id"], ", ".join(unknown)))
        if r["tier"] == "HUMAN":
            if ok and r["status"] == "TODO":
                human_ready.append(r["id"])
            continue
        if not ok:
            dep_wait += 1
            continue
        if int(r["tier"]) > maxtier:
            tier_skipped += 1
            continue
        if chosen is None:
            chosen = r
    if human_ready:
        print("HUMAN-READY " + ", ".join(human_ready))
    print("SKIPPED-TIER-ABOVE-MAX %d" % tier_skipped)
    print("WAITING-ON-DEPENDENCIES %d" % dep_wait)
    if chosen is None:
        print("NONE")
        sys.exit(1)
    p = story_file(chosen["id"])
    if not p:
        print("MISSING-FILE " + chosen["id"])
        sys.exit(3)
    print("NEXT " + chosen["id"])
    print("TITLE " + chosen["title"])
    print("TIER %s" % chosen["tier"])
    print("SIZE " + chosen["size"])
    print("RESUME %s" % ("yes" if chosen["status"] == "IN PROGRESS" else "no"))
    print("FILE " + rel_path(p))


def cmd_set(a):
    lines, rows, start = load(a.file)
    if start is None:
        die("section 5 not found")
    ids = by_id(rows)
    if a.id not in ids:
        die("unknown story " + a.id)
    if a.status not in STATUSES:
        die("status must be one of: " + ", ".join(STATUSES))
    r = ids[a.id]
    if a.status in SATISFIED:
        if r["tier"] == "HUMAN":
            r["commit"] = EMPTY
            r["pr"] = "human"
        else:
            if not a.commit and r["commit"] == EMPTY:
                die("DONE needs --commit <short hash> for a non-human story")
            if a.commit:
                if not re.fullmatch(r"[0-9a-f]{7,40}", a.commit):
                    die("--commit must be a hex hash")
                r["commit"] = a.commit
    if a.commit and a.status not in SATISFIED:
        die("--commit is only for DONE and DONE*")
    r["status"] = a.status
    save(a.file, lines, rows)
    print("%s -> %s%s" % (r["id"], r["status"], (" (" + r["commit"] + ")") if r["commit"] != EMPTY else ""))
    # keep the other views in step: the story's Status line and history, and the ledger row
    sp = story_file(r["id"])
    if sp:
        if r["tier"] != "HUMAN" and r["status"] != "TODO":
            ensure_record(sp)
        if r["status"] != "TODO":
            story_history(sp, "status -> %s%s" % (r["status"], (" (commit %s)" % r["commit"]) if r["commit"] != EMPTY else ""))
        txt = story_status_text(r)
        if txt:
            set_story_status(sp, txt)
    if r["tier"] != "HUMAN":
        batches, _ = ledger_sync(rows)
        ledger_write(batches, rows, human_tasks(rows))
    print("(run `tracker.py render` to refresh PROGRESS_LOG.md and PR states)")


def pending(rows):
    return [r for r in rows if r["status"] in SATISFIED and r["tier"] != "HUMAN" and r["pr"] == EMPTY]


def cmd_pending(a):
    lines, rows, start = load(a.file)
    if start is None:
        die("section 5 not found")
    p = pending(rows)
    rels = sorted({release_of(r["id"]) for r in p})
    print("PENDING-PR %d" % len(p))
    print("RELEASES " + (",".join(rels) if rels else EMPTY))
    for r in p:
        print("%s %s %s %s" % (r["id"], r["status"], r["commit"], r["title"]))


def cmd_pr(a):
    if not re.fullmatch(r"https://github\.com/[^/]+/[^/]+/pull/\d+", a.url):
        die("PR link must look like https://github.com/OWNER/REPO/pull/N")
    lines, rows, start = load(a.file)
    if start is None:
        die("section 5 not found")
    p = pending(rows)
    if not p:
        die("no finished stories are waiting for a PR", 1)
    for r in p:
        r["pr"] = a.url
    save(a.file, lines, rows)
    for r in p:
        sp = story_file(r["id"])
        if sp:
            story_history(sp, "PR opened: %s" % a.url)
            set_story_status(sp, story_status_text(r, "in review"))
    batches, _ = ledger_sync(rows)
    ledger_write(batches, rows, human_tasks(rows))
    print("PR %s recorded for %d stories: %s" % (a.url, len(p), ", ".join(r["id"] for r in p)))


# ------------------------------------------------------------ views: ledger, stories, human tasks, progress log

def today():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")


def pr_num(url):
    m = re.search(r"/pull/(\d+)$", url or "")
    return "#" + m.group(1) if m else url


def gh_state(url):
    """OPEN, MERGED, CLOSED or None when gh is missing, offline or not allowed."""
    try:
        out = subprocess.run(["gh", "pr", "view", url, "--json", "state", "-q", ".state"],
                             capture_output=True, text=True, timeout=25)
        st = out.stdout.strip()
        return st if out.returncode == 0 and st in ("OPEN", "MERGED", "CLOSED") else None
    except (OSError, subprocess.SubprocessError):
        return None


# --- story files: Status line and section 12 (Execution record)

RECORD_TEMPLATE = """\
## 12. Execution record

<!-- Written by the executor, kept current by it and by tools/tracker.py. Come back here to see what was built and why.
     Replace every _pending_. Never edit sections 1 to 11. -->

- **Result:** _pending_
- **When / branch / commit / PR:** _pending_

### What changed
_pending_

### Where to look
_pending_ (files and entry points, one line each)

### Decisions and why
_pending_ (choices the story left open, trade-offs, what was rejected)

### Verification
| Command | Result |
|---|---|
| _pending_ | _pending_ |

### Acceptance criteria
| AC | Result | Evidence |
|---|---|---|
| _pending_ | _pending_ | _pending_ |

### Deviations from the story
_pending_

### Follow-ups for the founder
_pending_

### Re-check and rollback
_pending_ (how to prove it still works, how to undo it)

### History
"""


def ensure_record(path):
    text = read(path)
    if RECORD_HEAD not in text:
        write_atomic(path, text.rstrip("\n") + "\n\n" + RECORD_TEMPLATE)


def story_history(path, line):
    """Append a dated line to the History list of section 12 (creates the section if needed)."""
    ensure_record(path)
    text = read(path)
    if "### History" not in text.split(RECORD_HEAD, 1)[1]:
        text = text.rstrip("\n") + "\n\n### History\n"
    entry = "- %s — %s" % (today(), line)
    if entry in text:
        return
    write_atomic(path, text.rstrip("\n") + "\n" + entry + "\n")


def set_story_status(path, text_after_label):
    text = read(path)
    new = "**Status:** " + text_after_label + "   <!-- maintained by tools/tracker.py; the record is section 12 -->"
    out, n = re.subn(r"^\*\*Status:\*\*.*$", lambda m: new, text, count=1, flags=re.M)
    if n and out != text:
        write_atomic(path, out)


def story_status_text(r, ledger_status=None):
    if r["status"] == "TODO":
        return None
    bits = [r["status"]]
    if ledger_status and ledger_status not in ("in progress",):
        bits.append(ledger_status)
    if r["commit"] != EMPTY:
        bits.append("commit `%s`" % r["commit"])
    if r["pr"] not in (EMPTY, "human"):
        bits.append("PR %s" % r["pr"])
    if r["tier"] == "HUMAN":
        bits.append("guide: ../../../human-tasks/%s.md" % r["id"])
    return " · ".join(bits)


# --- ledger (docs/plan/EXECUTION_LOG.md), fully generated

BATCH_RE = re.compile(r"^## Batch (\d+) — (R\d) — branch `([^`]+)` — base `([^`]+)` — PR: (.*)$")
LROW_RE = re.compile(r"^\| (" + ID_RE + r") \| (.*?) \| (done\*?|in review\*?|pr pending\*?|blocked|closed\*?|in progress) \| (.*?) \| (.*?) \| (.*?) \|\s*$")
OUTSIDE_HEAD = "## Direct work (outside batches)"

LEDGER_INTRO = """\
# Execution log

**TL;DR**
1. A ledger, nothing more: one row per story the executor touched, grouped by batch. The record of each story (what changed, why, evidence, follow-ups) lives in **the story file, section 12**; the title below links to it.
2. Status words: `done` = merged to `main` · `in review` = its pull request is open · `pr pending` = committed on the batch branch, PR not opened · `blocked` · `in progress`. A trailing `*` means the story is `DONE*`: an acceptance criterion still needs a human, an account or a deployment (see its record).
3. Human tasks (accounts, consoles, reviews) are listed at the bottom, each with a guide in `docs/human-tasks/`.
4. Do not edit by hand. `python3 docs/plan/tools/tracker.py render` regenerates this file; `tracker.py set`, `batch-new` and `pr` update it as they run.
5. Planner feedback ("Plan issues") is in `docs/plan/PLAN_ISSUES.md`. The overall picture is in the repository's `PROGRESS_LOG.md`.

---
"""


def ledger_read():
    batches, cur = [], None
    if not os.path.exists(LEDGER):
        return batches
    for line in read(LEDGER).split("\n"):
        m = BATCH_RE.match(line)
        if m:
            cur = {"kind": "batch", "num": int(m.group(1)), "release": m.group(2), "branch": m.group(3),
                   "base": m.group(4), "pr": m.group(5).strip(), "rows": []}
            batches.append(cur)
            continue
        if line.startswith(OUTSIDE_HEAD):
            cur = {"kind": "outside", "rows": []}
            batches.append(cur)
            continue
        m = LROW_RE.match(line)
        if m and cur is not None:
            pr = re.search(r"\((https://[^)]+)\)", m.group(5))
            cur["rows"].append({"id": m.group(1), "status": m.group(3), "commit": m.group(4).strip("` "),
                                "pr": pr.group(1) if pr else EMPTY, "date": m.group(6).strip()})
        elif line.startswith("## "):
            cur = None
    return batches


def ledger_status(r, prev, state):
    if r["status"] == "BLOCKED":
        return "blocked"
    if r["status"] == "IN PROGRESS":
        return "in progress"
    star = "*" if r["status"] == "DONE*" else ""
    if r["pr"] in (EMPTY, ""):
        return "pr pending" + star
    if state == "MERGED":
        return "done" + star
    if state == "CLOSED":
        return "closed" + star
    if state is None and prev and prev.startswith("done"):
        return "done" + star
    return "in review" + star


def ledger_sync(trows, states=None):
    """Make the ledger agree with the tracker. Returns (batches, merged_ids)."""
    states = states or {}
    batches = ledger_read()
    newest = next((b for b in reversed(batches) if b["kind"] == "batch"), None)
    where = {}
    for b in batches:
        for lr in b["rows"]:
            where[lr["id"]] = (b, lr)
    merged = []
    for r in trows:
        if r["tier"] == "HUMAN" or r["status"] not in ("DONE", "DONE*", "BLOCKED", "IN PROGRESS"):
            continue
        pair = where.get(r["id"])
        if pair is None:
            if newest is None:
                die("no batch yet: run `tracker.py batch-new --release R1 --branch NAME --base main` first")
            lr = {"id": r["id"], "status": "", "commit": EMPTY, "pr": EMPTY, "date": today()}
            newest["rows"].append(lr)
            where[r["id"]] = (newest, lr)
        else:
            b, lr = pair
            if (b["kind"] == "batch" and b["pr"] != "pending" and newest is not None and b is not newest
                    and r["status"] in SATISFIED and r["commit"] != EMPTY and lr["commit"] != r["commit"] and r["pr"] == EMPTY):
                b["rows"].remove(lr)  # re-done after its batch closed: belongs to the newest batch
                newest["rows"].append(lr)
                lr["date"] = today()
                where[r["id"]] = (newest, lr)
            elif r["commit"] != EMPTY and lr["commit"] != r["commit"]:
                lr["date"] = today()
        b, lr = where[r["id"]]
        prev = lr["status"]
        lr["commit"] = r["commit"]
        lr["pr"] = r["pr"] if r["pr"] not in ("human",) else EMPTY
        lr["status"] = ledger_status(r, prev, states.get(lr["pr"]))
        if lr["status"].startswith("done") and prev and not prev.startswith("done"):
            merged.append(r["id"])
        if b["kind"] == "batch" and b["pr"] == "pending" and lr["pr"] != EMPTY:
            b["pr"] = lr["pr"]
    return batches, merged


def ledger_write(batches, trows, humans):
    tid = by_id(trows)

    def title_cell(sid):
        p = story_file(sid)
        t = tid[sid]["title"] if sid in tid else "?"
        return "[%s](%s)" % (t, os.path.relpath(p, os.path.dirname(LEDGER)).replace(os.sep, "/")) if p else t

    out = [LEDGER_INTRO]
    for b in sorted([x for x in batches if x["kind"] == "batch"], key=lambda x: x["num"]):
        out.append("## Batch %02d — %s — branch `%s` — base `%s` — PR: %s" % (b["num"], b["release"], b["branch"], b["base"], b["pr"]))
        out.append("")
        out += table_rows(b["rows"], title_cell)
    for b in batches:
        if b["kind"] == "outside" and b["rows"]:
            out.append(OUTSIDE_HEAD)
            out.append("")
            out += table_rows(b["rows"], title_cell)
    out.append("## Human tasks")
    out.append("")
    out.append("Guides and the index: [`docs/human-tasks/`](../human-tasks/README.md). Open ones are listed in the repository's `PROGRESS_LOG.md`.")
    out.append("")
    out.append("| Task | Title | Status | Guide |")
    out.append("|---|---|---|---|")
    for h in humans:
        out.append("| %s | %s | %s | [%s](../human-tasks/%s) |" % (h["id"], h["title"], "human task · " + h["status"], os.path.basename(h["file"]), os.path.basename(h["file"])))
    out.append("")
    write_atomic(LEDGER, "\n".join(out))


def table_rows(rows, title_cell):
    out = ["| Story | Title | Status | Commit | PR | Date |", "|---|---|---|---|---|---|"]
    for lr in rows:
        pr = "[%s](%s)" % (pr_num(lr["pr"]), lr["pr"]) if lr["pr"] != EMPTY else EMPTY
        commit = "`%s`" % lr["commit"] if lr["commit"] != EMPTY else EMPTY
        out.append("| %s | %s | %s | %s | %s | %s |" % (lr["id"], title_cell(lr["id"]), lr["status"], commit, pr, lr["date"]))
    out.append("")
    return out


# --- human tasks (docs/human-tasks/)

SIZE_TIME = {"XS": "under 30 min", "S": "1 to 2 hours", "M": "half a day", "L": "a day or more"}


def front_matter(path):
    text = read(path)
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    fm = {}
    if m:
        for line in m.group(1).split("\n"):
            k, _, v = line.partition(":")
            if _:
                fm[k.strip()] = v.strip()
    return fm


def dependants(trows):
    kids = {r["id"]: [] for r in trows}
    for r in trows:
        for d in r["deps"]:
            if d in kids:
                kids[d].append(r["id"])
    return kids


def held_back(sid, kids, ids):
    """Stories not yet finished that cannot finish before sid does (transitive)."""
    seen, stack = set(), list(kids.get(sid, []))
    while stack:
        x = stack.pop()
        if x in seen:
            continue
        seen.add(x)
        stack += kids.get(x, [])
    return sorted(x for x in seen if ids[x]["status"] not in SATISFIED)


def seed_human_file(r):
    p = os.path.join(HUMAN_DIR, r["id"] + ".md")
    if os.path.exists(p):
        return False
    sp = story_file(r["id"])
    text = read(sp) if sp else ""

    def sec(n):
        m = re.search(r"^## %d\. .*?\n(.*?)(?=^## \d+\. |\Z)" % n, text, re.M | re.S)
        return m.group(1).strip() if m else "_see the story_"

    body = """---
id: %s
title: %s
kind: story
seeded: true
lead: %s
---

# %s — %s

> **Seeded from the story** on %s. It has not been rewritten into a walkthrough yet. Since ADR-0028 there is **one** deployed environment: read `--env preview` as `--env production` and skip steps that only exist for a preview environment. Story: [`%s`](../plan/%s)

## Why this matters
%s

## Steps
%s

## How you know it is done
%s

## Check commands
%s

## Stop and ask if
%s

## Undo
%s

## When finished
Run `python3 docs/plan/tools/tracker.py set %s DONE`, then `python3 docs/plan/tools/tracker.py render`.
""" % (r["id"], r["title"], SIZE_TIME.get(r["size"], r["size"]), r["id"], r["title"], today(),
       os.path.basename(sp) if sp else r["id"], os.path.relpath(sp, os.path.join(ROOT, "docs", "plan")).replace(os.sep, "/") if sp else "",
       sec(1), sec(4), sec(5), sec(7), sec(9), sec(10), r["id"])
    os.makedirs(HUMAN_DIR, exist_ok=True)
    write_atomic(p, body)
    return True


def human_tasks(trows):
    ids = by_id(trows)
    kids = dependants(trows)
    out = []
    for r in trows:
        if r["tier"] != "HUMAN":
            continue
        f = os.path.join(HUMAN_DIR, r["id"] + ".md")
        fm = front_matter(f) if os.path.exists(f) else {}
        hb = held_back(r["id"], kids, ids)
        waiting_on = [d for d in r["deps"] if ids[d]["status"] not in SATISFIED]
        out.append({"id": r["id"], "title": r["title"], "kind": "story", "file": f,
                    "status": "done" if r["status"] in SATISFIED else ("ready" if not waiting_on else "waiting on " + ", ".join(waiting_on[:3])),
                    "open": r["status"] not in SATISFIED, "ready": not waiting_on,
                    "priority": fm.get("priority", "soon" if not waiting_on else "later"),
                    "lead": fm.get("lead", SIZE_TIME.get(r["size"], "")), "held": hb,
                    "release": release_of(r["id"]), "unblocks": fm.get("unblocks", "")})
    if os.path.isdir(HUMAN_DIR):
        for name in sorted(os.listdir(HUMAN_DIR)):
            if not name.startswith("chore-") or not name.endswith(".md"):
                continue
            f = os.path.join(HUMAN_DIR, name)
            fm = front_matter(f)
            done = fm.get("status", "open") == "done"
            out.append({"id": fm.get("id", name[:-3]), "title": fm.get("title", name), "kind": "chore", "file": f,
                        "status": "done" if done else "ready", "open": not done, "ready": True,
                        "priority": fm.get("priority", "soon"), "lead": fm.get("lead", ""), "held": [],
                        "release": fm.get("release", ""), "unblocks": fm.get("unblocks", "")})
    return out


def human_readme(humans):
    rank = {"now": 0, "soon": 1, "later": 2}
    lines = ["""# Human tasks

Everything only a person can do: accounts, consoles, keys, real-device trials, reviews and decisions. Each task has its own guide (this folder), written so you can do it without opening the planning documents.

- `S-Rn-NNN.md` is the guide for a HUMAN-tier story. `chore-*.md` is a task that is not a story (clean-up, security, one-off set-up).
- A guide marked `seeded: true` was copied from its story and has not been rewritten into a walkthrough yet; the executor or you can improve it any time.
- **When you finish one:** for a story run `python3 docs/plan/tools/tracker.py set S-Rn-NNN DONE`; for a chore set `status: done` in the guide's header. Then `python3 docs/plan/tools/tracker.py render`.
- The list that matters most today is in the repository's [`PROGRESS_LOG.md`](../../PROGRESS_LOG.md) ("Needs you").

<!-- generated by tools/tracker.py render: do not edit below this line -->
"""]
    def section(title, items):
        if not items:
            return
        lines.append("## %s\n" % title)
        lines.append("| Task | What | Time | Holds back | Guide |")
        lines.append("|---|---|---|---|---|")
        for h in items:
            hb = h["unblocks"] or ("%d stories" % len(h["held"]) if h["held"] else "—")
            lines.append("| %s | %s | %s | %s | [%s](%s) |" % (h["id"], h["title"], h["lead"] or "—", hb, os.path.basename(h["file"]), os.path.basename(h["file"])))
        lines.append("")
    open_ready = sorted([h for h in humans if h["open"] and h["ready"]], key=lambda h: (rank.get(h["priority"], 1), -len(h["held"]), h["id"]))
    section("Open now", open_ready)
    section("Open, waiting on earlier stories", sorted([h for h in humans if h["open"] and not h["ready"]], key=lambda h: h["id"]))
    section("Done", [h for h in humans if not h["open"]])
    return "\n".join(lines)


# --- PROGRESS_LOG.md generated blocks

def progress_active():
    m = re.search(r"\*\*Active release:\*\* (R\d)", read(PROGRESS)) if os.path.exists(PROGRESS) else None
    return m.group(1) if m else "R1"


def bar(done, total, width=20):
    n = int(round(width * done / total)) if total else 0
    return "█" * n + "░" * (width - n)


def pick_next(trows, release, maxtier=2):
    ids = by_id(trows)
    for r in trows:
        if r["status"] != "TODO" or r["tier"] == "HUMAN" or release_of(r["id"]) != release or int(r["tier"]) > maxtier:
            continue
        if all(ids[d]["status"] in SATISFIED for d in r["deps"] if d in ids):
            return r
    return None


def block_status(trows, batches, active):
    led = {lr["id"]: lr for b in batches for lr in b["rows"]}
    L = ["| Release | Stories | Done (merged) | In review | PR pending | In progress | Blocked | Not started | Human tasks open |",
         "|---|---|---|---|---|---|---|---|---|"]
    for rel in ["R0", "R1", "R2", "R3", "R4"]:
        rr = [r for r in trows if release_of(r["id"]) == rel and r["tier"] != "HUMAN"]
        hh = [r for r in trows if release_of(r["id"]) == rel and r["tier"] == "HUMAN"]
        cnt = lambda w: len([r for r in rr if r["id"] in led and led[r["id"]]["status"].startswith(w)])
        todo = len([r for r in rr if r["status"] == "TODO"])
        ho = len([r for r in hh if r["status"] not in SATISFIED])
        mark = " **← active**" if rel == active else ""
        L.append("| %s%s | %d | %d | %d | %d | %d | %d | %d | %d of %d |" % (rel, mark, len(rr), cnt("done"), cnt("in review"), cnt("pr pending"), cnt("in progress"), cnt("blocked"), todo, ho, len(hh)))
    rr = [r for r in trows if release_of(r["id"]) == active]
    fin = len([r for r in rr if r["status"] in SATISFIED])
    L.append("")
    L.append("**%s: %d of %d finished** `%s` (human tasks count as finished once you mark them done)." % (active, fin, len(rr), bar(fin, len(rr))))
    nxt = pick_next(trows, active)
    if nxt:
        L.append("")
        L.append("**Next story for the executor:** %s — %s (tier %s, size %s)." % (nxt["id"], nxt["title"], nxt["tier"], nxt["size"]))
    return "\n".join(L)


def block_inflight(trows, batches):
    tid = by_id(trows)
    prs, pending, prog = {}, [], []
    for b in batches:
        for lr in b["rows"]:
            if lr["status"].startswith("in review"):
                prs.setdefault(lr["pr"], []).append(lr["id"])
            elif lr["status"].startswith("pr pending"):
                pending.append((b, lr["id"]))
            elif lr["status"] == "in progress":
                prog.append(lr["id"])
    L = []
    if prs:
        L += ["| PR | Stories | What it carries |", "|---|---|---|"]
        for url, sids in prs.items():
            L.append("| [%s](%s) | %s | %s |" % (pr_num(url), url, ", ".join(sids), "; ".join(tid[s]["title"] for s in sids[:3]) + ("; …" if len(sids) > 3 else "")))
    else:
        L.append("No pull request is waiting for review.")
    if pending:
        L.append("")
        L.append("**Committed, PR not opened yet:** " + ", ".join("%s (branch `%s`)" % (s, b.get("branch", "?")) for b, s in pending))
    if prog:
        L.append("")
        L.append("**In progress:** " + ", ".join(prog))
    return "\n".join(L)


def block_blockers(trows, active):
    ids = by_id(trows)
    kids = dependants(trows)
    bl = [r for r in trows if r["status"] == "BLOCKED"]
    if not bl:
        return "No story is blocked."
    L = ["| Story | Release | Holds back | Why (see the story's record) |", "|---|---|---|---|"]
    for r in sorted(bl, key=lambda r: (release_of(r["id"]) == active, r["id"])):
        sp = story_file(r["id"])
        link = "[%s](%s)" % (r["id"], os.path.relpath(sp, ROOT).replace(os.sep, "/")) if sp else r["id"]
        tag = "past release" if release_of(r["id"]) < active else release_of(r["id"])
        direct = len([k for k in kids[r["id"]] if ids[k]["status"] not in SATISFIED])
        L.append("| %s — %s | %s | %d directly, %d downstream | [section 12](%s#12-execution-record) |" % (link, r["title"], tag, direct, len(held_back(r["id"], kids, ids)), os.path.relpath(sp, ROOT).replace(os.sep, "/") if sp else ""))
    return "\n".join(L)


def block_human(humans):
    rank = {"now": 0, "soon": 1, "later": 2}
    op = [h for h in humans if h["open"]]
    ready = sorted([h for h in op if h["ready"]], key=lambda h: (rank.get(h["priority"], 1), -len(h["held"]), h["id"]))
    wait = [h for h in op if not h["ready"]]
    if not op:
        return "Nothing is waiting for you."
    L = ["| | Task | Time | What it unlocks | Guide |", "|---|---|---|---|---|"]
    for h in ready:
        hb = h["unblocks"] or (("holds back %d stories downstream" % len(h["held"])) if h["held"] else "—")
        mark = {"now": "**now**", "soon": "soon", "later": "later"}.get(h["priority"], "soon")
        rel = os.path.relpath(h["file"], ROOT).replace(os.sep, "/")
        L.append("| %s | %s — %s | %s | %s | [guide](%s) |" % (mark, h["id"], h["title"], h["lead"] or "—", hb, rel))
    if wait:
        L.append("")
        L.append("**Waiting on earlier stories (%d):** " % len(wait) + ", ".join("[%s](docs/human-tasks/%s)" % (h["id"], os.path.basename(h["file"])) for h in wait[:12]) + (", …" if len(wait) > 12 else "") + ". All are listed in [`docs/human-tasks/README.md`](docs/human-tasks/README.md).")
    return "\n".join(L)


def block_batches(batches):
    L = ["| Batch | Release | Branch | PR | State | Stories |", "|---|---|---|---|---|---|"]
    for b in sorted([x for x in batches if x["kind"] == "batch"], key=lambda x: -x["num"])[:6]:
        sts = [lr["status"].rstrip("*") for lr in b["rows"]]
        state = "merged" if sts and all(s == "done" for s in sts) else ("in review" if "in review" in sts else ("pr pending" if "pr pending" in sts else (sts[0] if sts else "empty")))
        pr = "[%s](%s)" % (pr_num(b["pr"]), b["pr"]) if b["pr"].startswith("http") else b["pr"]
        L.append("| %02d | %s | `%s` | %s | %s | %d |" % (b["num"], b["release"], b["branch"], pr, state, len(b["rows"])))
    L.append("")
    L.append("Full ledger: [`docs/plan/EXECUTION_LOG.md`](docs/plan/EXECUTION_LOG.md).")
    return "\n".join(L)


def replace_block(text, name, content):
    pat = re.compile(r"(<!-- BEGIN GENERATED:%s[^>]*-->\n)(.*?)(<!-- END GENERATED:%s -->)" % (name, name), re.S)
    if not pat.search(text):
        die("PROGRESS_LOG.md has no block <!-- BEGIN GENERATED:%s --> … <!-- END GENERATED:%s -->" % (name, name))
    return pat.sub(lambda m: m.group(1) + content + "\n" + m.group(3), text, count=1)


def cmd_batch_new(a):
    batches = ledger_read()
    nums = [b["num"] for b in batches if b["kind"] == "batch"]
    num = (max(nums) if nums else 0) + 1
    batches.append({"kind": "batch", "num": num, "release": a.release, "branch": a.branch, "base": a.base, "pr": "pending", "rows": []})
    lines, rows, start = load(a.file)
    ledger_write(batches, rows, human_tasks(rows))
    print("Batch %02d — %s — branch `%s` — base `%s` — PR: pending" % (num, a.release, a.branch, a.base))


def cmd_render(a):
    lines, rows, start = load(a.file)
    if start is None:
        die("section 5 not found")
    prev = ledger_read()
    urls = {r["pr"] for r in rows if r["pr"].startswith("http")}
    prev_status = {lr["pr"]: lr["status"] for b in prev for lr in b["rows"]}
    states = {}
    if not a.offline:
        for u in sorted(urls):
            if not (prev_status.get(u, "").startswith("done") and all(lr["status"].startswith("done") for b in prev for lr in b["rows"] if lr["pr"] == u)):
                states[u] = gh_state(u)
    batches, merged = ledger_sync(rows, states)
    seeded = [r["id"] for r in rows if r["tier"] == "HUMAN" and seed_human_file(r)]
    humans = human_tasks(rows)
    ledger_write(batches, rows, humans)
    led = {lr["id"]: lr for b in batches for lr in b["rows"]}
    for r in rows:
        sp = story_file(r["id"])
        txt = story_status_text(r, led.get(r["id"], {}).get("status"))
        if sp and txt:
            set_story_status(sp, txt)
    for sid in merged:
        sp = story_file(sid)
        if sp:
            story_history(sp, "PR merged; story is done")
    os.makedirs(HUMAN_DIR, exist_ok=True)
    write_atomic(os.path.join(HUMAN_DIR, "README.md"), human_readme(humans))
    if os.path.exists(PROGRESS):
        active = progress_active()
        t = read(PROGRESS)
        t = replace_block(t, "status", block_status(rows, batches, active))
        t = replace_block(t, "inflight", block_inflight(rows, batches))
        t = replace_block(t, "blockers", block_blockers(rows, active))
        t = replace_block(t, "human", block_human(humans))
        t = replace_block(t, "batches", block_batches(batches))
        t = re.sub(r"\*\*Last rendered:\*\* [0-9-]+", "**Last rendered:** " + today(), t)
        write_atomic(PROGRESS, t)
    print("rendered: ledger (%d rows), PROGRESS_LOG.md blocks, human-task index (%d tasks, %d seeded now), story status lines%s" % (
        sum(len(b["rows"]) for b in batches), len(humans), len(seeded), " [offline: PR states not refreshed]" if a.offline else ""))
    if merged:
        print("newly merged: " + ", ".join(merged))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--file", default=DEFAULT_LOG)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("init").set_defaults(fn=cmd_init)
    sub.add_parser("sync").set_defaults(fn=cmd_sync)
    sub.add_parser("check").set_defaults(fn=cmd_check)
    sub.add_parser("summary").set_defaults(fn=cmd_summary)
    n = sub.add_parser("next")
    n.add_argument("--maxtier", default="2", choices=["1", "2", "3"])
    n.add_argument("--release", choices=["R0", "R1", "R2", "R3", "R4"])
    n.add_argument("--only", help="check and select exactly this story id")
    n.set_defaults(fn=cmd_next)
    s = sub.add_parser("set")
    s.add_argument("id")
    s.add_argument("status")
    s.add_argument("--commit")
    s.set_defaults(fn=cmd_set)
    sub.add_parser("pending-pr").set_defaults(fn=cmd_pending)
    b = sub.add_parser("batch-new")
    b.add_argument("--release", required=True, choices=["R0", "R1", "R2", "R3", "R4"])
    b.add_argument("--branch", required=True)
    b.add_argument("--base", required=True)
    b.set_defaults(fn=cmd_batch_new)
    rd = sub.add_parser("render")
    rd.add_argument("--offline", action="store_true", help="do not ask GitHub for PR states")
    rd.set_defaults(fn=cmd_render)
    p = sub.add_parser("pr")
    p.add_argument("url")
    p.set_defaults(fn=cmd_pr)
    a = ap.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
