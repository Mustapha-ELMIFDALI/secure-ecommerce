"""Vérifie VULN-03 : aucun champ de texte n'accepte de caractère de contrôle Unicode (U+0000 à U+001F, U+007F à U+009F).
Usage : python tests/security/unicode_invisible.py [http://127.0.0.1:8483] [nom-du-resultat]
Les autres caractères invisibles (largeur nulle, sens d'écriture) sont mesurés à part : la règle de l'application n'en parle pas.
À lancer sur une instance jetable (scripts/audit-env.sh) : le script crée des comptes, un produit et des commandes fictifs."""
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
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8483"
NAME = sys.argv[2] if len(sys.argv) > 2 else "unicode"
if urllib.parse.urlparse(BASE).hostname not in ("localhost", "127.0.0.1"):
    sys.exit("Refusé : ce script ne s'exécute que sur la machine locale.")
ENV = dict(re.findall(r"^([A-Z_]+)=(.*)$", (ROOT / ".env").read_text(encoding="utf-8"), re.M))
PASSWORD = "phrase-fictive-unicode"
CONTROLS = [*range(0x00, 0x20), *range(0x7F, 0xA0)]
OTHERS = [0x00AD, 0x061C, *range(0x200B, 0x2010), 0x2028, 0x2029, *range(0x202A, 0x202F), *range(0x2060, 0x2065), *range(0x2066, 0x206A), 0xFEFF]
PLACES = {"début": "{}Texte fictif", "milieu": "Texte{}fictif", "fin": "Texte fictif{}"}
LEGITIMATE = ["Zoé Lefèvre-Ñandú", "مصطفى", "山田太郎 東京都", "O’Connor 😀"]
rows = []


def http(method, path, body=None, token=None):
    head = {"Content-Type": "application/json", **({"Authorization": f"Bearer {token}"} if token else {})}
    request = urllib.request.Request(BASE + path, None if body is None else json.dumps(body).encode(), head, method=method)
    try:
        response = urllib.request.urlopen(request, timeout=30)
    except urllib.error.HTTPError as error:
        response = error
    text = response.read().decode("utf-8", "replace")
    return response.status, json.loads(text) if text else {}


def need(expected, method, path, body=None, token=None):
    """Étape de préparation : si elle échoue, le test ne prouve rien, donc on s'arrête."""
    status, data = http(method, path, body, token)
    if status != expected:
        sys.exit(f"Préparation impossible : {method} {path} a répondu {status} au lieu de {expected}")
    return data


def login(email, password):
    return need(200, "POST", "/api/auth/login", {"email": email, "password": password})["accessToken"]


def new_email():
    return f"unicode{time.time_ns()}@example.com"


admin = login("admin@example.com", ENV["DEMO_ADMIN_PASSWORD"])
mine = new_email()
need(201, "POST", "/api/auth/register", {"name": "Compte fictif", "email": mine, "password": PASSWORD})
user = login(mine, PASSWORD)
PRODUCT = {"name": "Produit de test unicode", "description": "Essai de validation", "category": "PROTECTION", "price": 10.0, "stock": 100000}
DELIVERY = {"recipientName": "Compte Fictif", "address": "1 rue du Test", "city": "Mohammedia"}
product = need(201, "POST", "/api/products", PRODUCT, admin)["id"]


def fill_cart():
    need(201, "POST", "/api/cart/items", {"productId": product, "quantity": 1}, user)


def send(field, value):
    """Seul le champ testé change d'une requête à l'autre : si le témoin passe, un refus vient bien du caractère."""
    where, key = field.split(".")
    if where == "inscription":
        status, _ = http("POST", "/api/auth/register", {"name": value, "email": new_email(), "password": PASSWORD})
    elif where == "profil":
        status, _ = http("PUT", "/api/users/me", {"name": value}, user)
    elif where == "commande":
        status, _ = http("POST", "/api/orders", {**DELIVERY, key: value}, user)
        if status == 201:
            fill_cart()
    else:
        status, _ = http("PUT", f"/api/products/{product}", {**PRODUCT, key: value}, admin)
    return status


FIELDS = ["inscription.name", "profil.name", "commande.recipientName", "commande.address", "commande.city", "produit.name", "produit.description"]
fill_cart()
for field in FIELDS:
    for text in LEGITIMATE:
        status = send(field, text)
        rows.append({"famille": "Témoin", "champ": field, "caractere": text, "position": "-", "code": status, "conforme": status in (200, 201)})
    for family, points, places in (("Contrôle", CONTROLS, PLACES), ("Autre invisible", OTHERS, ("milieu",))):
        for point in points:
            for place in places:
                status = send(field, PLACES[place].format(chr(point)))
                rows.append({"famille": family, "champ": field, "caractere": f"U+{point:04X}", "position": place, "code": status,
                             "conforme": status == 400 if family == "Contrôle" else None})
need(204, "DELETE", f"/api/products/{product}", token=admin)

out = ROOT / "reports/results/unicode"
out.mkdir(parents=True, exist_ok=True)
control, witness, other = ([r for r in rows if r["famille"] == f] for f in ("Contrôle", "Témoin", "Autre invisible"))
accepted = [r for r in other if r["code"] in (200, 201)]
summary = {"controle_total": len(control), "controle_refuses": sum(r["conforme"] for r in control), "temoins_total": len(witness),
           "temoins_acceptes": sum(r["conforme"] for r in witness), "autres_invisibles_total": len(other), "autres_invisibles_acceptes": len(accepted)}
# Une ligne par résultat : le fichier reste lisible malgré le nombre de requêtes.
lines = ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in rows)
head = json.dumps({"date": datetime.now().isoformat(timespec="seconds"), "cible": BASE, **summary}, ensure_ascii=False)
(out / f"{NAME}.json").write_text(f'{head[:-1]}, "resultats": [\n{lines}\n]}}\n', encoding="utf-8", newline="\n")
print(f"Caractères de contrôle : {summary['controle_refuses']}/{len(control)} refusés")
print(f"Textes légitimes : {summary['temoins_acceptes']}/{len(witness)} acceptés")
print(f"Autres caractères invisibles : {len(accepted)}/{len(other)} acceptés")
missed = sorted({r["caractere"] for r in control if not r["conforme"]})
if missed:
    print(f"ECART {len(missed)} caractères de contrôle acceptés, de {missed[0]} à {missed[-1]}")
sys.exit(any(not r["conforme"] for r in control + witness))
