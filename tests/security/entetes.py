"""Vérifie VULN-04 : chaque réponse de l'API et du frontend porte tous ses en-têtes de sécurité, même les erreurs.
Usage : python tests/security/entetes.py [http://127.0.0.1:8483] [http://127.0.0.1:5173] [nom-du-resultat]"""
import json
import pathlib
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime

ROOT = pathlib.Path(__file__).resolve().parents[2]
API = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8483"
WEB = sys.argv[2] if len(sys.argv) > 2 else "http://127.0.0.1:5173"
NAME = sys.argv[3] if len(sys.argv) > 3 else "entetes"
if any(urllib.parse.urlparse(base).hostname not in ("localhost", "127.0.0.1") for base in (API, WEB)):
    sys.exit("Refusé : ce script ne s'exécute que sur la machine locale.")
PASSWORD = "phrase-fictive-entetes"
JSON = {"Content-Type": "application/json"}
COMMON = {"X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
          "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
          "Cross-Origin-Resource-Policy": "same-origin"}
API_HEADERS = {**COMMON, "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'"}
WEB_HEADERS = {**COMMON, "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp"}
# La CSP du frontend dépend de l'adresse de l'API : on vérifie ses directives, pas la chaîne entière.
WEB_CSP = ("default-src 'none'", "object-src 'none'", "script-src 'self'", "base-uri 'none'", "frame-ancestors 'none'")
rows = []


def http(base, method, path, headers=None, body=None):
    request = urllib.request.Request(base + path, body, headers or {}, method=method)
    try:
        response = urllib.request.urlopen(request, timeout=20)
    except urllib.error.HTTPError as error:
        response = error
    return response.status, response.headers, response.read().decode("utf-8", "replace")


def check(target, title, status, base, method, path, headers=None, body=None):
    code, received, _ = http(base, method, path, headers, body)
    faults = [] if code == status else [f"code {code} au lieu de {status}"]
    for name, value in (API_HEADERS if target == "API" else WEB_HEADERS).items():
        found = received.get_all(name) or []
        if found != [value]:   # absent, valeur différente ou en-tête envoyé deux fois
            faults.append(f"{name} : {' | '.join(found) or 'absent'}")
    if target == "Frontend":
        policy = [part.strip() for part in received.get("Content-Security-Policy", "").split(";")]
        faults += [f"CSP sans {rule}" for rule in WEB_CSP if rule not in policy]
        faults += [f"CSP trop large : {word}" for word in ("unsafe-inline", "unsafe-eval", "*") if word in " ".join(policy)]
    elif "no-store" not in received.get("Cache-Control", ""):
        faults.append(f"Cache-Control : {received.get('Cache-Control', 'absent')}")
    if re.search(r"\d", received.get("Server", "")) or received.get("X-Powered-By"):
        faults.append("version du serveur divulguée")
    rows.append({"cible": target, "reponse": title, "requete": f"{method} {path}", "code": code, "ecarts": faults, "conforme": not faults})


email = f"entetes{time.time_ns()}@example.com"
account = {"name": "Compte fictif", "email": email, "password": PASSWORD}
if http(API, "POST", "/api/auth/register", JSON, json.dumps(account).encode())[0] != 201:
    sys.exit("Préparation impossible : inscription refusée")
login = json.dumps({"email": email, "password": PASSWORD}).encode()
user = {"Authorization": "Bearer " + json.loads(http(API, "POST", "/api/auth/login", JSON, login)[2])["accessToken"]}

for args in (("Liste publique", 200, "GET", "/api/products"), ("Fiche publique", 200, "GET", "/api/products/1"),
             ("État du service", 200, "GET", "/actuator/health"), ("Connexion réussie", 200, "POST", "/api/auth/login", JSON, login),
             ("Profil connecté", 200, "GET", "/api/users/me", user), ("Paramètre invalide", 400, "GET", "/api/products?page=abc"),
             ("JSON tronqué", 400, "POST", "/api/auth/login", JSON, b'{"a":'), ("Adresse rejetée par le pare-feu HTTP de Spring", 400, "GET", "/api//products"),
             ("Adresse rejetée par Tomcat, avant Spring", 400, "GET", "/api/products/%2e%2e%2f1"),
             ("Adresse illisible, rejetée par Tomcat", 400, "GET", "/api/products/{1}"),
             ("Sans jeton", 401, "GET", "/api/orders"), ("Jeton invalide", 401, "GET", "/api/orders", {"Authorization": "Bearer abc"}),
             ("Route ADMIN avec un compte USER", 403, "GET", "/api/admin/users", user),
             ("Origine inconnue", 403, "GET", "/api/products", {"Origin": "http://exemple.invalid"}),
             ("Produit inexistant", 404, "GET", "/api/products/999999"), ("Type de contenu refusé", 415, "POST", "/api/auth/login", {"Content-Type": "text/plain"}, b"abc")):
    title, status, *request = args
    check("API", title, status, API, *request)

page = http(WEB, "GET", "/")[2]
files = re.findall(r'(?:src|href)="(/assets/[^"]+)"', page)
if not files:
    sys.exit("Préparation impossible : aucun fichier trouvé dans la page d'accueil")
for title, status, path in (("Accueil", 200, "/"), ("Page React", 200, "/panier"), ("robots.txt", 200, "/robots.txt"),
                            *((f"Fichier {pathlib.PurePosixPath(f).suffix}", 200, f) for f in files),
                            ("Image", 200, "/images/cle-usb-c.webp"), ("Fichier inexistant", 404, "/assets/inexistant.js")):
    check("Frontend", title, status, WEB, "GET", path)
check("Frontend", "Méthode refusée", 405, WEB, "POST", "/")

out = ROOT / "reports/results/entetes"
out.mkdir(parents=True, exist_ok=True)
passed = sum(r["conforme"] for r in rows)
(out / f"{NAME}.json").write_text(json.dumps({"date": datetime.now().isoformat(timespec="seconds"), "api": API, "frontend": WEB,
                                              "total": len(rows), "conformes": passed, "resultats": rows}, ensure_ascii=False, indent=1),
                                  encoding="utf-8", newline="\n")
for r in rows:
    if not r["conforme"]:
        print("ECART", r["cible"], "|", r["reponse"], "|", " ; ".join(r["ecarts"]))
for target in ("API", "Frontend"):
    group = [r["conforme"] for r in rows if r["cible"] == target]
    print(f"{target} : {sum(group)}/{len(group)} réponses conformes")
print(f"{passed}/{len(rows)} réponses conformes")
sys.exit(passed != len(rows))
