#!/usr/bin/env python3
"""Apply a pasted Firebase web config + family emails to the app.

Usage:
  python3 tools/apply-config.py config.txt email1 email2 ... email6
config.txt = the config block copied from Firebase console (any format
containing apiKey/authDomain/databaseURL/projectId/appId values).
Updates firebase-config.js and database.rules.json (owner = first email).
"""
import json, re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
cfg_text = pathlib.Path(sys.argv[1]).read_text()
emails = [e.strip().lower() for e in sys.argv[2:]]
assert 1 <= len(emails) <= 6, "give 1-6 family emails, owner first"
def grab(key):
    m = re.search(r"""['"]?""" + key + r"""['"]?\s*[:=]\s*['"]([^'"]+)['"]""", cfg_text)
    assert m, f"missing {key} in config"
    return m.group(1)
cfg = {k: grab(k) for k in
       ["apiKey","authDomain","databaseURL","projectId","storageBucket","messagingSenderId","appId"]}
assert "YOUR_" not in json.dumps(cfg), "config still has placeholders"
out = "// Firebase configuration — live sync. Values are public identifiers;\n"
out += "// access is controlled by Google sign-in + database.rules.json.\n"
out += "window.FIREBASE_CONFIG = " + json.dumps(cfg, indent=2) + ";\n\n"
out += "// Family members allowed to use the shared list (first = owner).\n"
out += "window.ALLOWED_EMAILS = " + json.dumps(emails, indent=2) + ";\n"
(root / "firebase-config.js").write_text(out)
rules = (root / "database.rules.json").read_text()
rules = re.sub(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+", emails[0], rules)
json.loads(re.sub(r"//.*", "", rules))  # validate
(root / "database.rules.json").write_text(rules)
print("OK: config +", len(emails), "emails applied. Owner:", emails[0])
print("Members to add under access/members (dots -> commas):")
for e in emails[1:]:
    print(" ", e.replace(".", ","), "= true")
