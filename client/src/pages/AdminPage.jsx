import { useEffect, useState } from 'react';
import { Building2, Calendar, Eye, Lock, LogOut, MessageSquare, ShieldCheck, Star, Trash2, Users } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const ADMIN_TOKEN_KEY = 'rh_admin_token';

async function adminRequest(endpoint, options = {}) {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  const res = await fetch(`/api/admin${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({ success: false, error: 'Invalid response' }));
  if (!res.ok || data.success === false) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function AdminPage() {
  const { formatPrice, toast } = useApp();

  const [admin, setAdmin] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [overview, setOverview] = useState(null);
  const [houses, setHouses] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const checkAdminSession = async () => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!token) {
      setCheckingSession(false);
      return;
    }
    try {
      const res = await adminRequest('/me');
      setAdmin(res.admin);
    } catch {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      setAdmin(null);
    } finally {
      setCheckingSession(false);
    }
  };

  useEffect(() => {
    checkAdminSession();
  }, []);

  const loadAdminData = async () => {
    if (!admin) return;
    setLoading(true);
    try {
      const [ov, h, u, b, m] = await Promise.all([
        adminRequest('/overview'),
        adminRequest('/houses'),
        adminRequest('/users'),
        adminRequest('/bookings'),
        adminRequest('/messages'),
      ]);
      setOverview(ov.data);
      setHouses(h.data || []);
      setUsers(u.data || []);
      setBookings(b.data || []);
      setMessages(m.data || []);
    } catch (err) {
      toast({ title: 'Admin load failed', description: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (admin) loadAdminData();
  }, [admin]);

  const handleAdminLogin = async e => {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const res = await adminRequest('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
      setAdmin(res.admin);
      toast({ title: 'Administrator signed in' });
    } catch (err) {
      toast({ title: 'Invalid admin credentials', description: err.message, type: 'error' });
    } finally {
      setLoggingIn(false);
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdmin(null);
    toast({ title: 'Admin signed out' });
  };

  const updateHouse = async (id, patch) => {
    try {
      await adminRequest(`/houses/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      toast({ title: 'Listing updated' });
      loadAdminData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const deleteHouse = async id => {
    try {
      await adminRequest(`/houses/${id}`, { method: 'DELETE' });
      toast({ title: 'Listing removed' });
      loadAdminData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const updateUser = async (id, patch) => {
    try {
      await adminRequest(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      toast({ title: 'User updated' });
      loadAdminData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const updateBooking = async (id, status) => {
    try {
      await adminRequest(`/bookings/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      toast({ title: 'Booking status saved' });
      loadAdminData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  if (checkingSession) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Checking admin session...</div>;
  }

  if (!admin) {
    return (
      <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4">
        <Card className="w-full max-w-md shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-forest-dark via-forest to-primary px-6 py-6 text-white text-center">
            <div className="mx-auto h-12 w-12 rounded-xl bg-white text-forest flex items-center justify-center mb-3 shadow">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-white">Separate Admin Portal</h1>
            <p className="text-white/80 text-xs mt-1">
              Isolated Administrator Control Center
            </p>
          </div>
          <CardContent className="p-6">
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <Label htmlFor="admEmail">Administrator Email</Label>
                <Input
                  id="admEmail"
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@negomborentals.lk"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="admPass">Administrator Password</Label>
                <Input
                  id="admPass"
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5"
                />
              </div>
              <Button type="submit" variant="default" className="w-full h-11" disabled={loggingIn}>
                {loggingIn ? 'Authenticating...' : 'Sign In to Admin Panel'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-16">
      <section className="bg-gradient-to-r from-forest-dark via-forest to-primary text-white py-6 border-b border-white/10 shadow-md">
        <div className="container flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-forest shadow">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
                            <div className="text-mint text-[11px] font-bold uppercase tracking-widest">
                Isolated Admin Panel
              </div>
              <h1 className="font-heading text-2xl font-bold text-white">RentHub Admin Control Center</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-white/85 hidden sm:inline">{admin.email}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAdminLogout}
              className="bg-white/15 border-white/25 text-white hover:bg-white hover:text-forest gap-1.5"
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </Button>
          </div>
        </div>
      </section>

      <div className="container mt-8 space-y-8">
        {overview && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <Kpi title="Total Listings" value={overview.totalHouses} icon={<Building2 className="h-4 w-4" />} />
            <Kpi title="Active Live" value={overview.approvedHouses} icon={<ShieldCheck className="h-4 w-4" />} />
            <Kpi title="Total Views" value={overview.totalViews} icon={<Eye className="h-4 w-4" />} />
            <Kpi title="Users" value={overview.totalUsers} icon={<Users className="h-4 w-4" />} />
            <Kpi title="Bookings" value={overview.totalBookings} icon={<Calendar className="h-4 w-4" />} />
            <Kpi title="Messages" value={overview.totalMessages} icon={<MessageSquare className="h-4 w-4" />} />
          </div>
        )}

        <Tabs defaultValue="listings">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="listings">Properties ({houses.length})</TabsTrigger>
            <TabsTrigger value="bookings">Bookings ({bookings.length})</TabsTrigger>
            <TabsTrigger value="messages">Messages ({messages.length})</TabsTrigger>
            <TabsTrigger value="users">Users ({users.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="listings">
            <Card>
              <CardHeader>
                <CardTitle>All Marketplace Listings</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <p className="text-center py-8 text-muted-foreground">Loading...</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Property</TableHead>
                        <TableHead>Posted By</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Featured</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {houses.map(h => (
                        <TableRow key={h.id}>
                          <TableCell>
                            <div className="font-semibold text-forest">{h.title}</div>
                            <div className="text-xs text-muted-foreground">
                              {h.listing_type === 'sale' ? 'For Sale' : 'For Rent'} · {h.location}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{h.owner_name || 'System'}</TableCell>
                          <TableCell className="font-semibold text-forest">{formatPrice(h.price, h.currency)}</TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant={h.is_featured ? 'default' : 'outline'}
                              className="h-7 gap-1 text-xs"
                              onClick={() => updateHouse(h.id, { is_featured: !h.is_featured })}
                            >
                              <Star className={`h-3 w-3 ${h.is_featured ? 'fill-current' : ''}`} />
                              {h.is_featured ? 'Featured' : 'Standard'}
                            </Button>
                          </TableCell>
                          <TableCell>
                            <Select value={h.status || 'approved'} onValueChange={val => updateHouse(h.id, { status: val })}>
                              <SelectTrigger className="w-32 h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="approved">Approved</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="rejected">Rejected</SelectItem>
                                <SelectItem value="rented">Rented</SelectItem>
                                <SelectItem value="sold">Sold</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <a
                                href={
                                  window.location.port === '4000'
                                    ? `http://localhost:3000/house-details?id=${h.id}`
                                    : `/house-details?id=${h.id}`
                                }
                                target="_blank"
                                rel="noreferrer"
                              >
                                <Button size="icon" variant="ghost" title="Open on Marketplace">
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </a>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="text-destructive"
                                onClick={() => deleteHouse(h.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="bookings">
            <Card>
              <CardHeader>
                <CardTitle>Booking Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Property</TableHead>
                      <TableHead>Visit Date</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.map(b => (
                      <TableRow key={b.id}>
                        <TableCell>
                          <div className="font-semibold text-forest">{b.full_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {b.phone} · {b.email}
                          </div>
                        </TableCell>
                        <TableCell>{b.house_title || '—'}</TableCell>
                        <TableCell>{b.preferred_date || '—'}</TableCell>
                        <TableCell className="max-w-xs truncate text-xs">{b.message || '—'}</TableCell>
                        <TableCell>
                          <Select value={b.status || 'pending'} onValueChange={val => updateBooking(b.id, val)}>
                            <SelectTrigger className="w-32 h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="confirmed">Confirmed</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="messages">
            <Card>
              <CardHeader>
                <CardTitle>Customer Messages & Inquiries</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sender</TableHead>
                      <TableHead>Property</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {messages.map(m => (
                      <TableRow key={m.id}>
                        <TableCell>
                          <div className="font-semibold text-forest">{m.full_name}</div>
                          <div className="text-xs text-muted-foreground">{m.email}</div>
                        </TableCell>
                        <TableCell>{m.house_title || 'General'}</TableCell>
                        <TableCell className="max-w-md text-xs">{m.message}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {m.created_at ? new Date(m.created_at).toLocaleDateString() : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>Registered Marketplace Users</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>District</TableHead>
                      <TableHead>Listings</TableHead>
                      <TableHead>Active</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map(u => (
                      <TableRow key={u.id}>
                        <TableCell className="font-semibold text-forest">{u.name}</TableCell>
                        <TableCell className="text-xs">{u.email}</TableCell>
                        <TableCell className="text-xs">{u.district || '—'}</TableCell>
                        <TableCell>{u.listings_count || 0}</TableCell>
                        <TableCell>
                          <Switch
                            checked={Boolean(u.is_active)}
                            onCheckedChange={checked => updateUser(u.id, { is_active: checked })}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function Kpi({ title, value, icon }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
        <span>{title}</span>
        <span className="text-primary">{icon}</span>
      </div>
      <div className="text-2xl font-bold text-forest">{value}</div>
    </Card>
  );
}
