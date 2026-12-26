import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '../session.jsx'
import { Empty } from './ui.jsx'

/** Confort d'affichage uniquement : la vraie autorisation est faite par l'API à chaque requête. */
export default function Guard({ admin }) {
  const { user, isAdmin } = useSession()
  const location = useLocation()
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname + location.search }} />
  if (admin && !isAdmin) {
    return <div className="box"><Empty title="Page réservée à l'administration"><p className="muted">Votre compte n'a pas les droits nécessaires.</p></Empty></div>
  }
  return <Outlet />
}
