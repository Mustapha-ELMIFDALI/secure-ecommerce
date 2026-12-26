import { Link, Route, Routes } from 'react-router'
import Guard from './components/Guard.jsx'
import Layout from './components/Layout.jsx'
import { Empty } from './components/ui.jsx'
import Account from './pages/Account.jsx'
import Admin from './pages/Admin.jsx'
import Cart from './pages/Cart.jsx'
import Catalogue from './pages/Catalogue.jsx'
import Checkout from './pages/Checkout.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import OrderDetail from './pages/OrderDetail.jsx'
import Product from './pages/Product.jsx'
import Register from './pages/Register.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="produits" element={<Catalogue />} />
        <Route path="produits/:id" element={<Product />} />
        <Route path="connexion" element={<Login />} />
        <Route path="inscription" element={<Register />} />
        <Route element={<Guard />}>
          <Route path="panier" element={<Cart />} />
          <Route path="commande" element={<Checkout />} />
          <Route path="compte" element={<Account />} />
          <Route path="commandes/:id" element={<OrderDetail />} />
        </Route>
        <Route element={<Guard admin />}>
          <Route path="admin" element={<Admin />} />
        </Route>
        <Route path="*" element={<div className="wrap page"><Empty title="Cette page n'existe pas"><p><Link to="/produits">Voir le catalogue</Link></p></Empty></div>} />
      </Route>
    </Routes>
  )
}
