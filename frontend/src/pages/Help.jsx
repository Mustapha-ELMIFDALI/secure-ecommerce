import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router'
import { useTitle } from '../hooks.js'

const TOPICS = [
  ['commande', 'Commander', [
    ['Comment passer une commande ?', <>Ajoutez vos produits au panier, puis choisissez « Passer la commande » et indiquez une adresse fictive. Un <Link to="/inscription">compte</Link> est nécessaire.</>],
    ['Pourquoi ma commande est-elle refusée ?', 'Le stock est contrôlé au moment de la confirmation. Si un autre client a pris le dernier exemplaire, le message indique le produit concerné et votre panier est conservé.'],
    ['Où voir mes achats ?', <>La page <Link to="/commandes">Mes commandes</Link> garde l'historique, et <Link to="/suivi">Suivi de commande</Link> montre l'étape en cours.</>],
  ]],
  ['livraison', 'Livraison et paiement', [
    ['Combien coûte la livraison ?', 'Rien : le total de la commande est égal à la somme des articles.'],
    ['Dois-je saisir une carte bancaire ?', 'Non. Le paiement est simulé, et la boutique ne demande ni ne conserve de donnée bancaire.'],
    ['Vais-je recevoir un colis ?', 'Non. La boutique est fictive : les étapes « Expédiée » et « Livrée » servent à la démonstration.'],
  ]],
  ['securite', 'Sécurité et données', [
    ['Comment mon mot de passe est-il conservé ?', 'Sous forme d\'empreinte BCrypt. Les mots de passe les plus courants sont refusés, et les essais répétés sont bloqués pendant quinze minutes.'],
    ['Que se passe-t-il quand je me déconnecte ?', 'Le serveur annule la session. Un jeton copié avant la déconnexion ne fonctionne plus.'],
    ['Qui peut lire mes commandes ?', 'Vous et l\'administration de la boutique. Le numéro d\'une commande qui n\'est pas la vôtre donne la même réponse qu\'un numéro inexistant.'],
    ['Qu\'est-ce qui reste sur mon appareil ?', <>Vos favoris et les produits consultés. Vous pouvez les effacer dans les <Link to="/parametres">paramètres</Link>. La session, elle, disparaît à la fermeture de l'onglet.</>],
  ]],
  ['projet', 'À propos du projet', [
    ['Qui a créé cette boutique ?', 'Un groupe d\'étudiants de l\'ENSET Mohammedia, pour le module Sécurité des applications.'],
    ['Les produits existent-ils ?', 'Non. Le catalogue, les prix et les images sont fictifs.'],
  ]],
]

export default function Help() {
  useTitle('Assistance')
  return (
    <>
      <header className="page-head"><h1>Assistance</h1>
        <nav className="chips" aria-label="Sujets">{TOPICS.map(([id, title]) => <Link key={id} to={`#${id}`}>{title}</Link>)}</nav>
      </header>
      {TOPICS.map(([id, title, questions]) => (
        <section key={id} id={id} className="box faq">
          <h2>{title}</h2>
          {questions.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown aria-hidden="true" /></summary><p>{answer}</p></details>)}
        </section>
      ))}
    </>
  )
}
