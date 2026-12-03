import { lazy, Suspense } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import ScrollToTop from "./components/common/ScrollToTop";
import BackToTop from "./components/common/BackToTop";
import { Toaster } from "react-hot-toast";
import { Analytics } from "@vercel/analytics/react";
import ServiceHome from "./pages/serviceProvider/ServiceHome";
import Contact from "./pages/public/Contact";
import ProtectedRoute from "./components/common/ProtectedRoute";
import ServiceProvider from "./pages/auth/ServiceProvider";
import TenantServiceProviderDetails from "./pages/tenant/TenantServiceProviderDetails";
import AdminPropertyDetails from "./pages/admin/AdminPropertyDetails";
import LandlordServiceProviders from "./pages/landlord/LandlordServiceProviders";
import LandlordServiceProvidersDetails from "./pages/landlord/LandlordServiceProvidersDetails";
import { SpeedInsights } from "@vercel/speed-insights/react"
// Layouts
const PublicLayout = lazy(() => import("./layouts/PublicLayout"));
const TenantLayout = lazy(() => import("./layouts/TenantLayout"));
const OwnerLayout = lazy(() => import("./layouts/OwnerLayout"));
const ServiceProviderLayout = lazy( () => import("./layouts/ServiceProviderLayout") );
const AdminLayout = lazy(() => import("./layouts/AdminLayout"));

// Public pages
const LandingPage = lazy(() => import("./pages/public/LandingPage"));
const ExplorePage = lazy(() => import("./pages/public/ExplorePage"));
const HowItWorks = lazy(() => import("./pages/public/HowItWorks"));
const Help = lazy(() => import("./pages/public/Help"));
const PublicOwnerProfile = lazy(()=> import("./pages/public/PublicOwnerProfile"))
// Authentication pages
const Login = lazy(() => import("./pages/auth/Login"));
const Register = lazy(() => import("./pages/auth/Register"));
const Tenant = lazy(() => import("./pages/auth/Tenant"));
const PropertyOwner = lazy(() => import("./pages/auth/PropertyOwner"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));

// Tenant pages
const TenantHome = lazy(() => import("./pages/tenant/TenantHome"));
const SavedProperties = lazy( () => import("./pages/tenant/SavedProperties") );
const Settings = lazy(() => import("./pages/tenant/Settings"));
const PropertyDetails = lazy( () => import("./pages/tenant/PropertyDetails") );
const TenantServiceProviders = lazy( () => import("./pages/tenant/TenantServiceProviders") );

// Property owner pages
const OwnerHome = lazy(() => import("./pages/landlord/OwnerHome"));
const OwnerProperties = lazy( () => import("./pages/landlord/OwnerProperties") );
const Addproperties = lazy( () => import("./pages/landlord/Addproperties") );
const OwnerMessages = lazy( () => import("./pages/landlord/OwnerMessages") );
const OwnerNotifications = lazy( () => import("./pages/landlord/OwnerNotifications") ); 
const OwnerSettings = lazy( () => import("./pages/landlord/OwnerSettings") ); 
const UpdateInfo = lazy(() => import("./pages/landlord/UpdateInfo")); 
const EditProperty = lazy( () => import("./pages/landlord/EditProperty ") ); 
const OwnerPropertyDetails = lazy( () => import("./pages/landlord/OwnerPropertyDetails") );

