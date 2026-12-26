"""Vérifie les protections de l'application locale et enregistre les réponses réellement obtenues.
Usage : python tests/security/scenarios.py [http://127.0.0.1:8480] [nom-du-resultat]
Les jetons et mots de passe sont remplacés dans les preuves."""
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
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8480"
NAME = sys.argv[2] if len(sys.argv) > 2 else "scenarios"
if urllib.parse.urlparse(BASE).hostname not in ("localhost", "127.0.0.1"):
    sys.exit("Refusé : ce script ne s'exécute que sur la machine locale.")
ENV = dict(re.findall(r"^([A-Z_]+)=(.*)$", (ROOT / ".env").read_text(encoding="utf-8"), re.M))
PASSWORD = "phrase-fictive-scenario"
DELIVERY = {"recipientName": "Compte Fictif", "address": "1 rue du Test", "city": "Mohammedia"}
rows = []


def http(method, path, body=None, token=None, headers=None):
    head = {"Content-Type": "application/json", **(headers or {})}
    if token:
        head["Authorization"] = f"Bearer {token}"
    data = None if body is None else (body if isinstance(body, str) else json.dumps(body)).encode()
    request = urllib.request.Request(BASE + path, data, head, method=method)
    try:
        response = urllib.request.urlopen(request, timeout=20)
    except urllib.error.HTTPError as error:
        response = error
    return response.status, response.read().decode("utf-8", "replace"), response.headers


def redact(text):
    text = re.sub(r"eyJ[\w-]+\.[\w-]+\.[\w-]*", "[JETON]", text)
    return re.sub(r'("(?:password|currentPassword|newPassword)": ?")[^"]*', r"\1[MASQUÉ]", text)


def check(scenario, title, role, expected, method, path, body=None, token=None, headers=None, absent=(), present=()):
    status, text, head = http(method, path, body, token, headers)
    flat = text + "\n" + "\n".join(f"{k}: {v}" for k, v in head.items())
    ok = status in expected and not any(a in flat for a in absent) and all(p in flat for p in present)
    rows.append({"scenario": scenario, "test": title, "role": role, "requete": f"{method} {path}",
                 "corps": redact(json.dumps(body, ensure_ascii=False)) if body is not None else "",
                 "attendu": "/".join(map(str, expected)), "code": status, "reponse": redact(text)[:260], "conforme": ok})
    return status, text, head


def account(label):
    email = f"{label}{time.time_ns()}@example.com"
    http("POST", "/api/auth/register", {"name": f"{label} fictif", "email": email, "password": PASSWORD})
    return email, login(email, PASSWORD)


def login(email, password):
    return json.loads(http("POST", "/api/auth/login", {"email": email, "password": password})[1])["accessToken"]


a_mail, user_a = account("usera")
b_mail, user_b = account("userb")
admin = login("admin@example.com", ENV["DEMO_ADMIN_PASSWORD"])
http("POST", "/api/cart/items", {"productId": 4, "quantity": 1}, user_a)
order = json.loads(http("POST", "/api/orders", DELIVERY, user_a)[1])["id"]
item = json.loads(http("POST", "/api/cart/items", {"productId": 7, "quantity": 2}, user_a)[1])["id"]
product = {"name": "Produit fictif", "description": "Essai", "category": "PROTECTION", "price": 10.0, "stock": 1}

