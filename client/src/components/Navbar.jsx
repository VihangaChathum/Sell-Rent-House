import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  Coins,
  Globe,
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { LANGUAGES } from '@/lib/i18n';
import { CURRENCIES } from '@/lib/currency';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

export function Navbar() {
  const { user, logout, language, setLanguage, currency, setCurrency, t, favoriteIds } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { to: '/', label: t('navHome'), match: path => path === '/' },
    {
      to: '/houses?listing_type=sale',
      label: t('navBuy'),
      match: (path, search) => path === '/houses' && search.includes('listing_type=sale'),
    },
    {
      to: '/houses?listing_type=rent',
      label: t('navRent'),
      match: (path, search) => path === '/houses' && search.includes('listing_type=rent'),
    },
    {
      to: '/houses',
      label: t('navFind'),
      match: (path, search) => path === '/houses' && !search.includes('listing_type='),
    },
    { to: '/booking', label: t('navContact'), match: path => path === '/booking' },
  ];

  const handlePostClick = () => {
    setMobileOpen(false);
    if (!user) {
      navigate('/register?role=owner&redirect=/post-property');
    } else if (user.role === 'owner' || user.role === 'admin') {
      navigate('/post-property');
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-primary/95 text-white backdrop-blur-md shadow-md">
      <div className="container flex h-[72px] items-center justify-between gap-3">
        {/* Brand Logo (Preserved Identity) */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 border border-accent/40 text-xl shadow-inner group-hover:scale-105 transition-transform">
            🏠
          </span>
          <div className="leading-tight">
            <div className="font-heading text-lg sm:text-xl font-bold tracking-tight text-white">
              Negombo<span className="text-accent">Rentals</span>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-accent-light/90 hidden sm:block">
              Rent House · {t('brandSub')}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-0.5">
          {navLinks.map(link => {
            const active = link.match(location.pathname, location.search);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`whitespace-nowrap px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                  active ? 'bg-white/15 text-accent-light' : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-white/90 hover:text-white hover:bg-white/10 px-2.5 gap-1.5 border border-white/15"
                title="Change Language"
              >
                <Globe className="h-4 w-4 text-accent" />
                <span className="text-xs font-semibold uppercase">{language}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {LANGUAGES.map(l => (
                <DropdownMenuItem
                  key={l.code}
                  onClick={() => setLanguage(l.code)}
                  className={language === l.code ? 'bg-secondary font-semibold text-primary' : ''}
                >
                  <span className="w-6 text-xs font-bold text-accent-dark">{l.short}</span>
                  <span>{l.label}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Currency Switcher */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="text-white/90 hover:text-white hover:bg-white/10 px-2.5 gap-1.5 border border-white/15"
                title="Change Currency"
              >
                <Coins className="h-4 w-4 text-accent" />
                <span className="text-xs font-semibold">{currency}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {CURRENCIES.map(c => (
                <DropdownMenuItem
                  key={c.code}
                  onClick={() => setCurrency(c.code)}
                  className={currency === c.code ? 'bg-secondary font-semibold text-primary' : ''}
                >
                  <span className="w-8 font-bold text-accent-dark">{c.symbol}</span>
                  <span>{c.code}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Saved Favorites Shortcut */}
          <Link to="/favorites" className="hidden sm:inline-flex">
            <Button
              variant="ghost"
              size="sm"
              className="text-white/90 hover:text-white hover:bg-white/10 relative px-2.5"
              title={t('navFavorites')}
            >
              <Heart className="h-4 w-4" />
              {favoriteIds.size > 0 && (
                <span className="ml-1 rounded-full bg-accent px-1.5 py-0.2 text-[10px] font-bold text-primary-dark">
                  {favoriteIds.size}
                </span>
              )}
            </Button>
          </Link>

          {/* Auth Controls (Desktop) */}
          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white hover:bg-white/10 border border-white/15 gap-2"
                  >
                    <User className="h-4 w-4 text-accent" />
                    <span className="max-w-[110px] truncate">{user.name}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <div className="px-2.5 py-1.5 text-xs text-muted-foreground">
                    Signed in as <span className="font-semibold text-primary capitalize">{user.role}</span>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                    <LayoutDashboard className="h-4 w-4" />
                    {t('navDashboard')}
                  </DropdownMenuItem>
                  {user.role === 'admin' && (
                    <DropdownMenuItem onClick={() => navigate('/admin')}>
                      <ShieldCheck className="h-4 w-4" />
                      {t('navAdmin')}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => navigate('/favorites')}>
                    <Heart className="h-4 w-4" />
                    {t('navFavorites')} ({favoriteIds.size})
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4" />
                    {t('navLogout')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm" className="text-white/90 hover:text-white hover:bg-white/10">
                    {t('navLogin')}
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="outline" size="sm" className="bg-white/10 border-white/25 text-white hover:bg-white/20">
                    {t('navRegister')}
                  </Button>
                </Link>
              </>
            )}

            <Button variant="accent" size="sm" onClick={handlePostClick} className="gap-1.5 shadow-md whitespace-nowrap">
              <PlusCircle className="h-4 w-4 shrink-0" />
              <span>{t('navPostProperty')}</span>
            </Button>
          </div>

          {/* Mobile Drawer */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="xl:hidden text-white hover:bg-white/10"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-white text-foreground">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <span>🏠</span>
                  <span>
                    Negombo<span className="text-accent-dark">Rentals</span>
                  </span>
                </SheetTitle>
              </SheetHeader>

              <div className="flex flex-col gap-1.5 mt-4">
                {navLinks.map(link => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-secondary transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/favorites"
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-secondary flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-accent-dark" /> {t('navFavorites')}
                  </span>
                  <span className="text-xs font-bold bg-secondary px-2 py-0.5 rounded-full">{favoriteIds.size}</span>
                </Link>

                <div className="my-3 border-t border-border" />

                {user ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="px-3 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-secondary flex items-center gap-2"
                    >
                      <LayoutDashboard className="h-4 w-4" /> {t('navDashboard')}
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="px-3 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-secondary flex items-center gap-2"
                      >
                        <ShieldCheck className="h-4 w-4" /> {t('navAdmin')}
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                      className="px-3 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-red-50 flex items-center gap-2 text-left"
                    >
                      <LogOut className="h-4 w-4" /> {t('navLogout')}
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" className="w-full gap-1.5">
                        <LogIn className="h-4 w-4" /> {t('navLogin')}
                      </Button>
                    </Link>
                    <Link to="/register" onClick={() => setMobileOpen(false)}>
                      <Button variant="default" className="w-full gap-1.5">
                        <UserPlus className="h-4 w-4" /> {t('navRegister')}
                      </Button>
                    </Link>
                  </div>
                )}

                <Button variant="accent" className="w-full mt-3 gap-2" onClick={handlePostClick}>
                  <Building2 className="h-4 w-4" />
                  {t('navPostProperty')}
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
