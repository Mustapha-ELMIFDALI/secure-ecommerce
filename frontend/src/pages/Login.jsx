import { Link, Navigate, useLocation } from 'react-router'
import { Field, Notice } from '../components/ui.jsx'
import { useAction, useTitle } from '../hooks.js'
import { useSession } from '../session.jsx'

export default function Login() {
  useTitle('Se connecter')
  const { user, login, expired } = useSession()
  const { state } = useLocation()
  const submit = useAction((form) => login(form.get('email'), form.get('password')))

  if (user) return <Navigate to={state?.from ?? '/'} replace />
  return (
    <div className="wrap page narrow">
      <h1>Se connecter</h1>
      {expired && <Notice kind="info">Votre session a pris fin. Reconnectez-vous pour continuer.</Notice>}
      {state?.registered && <Notice>Compte créé. Vous pouvez vous connecter.</Notice>}
      {state?.passwordChanged && <Notice>Mot de passe changé. Reconnectez-vous avec le nouveau.</Notice>}
      <form onSubmit={(e) => { e.preventDefault(); submit.run(new FormData(e.currentTarget)) }}>
        <Field label="E-mail" name="email" type="email" autoComplete="username" maxLength={254} required />
        <Field label="Mot de passe" name="password" type="password" autoComplete="current-password" maxLength={64} required />
        {submit.error && <Notice kind="error">{submit.error.message}</Notice>}
        <button className="button" disabled={submit.pending}>{submit.pending ? 'Connexion…' : 'Se connecter'}</button>
      </form>
      <p>Pas encore de compte ? <Link to="/inscription">Créer un compte</Link></p>
    </div>
  )
}
