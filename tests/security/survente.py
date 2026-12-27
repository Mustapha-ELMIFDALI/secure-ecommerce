"""Vérifie VULN-01 par le réseau : des clients commandent le même produit au même instant.
Usage : python tests/security/survente.py [http://127.0.0.1:8483] [nom-du-resultat]
À lancer sur une instance jetable (scripts/audit-env.sh) : chaque série crée un produit et des commandes fictifs."""
import json
import pathlib
import re
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8483"
NAME = sys.argv[2] if len(sys.argv) > 2 else "survente"
if urllib.parse.urlparse(BASE).hostname not in ("localhost", "127.0.0.1"):
    sys.exit("Refusé : ce script ne s'exécute que sur la machine locale.")
ENV = dict(re.findall(r"^([A-Z_]+)=(.*)$", (ROOT / ".env").read_text(encoding="utf-8"), re.M))
PASSWORD = "phrase-fictive-survente"
DELIVERY = {"recipientName": "Compte Fictif", "address": "1 rue du Test", "city": "Mohammedia"}
BUYERS, ROUNDS = 10, 10
# (stock initial, quantité par client) : dernier exemplaire, stock divisible, reste non vendable
CASES = [(1, 1), (6, 2), (10, 4)]


def http(method, path, body=None, token=None):
    head = {"Content-Type": "application/json", **({"Authorization": f"Bearer {token}"} if token else {})}
    request = urllib.request.Request(BASE + path, None if body is None else json.dumps(body).encode(), head, method=method)
    try:
        response = urllib.request.urlopen(request, timeout=30)
    except urllib.error.HTTPError as error:
        response = error
    text = response.read().decode("utf-8", "replace")
    return response.status, json.loads(text) if text else None


def need(expected, method, path, body=None, token=None):
    """Étape de préparation : si elle échoue, le test ne prouve rien, donc on s'arrête."""
    status, data = http(method, path, body, token)
    if status != expected:
        sys.exit(f"Préparation impossible : {method} {path} a répondu {status} au lieu de {expected}")
    return data


def login(email, password):
    return need(200, "POST", "/api/auth/login", {"email": email, "password": password})["accessToken"]


def buyer(number):
    email = f"survente{number}-{time.time_ns()}@example.com"
    need(201, "POST", "/api/auth/register", {"name": "Client fictif", "email": email, "password": PASSWORD})
    return login(email, PASSWORD)


def empty_cart(token):
    for item in need(200, "GET", "/api/cart", token=token)["items"]:
        need(204, "DELETE", f"/api/cart/items/{item['id']}", token=token)


def race(admin, buyers, stock, quantity):
    product = need(201, "POST", "/api/products", {"name": "Produit de test survente", "description": "Essai de concurrence",
                                                  "category": "PROTECTION", "price": 10.0, "stock": stock}, admin)["id"]
    for token in buyers:
        empty_cart(token)
        need(201, "POST", "/api/cart/items", {"productId": product, "quantity": quantity}, token)
    start = threading.Barrier(len(buyers))

    def order(token):
        start.wait()
        return http("POST", "/api/orders", DELIVERY, token)[0]

    with ThreadPoolExecutor(len(buyers)) as pool:
        codes = sorted(pool.map(order, buyers))
    left = need(200, "GET", f"/api/products/{product}")["stock"]
    need(204, "DELETE", f"/api/products/{product}", token=admin)
    accepted = codes.count(201)
    sold = accepted * quantity
    ok = accepted == stock // quantity and codes.count(409) == len(buyers) - accepted and left == stock - sold
    return {"stock_initial": stock, "quantite_par_client": quantity, "codes": codes, "vendu": sold,
            "stock_final": left, "survente": sold > stock, "conforme": ok}


admin = login("admin@example.com", ENV["DEMO_ADMIN_PASSWORD"])
buyers = [buyer(n) for n in range(BUYERS)]
rows = [race(admin, buyers, *case) for case in CASES for _ in range(ROUNDS)]

out = ROOT / "reports/results/survente"
out.mkdir(parents=True, exist_ok=True)
passed, oversold = sum(r["conforme"] for r in rows), sum(r["survente"] for r in rows)
(out / f"{NAME}.json").write_text(json.dumps({"date": datetime.now().isoformat(timespec="seconds"), "cible": BASE,
                                              "clients_simultanes": BUYERS, "series": len(rows), "conformes": passed,
                                              "surventes": oversold, "resultats": rows}, ensure_ascii=False, indent=1),
                                  encoding="utf-8", newline="\n")
for stock, quantity in CASES:
    group = [r for r in rows if (r["stock_initial"], r["quantite_par_client"]) == (stock, quantity)]
    print(f"stock {stock:>2}, {BUYERS} clients x {quantity} : vendu au plus {max(r['vendu'] for r in group):>2}, "
          f"{sum(r['conforme'] for r in group)}/{len(group)} séries conformes")
print(f"{passed}/{len(rows)} séries conformes, {oversold} survente(s)")
sys.exit(passed != len(rows))
