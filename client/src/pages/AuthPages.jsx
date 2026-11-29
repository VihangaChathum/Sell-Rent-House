import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, LogIn, ShieldCheck, User, UserPlus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function LoginPage() {
  const { login, toast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast({ title: `Welcome back, ${user.name}!` });
      if (redirect) navigate(redirect);
      else if (user.role === 'admin') navigate('/admin');
      else navigate('/dashboard');
    } catch (err) {
      toast({ title: 'Login failed', description: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="container py-14 flex justify-center">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto h-12 w-12 rounded-xl bg-primary text-accent flex items-center justify-center mb-2">
            <LogIn className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Sign In to NegomboRentals</CardTitle>
          <CardDescription>Access your owner listings, saved properties, or admin console.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="loginEmail">Email Address</Label>
              <Input
                id="loginEmail"
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5"
              />
            </div>
            <div>
              <Label htmlFor="loginPassword">Password</Label>
              <Input
                id="loginPassword"
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5"
              />
            </div>
            <Button type="submit" variant="accent" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="rounded-xl bg-secondary/60 p-3.5 space-y-2">
            <div className="text-xs font-semibold text-primary">Quick Demo Accounts:</div>
            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs gap-1"
                onClick={() => fillDemo('indrajithhomelk@gmail.com', 'owner123')}
              >
                <Building2 className="h-3 w-3" /> Owner
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs gap-1"
                onClick={() => fillDemo('buyer@negomborentals.lk', 'buyer123')}
              >
                <User className="h-3 w-3" /> Buyer
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs gap-1"
                onClick={() => fillDemo('admin@negomborentals.lk', 'admin123')}
              >
                <ShieldCheck className="h-3 w-3" /> Admin
              </Button>
            </div>
          </div>

          <p className="text-center text-sm text-muted-foreground">
            New here?{' '}
            <Link to="/register" className="font-semibold text-primary hover:underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function RegisterPage() {
  const { register, toast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'owner' ? 'owner' : 'buyer';
  const redirect = searchParams.get('redirect');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: initialRole,
    district: 'Gampaha',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await register(form);
      toast({ title: 'Account created!', description: `Welcome to NegomboRentals, ${user.name}.` });
      if (redirect) navigate(redirect);
      else navigate(user.role === 'owner' ? '/dashboard' : '/houses');
    } catch (err) {
      toast({ title: 'Registration failed', description: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-14 flex justify-center">
      <Card className="w-full max-w-lg shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto h-12 w-12 rounded-xl bg-primary text-accent flex items-center justify-center mb-2">
            <UserPlus className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Create Your Account</CardTitle>
          <CardDescription>Join as a Property Owner to publish listings, or as a Buyer/Renter.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Account Type *</Label>
              <div className="grid grid-cols-2 gap-3 mt-1.5">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, role: 'buyer' })}
                  className={`rounded-xl border p-3 text-left transition ${
                    form.role === 'buyer'
                      ? 'border-primary bg-primary/5 ring-2 ring-accent'
                      : 'border-border hover:bg-secondary/40'
                  }`}
                >
                  <div className="font-semibold text-sm text-primary">Buyer / Renter</div>
                  <div className="text-xs text-muted-foreground">Save homes & book visits</div>
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, role: 'owner' })}
                  className={`rounded-xl border p-3 text-left transition ${
                    form.role === 'owner'
                      ? 'border-primary bg-primary/5 ring-2 ring-accent'
                      : 'border-border hover:bg-secondary/40'
                  }`}
                >
                  <div className="font-semibold text-sm text-primary">Property Owner</div>
                  <div className="text-xs text-muted-foreground">Publish & manage listings</div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="regName">Full Name *</Label>
                <Input
                  id="regName"
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Kamal Silva"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="regPhone">Phone Number</Label>
                <Input
                  id="regPhone"
                  value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  placeholder="+94 77 XXX XXXX"
                  className="mt-1.5"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="regEmail">Email Address *</Label>
              <Input
                id="regEmail"
                type="email"
                required
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="mt-1.5"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="regDistrict">District</Label>
                <Select value={form.district} onValueChange={val => setForm({ ...form, district: val })}>
                  <SelectTrigger className="mt-1.5">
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
                <Label htmlFor="regPassword">Password (min 6 chars) *</Label>
                <Input
                  id="regPassword"
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="mt-1.5"
                />
              </div>
            </div>

            <Button type="submit" variant="accent" className="w-full" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