s = "SC-01 IDOR / BOLA"
check(s, "Témoin : A lit sa propre commande", "USER A", [200], "GET", f"/api/orders/{order}", token=user_a)
check(s, "B lit la commande de A", "USER B", [404], "GET", f"/api/orders/{order}", token=user_b, absent=["Fictif"])
check(s, "La liste de B ne contient pas la commande de A", "USER B", [200], "GET", "/api/orders", token=user_b, absent=[f'"id":{order},'])
s = "SC-02 Escalade horizontale"
check(s, "B modifie le panier de A", "USER B", [404], "PUT", f"/api/cart/items/{item}", {"quantity": 9}, user_b)
check(s, "B supprime un article de A", "USER B", [404], "DELETE", f"/api/cart/items/{item}", token=user_b)
check(s, "Le panier de A est intact", "USER A", [200], "GET", "/api/cart", token=user_a, present=['"quantity":2'])
s = "SC-03 Escalade verticale"
for method, path, body in (("GET", "/api/admin/users", None), ("GET", "/api/admin/orders", None), ("POST", "/api/products", product),
                           ("PUT", "/api/products/1", product), ("DELETE", "/api/products/1", None),
                           ("PATCH", f"/api/admin/orders/{order}/status", {"status": "LIVREE"})):
    check(s, "USER appelle une route ADMIN", "USER B", [403], method, path, body, user_b)
check(s, "Témoin : ADMIN liste les utilisateurs, sans empreinte", "ADMIN", [200], "GET", "/api/admin/users", token=admin, absent=["$2a$", "passwordHash"])
check(s, "Inscription avec un rôle ADMIN choisi par le client", "Visiteur", [400], "POST", "/api/auth/register",
      {"name": "Essai", "email": f"role{time.time_ns()}@example.com", "password": PASSWORD, "role": "ADMIN"})
s = "SC-04 Authentification et JWT"
head, payload, signature = user_a.split(".")
check(s, "Jeton absent", "Visiteur", [401], "GET", "/api/orders")
check(s, "Jeton mal formé", "Visiteur", [401], "GET", "/api/orders", token="abc.def.ghi")
check(s, "Signature altérée", "Visiteur", [401], "GET", "/api/orders", token=f"{head}.{payload}.{signature[::-1]}")
check(s, "Déconnexion", "USER A", [204], "POST", "/api/auth/logout", token=user_a)
check(s, "Jeton réutilisé après déconnexion", "USER A", [401], "GET", "/api/orders", token=user_a)
s = "SC-05 Tentatives répétées"
for attempt in range(1, 7):
    check(s, f"Mauvais mot de passe, essai {attempt}", "Visiteur", [401] if attempt <= 5 else [429], "POST", "/api/auth/login",
          {"email": b_mail, "password": "mauvais-mot-de-passe"})
check(s, "Changer X-Forwarded-For ne remet pas le compteur à zéro", "Visiteur", [429], "POST", "/api/auth/login",
      {"email": b_mail, "password": PASSWORD}, headers={"X-Forwarded-For": "203.0.113.9"})
s = "SC-06 Injection et validation"
quote = urllib.parse.quote
check(s, "Témoin : apostrophe dans une recherche normale", "Visiteur", [200], "GET", "/api/products?search=" + quote("l'intérieur"), present=['"totalElements":1'])
for label, value in (("Métacaractères SQL dans la recherche", "' OR '1'='1"), ("Balise HTML dans la recherche", "<script>"), ("Caractère nul", "\0")):
    check(s, label, "Visiteur", [400], "GET", "/api/products?search=" + quote(value), absent=["SQL", "Exception"])
check(s, "Balise HTML dans une fiche produit", "ADMIN", [400], "POST", "/api/products", {**product, "description": "<b>essai</b>"}, admin)
check(s, "Mot de passe très courant", "Visiteur", [400], "POST", "/api/auth/register",
      {"name": "Essai", "email": f"faible{time.time_ns()}@example.com", "password": "1234567890"})
s = "SC-07 CORS et configuration"
evil = {"Origin": "http://autre-site.example"}
check(s, "Origine inconnue, requête simple", "Visiteur", [403], "GET", "/api/products", headers=evil, absent=["Access-Control-Allow-Origin"])
check(s, "Origine inconnue, prévérification", "Visiteur", [403], "OPTIONS", "/api/orders",
      headers={**evil, "Access-Control-Request-Method": "GET"}, absent=["Access-Control-Allow-Origin"])
