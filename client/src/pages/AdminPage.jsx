import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Calendar, Eye, Lock, MessageSquare, ShieldCheck, Star, Trash2, Users } from 'lucide-react';
import { apiRequest } from '@/lib/api';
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

export function AdminPage() {
  const { user, login, formatPrice, toast } = useApp();

  const [email, setEmail] = useState('admin@negomborentals.lk');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [overview, setOverview] = useState(null);
  const [houses, setHouses] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const isAdmin = user?.role === 'admin';

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [ov, h, u, b, m] = await Promise.all([
        apiRequest('/admin/overview'),
        apiRequest('/admin/houses'),
        apiRequest('/admin/users'),
        apiRequest('/admin/bookings'),
        apiRequest('/admin/messages'),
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
    if (isAdmin) loadAdminData();
  }, [isAdmin]);

  const handleAdminLogin = async e => {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const loggedUser = await login(email, password);
      if (loggedUser.role !== 'admin') {
        toast({ title: 'Not an admin account', description: 'Please sign in with an admin account.', type: 'error' });
      } else {
        toast({ title: 'Admin session active' });
      }
    } catch (err) {
      toast({ title: 'Invalid credentials', description: err.message, type: 'error' });
    } finally {
      setLoggingIn(false);
    }
  };

  const updateHouse = async (id, patch) => {
    try {
      await apiRequest(`/admin/houses/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      toast({ title: 'Listing updated' });
      loadAdminData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const deleteHouse = async id => {
    try {
      await apiRequest(`/owner/houses/${id}`, { method: 'DELETE' });
      toast({ title: 'Listing removed' });
      loadAdminData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const updateUser = async (id, patch) => {
    try {
      await apiRequest(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      toast({ title: 'User updated' });
      loadAdminData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const updateBooking = async (id, status) => {
    try {
      await apiRequest(`/admin/bookings/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      toast({ title: 'Booking status saved' });
      loadAdminData();
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  if (!isAdmin) {
    return (
      <div className="container py-16 flex justify-center">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto h-12 w-12 rounded-xl bg-primary text-accent flex items-center justify-center mb-2">
              <Lock className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl">Admin Console</CardTitle>
            <CardDescription>Sign in with administrator credentials to moderate listings & inquiries.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <Label htmlFor="admEmail">Admin Email</Label>
                <Input
                  id="admEmail"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="admPass">Password</Label>
                <Input
                  id="admPass"
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="mt-1.5"
                />
              </div>
              <Button type="submit" variant="accent" className="w-full" disabled={loggingIn}>
                {loggingIn ? 'Authenticating...' : 'Access Admin Dashboard'}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Demo credentials: <strong>admin@negomborentals.lk</strong> / <strong>admin123</strong>
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      <section className="bg-primary-dark text-white py-10 border-b border-white/10">
        <div className="container flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-accent text-xs font-bold uppercase tracking-widest mb-1">
              <ShieldCheck className="h-4 w-4" /> Administration
            </div>
            <h1 className="font-heading text-3xl font-bold text-white">Marketplace Control Center</h1>
          </div>
          <Link to="/post-property">
            <Button variant="accent">+ Add Property</Button>
          </Link>
        </div>
      </section>

      <div className="container mt-8 space-y-8">
        {/* KPIs */}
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

          {/* PROPERTIES */}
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
                        <TableHead>Owner</TableHead>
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
                            <div className="font-semibold text-primary">{h.title}</div>
                            <div className="text-xs text-muted-foreground">
                              {h.listing_type === 'sale' ? 'For Sale' : 'For Rent'} · {h.location}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{h.owner_name || 'System'}</TableCell>
                          <TableCell className="font-semibold">{formatPrice(h.price, h.currency)}</TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant={h.is_featured ? 'accent' : 'outline'}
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
                              <Link to={`/house-details?id=${h.id}`}>
                                <Button size="icon" variant="ghost">
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </Link>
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

          {/* BOOKINGS */}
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
                          <div className="font-semibold text-primary">{b.full_name}</div>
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

          {/* MESSAGES */}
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
                          <div className="font-semibold text-primary">{m.full_name}</div>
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

          {/* USERS */}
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
                      <TableHead>Role</TableHead>
                      <TableHead>Listings</TableHead>
                      <TableHead>Active</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map(u => (
                      <TableRow key={u.id}>
                        <TableCell className="font-semibold text-primary">{u.name}</TableCell>
                        <TableCell className="text-xs">{u.email}</TableCell>
                        <TableCell>
                          <Badge variant={u.role === 'admin' ? 'accent' : 'secondary'} className="capitalize">
                            {u.role}
                          </Badge>
                        </TableCell>
                        <TableCell>{u.listings_count || 0}</TableCell>
                        <TableCell>
                          <Switch
                            checked={Boolean(u.is_active)}
                            disabled={u.id === user.id}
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
        <span className="text-accent-dark">{icon}</span>
      </div>
      <div className="text-2xl font-bold text-primary">{value}</div>
    </Card>
  );
}
