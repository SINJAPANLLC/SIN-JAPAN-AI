import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { usePublicSettings } from "@/hooks/use-public-settings";
import { useLanguage } from "@/contexts/language-context";
import { Lang, LANG_LABELS } from "@/i18n";
import { AnimatePresence, motion } from "framer-motion";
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
import { Bot, Box, User, Settings, LogOut, LayoutDashboard, Zap, Activity, CreditCard, Code2, HelpCircle, TrendingUp } from "lucide-react";
import { useGetCreditWallet } from "@workspace/api-client-react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout, isAuthenticated } = useAuth();
  const { data: publicSettings } = usePublicSettings();
  const { lang, setLang, t } = useLanguage();
  const [langOpen, setLangOpen] = useState(false);
  const { data: wallet } = useGetCreditWallet({ query: { enabled: isAuthenticated } });

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="glass-header h-16 flex items-center px-4 md:px-6 justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center group">
            <img 
              src={`${import.meta.env.BASE_URL}images/logo.jpg`} 
              alt="8IN JAPAN AI Logo" 
              className="h-8 w-auto group-hover:opacity-70 transition-opacity duration-300 mix-blend-multiply"
            />
          </Link>
          
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              {wallet && (
                <Link href="/credits" className="hidden sm:flex">
                  <Button variant="outline" className="gap-2 border-black/15 bg-black/5 hover:bg-black/10 text-black text-sm">
                    <Zap className="w-4 h-4" />
                    <span className="font-mono">{wallet.balance.toLocaleString()}</span>
                  </Button>
                </Link>
              )}
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-9 w-9 rounded-full border border-black/15 hover:border-black/30 transition-colors p-0">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user?.avatarUrl || undefined} alt={user?.name} />
                      <AvatarFallback className="bg-black/10 text-black font-bold text-sm">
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
                      <span>{t.nav_profile}</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/credits">
                    <DropdownMenuItem className="cursor-pointer">
                      <Zap className="mr-2 h-4 w-4" />
                      <span>{t.nav_credits}</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/plans">
                    <DropdownMenuItem className="cursor-pointer">
                      <CreditCard className="mr-2 h-4 w-4" />
                      <span>{t.nav_plans}</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/developer">
                    <DropdownMenuItem className="cursor-pointer">
                      <Code2 className="mr-2 h-4 w-4" />
                      <span>{t.nav_developer}</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/settings">
                    <DropdownMenuItem className="cursor-pointer">
                      <Settings className="mr-2 h-4 w-4" />
                      <span>{t.nav_settings}</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/help">
                    <DropdownMenuItem className="cursor-pointer">
                      <HelpCircle className="mr-2 h-4 w-4" />
                      <span>{t.nav_help}</span>
                    </DropdownMenuItem>
                  </Link>
                  <Link href="/history">
                    <DropdownMenuItem className="cursor-pointer">
                      <Activity className="mr-2 h-4 w-4" />
                      <span>{t.nav_history}</span>
                    </DropdownMenuItem>
                  </Link>
                  {user?.role === 'admin' && (
                    <>
                      <DropdownMenuSeparator />
                      <Link href="/admin">
                        <DropdownMenuItem className="cursor-pointer">
                          <LayoutDashboard className="mr-2 h-4 w-4" />
                          <span>{t.nav_admin}</span>
                        </DropdownMenuItem>
                      </Link>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:bg-destructive/10">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>{t.nav_logout}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" className="text-black/70 hover:text-black hover:bg-black/5 text-sm">{t.nav_login}</Button>
              </Link>
              <Link href="/register">
                <Button className="bg-black text-white hover:bg-black/80 text-sm font-medium">
                  {t.nav_register}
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

      <footer className="border-t border-black/8 px-4 md:px-8 py-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between bg-background">
        {/* SNSアイコン */}
        <div className="flex items-center gap-4">
          <a href={publicSettings?.social_x || "#"} target={publicSettings?.social_x ? "_blank" : undefined} rel="noopener noreferrer" aria-label="X" className="text-black/40 hover:text-black transition-colors">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.259 5.631 5.905-5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          </a>
          <a href={publicSettings?.social_youtube || "#"} target={publicSettings?.social_youtube ? "_blank" : undefined} rel="noopener noreferrer" aria-label="YouTube" className="text-black/40 hover:text-black transition-colors">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
          </a>
          <a href={publicSettings?.social_linkedin || "#"} target={publicSettings?.social_linkedin ? "_blank" : undefined} rel="noopener noreferrer" aria-label="LinkedIn" className="text-black/40 hover:text-black transition-colors">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
          </a>
          <a href={publicSettings?.social_instagram || "#"} target={publicSettings?.social_instagram ? "_blank" : undefined} rel="noopener noreferrer" aria-label="Instagram" className="text-black/40 hover:text-black transition-colors">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg>
          </a>
          <a href={publicSettings?.social_tiktok || "#"} target={publicSettings?.social_tiktok ? "_blank" : undefined} rel="noopener noreferrer" aria-label="TikTok" className="text-black/40 hover:text-black transition-colors">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.27 8.27 0 0 0 4.83 1.54V6.78a4.85 4.85 0 0 1-1.06-.09z"/></svg>
          </a>
          <a href={publicSettings?.social_discord || "#"} target={publicSettings?.social_discord ? "_blank" : undefined} rel="noopener noreferrer" aria-label="Discord" className="text-black/40 hover:text-black transition-colors">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057c.002.022.015.043.032.056a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>
          </a>
        </div>

        {/* コピーライト + 言語ボタン */}
        <div className="flex items-center justify-between md:justify-end md:gap-6">
          <p className="text-xs text-black/40">
            <Link href="/company" className="hover:text-black transition-colors">SIN JAPAN AI</Link> © 2024–2026
          </p>
          <div className="relative">
            <button
              onClick={() => setLangOpen(v => !v)}
              className="flex items-center gap-1.5 text-xs text-black/50 border border-black/15 rounded-full px-3 py-1.5 hover:bg-black/5 transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-none stroke-current stroke-2"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><path d="M2 12h20"/></svg>
              {LANG_LABELS[lang]}
            </button>
            <AnimatePresence>
              {langOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute bottom-full right-0 mb-2 z-50 bg-white border border-black/10 rounded-xl shadow-lg overflow-hidden min-w-[120px]"
                  >
                    {(Object.entries(LANG_LABELS) as [Lang, string][]).map(([code, label]) => (
                      <button
                        key={code}
                        onClick={() => { setLang(code); setLangOpen(false); }}
                        className={`w-full text-left px-4 py-2.5 text-xs transition-colors flex items-center justify-between gap-3 ${
                          lang === code
                            ? "bg-black/5 text-black font-medium"
                            : "text-black/50 hover:bg-black/5 hover:text-black"
                        }`}
                      >
                        {label}
                        {lang === code && <span className="w-1.5 h-1.5 rounded-full bg-black flex-shrink-0" />}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </footer>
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
    { href: "/admin/revenue", label: "収益", icon: TrendingUp },
    { href: "/admin/settings", label: "設定", icon: Settings },
  ];

  const adminNav = (
    <div className="flex items-center gap-0.5">
      {adminLinks.map((link) => {
        const isActive = location === link.href;
        return (
          <Link key={link.href} href={link.href}>
            <button className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              isActive ? "bg-black/8 text-black" : "text-black/40 hover:text-black hover:bg-black/5"
            }`}>
              <link.icon className="w-3.5 h-3.5" />
              {link.label}
            </button>
          </Link>
        );
      })}
    </div>
  );

  return (
    <AppSidebarLayout headerLeft={adminNav}>
      <div className="p-6 md:p-8 max-w-7xl mx-auto">
        {children}
      </div>
    </AppSidebarLayout>
  );
}
