import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api.js'
import { Empty, ErrorState, Field, Loading, Notice, Status } from '../components/ui.jsx'
import { formatDate, formatPrice } from '../format.js'
import { useAction, useApi, useTitle } from '../hooks.js'
import { useSession } from '../session.jsx'

export default function Account() {
  useTitle('Mon compte')
  const { user, updateUser, forget } = useSession()
  const navigate = useNavigate()
  const orders = useApi('/api/orders')
  const [saved, setSaved] = useState(false)
  const profile = useAction(async (form) => {
    setSaved(false)
    updateUser(await api('/api/users/me', { method: 'PUT', body: { name: form.get('name') } }))
    setSaved(true)
  })
  const password = useAction(async (form) => {
    await api('/api/users/me/password', { method: 'PUT', body: Object.fromEntries(form) })
    navigate('/connexion', { state: { passwordChanged: true } })
    forget()
  })

  return (
    <div className="wrap page account">
      <h1>Mon compte</h1>
      <section>
        <h2>Mes commandes</h2>
        {orders.loading && <Loading label="Chargement des commandes" />}
        {orders.error && <ErrorState error={orders.error} onRetry={orders.reload} />}
        {orders.data?.length === 0 && <Empty title="Aucune commande"><Link className="button" to="/produits">Voir le catalogue</Link></Empty>}
        {orders.data?.length > 0 && (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Commande</th><th>Date</th><th>Statut</th><th className="num">Total</th></tr></thead>
              <tbody>
                {orders.data.map((o) => (
                  <tr key={o.id}>
                    <td><Link to={`/commandes/${o.id}`}>Commande {o.id}</Link></td><td>{formatDate(o.createdAt)}</td>
                    <td><Status value={o.status} /></td><td className="num">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div className="two-columns">
        <section>
          <h2>Profil</h2>
          <form onSubmit={(e) => { e.preventDefault(); profile.run(new FormData(e.currentTarget)) }}>
            <Field label="Nom" name="name" defaultValue={user.name} error={profile.error?.errors?.name} minLength={2} maxLength={80} required />
            <Field label="E-mail" name="email-lecture" defaultValue={user.email} hint="L'adresse ne peut pas être modifiée." readOnly />
            {profile.error && <Notice kind="error">{profile.error.message}</Notice>}
            {saved && <Notice>Nom enregistré.</Notice>}
            <button className="button" disabled={profile.pending}>Enregistrer</button>
          </form>
        </section>
        <section>
          <h2>Mot de passe</h2>
          <form onSubmit={(e) => { e.preventDefault(); password.run(new FormData(e.currentTarget)) }}>
            <Field label="Mot de passe actuel" name="currentPassword" type="password" autoComplete="current-password" maxLength={64} required />
            <Field label="Nouveau mot de passe" name="newPassword" type="password" autoComplete="new-password" error={password.error?.errors?.newPassword} hint="10 caractères au minimum. Tous vos appareils seront déconnectés." minLength={10} maxLength={64} required />
            {password.error && <Notice kind="error">{password.error.message}</Notice>}
            <button className="button" disabled={password.pending}>Changer le mot de passe</button>
          </form>
        </section>
      </div>
    </div>
  )
}
