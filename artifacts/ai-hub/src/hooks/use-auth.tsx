import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useLocation } from "wouter";
import { 
  useLogin, 
  useRegister, 
  useLogout, 
  useGetMe,
  type User,
  type LoginBody,
  type RegisterBody
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (data: LoginBody) => Promise<void>;
  register: (data: RegisterBody) => Promise<void>;
  logout: () => Promise<void>;
  loginWithToken: (token: string) => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // We check for token presence early to avoid flash of unauthenticated state
  const hasToken = typeof window !== 'undefined' ? !!localStorage.getItem('token') : false;
  const [isAuthenticated, setIsAuthenticated] = useState(hasToken);

  const { data: user, isLoading: isUserLoading, refetch } = useGetMe({
    query: {
      enabled: isAuthenticated,
      retry: false,
    }
  });

  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const logoutMutation = useLogout();

  // Sync auth state if query fails
  useEffect(() => {
    if (isAuthenticated && !isUserLoading && !user) {
      // Query ran but returned no user (e.g. 401)
      setIsAuthenticated(false);
      localStorage.removeItem('token');
    }
  }, [user, isUserLoading, isAuthenticated]);

  const handleLogin = async (data: LoginBody) => {
    try {
      const response = await loginMutation.mutateAsync({ data });
      localStorage.setItem('token', response.token);
      setIsAuthenticated(true);
      await refetch();
      toast({ title: "Welcome back!" });
      setLocation("/");
    } catch (err: any) {
      toast({ 
        title: "Login failed", 
        description: err.message || "Please check your credentials.", 
        variant: "destructive" 
      });
      throw err;
    }
  };

  const handleRegister = async (data: RegisterBody) => {
    try {
      const response = await registerMutation.mutateAsync({ data });
      localStorage.setItem('token', response.token);
      setIsAuthenticated(true);
      await refetch();
      toast({ title: "Account created successfully!" });
      setLocation("/");
    } catch (err: any) {
      toast({ 
        title: "Registration failed", 
        description: err.message || "Please try again.", 
        variant: "destructive" 
      });
      throw err;
    }
  };

  const handleLoginWithToken = async (token: string) => {
    localStorage.setItem("token", token);
    setIsAuthenticated(true);
    await refetch();
  };

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch (e) {
      // Ignore errors on logout, clear local state anyway
    } finally {
      localStorage.removeItem('token');
      setIsAuthenticated(false);
      setLocation("/login");
      toast({ title: "Logged out safely" });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading: isUserLoading && isAuthenticated,
        login: handleLogin,
        register: handleRegister,
        logout: handleLogout,
        loginWithToken: handleLoginWithToken,
        isAuthenticated
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
