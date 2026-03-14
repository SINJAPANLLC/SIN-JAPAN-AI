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
    { href: "/", label: "探索", icon: Box },
    { href: "/chat", label: "チャット", icon: MessageSquare },
    { href: "/images", label: "画像生成", icon: ImageIcon },
    { href: "/videos", label: "動画生成", icon: Video },
    { href: "/agents", label: "エージェント", icon: Bot },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground overflow-x-hidden">
      <header className="glass-header h-16 flex items-center px-4 md:px-6 justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 group">
            <img 
              src={`${import.meta.env.BASE_URL}images/logo-mark.png`} 
              alt="AI Hub Logo" 
              className="w-8 h-8 group-hover:scale-110 transition-transform duration-300 brightness-0 invert"
            />
            <span className="font-bold text-xl tracking-tight hidden sm:block">
              AI<span className="text-white">Hub</span>
            </span>
          </Link>
          
          <nav className="hidden md:flex items-center gap-1 ml-4">
            {navItems.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}>
                  <Button 
                    variant={isActive ? "secondary" : "ghost"} 
                    className={`gap-2 text-sm ${isActive ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white hover:bg-white/5'}`}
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
                  <Button variant="outline" className="gap-2 border-white/15 bg-white/5 hover:bg-white/10 text-white text-sm">
                    <Zap className="w-4 h-4" />
                    <span className="font-mono">{wallet.balance.toLocaleString()}</span>
                  </Button>
                </Link>
              )}
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-9 w-9 rounded-full border border-white/15 hover:border-white/30 transition-colors p-0">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user?.avatarUrl || undefined} alt={user?.name} />
                      <AvatarFallback className="bg-white/10 text-white font-bold text-sm">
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
                      <span>プロフィール</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/credits">
                    <DropdownMenuItem className="cursor-pointer">
                      <Zap className="mr-2 h-4 w-4" />
                      <span>クレジット</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/plans">
                    <DropdownMenuItem className="cursor-pointer">
                      <CreditCard className="mr-2 h-4 w-4" />
                      <span>プラン・料金</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/history">
                    <DropdownMenuItem className="cursor-pointer">
                      <Activity className="mr-2 h-4 w-4" />
                      <span>利用履歴</span>
                    </DropdownMenuItem>
                  </Link>
                  {user?.role === 'admin' && (
                    <>
                      <DropdownMenuSeparator />
                      <Link href="/admin">
                        <DropdownMenuItem className="cursor-pointer">
                          <LayoutDashboard className="mr-2 h-4 w-4" />
                          <span>管理ダッシュボード</span>
                        </DropdownMenuItem>
                      </Link>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:bg-destructive/10">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>ログアウト</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" className="text-white/70 hover:text-white hover:bg-white/5 text-sm">ログイン</Button>
              </Link>
              <Link href="/register">
                <Button className="bg-white text-black hover:bg-white/90 text-sm font-medium">
                  新規登録
                </Button>
              </Link>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 relative">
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
    { href: "/admin", label: "概要", icon: LayoutDashboard },
    { href: "/admin/models", label: "モデル", icon: Box },
    { href: "/admin/agents", label: "エージェント", icon: Bot },
    { href: "/admin/users", label: "ユーザー", icon: User },
    { href: "/admin/settings", label: "設定", icon: Settings },
  ];

  return (
    <AppLayout>
      <div className="flex h-[calc(100vh-4rem)]">
        <aside className="w-56 border-r border-border flex-shrink-0 flex flex-col py-5">
          <div className="px-4 mb-5">
            <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider">管理画面</h2>
          </div>
          <nav className="flex-1 px-3 space-y-0.5">
            {adminLinks.map((link) => {
              const isActive = location === link.href;
              return (
                <Link key={link.href} href={link.href}>
                  <Button
                    variant={isActive ? "secondary" : "ghost"}
                    className={`w-full justify-start gap-3 text-sm ${isActive ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white hover:bg-white/5'}`}
                  >
                    <link.icon className="w-4 h-4" />
                    {link.label}
                  </Button>
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="flex-1 overflow-auto bg-background">
          <div className="p-6 md:p-8 max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
