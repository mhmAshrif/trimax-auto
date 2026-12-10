
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AdminAuthProvider } from './auth/AdminAuthProvider'
import AboutUsPage from './pages/AboutUsPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminCustomerEnquiriesPage from './pages/AdminCustomerEnquiriesPage'
import AdminLoginPage from './pages/AdminLoginPage'
import AdminProductsPage from './pages/AdminProductsPage'
import AdminBrandsPage from './pages/AdminBrandsPage'
import AdminCategoriesPage from './pages/AdminCategoriesPage'
import AdminHomepageHeroMediaPage from './pages/AdminHomepageHeroMediaPage'
import AdminSocialLinksPage from './pages/AdminSocialLinksPage'
import BrandsPage from './pages/BrandsPage'
import ContactUsPage from './pages/ContactUsPage'
import HomePage from './pages/HomePage'
import ProductsPage from './pages/ProductsPage'
import ProductDetailsPage from './pages/ProductDetailsPage'
import ServicesPage from './pages/ServicesPage'
import AdminLayout from './layouts/AdminLayout'
import SiteLayout from './layouts/SiteLayout'
import ProtectedAdminRoute from './routes/ProtectedAdminRoute'
import './admin-auth.css'
import './admin-brands.css'
import './admin-categories.css'
import './admin-dashboard.css'
import './admin-customer-enquiries.css'
import './admin-homepage-hero.css'
import './admin-social-links.css'
import './admin-layout.css'
import './admin-products.css'
import './admin-product-images.css'
import './homepage.css'
import './about-page.css'
import './brands-page.css'
import './products-page.css'
import './product-details.css'
import './site-layout.css'
import './services-page.css'
import './contact-page.css'
import './futuristic-pages.css'

function App() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutUsPage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="contact" element={<ContactUsPage />} />
            <Route path="brands" element={<BrandsPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="products/:productId" element={<ProductDetailsPage />} />
          </Route>
          <Route path="admin/login" element={<AdminLoginPage />} />
          <Route path="admin" element={<ProtectedAdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route
                index
                element={<AdminDashboardPage />}
              />
              <Route path="dashboard" element={<Navigate to="/admin" replace />} />
              <Route path="inquiries" element={<AdminCustomerEnquiriesPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="brands" element={<AdminBrandsPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="homepage-hero" element={<AdminHomepageHeroMediaPage />} />
              <Route path="social-links" element={<AdminSocialLinksPage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Route>
        </Routes>
      </AdminAuthProvider>
    </BrowserRouter>
  )
}

export default App