check(s, "Témoin : origine du frontend et en-têtes de sécurité", "Visiteur", [200], "GET", "/api/products?size=1", headers={"Origin": "http://localhost:5173"},
      present=["Access-Control-Allow-Origin: http://localhost:5173", "X-Content-Type-Options: nosniff", "X-Frame-Options: DENY", "Content-Security-Policy: default-src 'none'", "Cross-Origin-Resource-Policy: same-origin"],
      absent=["Access-Control-Allow-Credentials"])
check(s, "Actuator : variables d'environnement", "Visiteur", [401], "GET", "/actuator/env")
check(s, "Actuator : même avec un compte USER", "USER B", [403], "GET", "/actuator/env", token=user_b)
check(s, "Actuator : même ADMIN n'y trouve rien (non exposé)", "ADMIN", [404], "GET", "/actuator/env", token=admin)
check(s, "Santé sans détail interne", "Visiteur", [200], "GET", "/actuator/health", absent=["db", "diskSpace"])
check(s, "JSON illisible : message neutre", "Visiteur", [400], "POST", "/api/auth/login", "{illisible", absent=["jackson", "Exception", "ma.enset"])
check(s, "Paramètre sans nom : refus propre, pas d'erreur 500", "Visiteur", [400], "GET", "/api/products?=false")
check(s, "Multipart sans délimiteur : pas d'erreur 500", "Visiteur", [200, 400, 415], "GET", "/api/products?size=1", headers={"Content-Type": "multipart/form-data"})
check(s, "Méthode HTTP inconnue", "Visiteur", [405], "QUERY", "/api/products", present=["application/problem+json"])
s = "SC-08 Manipulation métier"
check(s, "Prix ajouté à l'article", "USER B", [400], "POST", "/api/cart/items", {"productId": 1, "quantity": 1, "unitPrice": 0.01}, user_b)
for quantity in (0, -1, 21, 1.5, "1"):
    check(s, f"Quantité invalide ({quantity!r})", "USER B", [400], "POST", "/api/cart/items", {"productId": 1, "quantity": quantity}, user_b)
check(s, "Produit épuisé", "USER B", [409], "POST", "/api/cart/items", {"productId": 12, "quantity": 1}, user_b)
check(s, "Commande avec un panier vide", "USER B", [409], "POST", "/api/orders", DELIVERY, user_b)
http("POST", "/api/cart/items", {"productId": 1, "quantity": 2}, user_b)
check(s, "Total ajouté à la commande", "USER B", [400], "POST", "/api/orders", {**DELIVERY, "total": 1}, user_b)
check(s, "Témoin : total calculé par le serveur (2 × 349)", "USER B", [201], "POST", "/api/orders", DELIVERY, user_b, present=['"total":698.00'])

s = "SC-09 Vérification de l'alerte ZAP 40018 (SQL Injection, champ address)"
values = ("688 Zaproxy Ridge AND 1=1 -- ", "688 Zaproxy Ridge OR 1=1 -- ")
for value in values:
    check(s, "Valeur de ZAP, panier vide", "USER B", [409], "POST", "/api/orders", {**DELIVERY, "address": value}, user_b)
for value in values:
    http("POST", "/api/cart/items", {"productId": 4, "quantity": 1}, user_b)
    check(s, "Même valeur, panier rempli : texte enregistré tel quel", "USER B", [201], "POST", "/api/orders",
          {**DELIVERY, "address": value}, user_b, present=[f'"address":"{value.strip()}"', '"total":59.00'])

out = ROOT / "reports/results/scenarios"
out.mkdir(parents=True, exist_ok=True)
passed = sum(r["conforme"] for r in rows)
(out / f"{NAME}.json").write_text(json.dumps({"date": datetime.now().isoformat(timespec="seconds"), "cible": BASE, "total": len(rows),
                                              "conformes": passed, "resultats": rows}, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
for r in rows:
    if not r["conforme"]:
        print("ECART", r["scenario"], "|", r["test"], "| attendu", r["attendu"], "obtenu", r["code"], r["reponse"][:200])
print(f"{passed}/{len(rows)} contrôles conformes")
sys.exit(passed != len(rows))
