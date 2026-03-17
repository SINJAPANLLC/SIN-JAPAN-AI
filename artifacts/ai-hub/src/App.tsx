import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/auth-context";
import { useAuth } from "@/hooks/use-auth";
import { CookieBanner } from "@/components/cookie-banner";
import { LanguageProvider } from "@/contexts/language-context";
import { ComponentType } from "react";

// Pages
import Home from "./pages/home";
import Login from "./pages/login";
import Register from "./pages/register";
import Chat from "./pages/chat";
import ImageGen from "./pages/image-gen";
import VideoGen from "./pages/video-gen";
import AgentPage from "./pages/agent";
import AppsPage from "./pages/apps";
import AudioGen from "./pages/audio";
import WritingPage from "./pages/writing";
import CodePage from "./pages/code";
import Profile from "./pages/profile";
import Credits from "./pages/credits";
import History from "./pages/history";
import Plans from "./pages/plans";
import AdminDashboard from "./pages/admin/dashboard";
import AdminModels from "./pages/admin/models";
import AdminAgents from "./pages/admin/agents";
import AdminUsers from "./pages/admin/users";
import AdminSettings from "./pages/admin/settings";
import AdminRevenue from "./pages/admin/revenue";
import AdminBilling from "./pages/admin/billing";
import AdminCreditsMgmt from "./pages/admin/credits-mgmt";
import AdminPlansAdmin from "./pages/admin/plans-admin";
import AdminSubscriptions from "./pages/admin/subscriptions-admin";
import AdminSegments from "./pages/admin/segments";
import AdminCoupons from "./pages/admin/coupons";
import AdminAnnouncements from "./pages/admin/announcements";
import AdminReferrals from "./pages/admin/referrals";
import AdminModeration from "./pages/admin/moderation";
import AdminMenu from "./pages/admin/menu";
import AdminApps from "./pages/admin/apps";
import AdminSupport from "./pages/admin/support";
import AdminApiKeys from "./pages/admin/api-keys";
import AdminFeatureFlags from "./pages/admin/feature-flags";
import AdminAuditLog from "./pages/admin/audit-log";
import AdminUserAnalytics from "./pages/admin/user-analytics";
import AdminModelTraining from "./pages/admin/model-training";
import AdminModelRequests from "./pages/admin/model-requests";
import AdminAgentTraining from "./pages/admin/agent-training";
import AdminSns from "./pages/admin/sns";
import AdminYoutube from "./pages/admin/youtube";
import AdminEmailGen from "./pages/admin/email-gen";
import AdminSeo from "./pages/admin/seo";
import AdminLp from "./pages/admin/lp";
import AdminImageGenAdmin from "./pages/admin/image-gen-admin";
import AdminVideoGenAdmin from "./pages/admin/video-gen-admin";
import AdminNotifications from "./pages/admin/notifications";
import AdminUserAudit from "./pages/admin/user-audit";
import Company from "./pages/company";
import Settings from "./pages/settings";
import Developer from "./pages/developer";
import Help from "./pages/help";
import Contact from "./pages/contact";
import Terms from "./pages/terms";
import Privacy from "./pages/privacy";
import ForgotPassword from "./pages/forgot-password";
import OAuthCallback from "./pages/oauth-callback";
import ResetPassword from "./pages/reset-password";
import SekkeiPage from "./pages/sekkei";
import NotFound from "./pages/not-found";
import { AnnouncementBanners } from "./components/announcement-banner";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function ProtectedRoute({ component: Component }: { component: ComponentType }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect to="/login" />;
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/company" component={Company} />
      <Route path="/terms" component={Terms} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/oauth-callback" component={OAuthCallback} />
      <Route path="/reset-password" component={ResetPassword} />

      {/* Protected AI Feature Routes */}
      <Route path="/chat">
        <ProtectedRoute component={Chat} />
      </Route>
      <Route path="/chat/:id">
        <ProtectedRoute component={Chat} />
      </Route>
      <Route path="/images">
        <ProtectedRoute component={ImageGen} />
      </Route>
      <Route path="/images/:id">
        <ProtectedRoute component={ImageGen} />
      </Route>
      <Route path="/videos">
        <ProtectedRoute component={VideoGen} />
      </Route>
      <Route path="/videos/:id">
        <ProtectedRoute component={VideoGen} />
      </Route>
      <Route path="/audio">
        <ProtectedRoute component={AudioGen} />
      </Route>
      <Route path="/writing">
        <ProtectedRoute component={WritingPage} />
      </Route>
      <Route path="/code">
        <ProtectedRoute component={CodePage} />
      </Route>
      <Route path="/agents">
        <ProtectedRoute component={AgentPage} />
      </Route>
      <Route path="/agents/:id">
        <ProtectedRoute component={AgentPage} />
      </Route>
      <Route path="/apps">
        <ProtectedRoute component={AppsPage} />
      </Route>

      {/* Protected User Routes */}
      <Route path="/profile">
        <ProtectedRoute component={Profile} />
      </Route>
      <Route path="/credits">
        <ProtectedRoute component={Credits} />
      </Route>
      <Route path="/history">
        <ProtectedRoute component={History} />
      </Route>
      <Route path="/plans">
        <ProtectedRoute component={Plans} />
      </Route>
      <Route path="/settings">
        <ProtectedRoute component={Settings} />
      </Route>
      <Route path="/developer">
        <ProtectedRoute component={Developer} />
      </Route>
      <Route path="/help">
        <ProtectedRoute component={Help} />
      </Route>
      <Route path="/contact" component={Contact} />
      <Route path="/sekkei">
        <ProtectedRoute component={SekkeiPage} />
      </Route>

      {/* Protected Admin Routes */}
      <Route path="/admin">
        <ProtectedRoute component={AdminDashboard} />
      </Route>
      <Route path="/admin/models">
        <ProtectedRoute component={AdminModels} />
      </Route>
      <Route path="/admin/agents">
        <ProtectedRoute component={AdminAgents} />
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute component={AdminUsers} />
      </Route>
      <Route path="/admin/settings">
        <ProtectedRoute component={AdminSettings} />
      </Route>
      <Route path="/admin/revenue">
        <ProtectedRoute component={AdminRevenue} />
      </Route>
      <Route path="/admin/billing">
        <ProtectedRoute component={AdminBilling} />
      </Route>
      <Route path="/admin/credits-mgmt">
        <ProtectedRoute component={AdminCreditsMgmt} />
      </Route>
      <Route path="/admin/plans-admin">
        <ProtectedRoute component={AdminPlansAdmin} />
      </Route>
      <Route path="/admin/subscriptions-admin">
        <ProtectedRoute component={AdminSubscriptions} />
      </Route>
      <Route path="/admin/segments">
        <ProtectedRoute component={AdminSegments} />
      </Route>
      <Route path="/admin/coupons">
        <ProtectedRoute component={AdminCoupons} />
      </Route>
      <Route path="/admin/announcements">
        <ProtectedRoute component={AdminAnnouncements} />
      </Route>
      <Route path="/admin/referrals">
        <ProtectedRoute component={AdminReferrals} />
      </Route>
      <Route path="/admin/apps">
        <ProtectedRoute component={AdminApps} />
      </Route>
      <Route path="/admin/menu">
        <ProtectedRoute component={AdminMenu} />
      </Route>
      <Route path="/admin/moderation">
        <ProtectedRoute component={AdminModeration} />
      </Route>
      <Route path="/admin/support">
        <ProtectedRoute component={AdminSupport} />
      </Route>
      <Route path="/admin/api-keys">
        <ProtectedRoute component={AdminApiKeys} />
      </Route>
      <Route path="/admin/feature-flags">
        <ProtectedRoute component={AdminFeatureFlags} />
      </Route>
      <Route path="/admin/audit-log">
        <ProtectedRoute component={AdminAuditLog} />
      </Route>
      <Route path="/admin/user-analytics">
        <ProtectedRoute component={AdminUserAnalytics} />
      </Route>
      <Route path="/admin/model-training">
        <ProtectedRoute component={AdminModelTraining} />
      </Route>
      <Route path="/admin/model-requests">
        <ProtectedRoute component={AdminModelRequests} />
      </Route>
      <Route path="/admin/agent-training">
        <ProtectedRoute component={AdminAgentTraining} />
      </Route>
      <Route path="/admin/sns">
        <ProtectedRoute component={AdminSns} />
      </Route>
      <Route path="/admin/youtube">
        <ProtectedRoute component={AdminYoutube} />
      </Route>
      <Route path="/admin/email-gen">
        <ProtectedRoute component={AdminEmailGen} />
      </Route>
      <Route path="/admin/seo">
        <ProtectedRoute component={AdminSeo} />
      </Route>
      <Route path="/admin/lp">
        <ProtectedRoute component={AdminLp} />
      </Route>
      <Route path="/admin/image-gen-admin">
        <ProtectedRoute component={AdminImageGenAdmin} />
      </Route>
      <Route path="/admin/video-gen-admin">
        <ProtectedRoute component={AdminVideoGenAdmin} />
      </Route>
      <Route path="/admin/notifications">
        <ProtectedRoute component={AdminNotifications} />
      </Route>
      <Route path="/admin/user-audit">
        <ProtectedRoute component={AdminUserAudit} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AuthProvider>
              <AnnouncementBanners />
              <Router />
            </AuthProvider>
          </WouterRouter>
          <Toaster />
          <CookieBanner />
        </TooltipProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
