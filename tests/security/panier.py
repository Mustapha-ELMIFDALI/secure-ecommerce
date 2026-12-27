"""Vérifie qu'un article retiré du panier pendant une autre requête donne un conflit (409), jamais une erreur du serveur (500).
Usage : python tests/security/panier.py [http://127.0.0.1:8483] [nom-du-resultat]
À lancer sur une instance jetable (scripts/audit-env.sh) : le script crée des comptes et des articles de panier fictifs."""
import collections
import http.client
import json
import pathlib
import sys
import threading
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8483"
NAME = sys.argv[2] if len(sys.argv) > 2 else "panier"
TARGET = urllib.parse.urlparse(BASE)
if TARGET.hostname not in ("localhost", "127.0.0.1"):
    sys.exit("Refusé : ce script ne s'exécute que sur la machine locale.")
PASSWORD = "phrase-fictive-panier"
CLIENTS, ROUNDS, PRODUCT = 4, 100, 1
LEAKS = ("Exception", "org.springframework", "hibernate", "cart_items", "\tat ")


class Client:
    """Un compte et des connexions gardées ouvertes : les requêtes partent vraiment ensemble."""

    def __init__(self, number):
        self.local, self.token = threading.local(), None
        email = f"panier{number}-{time.time_ns()}@example.com"
        self.need(201, "POST", "/api/auth/register", {"name": "Client fictif", "email": email, "password": PASSWORD})
        self.token = self.need(200, "POST", "/api/auth/login", {"email": email, "password": PASSWORD})["accessToken"]

    def http(self, method, path, body=None):
        if not hasattr(self.local, "link"):
            self.local.link = http.client.HTTPConnection(TARGET.hostname, TARGET.port, timeout=30)
        head = {"Content-Type": "application/json", **({"Authorization": f"Bearer {self.token}"} if self.token else {})}
        self.local.link.request(method, path, None if body is None else json.dumps(body), head)
        response = self.local.link.getresponse()
        return response.status, response.read().decode("utf-8", "replace")

    def need(self, expected, method, path, body=None):
        status, text = self.http(method, path, body)
        if status != expected:
            sys.exit(f"Préparation impossible : {method} {path} a répondu {status} au lieu de {expected}")
        return json.loads(text) if text else {}

    def rounds(self, title, second):
        """L'article est retiré pendant que `second` s'en sert. Les deux requêtes attendent la même barrière."""
        rows, gate = [], threading.Barrier(2)

        def together(*request):
            gate.wait()
            return self.http(*request)

        with ThreadPoolExecutor(2) as pool:
            for _ in range(ROUNDS):
                item = self.need(201, "POST", "/api/cart/items", {"productId": PRODUCT, "quantity": 1})["id"]
                first = pool.submit(together, "DELETE", f"/api/cart/items/{item}")
                other = pool.submit(together, *second(item))
                answers = [first.result(), other.result()]
                rows.append({"cas": title, "codes": [code for code, _ in answers],
                             "fuite": any(word in text for _, text in answers for word in LEAKS)})
                for left in self.need(200, "GET", "/api/cart")["items"]:
                    self.need(204, "DELETE", f"/api/cart/items/{left['id']}")
        return rows


CASES = [("Retrait et ajout du même produit", lambda item: ("POST", "/api/cart/items", {"productId": PRODUCT, "quantity": 1})),
         ("Retrait et changement de quantité", lambda item: ("PUT", f"/api/cart/items/{item}", {"quantity": 3})),
         ("Deux retraits du même article", lambda item: ("DELETE", f"/api/cart/items/{item}"))]
clients = [Client(n) for n in range(CLIENTS)]
rows = []
for case in CASES:
    with ThreadPoolExecutor(CLIENTS) as pool:
        rows += [row for group in pool.map(lambda client: client.rounds(*case), clients) for row in group]

# 200, 201, 204 : la requête est passée avant l'autre. 404 : l'article n'existait déjà plus. 409 : conflit détecté.
for row in rows:
    row["conforme"] = all(code in (200, 201, 204, 404, 409) for code in row["codes"]) and not row["fuite"]
codes = collections.Counter(code for row in rows for code in row["codes"])
passed = sum(row["conforme"] for row in rows)
out = ROOT / "reports/results/panier"
out.mkdir(parents=True, exist_ok=True)
summary = [{"cas": title, "series": sum(r["cas"] == title for r in rows), "conformes": sum(r["conforme"] for r in rows if r["cas"] == title),
            "codes": dict(sorted(collections.Counter(c for r in rows if r["cas"] == title for c in r["codes"]).items()))} for title, _ in CASES]
(out / f"{NAME}.json").write_text(json.dumps({"date": datetime.now().isoformat(timespec="seconds"), "cible": BASE, "series": len(rows),
                                              "conformes": passed, "erreurs_500": codes[500], "conflits_409": codes[409], "resultats": summary},
                                             ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
for line in summary:
    print(f"{line['cas']} : {line['conformes']}/{line['series']} séries conformes, codes {line['codes']}")
print(f"{passed}/{len(rows)} séries conformes, {codes[500]} erreur(s) 500, {codes[409]} conflit(s) 409")
if not codes[409] and not codes[500]:
    print("ATTENTION : aucune collision obtenue, ce passage ne prouve rien.")
sys.exit(passed != len(rows) or not codes[409])
