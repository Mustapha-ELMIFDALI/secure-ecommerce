import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api.js'
import { Field, Notice, PasswordField } from '../components/ui.jsx'
import { useAction, useTitle } from '../hooks.js'
import { useSession } from '../session.jsx'
import { useShop } from '../shop.jsx'
import { clearLists } from '../storage.js'

export default function Settings() {
  useTitle('Paramètres')
  const { user, updateUser, forget } = useSession()
  const { saveFavorites, saveSeen, notify } = useShop()
  const navigate = useNavigate()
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
  const clearDevice = () => {
    saveFavorites([])
    saveSeen([])
    clearLists(user.id)
    notify('Favoris et historique effacés de cet appareil')
  }
  return (
    <>
      <header className="page-head"><h1>Paramètres</h1></header>
      <div className="two-columns">
        <section className="box">
          <h2>Profil</h2>
          <form onSubmit={(e) => { e.preventDefault(); profile.run(new FormData(e.currentTarget)) }}>
            <Field label="Nom" name="name" autoComplete="name" defaultValue={user.name} error={profile.error?.errors?.name} minLength={2} maxLength={80} required />
            <Field label="E-mail" name="email-lecture" defaultValue={user.email} hint="L'adresse ne peut pas être modifiée." readOnly />
            {profile.error && <Notice kind="error">{profile.error.message}</Notice>}
            {saved && <Notice>Nom enregistré.</Notice>}
            <button className="button" disabled={profile.pending}>Enregistrer</button>
          </form>
        </section>
        <section className="box">
          <h2>Mot de passe</h2>
          <form onSubmit={(e) => { e.preventDefault(); password.run(new FormData(e.currentTarget)) }}>
            <PasswordField label="Mot de passe actuel" name="currentPassword" autoComplete="current-password" />
            <PasswordField label="Nouveau mot de passe" name="newPassword" autoComplete="new-password" error={password.error?.errors?.newPassword} hint="10 caractères au minimum. Tous vos appareils seront déconnectés." minLength={10} />
            {password.error && <Notice kind="error">{password.error.message}</Notice>}
            <button className="button" disabled={password.pending}>Changer le mot de passe</button>
          </form>
        </section>
      </div>
      <section className="box">
        <h2>Données de cet appareil</h2>
        <p className="muted">Vos favoris et les produits consultés restent dans ce navigateur. Ils ne sont pas envoyés à la boutique.</p>
        <button type="button" className="button button-quiet" onClick={clearDevice}>Effacer ces données</button>
      </section>
    </>
  )
}
