"""Vérifie la limite d'inscription : 20 comptes par adresse IP sur 15 minutes, même si les demandes arrivent ensemble.
Usage : python tests/security/inscriptions.py [http://127.0.0.1:8485] [nom-du-resultat]
L'instance doit être neuve et garder la limite par défaut : les compteurs sont en mémoire et ne servent qu'une fois."""
import json
import pathlib
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8485"
NAME = sys.argv[2] if len(sys.argv) > 2 else "inscriptions"
if urllib.parse.urlparse(BASE).hostname not in ("localhost", "127.0.0.1"):
    sys.exit("Refusé : ce script ne s'exécute que sur la machine locale.")
PASSWORD = "phrase-fictive-inscription"
LIMIT, CLIENTS, WINDOW = 20, 40, 900
rows = []


def http(method, path, body=None, headers=None):
    request = urllib.request.Request(BASE + path, None if body is None else json.dumps(body).encode(),
                                     {"Content-Type": "application/json", **(headers or {})}, method=method)
    try:
        response = urllib.request.urlopen(request, timeout=60)
    except urllib.error.HTTPError as error:
        response = error
    response.read()
    return response.status, response.headers.get("Retry-After")


def register(email, headers=None, name="Compte fictif"):
    return http("POST", "/api/auth/register", {"name": name, "email": email, "password": PASSWORD}, headers)


def login(email):
    return http("POST", "/api/auth/login", {"email": email, "password": PASSWORD})[0]


def check(title, expected, obtained):
    rows.append({"test": title, "attendu": expected, "obtenu": obtained, "conforme": expected == obtained})


run = time.time_ns()
emails = [f"inscription{n}-{run}@example.com" for n in range(CLIENTS)]
check("5 demandes invalides : refusées, et non comptées dans la limite", [400] * 5,
      [register(f"invalide{n}-{run}@example.com", name="<b>")[0] for n in range(5)])

start = threading.Barrier(CLIENTS)


def together(email):
    start.wait()
    return register(email)


with ThreadPoolExecutor(CLIENTS) as pool:
    answers = list(pool.map(together, emails))
codes = [code for code, _ in answers]
check(f"{CLIENTS} inscriptions simultanées : comptes créés", LIMIT, codes.count(201))
check(f"{CLIENTS} inscriptions simultanées : demandes refusées (429)", CLIENTS - LIMIT, codes.count(429))
check("Retry-After sur chaque refus, en secondes", [str(WINDOW)], sorted({str(wait) for code, wait in answers if code == 429}))
check("Nouvelle demande après la rafale", 429, register(f"apres-{run}@example.com")[0])
check("Adresse IP falsifiée (X-Forwarded-For, Forwarded, X-Real-IP)", [429] * 3,
      [register(f"faux{n}-{run}@example.com", head)[0] for n, head in enumerate(
          ({"X-Forwarded-For": "203.0.113.7"}, {"Forwarded": "for=203.0.113.8"}, {"X-Real-IP": "203.0.113.9"}))])

accepted = [email for email, code in zip(emails, codes) if code == 201]
refused = [email for email, code in zip(emails, codes) if code == 429]
if accepted:
    check("Témoin : un compte créé peut se connecter", 200, login(accepted[0]))
if refused:
    check("Une demande refusée n'a créé aucun compte", 401, login(refused[0]))
check("Témoin : le catalogue reste accessible", 200, http("GET", "/api/products")[0])

out = ROOT / "reports/results/inscriptions"
out.mkdir(parents=True, exist_ok=True)
passed = sum(r["conforme"] for r in rows)
(out / f"{NAME}.json").write_text(json.dumps({"date": datetime.now().isoformat(timespec="seconds"), "cible": BASE, "limite": LIMIT,
                                              "total": len(rows), "conformes": passed, "resultats": rows}, ensure_ascii=False, indent=1),
                                  encoding="utf-8", newline="\n")
for r in rows:
    print("OK   " if r["conforme"] else "ECART", r["test"], "| obtenu", r["obtenu"])
print(f"{passed}/{len(rows)} contrôles conformes")
sys.exit(passed != len(rows))
