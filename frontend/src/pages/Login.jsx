import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Field, Notice, PasswordField } from '../components/ui.jsx'
import { useAction, useTitle } from '../hooks.js'
import { useSession } from '../session.jsx'
import { useShop } from '../shop.jsx'

export default function Login() {
  useTitle('Se connecter')
  const { user, login, expired } = useSession()
  const { welcome } = useShop()
  const location = useLocation()
  const [state] = useState(location.state)
  const submit = useAction(async (form) => {
    const signed = await login(form.get('email'), form.get('password'))
    await welcome(signed, state?.add)
  })

  if (user) return <Navigate to={state?.from ?? '/'} replace />
  return (
    <div className="box auth">
      <img src="/images/connexion.webp" alt="" width="900" height="1350" />
      <div className="auth-form">
        <h1>Se connecter</h1>
        {expired && <Notice kind="info">Votre session a pris fin. Reconnectez-vous pour continuer.</Notice>}
        {state?.add && <Notice kind="info">Connectez-vous pour ajouter « {state.add.name} » à votre panier.</Notice>}
        {state?.registered && <Notice>Compte créé. Vous pouvez vous connecter.</Notice>}
        {state?.passwordChanged && <Notice>Mot de passe changé. Reconnectez-vous avec le nouveau.</Notice>}
        <form onSubmit={(e) => { e.preventDefault(); submit.run(new FormData(e.currentTarget)) }}>
          <Field label="E-mail" name="email" type="email" autoComplete="username" maxLength={254} required />
          <PasswordField label="Mot de passe" name="password" autoComplete="current-password" />
          {submit.error && <Notice kind="error">{submit.error.message}</Notice>}
          <button className="button button-wide" disabled={submit.pending}>{submit.pending ? 'Connexion…' : 'Se connecter'}</button>
        </form>
        <p>Pas encore de compte ? <Link className="text-link" to="/inscription" state={state}>Créer un compte</Link></p>
      </div>
    </div>
  )
}
