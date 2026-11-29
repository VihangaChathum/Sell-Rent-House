import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Coins,
  Globe,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  User,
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
  const { user, logout, language, setLanguage, currency, setCurrency, t, favoriteIds, openAuthModal } = useApp();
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
      openAuthModal('login', '/post-property');
    } else {
      navigate('/post-property');
    }
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map(part => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-gradient-to-r from-forest-dark via-forest to-primary text-white backdrop-blur-xl shadow-lg">
      <div className="container flex h-[74px] items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-xl shadow-sm group-hover:scale-105 transition-transform">
            🏠
          </span>
          <div className="leading-tight">
            <div className="font-heading text-lg sm:text-xl font-bold tracking-tight text-white">
              Rent<span className="text-mint">Hub</span>
            </div>
            <div className="text-[10px] uppercase tracking-widest text-white/75 hidden sm:block">
              {t('brandSub')}
            </div>
          </div>
        </Link>

        {/* Segmented Pill Nav */}
        <nav className="hidden xl:flex items-center gap-0.5 rounded-full bg-white/10 border border-white/15 p-1 backdrop-blur-md">
          {navLinks.map(link => {
            const active = link.match(location.pathname, location.search);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? 'bg-white text-forest font-semibold shadow-sm'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Action Cluster */}
        <div className="flex items-center gap-2.5">
          {/* Language & Currency Pill */}
          <div className="flex items-center rounded-full bg-white/10 border border-white/20 p-0.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/15 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-white"
                  title="Change Language"
                >
                  <Globe className="h-3.5 w-3.5 text-mint" />
                  <span className="uppercase">{language}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {LANGUAGES.map(l => (
                  <DropdownMenuItem
                    key={l.code}
                    onClick={() => setLanguage(l.code)}
                    className={language === l.code ? 'bg-mint-soft font-semibold text-primary' : ''}
                  >
                    <span className="w-6 text-xs font-bold text-primary">{l.short}</span>
                    <span>{l.label}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <span className="h-4 w-px bg-white/20" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/15 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-white"
                  title="Change Currency"
                >
                  <Coins className="h-3.5 w-3.5 text-mint" />
                  <span>{currency}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {CURRENCIES.map(c => (
                  <DropdownMenuItem
                    key={c.code}
                    onClick={() => setCurrency(c.code)}
                    className={currency === c.code ? 'bg-mint-soft font-semibold text-primary' : ''}
                  >
                    <span className="w-8 font-bold text-primary">{c.symbol}</span>
                    <span>{c.code}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Profile Icon Button */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 pl-1.5 pr-2.5 py-1 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  aria-label="Account Menu"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-forest text-xs font-bold shadow-sm">
                    {initials}
                  </span>
                  <span className="hidden md:inline max-w-[96px] truncate text-xs font-medium text-white">
                    {user.name.split(' ')[0]}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-white/80 hidden md:inline" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl p-1.5">
                <div className="px-3 py-2">
                  <div className="text-sm font-semibold text-forest truncate">{user.name}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{user.email}</div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                  <LayoutDashboard className="h-4 w-4 text-primary" />
                  {t('navDashboard')}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/favorites')}>
                  <Heart className="h-4 w-4 text-primary" />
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
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="group relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white border border-white/25 text-white hover:text-forest transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              title="Sign In / Register"
              aria-label="Open Profile Login or Register Popup"
            >
              <User className="h-5 w-5 transition-colors" />
            </button>
          )}

          {/* Post Your Property CTA */}
          <Button
            variant="outline"
            size="sm"
            onClick={handlePostClick}
            className="hidden sm:inline-flex rounded-full px-4 h-10 gap-1.5 bg-white text-forest border-white hover:bg-mint hover:text-forest font-semibold shadow-md transition-all whitespace-nowrap"
          >
            <PlusCircle className="h-4 w-4 shrink-0 text-primary" />
            <span>{t('navPostProperty')}</span>
          </Button>

          {/* Mobile Drawer */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="xl:hidden rounded-full text-white hover:bg-white/15 hover:text-white"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-white text-foreground">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-forest">
                  <span>🏠</span>
                  <span>
                    Rent<span className="text-primary">Hub</span>
                  </span>
                </SheetTitle>
              </SheetHeader>

              <div className="flex flex-col gap-1.5 mt-4">
                {navLinks.map(link => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-forest hover:bg-mint-soft hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}

                <div className="my-3 border-t border-border" />

                {user ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-forest hover:bg-mint-soft flex items-center gap-2"
                    >
                      <LayoutDashboard className="h-4 w-4 text-primary" /> {t('navDashboard')}
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                      className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-destructive hover:bg-red-50 flex items-center gap-2 text-left"
                    >
                      <LogOut className="h-4 w-4" /> {t('navLogout')}
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      className="w-full rounded-xl"
                      onClick={() => {
                        setMobileOpen(false);
                        openAuthModal('login');
                      }}
                    >
                      {t('navLogin')}
                    </Button>
                    <Button
                      variant="default"
                      className="w-full rounded-xl"
                      onClick={() => {
                        setMobileOpen(false);
                        openAuthModal('register');
                      }}
                    >
                      {t('navRegister')}
                    </Button>
                  </div>
                )}

                <Button variant="default" className="w-full mt-3 rounded-xl gap-2" onClick={handlePostClick}>
                  <PlusCircle className="h-4 w-4" />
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
