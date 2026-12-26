import { Link, useLocation, useNavigate } from 'react-router'
import { api } from '../api.js'
import { Field, Notice, PasswordField } from '../components/ui.jsx'
import { useAction, useTitle } from '../hooks.js'

export default function Register() {
  useTitle('Créer un compte')
  const navigate = useNavigate()
  const { state } = useLocation()
  const submit = useAction(async (form) => {
    await api('/api/auth/register', { method: 'POST', body: Object.fromEntries(form) })
    navigate('/connexion', { state: { ...state, registered: true } })
  })
  const errors = submit.error?.errors ?? {}
  return (
    <div className="box auth auth-register">
      <img src="/images/famille-authentification.webp" alt="" width="1280" height="853" />
      <div className="auth-form">
        <h1>Créer un compte</h1>
        <form onSubmit={(e) => { e.preventDefault(); submit.run(new FormData(e.currentTarget)) }}>
          <Field label="Nom" name="name" autoComplete="name" error={errors.name} minLength={2} maxLength={80} required />
          <Field label="E-mail" name="email" type="email" autoComplete="username" error={errors.email} hint="Utilisez une adresse fictive, par exemple prenom@example.com." maxLength={254} required />
          <PasswordField label="Mot de passe" name="password" autoComplete="new-password" error={errors.password} hint="10 caractères au minimum. Une phrase de plusieurs mots convient bien." minLength={10} />
          {submit.error && <Notice kind="error">{submit.error.message}</Notice>}
          <button className="button button-wide" disabled={submit.pending}>{submit.pending ? 'Création…' : 'Créer mon compte'}</button>
        </form>
        <p>Déjà inscrit ? <Link className="text-link" to="/connexion" state={state}>Se connecter</Link></p>
      </div>
    </div>
  )
}
