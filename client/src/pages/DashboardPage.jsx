import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Calendar,
  CheckCircle2,
  Edit,
  Eye,
  Heart,
  MessageSquare,
  PlusCircle,
  Trash2,
  User,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

export function DashboardPage() {
  const { user, setUser, authLoading, formatPrice, toast } = useApp();
  const navigate = useNavigate();

  const [houses, setHouses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [replyText, setReplyText] = useState({});

  const [profile, setProfile] = useState({
    name: '',
    phone: '',
    district: 'Gampaha',
    bio: '',
  });

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        phone: user.phone || '',
        district: user.district || 'Gampaha',
        bio: user.bio || '',
      });
    }
  }, [user]);

  const isOwnerOrAdmin = user && (user.role === 'owner' || user.role === 'admin');

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (isOwnerOrAdmin) {
        const [hRes, inqRes] = await Promise.all([apiRequest('/owner/houses'), apiRequest('/owner/inquiries')]);
        setHouses(hRes.data || []);
        setBookings(inqRes.data?.bookings || []);
        setMessages(inqRes.data?.messages || []);
      } else {
        const myRes = await apiRequest('/my/inquiries');
        setBookings(myRes.data?.bookings || []);
        setMessages(myRes.data?.messages || []);
      }
    } catch (err) {
      toast({ title: 'Load error', description: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  if (authLoading) return <div className="container py-16 text-center">Loading dashboard...</div>;

  if (!user) {
    return (
      <div className="container py-16 max-w-md text-center">
        <Card className="p-8 space-y-4">
          <h1 className="font-heading text-2xl font-bold text-primary">Sign In Required</h1>
          <p className="text-sm text-muted-foreground">Please sign in to access your dashboard.</p>
          <Link to="/login?redirect=/dashboard">
            <Button variant="accent" className="w-full">
              Go to Login
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const updatePropertyStatus = async (house, newStatus) => {
    try {
      await apiRequest(`/owner/houses/${house.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      toast({ title: `Listing marked as ${newStatus}` });
      fetchData();
    } catch (err) {
      toast({ title: 'Update failed', description: err.message, type: 'error' });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/owner/houses/${deleteTarget.id}`, { method: 'DELETE' });
      toast({ title: 'Property deleted' });
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast({ title: 'Delete failed', description: err.message, type: 'error' });
    }
  };

  const updateBookingStatus = async (id, status) => {
    try {
      await apiRequest(`/owner/bookings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast({ title: 'Booking status updated' });
      fetchData();
    } catch (err) {
      toast({ title: 'Failed', description: err.message, type: 'error' });
    }
  };

  const sendReply = async msgId => {
    const reply = (replyText[msgId] || '').trim();
    if (!reply) return;
    try {
      await apiRequest(`/owner/messages/${msgId}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_read: true, reply }),
      });
      toast({ title: 'Reply saved' });
      setReplyText(prev => ({ ...prev, [msgId]: '' }));
      fetchData();
    } catch (err) {
      toast({ title: 'Failed', description: err.message, type: 'error' });
    }
  };

  const saveProfile = async e => {
    e.preventDefault();
    try {
      const res = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      setUser(res.user);
      toast({ title: 'Profile updated!' });
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    }
  };

  const totalViews = houses.reduce((acc, h) => acc + (h.views || 0), 0);

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <section className="bg-gradient-to-r from-primary-dark via-primary to-primary-light text-white py-10">
        <div className="container flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="accent" className="mb-2 capitalize">
              {user.role} Account
            </Badge>
            <h1 className="font-heading text-3xl font-bold text-white">Welcome, {user.name}</h1>
            <p className="text-white/75 text-sm mt-1">
              {isOwnerOrAdmin
                ? 'Manage your property advertisements, track views, and respond to inquiries.'
                : 'Track your property visit bookings, inquiries, and saved homes.'}
            </p>
          </div>
          {isOwnerOrAdmin && (
            <Button variant="accent" className="gap-2" onClick={() => navigate('/post-property')}>
              <PlusCircle className="h-4 w-4" />
              Post New Property
            </Button>
          )}
        </div>
      </section>

      <div className="container mt-8 space-y-8">
        {/* KPI Row */}
        {isOwnerOrAdmin && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={<Building2 className="h-5 w-5 text-accent-dark" />} label="My Listings" value={houses.length} />
            <StatCard icon={<Eye className="h-5 w-5 text-accent-dark" />} label="Total Views" value={totalViews} />
            <StatCard icon={<Calendar className="h-5 w-5 text-accent-dark" />} label="Visit Requests" value={bookings.length} />
            <StatCard icon={<MessageSquare className="h-5 w-5 text-accent-dark" />} label="Inquiries" value={messages.length} />
          </div>
        )}

        <Tabs defaultValue={isOwnerOrAdmin ? 'listings' : 'inquiries'}>
          <TabsList className="flex-wrap h-auto">
            {isOwnerOrAdmin && <TabsTrigger value="listings">My Listings ({houses.length})</TabsTrigger>}
            <TabsTrigger value="inquiries">Bookings & Inquiries ({bookings.length + messages.length})</TabsTrigger>
            <TabsTrigger value="profile">Profile Settings</TabsTrigger>
          </TabsList>

          {/* MY LISTINGS */}
          {isOwnerOrAdmin && (
            <TabsContent value="listings">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Your Published Properties</CardTitle>
                  <Link to="/post-property">
                    <Button size="sm" variant="accent" className="gap-1.5">
                      <PlusCircle className="h-4 w-4" /> Add Listing
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <p className="text-sm text-muted-foreground py-8 text-center">Loading listings...</p>
                  ) : houses.length === 0 ? (
                    <div className="py-12 text-center space-y-3">
                      <p className="text-muted-foreground text-sm">You haven&apos;t posted any properties yet.</p>
                      <Link to="/post-property">
                        <Button variant="accent">Post Your First Property</Button>
                      </Link>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Property</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Price</TableHead>
                          <TableHead>Views</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {houses.map(h => (
                          <TableRow key={h.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <img
                                  src={h.thumbnail || '/images/DALUWAKOTUWA VILLA/1.jpg'}
                                  alt={h.title}
                                  className="h-12 w-16 rounded-lg object-cover shrink-0 bg-secondary"
                                />
                                <div>
                                  <div className="font-semibold text-primary line-clamp-1">{h.title}</div>
                                  <div className="text-xs text-muted-foreground">{h.location}</div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={h.listing_type === 'sale' ? 'accent' : 'default'}>
                                {h.listing_type === 'sale' ? 'Sale' : 'Rent'}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-semibold">
                              {formatPrice(h.price, h.currency)}
                            </TableCell>
                            <TableCell>{h.views || 0}</TableCell>
                            <TableCell>
                              <Select
                                value={h.status || 'approved'}
                                onValueChange={val => updatePropertyStatus(h, val)}
                              >
                                <SelectTrigger className="w-32 h-8 text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="approved">Active</SelectItem>
                                  <SelectItem value="draft">Draft</SelectItem>
                                  <SelectItem value="rented">Rented</SelectItem>
                                  <SelectItem value="sold">Sold</SelectItem>
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Link to={`/house-details?id=${h.id}`}>
                                  <Button size="icon" variant="ghost" title="View">
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </Link>
                                <Link to={`/post-property/${h.id}`}>
                                  <Button size="icon" variant="ghost" title="Edit">
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                </Link>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="text-destructive hover:text-destructive"
                                  onClick={() => setDeleteTarget(h)}
                                  title="Delete"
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
          )}

          {/* INQUIRIES & BOOKINGS */}
          <TabsContent value="inquiries" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Visit Booking Requests</CardTitle>
              </CardHeader>
              <CardContent>
                {bookings.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">No booking requests yet.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Property</TableHead>
                        <TableHead>Requester</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Preferred Date</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bookings.map(b => (
                        <TableRow key={b.id}>
                          <TableCell className="font-medium text-primary">{b.house_title || 'General'}</TableCell>
                          <TableCell>
                            <div>{b.full_name}</div>
                            {b.message && <div className="text-xs text-muted-foreground line-clamp-1">{b.message}</div>}
                          </TableCell>
                          <TableCell className="text-xs">
                            <div>{b.phone}</div>
                            <div className="text-muted-foreground">{b.email}</div>
                          </TableCell>
                          <TableCell>{b.preferred_date || 'Flexible'}</TableCell>
                          <TableCell>
                            {isOwnerOrAdmin ? (
                              <Select value={b.status || 'pending'} onValueChange={val => updateBookingStatus(b.id, val)}>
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
                            ) : (
                              <Badge variant="secondary" className="capitalize">
                                {b.status || 'pending'}
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Direct Messages</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {messages.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">No messages yet.</p>
                ) : (
                  messages.map(m => (
                    <div key={m.id} className="rounded-xl border border-border p-4 space-y-2 bg-secondary/20">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold text-primary text-sm">
                          {m.full_name} <span className="font-normal text-muted-foreground">({m.email})</span>
                        </div>
                        <Badge variant="outline">{m.house_title || 'General Inquiry'}</Badge>
                      </div>
                      <p className="text-sm text-foreground">{m.message}</p>
                      {m.reply && (
                        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                          <div>
                            <strong>Reply:</strong> {m.reply}
                          </div>
                        </div>
                      )}
                      {isOwnerOrAdmin && !m.reply && (
                        <div className="flex gap-2 pt-1">
                          <Input
                            value={replyText[m.id] || ''}
                            onChange={e => setReplyText({ ...replyText, [m.id]: e.target.value })}
                            placeholder="Write a quick reply note..."
                            className="h-9"
                          />
                          <Button size="sm" onClick={() => sendReply(m.id)}>
                            Save Reply
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* PROFILE */}
          <TabsContent value="profile">
            <Card className="max-w-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-accent-dark" /> Profile Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={saveProfile} className="space-y-4">
                  <div>
                    <Label>Full Name</Label>
                    <Input
                      value={profile.name}
                      onChange={e => setProfile({ ...profile, name: e.target.value })}
                      className="mt-1.5"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Phone</Label>
                      <Input
                        value={profile.phone}
                        onChange={e => setProfile({ ...profile, phone: e.target.value })}
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label>District</Label>
                      <Input
                        value={profile.district}
                        onChange={e => setProfile({ ...profile, district: e.target.value })}
                        className="mt-1.5"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Bio / Agency Info</Label>
                    <Textarea
                      value={profile.bio}
                      onChange={e => setProfile({ ...profile, bio: e.target.value })}
                      className="mt-1.5"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <Link to="/favorites" className="text-sm text-primary hover:underline flex items-center gap-1">
                      <Heart className="h-4 w-4 text-red-500" /> View Saved Properties
                    </Link>
                    <Button type="submit" variant="accent">
                      Save Profile
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Property Listing?</DialogTitle>
            <DialogDescription>
              This will permanently remove <strong>{deleteTarget?.title}</strong> from the marketplace.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete Listing
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <Card className="p-5 flex items-center gap-4">
      <div className="h-11 w-11 rounded-xl bg-secondary flex items-center justify-center shrink-0">{icon}</div>
      <div>
        <div className="text-2xl font-bold text-primary">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </Card>
  );
}
