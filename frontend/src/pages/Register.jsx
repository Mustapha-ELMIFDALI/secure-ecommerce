import { Link, useNavigate } from 'react-router'
import { api } from '../api.js'
import { Field, Notice } from '../components/ui.jsx'
import { useAction, useTitle } from '../hooks.js'

export default function Register() {
  useTitle('Créer un compte')
  const navigate = useNavigate()
  const submit = useAction(async (form) => {
    await api('/api/auth/register', { method: 'POST', body: Object.fromEntries(form) })
    navigate('/connexion', { state: { registered: true } })
  })
  const errors = submit.error?.errors ?? {}
  return (
    <div className="wrap page narrow">
      <h1>Créer un compte</h1>
      <form onSubmit={(e) => { e.preventDefault(); submit.run(new FormData(e.currentTarget)) }}>
        <Field label="Nom" name="name" autoComplete="name" error={errors.name} minLength={2} maxLength={80} required />
        <Field label="E-mail" name="email" type="email" autoComplete="username" error={errors.email} hint="Utilisez une adresse fictive, par exemple prenom@example.com." maxLength={254} required />
        <Field label="Mot de passe" name="password" type="password" autoComplete="new-password" error={errors.password} hint="10 caractères au minimum. Une phrase de plusieurs mots convient bien." minLength={10} maxLength={64} required />
        {submit.error && <Notice kind="error">{submit.error.message}</Notice>}
        <button className="button" disabled={submit.pending}>{submit.pending ? 'Création…' : 'Créer mon compte'}</button>
      </form>
      <p>Déjà inscrit ? <Link to="/connexion">Se connecter</Link></p>
    </div>
  )
}
