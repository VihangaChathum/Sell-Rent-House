import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, Mail, Phone, User, UserPlus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function AuthDialog() {
  const {
    login,
    register,
    toast,
    authModalOpen,
    setAuthModalOpen,
    authModalTab,
    setAuthModalTab,
    authRedirect,
  } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState(authModalTab || 'login');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    district: 'Gampaha',
  });

  useEffect(() => {
    if (authModalOpen) {
      setTab(authModalTab || 'login');
    }
  }, [authModalOpen, authModalTab]);

  const handleLogin = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(loginEmail, loginPassword);
      toast({ title: `Welcome back, ${user.name}!` });
      setAuthModalOpen(false);
      if (authRedirect) navigate(authRedirect);
    } catch (err) {
      toast({ title: 'Login failed', description: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await register(regForm);
      toast({ title: 'Account created!', description: `Welcome to RentHub, ${user.name}.` });
      setAuthModalOpen(false);
      if (authRedirect) navigate(authRedirect);
    } catch (err) {
      toast({ title: 'Registration failed', description: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={authModalOpen} onOpenChange={setAuthModalOpen}>
      <DialogContent className="sm:max-w-[440px] p-0 overflow-hidden border-border rounded-2xl">
        {/* Top Dark Green Header */}
        <div className="bg-gradient-to-r from-forest-dark via-forest to-primary px-6 py-5 text-white">
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-lg">🏠</span>
              <div>
                <DialogTitle className="text-white text-xl font-heading">
                  Rent<span className="text-mint">Hub</span>
                </DialogTitle>
                <DialogDescription className="text-white/80 text-xs">
                  Sign in or register to post properties, rent, or buy homes.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="p-6 bg-white">
          <Tabs
            value={tab}
            onValueChange={val => {
              setTab(val);
              setAuthModalTab(val);
            }}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2 rounded-xl bg-mint-soft p-1 h-11">
              <TabsTrigger value="login" className="rounded-lg gap-1.5 text-sm">
                <LogIn className="h-4 w-4" />
                Sign In
              </TabsTrigger>
              <TabsTrigger value="register" className="rounded-lg gap-1.5 text-sm">
                <UserPlus className="h-4 w-4" />
                Register
              </TabsTrigger>
            </TabsList>

            {/* SIGN IN TAB */}
            <TabsContent value="login" className="mt-5 space-y-4">
              <form onSubmit={handleLogin} className="space-y-3.5">
                <div>
                  <Label htmlFor="modalLoginEmail" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Email Address
                  </Label>
                  <div className="relative mt-1.5">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="modalLoginEmail"
                      type="email"
                      required
                      value={loginEmail}
                      onChange={e => setLoginEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="pl-9 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="modalLoginPass" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Password
                  </Label>
                  <div className="relative mt-1.5">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="modalLoginPass"
                      type={showPass ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-9 pr-10 rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-2.5 text-muted-foreground hover:text-primary"
                      aria-label="Toggle password"
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="default"
                  disabled={loading}
                  className="w-full h-11 rounded-xl font-semibold shadow-md gap-2"
                >
                  <LogIn className="h-4 w-4" />
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
            </TabsContent>

            {/* REGISTER TAB */}
            <TabsContent value="register" className="mt-5 space-y-4">
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="modalRegName" className="text-xs">Full Name *</Label>
                    <div className="relative mt-1">
                      <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="modalRegName"
                        required
                        value={regForm.name}
                        onChange={e => setRegForm({ ...regForm, name: e.target.value })}
                        placeholder="Kamal Silva"
                        className="pl-9 rounded-xl"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="modalRegPhone" className="text-xs">Phone</Label>
                    <div className="relative mt-1">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="modalRegPhone"
                        value={regForm.phone}
                        onChange={e => setRegForm({ ...regForm, phone: e.target.value })}
                        placeholder="+94 77 XXX XXXX"
                        className="pl-9 rounded-xl"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor="modalRegEmail" className="text-xs">Email Address *</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="modalRegEmail"
                      type="email"
                      required
                      value={regForm.email}
                      onChange={e => setRegForm({ ...regForm, email: e.target.value })}
                      placeholder="you@example.com"
                      className="pl-9 rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">District</Label>
                    <Select value={regForm.district} onValueChange={val => setRegForm({ ...regForm, district: val })}>
                      <SelectTrigger className="mt-1 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Gampaha">Gampaha (Negombo)</SelectItem>
                        <SelectItem value="Colombo">Colombo</SelectItem>
                        <SelectItem value="Kandy">Kandy</SelectItem>
                        <SelectItem value="Galle">Galle</SelectItem>
                        <SelectItem value="Kalutara">Kalutara</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="modalRegPass" className="text-xs">Password (6+ chars) *</Label>
                    <div className="relative mt-1">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="modalRegPass"
                        type="password"
                        required
                        minLength={6}
                        value={regForm.password}
                        onChange={e => setRegForm({ ...regForm, password: e.target.value })}
                        placeholder="••••••••"
                        className="pl-9 rounded-xl"
                      />
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="default"
                  disabled={loading}
                  className="w-full h-11 rounded-xl font-semibold shadow-md gap-2"
                >
                  <UserPlus className="h-4 w-4" />
                  {loading ? 'Creating account...' : 'Create Account'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
