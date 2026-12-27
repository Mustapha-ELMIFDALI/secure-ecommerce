"""Vérifie VULN-02 : une requête mal formée est une faute du client (4xx), jamais une erreur du serveur (500).
Usage : python tests/security/requetes_malformees.py [http://127.0.0.1:8483] [nom-du-resultat]
Les requêtes sont écrites octet par octet : une bibliothèque HTTP les corrigerait avant de les envoyer."""
import json
import pathlib
import re
import socket
import sys
import time
import urllib.parse
from datetime import datetime

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8483"
NAME = sys.argv[2] if len(sys.argv) > 2 else "requetes-malformees"
TARGET = urllib.parse.urlparse(BASE)
if TARGET.hostname not in ("localhost", "127.0.0.1"):
    sys.exit("Refusé : ce script ne s'exécute que sur la machine locale.")
PASSWORD = "phrase-fictive-malformee"
LEAKS = ("Exception", "java.", "org.springframework", "org.apache", "jackson", "ma.enset", "\tat ")
JSON = {"Content-Type": "application/json"}
rows = []


def raw(method, target, headers=None, body=b""):
    head = {"Host": f"{TARGET.hostname}:{TARGET.port}", "Connection": "close", "Content-Length": str(len(body)), **(headers or {})}
    lines = [f"{method} {target} HTTP/1.1", *(f"{k}: {v}" for k, v in head.items() if v is not None)]
    with socket.create_connection((TARGET.hostname, TARGET.port), timeout=20) as link:
        link.sendall("\r\n".join(lines).encode("latin-1") + b"\r\n\r\n" + body)
        data = b""
        while chunk := link.recv(65536):
            data += chunk
    text = data.decode("utf-8", "replace")
    status = re.match(r"HTTP/1\.1 (\d{3})", text)
    return int(status.group(1)) if status else 0, text


def check(family, title, expected, method, target, headers=None, body=b""):
    status, text = raw(method, target, headers, body)
    leaks = [word for word in LEAKS if word in text]
    rows.append({"famille": family, "test": title, "requete": f"{method} {target}", "attendu": "/".join(map(str, expected)),
                 "code": status, "fuite": leaks, "conforme": status in expected and not leaks})


def token():
    email = f"malformee{time.time_ns()}@example.com"
    for path, body in (("register", {"name": "Compte fictif", "email": email, "password": PASSWORD}),
                       ("login", {"email": email, "password": PASSWORD})):
        status, text = raw("POST", f"/api/auth/{path}", JSON, json.dumps(body).encode())
        if status not in (200, 201):
            sys.exit(f"Préparation impossible : {path} a répondu {status}")
    return re.search(r"eyJ[\w-]+\.[\w-]+\.[\w-]+", text).group(0)


bearer = {"Authorization": f"Bearer {token()}"}
public = [("GET", "/api/products", {}), ("GET", "/api/products/1", {}), ("POST", "/api/auth/login", JSON), ("POST", "/api/auth/register", JSON)]
private = [("GET", "/api/cart", bearer), ("GET", "/api/orders", bearer), ("GET", "/api/users/me", bearer),
           ("POST", "/api/cart/items", {**bearer, **JSON}), ("POST", "/api/orders", {**bearer, **JSON}), ("PUT", "/api/users/me", {**bearer, **JSON})]
writes = [route for route in public + private if route[0] != "GET"]

for method, path, headers in public + private:
    route = f"{method} {path}"
    body = b"{}" if method != "GET" else b""
    if method == "GET":
        check("Témoin", f"{route}, requête normale", [200], method, path, headers)
    # Un GET ignore son corps : 200 est accepté pour le multipart. Pour le reste, seul un refus est correct.
    # Tomcat ne lit les paramètres que si le code en a besoin : une route sans paramètre peut ignorer « ?=false ».
    lenient = [200, 400] if method == "GET" and path != "/api/products" else [400]
    check("Paramètre sans nom", route, lenient, method, path + "?=false", headers, body)
    check("Encodage % invalide", route, lenient, method, path + "?search=%zz", headers, body)
    check("Multipart sans délimiteur", route, [200, 400, 415] if method == "GET" else [400, 415], method, path,
          {**headers, "Content-Type": "multipart/form-data"}, body)

for method, path, headers in writes:
    route = f"{method} {path}"
    for title, body in (("JSON tronqué", b'{"a":'), ("Corps vide", b""), ("Tableau au lieu d'un objet", b"[]"),
                        ("Valeur null", b"null"), ("UTF-8 invalide", b'{"name":"\xff\xfe"}'), ("Imbrication excessive", b"[" * 5000)):
        check(title, route, [400], method, path, headers, body)
    check("Type de contenu inconnu", route, [415], method, path, {**headers, "Content-Type": "text/plain"}, b"abc")
    check("Type de contenu illisible", route, [400, 415], method, path, {**headers, "Content-Type": "///"}, b"{}")

for title, target in (("Nombre hors limites", "/api/products/99999999999999999999"), ("Page non numérique", "/api/products?page=abc"),
                      ("Page négative", "/api/products?page=-1"), ("Taille nulle", "/api/products?size=0"),
                      ("Page immense", "/api/products?page=2147483647&size=50"), ("Tri inconnu", "/api/products?sort=INCONNU"),
                      ("Catégorie inconnue", "/api/products?category=INCONNUE"), ("Caractère nul encodé", "/api/products/%00"),
                      ("Barre oblique encodée", "/api/products/%2e%2e%2f1"), ("Accolades non encodées", "/api/products/{1}")):
    check("Adresse ou paramètre invalide", title, [200, 400] if title == "Page immense" else [400], "GET", target)
check("Protocole", "En-tête Accept illisible", [200, 400, 406], "GET", "/api/products", {"Accept": "///"})
check("Protocole", "Accept non pris en charge", [406], "GET", "/api/products", {"Accept": "image/png"})
check("Protocole", "Host absent", [400], "GET", "/api/products", {"Host": None})
check("Protocole", "Content-Length invalide", [400], "POST", "/api/auth/login", {**JSON, "Content-Length": "abc"}, b"{}")
check("Protocole", "En-tête de 20 000 caractères", [400, 431], "GET", "/api/products", {"X-Essai": "a" * 20000})

out = ROOT / "reports/results/requetes-malformees"
out.mkdir(parents=True, exist_ok=True)
passed, errors = sum(r["conforme"] for r in rows), sum(r["code"] >= 500 or r["code"] == 0 for r in rows)
(out / f"{NAME}.json").write_text(json.dumps({"date": datetime.now().isoformat(timespec="seconds"), "cible": BASE, "total": len(rows),
                                              "conformes": passed, "erreurs_serveur": errors, "resultats": rows}, ensure_ascii=False, indent=1),
                                  encoding="utf-8", newline="\n")
for r in rows:
    if not r["conforme"]:
        print("ECART", r["famille"], "|", r["test"], "| attendu", r["attendu"], "obtenu", r["code"], *r["fuite"])
print(f"{passed}/{len(rows)} requêtes conformes, {errors} erreur(s) 500")
sys.exit(passed != len(rows))
