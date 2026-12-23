import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/contexts/CartContext";
import { DeliveryProvider } from "@/contexts/DeliveryContext";
import { AdminAuthProvider } from "@/contexts/AdminAuthContext";
import Index from "./pages/Index.tsx";
import Catalog from "./pages/Catalog.tsx";
import ProductDetail from "./pages/ProductDetail.tsx";
import Cart from "./pages/Cart.tsx";
import Checkout from "./pages/Checkout.tsx";
import PaymentStatus from "./pages/PaymentStatus.tsx";
import ThankYou from "./pages/ThankYou.tsx";
import OrderTracking from "./pages/OrderTracking.tsx";
import NotFound from "./pages/NotFound.tsx";
import Blog from "./pages/Blog.tsx";
import BlogPost from "./pages/BlogPost.tsx";
import PrivacyPolicy from "./pages/policies/PrivacyPolicy.tsx";
import ReturnsPolicy from "./pages/policies/ReturnsPolicy.tsx";
import DeliveryPolicy from "./pages/policies/DeliveryPolicy.tsx";
import WhatsAppFloat from "./components/WhatsAppFloat.tsx";
import ExitIntentPopup from "./components/ExitIntentPopup.tsx";
import DeliveryTickerBar from "./components/DeliveryTickerBar.tsx";
import AdminLogin from "./pages/admin/AdminLogin.tsx";
import AdminLayout from "./components/admin/AdminLayout.tsx";
import AdminDashboard from "./pages/admin/AdminDashboard.tsx";
import AdminOrders from "./pages/admin/AdminOrders.tsx";
import AdminOrderDetail from "./pages/admin/AdminOrderDetail.tsx";
import AdminProducts from "./pages/admin/AdminProducts.tsx";
import AdminStock from "./pages/admin/AdminStock.tsx";
import AdminBanners from "./pages/admin/AdminBanners.tsx";
import AdminBlogPosts from "./pages/admin/AdminBlogPosts.tsx";
import AdminBlogEditor from "./pages/admin/AdminBlogEditor.tsx";
import AdminBlogComments from "./pages/admin/AdminBlogComments.tsx";
import AdminLeads from "./pages/admin/AdminLeads.tsx";
import AdminCoupons from "./pages/admin/AdminCoupons.tsx";
import AdminPOS from "./pages/admin/AdminPOS.tsx";
import VisitorTracker from "./components/VisitorTracker.tsx";
import CookieConsent from "./components/CookieConsent.tsx";
import RouteTracker from "./components/RouteTracker.tsx";
import SalesAlerts from "./components/admin/SalesAlerts.tsx";

const queryClient = new QueryClient();
const Vicya = lazy(() => import("./pages/Vicya"));

function StoreExtras() {
  const { pathname } = useLocation();
  if (/^\/vicya(?:\/|$)/i.test(pathname)) return null;
  return <>
    <DeliveryTickerBar />
    <WhatsAppFloat />
    {!import.meta.env.DEV && import.meta.env.VITE_STORE_PREVIEW !== '1' && <ExitIntentPopup />}
  </>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <CartProvider>
        <DeliveryProvider>
        <AdminAuthProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <VisitorTracker />
            <CookieConsent />
            <RouteTracker />
            <StoreExtras />
            <SalesAlerts />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/vicya/:item?" element={<Suspense fallback={<p role="status" className="p-10 text-center">Carregando a linha Vicya…</p>}><Vicya /></Suspense>} />
              <Route path="/catalogo" element={<Catalog />} />
              <Route path="/catalogo/:categoria" element={<Catalog />} />
              <Route path="/produto/:slug" element={<ProductDetail />} />
              <Route path="/carrinho" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/pagamento/status" element={<PaymentStatus />} />
              <Route path="/obrigado" element={<ThankYou />} />
              <Route path="/meu-pedido" element={<OrderTracking />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/privacidade" element={<PrivacyPolicy />} />
              <Route path="/trocas-e-devolucoes" element={<ReturnsPolicy />} />
              <Route path="/entrega" element={<DeliveryPolicy />} />
              {/* Admin routes — hidden, no menu link */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/caixa" element={<AdminPOS />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="pedidos" element={<AdminOrders />} />
                <Route path="pedidos/:id" element={<AdminOrderDetail />} />
                <Route path="produtos" element={<AdminProducts />} />
                <Route path="estoque" element={<AdminStock />} />
                <Route path="banners" element={<AdminBanners />} />
                <Route path="blog" element={<AdminBlogPosts />} />
                <Route path="blog/:id" element={<AdminBlogEditor />} />
                <Route path="blog-comentarios" element={<AdminBlogComments />} />
                <Route path="leads" element={<AdminLeads />} />
                <Route path="cupons" element={<AdminCoupons />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AdminAuthProvider>
        </DeliveryProvider>
      </CartProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
