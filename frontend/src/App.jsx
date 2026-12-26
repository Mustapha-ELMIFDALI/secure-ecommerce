import { Route, Routes } from 'react-router'
import Guard from './components/Guard.jsx'
import Layout from './components/Layout.jsx'
import Account from './pages/Account.jsx'
import Admin from './pages/Admin.jsx'
import Cart from './pages/Cart.jsx'
import Catalogue from './pages/Catalogue.jsx'
import Categories from './pages/Categories.jsx'
import Checkout from './pages/Checkout.jsx'
import Favorites from './pages/Favorites.jsx'
import Help from './pages/Help.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import NotFound from './pages/NotFound.jsx'
import OrderDetail from './pages/OrderDetail.jsx'
import Orders from './pages/Orders.jsx'
import Product from './pages/Product.jsx'
import Promotions from './pages/Promotions.jsx'
import Register from './pages/Register.jsx'
import Settings from './pages/Settings.jsx'
import Tracking from './pages/Tracking.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="produits" element={<Catalogue />} />
        <Route path="produits/:id" element={<Product />} />
        <Route path="categories" element={<Categories />} />
        <Route path="categories/:famille" element={<Catalogue />} />
        <Route path="promotions" element={<Promotions />} />
        <Route path="nouveautes" element={<Catalogue key="nouveautes" title="Nouveautés" lead="Du plus récent au plus ancien." sort="NOUVEAUTES" />} />
        <Route path="meilleures-ventes" element={<Catalogue key="ventes" title="Meilleures ventes" lead="Classement établi sur les quantités commandées, hors commandes annulées." sort="MEILLEURES_VENTES" />} />
        <Route path="favoris" element={<Favorites />} />
        <Route path="panier" element={<Cart />} />
        <Route path="assistance" element={<Help />} />
        <Route path="connexion" element={<Login />} />
        <Route path="inscription" element={<Register />} />
        <Route element={<Guard />}>
          <Route path="commande" element={<Checkout />} />
          <Route path="compte" element={<Account />} />
          <Route path="parametres" element={<Settings />} />
          <Route path="commandes" element={<Orders />} />
          <Route path="commandes/:id" element={<OrderDetail />} />
          <Route path="commandes/:id/confirmation" element={<OrderDetail confirmation />} />
          <Route path="suivi" element={<Tracking />} />
        </Route>
        <Route element={<Guard admin />}>
          <Route path="admin" element={<Admin />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