// Admin Pages
const Admin = lazy(() => import("./pages/admin/Admin"));
const UserManagement = lazy(() => import("./pages/admin/UserManagement"));
const PropertyManagement = lazy(() => import("./pages/admin/PropertyManagement"));
const ServiceProviders = lazy(() => import("./pages/admin/ServiceProviders"));
const Reports = lazy(() => import("./pages/admin/Reports"));
const Payments = lazy(() => import("./pages/admin/Payments"));
const ContentManagement = lazy(() => import("./pages/admin/ContentManagement"));
const Notifications = lazy(() => import("./pages/admin/Notifications"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AuditLogs = lazy(() => import("./pages/admin/AuditLogs"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminSupport = lazy(()=> import("./pages/admin/AdminSupport"))

// Onboarding pages
const TenantOnboarding = lazy( () => import("./pages/onboarding/TenantOnboarding") ); 
const ServiceProviderOnboarding = lazy( () => import("./pages/onboarding/ServiceProviderOnboarding") ); 
const PropertyOwnerOnboarding = lazy( () => import("./pages/onboarding/PropertyOwnerOnboarding") );

//Service Provider pages
const MyServices = lazy(() => import("./pages/serviceProvider/MyServices"));
const ServiceSettings = lazy(() => import("./pages/serviceProvider/ServiceSettings"));
const SeerviceNotification = lazy(() => import("./pages/serviceProvider/SeerviceNotification"));

//Support Pages

const SupportPage = lazy(()=>import("./pages/support/SupportPage"))
const App = () => {
  const { pathname } = useLocation();

  const isPublicPage = [ "/", "/explore", "/How-it-works", "/help", ].includes(pathname);
  
  return (
    <>
      <ScrollToTop />
      <Analytics />
      <SpeedInsights/>
      <Toaster
        position="top-right"
        toastOptions={{ duration: 3000, style: { background: "#fff", color: "#333", }, }}
      />

      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />

              <p className="text-sm text-gray-500">
                Loading GreenSpringHomes...
              </p>
            </div>
          </div>
        }
      >
        
<Routes>
  {/* Public Pages */}
  <Route element={<PublicLayout />}>
    <Route path="/" element={<LandingPage />} />
    <Route path="/explore" element={<ExplorePage />} />
    <Route path="/How-it-works" element={<HowItWorks />} />
    <Route path="/help" element={<Help />} />
    <Route path="/contact" element={<Contact />} />
    <Route path="/owner/:slug" element={<PublicOwnerProfile />} />
  </Route>

  {/* Authentication */}
  <Route path="/login" element={<Login />} />
  <Route path="/register" element={<Register />} />
  <Route path="/register/tenant" element={<Tenant />} />
  <Route path="/register/service-provider" element={<ServiceProvider />} />
  <Route path="/register/property-owner" element={<PropertyOwner />} />

  {/* Email Verification */}
  <Route path="/verify-email" element={<VerifyEmail />} />

  {/* Protected Routes */}
  <Route element={<ProtectedRoute />}>

    {/* Tenant Pages */}
  <Route element={<TenantLayout />}>
      <Route path="/tenant/" element={<TenantHome />} />
      <Route path="/tenant/saved-properties" element={<SavedProperties />} />
      <Route path="/tenant/settings" element={<Settings />} />
      <Route path="/tenant/details/:id" element={<PropertyDetails />} />
      <Route path="/tenant/service-providers" element={<TenantServiceProviders />} />
      <Route path="/tenant/service-providers/:id" element={<TenantServiceProviderDetails />} />
      <Route path="/tenant/support" element={<SupportPage />} />
  </Route>
    {/* Property Owner Pages */}
    <Route element={<OwnerLayout />}>
      <Route path="/owner/" element={<OwnerHome />} />
      <Route path="/owner/properties" element={<OwnerProperties />} />
      <Route path="/owner/properties/add" element={<Addproperties />} />
      <Route path="/owner/messages" element={<OwnerMessages />} />
      <Route path="/owner/notifications" element={<OwnerNotifications />} />
      <Route path="/owner/settings" element={<OwnerSettings />} />
      <Route path="/owner/update" element={<UpdateInfo />} />
      <Route path="/owner/properties/edit/:id" element={<EditProperty />} />
      <Route path="/owner/properties/:id" element={<OwnerPropertyDetails />} />
      <Route path="/owner/service-providers" element={<LandlordServiceProviders />} />
      <Route path="/owner/service-providers/:id" element={<LandlordServiceProvidersDetails />} />

      <Route path="/owner/support" element={<SupportPage />} />
    </Route>

    {/* Service Provider Pages */}
  <Route element={<ServiceProviderLayout />}>
    <Route path="/service-provider/" element={<ServiceHome />} />
    <Route path="/service-provider/services" element={<MyServices />} />
    <Route path="/service-provider/settings" element={<ServiceSettings />} />
    <Route path="/service-provider/notifications" element={<SeerviceNotification />} />
    <Route path="/service-provider/support" element={<SupportPage />} />
  </Route>

    {/* Onboarding */}
    <Route path="/tenant/onboarding" element={<TenantOnboarding />} />
    <Route path="/provider/onboarding" element={<ServiceProviderOnboarding />} />
    <Route path="/owner/onboarding" element={<PropertyOwnerOnboarding />} />

    {/* Admin Pages */}
    <Route element={<AdminLayout />}>
      <Route path="/admin/" element={<Admin />} />
      <Route path="/admin/properties" element={<PropertyManagement />} />
      <Route path="/admin/service-providers" element={<ServiceProviders />} />
      <Route path="/admin/reports" element={<Reports />} />
      <Route path="/admin/payments" element={<Payments />} />
      <Route path="/admin/content" element={<ContentManagement />} />
      <Route path="/admin/notifications" element={<Notifications />} />
      <Route path="/admin/analytics" element={<AdminAnalytics />} />
      <Route path="/admin/roles" element={<UserManagement />} />
      <Route path="/admin/audit-logs" element={<AuditLogs />} />
      <Route path="/admin/settings" element={<AdminSettings />} />
      <Route path="/admin/users" element={<UserManagement />} />
      <Route path="/admin/properties/:propertyId" element={<AdminPropertyDetails />} />
      <Route path="/admin/customer-support" element={<AdminSupport />} />
    </Route>
  </Route>
</Routes>

      </Suspense>

      {isPublicPage && <BackToTop />}
    </>
  );
};

export default App;