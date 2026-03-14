import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bot, MessageSquare, ImageIcon, Video, Box, User, Settings, LogOut, LayoutDashboard, Zap, Activity, CreditCard } from "lucide-react";
import { useGetCreditWallet } from "@workspace/api-client-react";

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout, isAuthenticated } = useAuth();
  const [location] = useLocation();
  const { data: wallet } = useGetCreditWallet({ query: { enabled: isAuthenticated } });

  const navItems = [
    { href: "/", label: "Discover", icon: Box },
    { href: "/chat", label: "Chat", icon: MessageSquare },
    { href: "/images", label: "Images", icon: ImageIcon },
    { href: "/videos", label: "Videos", icon: Video },
    { href: "/agents", label: "Agents", icon: Bot },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground overflow-x-hidden">
      <header className="glass-header h-16 flex items-center px-4 md:px-6 justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 group">
            <img 
              src={`${import.meta.env.BASE_URL}images/logo-mark.png`} 
              alt="AI Hub Logo" 
              className="w-8 h-8 group-hover:scale-110 transition-transform duration-300"
            />
            <span className="font-display font-bold text-xl tracking-tight hidden sm:block">
              AI<span className="text-primary">Hub</span>
            </span>
          </Link>
          
          <nav className="hidden md:flex items-center gap-1 ml-4">
            {navItems.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}>
                  <Button 
                    variant={isActive ? "secondary" : "ghost"} 
                    className={`gap-2 ${isActive ? 'bg-secondary/50 text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </Button>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              {wallet && (
                <Link href="/credits" className="hidden sm:flex">
                  <Button variant="outline" className="gap-2 border-primary/20 bg-primary/5 hover:bg-primary/10">
                    <Zap className="w-4 h-4 text-primary fill-primary/20" />
                    <span className="font-mono">{wallet.balance.toLocaleString()}</span>
                  </Button>
                </Link>
              )}
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full border border-white/10 hover:border-primary/50 transition-colors">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user?.avatarUrl || undefined} alt={user?.name} />
                      <AvatarFallback className="bg-primary/20 text-primary font-bold">
                        {user?.name?.charAt(0).toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user?.name}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <Link href="/profile">
                    <DropdownMenuItem className="cursor-pointer">
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/credits">
                    <DropdownMenuItem className="cursor-pointer">
                      <Zap className="mr-2 h-4 w-4" />
                      <span>Credits</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/plans">
                    <DropdownMenuItem className="cursor-pointer">
                      <CreditCard className="mr-2 h-4 w-4" />
                      <span>Plans & Pricing</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/history">
                    <DropdownMenuItem className="cursor-pointer">
                      <Activity className="mr-2 h-4 w-4" />
                      <span>Usage History</span>
                    </DropdownMenuItem>
                  </Link>
                  {user?.role === 'admin' && (
                    <>
                      <DropdownMenuSeparator />
                      <Link href="/admin">
                        <DropdownMenuItem className="cursor-pointer text-primary">
                          <LayoutDashboard className="mr-2 h-4 w-4" />
                          <span>Admin Dashboard</span>
                        </DropdownMenuItem>
                      </Link>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:bg-destructive/10">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost">Log in</Button>
              </Link>
              <Link href="/register">
                <Button className="bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white shadow-lg shadow-primary/25 border-0">
                  Sign up
                </Button>
              </Link>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 relative">
        {/* Subtle background texture */}
        <div 
          className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none mix-blend-screen"
          style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/pattern-mesh.png)`, backgroundSize: 'cover' }}
        />
        <div className="relative z-10 h-full">
          {children}
        </div>
      </main>
    </div>
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const adminLinks = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/models", label: "Models", icon: Box },
    { href: "/admin/agents", label: "Agents", icon: Bot },
    { href: "/admin/users", label: "Users", icon: User },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  return (
    <AppLayout>
      <div className="flex h-[calc(100vh-4rem)]">
        <aside className="w-64 border-r border-border/50 bg-card/30 flex-shrink-0 flex flex-col py-6">
          <div className="px-6 mb-6">
            <h2 className="text-lg font-bold tracking-tight text-foreground">Admin Portal</h2>
            <p className="text-xs text-muted-foreground">Manage your AI Hub</p>
          </div>
          <nav className="flex-1 px-4 space-y-1">
            {adminLinks.map((link) => {
              const isActive = location === link.href;
              return (
                <Link key={link.href} href={link.href}>
                  <Button
                    variant={isActive ? "secondary" : "ghost"}
                    className={`w-full justify-start gap-3 ${isActive ? 'bg-primary/10 text-primary hover:bg-primary/20' : 'text-muted-foreground'}`}
                  >
                    <link.icon className="w-4 h-4" />
                    {link.label}
                  </Button>
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="flex-1 overflow-auto bg-background/50">
          <div className="p-6 md:p-8 max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
