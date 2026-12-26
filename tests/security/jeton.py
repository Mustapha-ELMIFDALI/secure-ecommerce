"""Affiche le JWT d'un compte de démonstration : python tests/security/jeton.py URL admin|alice|bob
À utiliser dans une variable de shell, jamais dans un rapport."""
import json
import pathlib
import re
import sys
import urllib.request

root = pathlib.Path(__file__).resolve().parents[2]
env = dict(re.findall(r"^([A-Z_]+)=(.*)$", (root / ".env").read_text(encoding="utf-8"), re.M))
base, who = sys.argv[1], sys.argv[2]
body = json.dumps({"email": f"{who}@example.com", "password": env[f"DEMO_{who.upper()}_PASSWORD"]}).encode()
request = urllib.request.Request(f"{base}/api/auth/login", body, {"Content-Type": "application/json"})
print(json.load(urllib.request.urlopen(request))["accessToken"])
