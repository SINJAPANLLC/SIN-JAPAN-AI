import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";

// Pages
import Home from "./pages/home";
import Login from "./pages/login";
import Register from "./pages/register";
import Chat from "./pages/chat";
import ImageGen from "./pages/image-gen";
import VideoGen from "./pages/video-gen";
import AgentPage from "./pages/agent";
import Profile from "./pages/profile";
import Credits from "./pages/credits";
import History from "./pages/history";
import Plans from "./pages/plans";
import AdminDashboard from "./pages/admin/dashboard";
import AdminModels from "./pages/admin/models";
import AdminAgents from "./pages/admin/agents";
import AdminUsers from "./pages/admin/users";
import AdminSettings from "./pages/admin/settings";
import NotFound from "./pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      {/* AI Feature Routes */}
      <Route path="/chat" component={Chat} />
      <Route path="/chat/:id" component={Chat} />
      <Route path="/images" component={ImageGen} />
      <Route path="/images/:id" component={ImageGen} />
      <Route path="/videos" component={VideoGen} />
      <Route path="/agents" component={AgentPage} />
      <Route path="/agents/:id" component={AgentPage} />
      
      {/* User Routes */}
      <Route path="/profile" component={Profile} />
      <Route path="/credits" component={Credits} />
      <Route path="/history" component={History} />
      <Route path="/plans" component={Plans} />
      
      {/* Admin Routes */}
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/models" component={AdminModels} />
      <Route path="/admin/agents" component={AdminAgents} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/settings" component={AdminSettings} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
