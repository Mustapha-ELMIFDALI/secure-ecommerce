"""Parcours complet de l'interface dans Chrome, avec captures. Usage : python tests/ui/parcours.py
Prérequis : application démarrée, pip install playwright. Les mots de passe fictifs sont lus dans .env."""
import asyncio
import pathlib
import re
import time

from playwright.async_api import async_playwright, expect

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "docs/evidence/interface"
SITE = "http://localhost:5173"
ENV = dict(re.findall(r"^([A-Z_]+)=(.*)$", (ROOT / ".env").read_text(encoding="utf-8"), re.M))
results = []


def check(label, ok):
    results.append((label, bool(ok)))


async def new_page(browser, name, problems, **options):
    context = await browser.new_context(**{"viewport": {"width": 1360, "height": 860}, "locale": "fr-FR", **options})
    page = await context.new_page()
    page.set_default_timeout(12000)
    page.on("console", lambda m: problems.append(f"{name}: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: problems.append(f"{name}: {e}"))
    return page


async def shot(page, name, full=True):
    await page.evaluate("document.fonts.ready")
    await page.wait_for_load_state("networkidle")
    if full:  # déclenche le chargement des images situées plus bas
        await page.evaluate("""async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) {
            scrollTo(0, y); await new Promise(r => setTimeout(r, 40)) } scrollTo(0, 0) }""")
        await page.wait_for_load_state("networkidle")
    await page.screenshot(path=OUT / f"{name}.png", full_page=full)


async def fill_login(page, email, password):
    await page.get_by_label("E-mail").fill(email)
    await page.get_by_label("Mot de passe", exact=True).fill(password)
    await page.locator("main").get_by_role("button", name="Se connecter").click()


async def cards(page, count=None):
    """Noms des produits affichés, une fois le chargement terminé."""
    await page.locator("main .product-card").first.wait_for()
    if count is not None:
        await expect(page.locator("main .product-card")).to_have_count(count)
    return await page.locator("main .product-card h3").all_inner_texts()


async def visitor(browser, problems):
    page = await new_page(browser, "visiteur", problems)
    await page.goto(SITE)
    await expect(page.locator("main .product-card")).to_have_count(16)
    titles = await page.locator("main h2").all_inner_texts()
    check("Accueil : quatre rayons de produits", titles == ["Offres spéciales", "Meilleures ventes", "Nouveaux produits", "Recommandés pour vous"])
    seconds = page.locator(".countdown-part strong").last
    before = await seconds.inner_text()
    await page.wait_for_timeout(1500)
    check("Accueil : le compte à rebours avance", await seconds.inner_text() != before)
    await shot(page, "01-accueil")

    await page.get_by_role("button", name="Fermer le panier").click()
    closed = await page.locator(".shell-cart").count() == 0
    await page.get_by_role("button", name=re.compile("^Panier")).first.click()
    check("Volet du panier : se ferme et se rouvre", closed and await page.locator(".shell-cart").count() == 1)
    await page.get_by_role("button", name="Notifications").click()
    await page.get_by_text("Connectez-vous pour suivre vos commandes ici.").wait_for()
    await page.keyboard.press("Escape")
    check("Notifications : ouvre, puis se ferme avec Échap", await page.locator(".menu-panel").count() == 0)

    await page.get_by_role("link", name="Découvrir les produits").click()
    await cards(page, 12)
    await shot(page, "02-catalogue")
    await page.locator(".chips").get_by_role("link", name="Stockage sécurisé").click()
    check("Filtre famille : 2 produits", len(await cards(page, 2)) == 2)
    await page.get_by_role("button", name="Effacer les filtres").click()
    await page.get_by_label("Prix").select_option(label="Moins de 200 MAD")
    check("Filtre prix : 3 produits", len(await cards(page, 3)) == 3)
    await page.get_by_role("button", name="Effacer les filtres").click()
    await cards(page, 12)
    await page.get_by_label("En stock seulement").check()
    check("Filtre stock : le produit épuisé disparaît", "Destructeur de documents" not in await cards(page, 11))
    await page.get_by_label("En stock seulement").uncheck()
    await page.get_by_label("Trier par").select_option(label="Prix croissant")
    await page.wait_for_url("**tri=PRIX_CROISSANT**")
    await expect(page.locator("main .product-card h3").first).to_contain_text("Cache webcam")
    check("Tri par prix croissant", (await cards(page, 12))[-1].startswith("Disque SSD"))
    await page.get_by_role("searchbox").or_(page.get_by_label("Rechercher un produit")).first.fill("clé")
    await page.get_by_role("button", name="Rechercher", exact=True).click()
    await page.get_by_role("heading", name="Résultats pour « clé »").wait_for()
    check("Recherche « clé »", 0 < len(await cards(page)) < 12)
    await page.get_by_label("Rechercher un produit").fill("<script>")
    await page.get_by_role("button", name="Rechercher", exact=True).click()
    await page.get_by_text("Recherche non comprise").wait_for()
    check("Recherche interdite : message clair", True)
    problems[:] = [x for x in problems if not (x.startswith("visiteur") and "400" in x)]  # refus attendu ci-dessus

    await page.goto(f"{SITE}/panier")
    await page.locator("main").get_by_role("heading", name="Votre panier est vide").wait_for()
    await shot(page, "05-panier-vide", full=False)
    await page.goto(f"{SITE}/commandes")
    await page.wait_for_url("**/connexion")
    check("Mes commandes sans session : renvoi vers la connexion", True)
    await shot(page, "03-connexion", full=False)
    await page.goto(f"{SITE}/adresse-inconnue")
    await page.get_by_role("heading", name="Erreur 404").wait_for()
    await shot(page, "15-erreur-404", full=False)


async def links(browser, problems):
    """Suit chaque lien interne visible par un visiteur, une seule fois."""
    page = await new_page(browser, "liens", problems)
    todo, done, dead = ["/"], set(), []
    while todo:
        path = todo.pop()
        if path in done:
            continue
        done.add(path)
        await page.goto(SITE + path)
        await page.wait_for_load_state("networkidle")
        if "introuvable" in await page.title():
            dead.append(path)
        found = await page.evaluate("[...document.querySelectorAll('a[href]')].map(a => a.origin === location.origin ? a.pathname + a.search : 'EXTERNE ' + a.href)")
        dead += [f for f in found if f.startswith("EXTERNE")]
        todo += [f for f in found if f.startswith("/") and "?" not in f and f not in done]
    check(f"Liens : {len(done)} pages suivies, aucune introuvable {dead or ''}", not dead and len(done) > 25)


async def customer(browser, problems):
    page = await new_page(browser, "client", problems)
    email, password = f"parcours{int(time.time())}@example.com", "phrase-fictive-parcours"
    await page.goto(f"{SITE}/produits/1")
    await page.get_by_role("button", name="Ajouter aux favoris", exact=True).click()
    await page.locator("main .buy-row").get_by_role("button", name="Ajouter un exemplaire").click()
    await page.get_by_role("button", name="Ajouter au panier", exact=True).click()
    await page.get_by_text("pour ajouter « Clé de sécurité FIDO2 USB-C »").wait_for()
    await page.locator("main").get_by_role("link", name="Créer un compte").click()
    await page.get_by_label("Nom", exact=True).fill("Client Fictif")
    await page.get_by_label("E-mail").fill(email)
    await page.get_by_label("Mot de passe", exact=True).fill(password)
    await page.get_by_role("button", name="Afficher la saisie").click()
    check("Mot de passe : la saisie peut être affichée", await page.locator("#password").get_attribute("type") == "text")
    await page.get_by_role("button", name="Masquer la saisie").click()
    await shot(page, "03-inscription", full=False)
    await page.get_by_role("button", name="Créer mon compte").click()
    await page.get_by_text("Compte créé.").wait_for()
    await fill_login(page, email, password)
    await page.wait_for_url("**/produits/1")
    await page.locator(".shell-cart .totals-main dd", has_text="698").wait_for()
    check("Article choisi en visiteur : dans le panier après l'inscription (2 × 349)", True)
    check("Favori choisi en visiteur : conservé", await page.get_by_role("button", name="Retirer des favoris", exact=True).count() == 1)
    await shot(page, "04-produit")

    await page.goto(f"{SITE}/categories/confidentialite")
    await page.locator("main").get_by_role("button", name="Ajouter au panier : Cache webcam").click()
    panel = page.locator(".shell-cart")
    await panel.get_by_role("group", name="Quantité de Cache webcam").get_by_role("button", name="Ajouter un exemplaire").click()
    await panel.locator(".totals-main dd", has_text="816").wait_for()
    check("Volet du panier : total 2 × 349 + 2 × 59 = 816", True)
    await panel.locator(".mini-products .add-button").first.click()
    await expect(panel.locator(".lines li")).to_have_count(3)
    await panel.locator(".lines li").last.get_by_role("button", name=re.compile("^Supprimer")).click()
    await expect(panel.locator(".lines li")).to_have_count(2)
    check("Volet du panier : produit suggéré ajouté puis supprimé", True)
    await panel.get_by_role("link", name="Voir le panier en détail").click()
    await page.get_by_role("heading", name="Votre panier").wait_for()
    await shot(page, "05-panier")
    await page.goto(f"{SITE}/favoris")
    check("Favoris : un produit", len(await cards(page, 1)) == 1)
    await shot(page, "08-favoris", full=False)

    await page.goto(f"{SITE}/commande")
    await page.get_by_label("Adresse").fill("12 rue des Exemples")
    await page.get_by_label("Ville").fill("Mohammedia")
    await shot(page, "06-commande")
    await page.get_by_role("button", name="Confirmer la commande").click()
    await page.get_by_role("heading", name="Votre commande est enregistrée").wait_for()
    await shot(page, "07-confirmation")
    await page.get_by_role("link", name="Suivre la commande").click()
    await page.locator(".timeline [aria-current]", has_text="Enregistrée").wait_for()
    await shot(page, "08-suivi", full=False)
    await page.goto(f"{SITE}/commandes")
    await page.locator(".order-list li").wait_for()
    await page.get_by_role("button", name=re.compile("^Notifications, 1 non lue")).click()
    await page.get_by_role("button", name="Tout marquer comme lu").click()
    check("Notifications : la commande apparaît, puis passe en lue", await page.locator(".unread").count() == 0)
    await page.goto(f"{SITE}/parametres")
    await page.get_by_label("Nom", exact=True).fill("Client Renommé")
    await page.get_by_role("button", name="Enregistrer").click()
    await page.get_by_text("Nom enregistré.").wait_for()
    check("Paramètres : nom modifié, en-tête à jour", "Client Renommé" in await page.locator(".profile-button").inner_text())
    await page.get_by_role("button", name="Effacer ces données").click()
    await page.goto(f"{SITE}/favoris")
    await page.get_by_text("Aucun favori pour le moment").wait_for()
    check("Paramètres : données de l'appareil effacées", True)
    await page.goto(f"{SITE}/compte")
    await page.locator(".order-list li").wait_for()
    await shot(page, "08-compte", full=False)
    await page.goto(f"{SITE}/admin")
    await page.get_by_text("Page réservée à l'administration").wait_for()
    check("USER sur /admin : page refusée", True)
    await page.locator(".profile-button").click()
    await page.get_by_role("button", name="Se déconnecter").click()
    await page.locator(".profile-button", has_text="Bonjour").wait_for()
    check("Parcours client complet, jusqu'à la déconnexion", True)


async def admin(browser, problems):
    page = await new_page(browser, "admin", problems)
    await page.goto(f"{SITE}/connexion")
    await fill_login(page, "admin@example.com", ENV["DEMO_ADMIN_PASSWORD"])
    await page.locator(".profile-button", has_text="Mon compte").wait_for()
    await page.locator(".profile-button").click()
    await page.get_by_role("link", name="Administration").click()
    await page.get_by_role("cell", name="Coffre ignifuge pour documents", exact=True).wait_for()
    await shot(page, "09-admin-produits")
    name = f"Produit fictif {int(time.time())}"
    await page.get_by_role("button", name="Ajouter un produit").click()
    form = page.get_by_role("dialog")
    await form.get_by_label("Nom").fill(name)
    await form.get_by_label("Description").fill("Produit créé puis supprimé par le parcours de test.")
    await form.get_by_label("Prix (MAD)").fill("19.90")
    await form.get_by_label("Stock").fill("5")
    await shot(page, "10-admin-formulaire", full=False)
    await form.get_by_role("button", name="Enregistrer").click()
    await page.get_by_text(f"« {name} » ajouté").wait_for()
    page.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
    await page.get_by_role("button", name=f"Supprimer {name}").click()
    await page.get_by_text(f"« {name} » supprimé").wait_for()
    check("Admin : ajout puis suppression d'un produit", True)
    await page.get_by_role("button", name="Commandes", exact=True).click()
    await page.locator("table tbody tr").first.wait_for()
    await page.get_by_role("button", name="Utilisateurs").click()
    await page.get_by_role("cell", name="alice@example.com").wait_for()
    check("Admin : commandes et utilisateurs", True)
    await shot(page, "11-admin-utilisateurs", full=False)


async def small_screens(browser, problems):
    page = await new_page(browser, "mobile", problems, viewport={"width": 390, "height": 844}, device_scale_factor=2)
    paths = ("/", "/produits", "/produits/8", "/categories", "/promotions", "/favoris", "/panier", "/connexion", "/inscription", "/assistance")
    wide = []
    for path in paths:
        await page.goto(SITE + path)
        await page.wait_for_load_state("networkidle")
        if await page.evaluate("document.documentElement.scrollWidth > innerWidth"):
            wide.append(path)
    check(f"Mobile : {len(paths)} pages sans débordement horizontal {wide or ''}", not wide)
    await page.goto(SITE)
    source = await page.evaluate("document.querySelector('.hero img').currentSrc")
    check("Mobile : image d'accueil verticale", source.endswith("hero-mobile.webp"))
    await shot(page, "12-mobile-accueil", full=False)
    bar = page.get_by_role("navigation", name="Navigation mobile")
    await bar.get_by_role("button", name=re.compile("^Panier")).click()
    await page.get_by_role("dialog", name="Panier").wait_for()
    await page.wait_for_timeout(300)
    await shot(page, "14-mobile-panier", full=False)
    await page.keyboard.press("Escape")
    await page.get_by_role("button", name="Ouvrir le menu").click()
    await page.get_by_role("dialog", name="Menu").get_by_role("link", name="Nouveautés").click()
    await page.get_by_role("heading", name="Nouveautés", level=1).wait_for()
    check("Mobile : volets du panier et du menu", await page.locator("dialog[open]").count() == 0)
    columns = await page.locator("main .grid").evaluate("e => getComputedStyle(e).gridTemplateColumns.split(' ').length")
    check("Mobile : deux produits par ligne", columns == 2)
    await shot(page, "13-mobile-catalogue", full=False)

    page = await new_page(browser, "tablette", problems, viewport={"width": 1024, "height": 768})
    await page.goto(SITE)
    await page.locator("main .product-card").first.wait_for()
    rail = await page.locator(".shell-side").evaluate("e => e.getBoundingClientRect().width")
    await page.get_by_role("button", name=re.compile("^Panier")).first.click()
    await page.get_by_role("dialog", name="Panier").wait_for()
    await page.keyboard.press("Escape")
    check("Tablette : menu réduit et panier en volet", rail <= 60)
    await shot(page, "16-tablette-accueil", full=False)


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    problems = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome")
        # L'admin passe après les autres : son produit temporaire fausserait leurs comptages et leurs liens.
        flows = (visitor, links, customer, small_screens, admin)
        outcomes = await asyncio.gather(*(f(browser, problems) for f in flows[:-1]), return_exceptions=True)
        outcomes += await asyncio.gather(admin(browser, problems), return_exceptions=True)
        await browser.close()
    for flow, outcome in zip(flows, outcomes):
        if outcome:
            check(f"Parcours {flow.__name__} : {str(outcome).splitlines()[0]}", False)
    check(f"Aucune erreur dans la console {problems or ''}", not problems)
    for label, ok in results:
        print("OK   " if ok else "ECHEC", label)
    raise SystemExit(not all(ok for _, ok in results))


asyncio.run(main())
