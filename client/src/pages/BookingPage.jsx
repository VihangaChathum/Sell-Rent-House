import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Clock, Mail, MapPin, MessageSquare, Phone } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const { user, formatPrice, toast, openAuthModal } = useApp();
  const [houses, setHouses] = useState([]);

  const [booking, setBooking] = useState({
    house_id: searchParams.get('house') || '',
    full_name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    preferred_date: '',
    message: '',
  });
  const [quickMsg, setQuickMsg] = useState({
    full_name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    message: '',
  });
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [submittingMsg, setSubmittingMsg] = useState(false);

  useEffect(() => {
    apiRequest('/houses?limit=50')
      .then(res => setHouses(res.data || []))
      .catch(() => {});
  }, []);

  const handleBooking = async e => {
    e.preventDefault();
    if (!booking.house_id) {
      toast({ title: 'Select a property', description: 'Please choose a property to book.', type: 'error' });
      return;
    }
    setSubmittingBooking(true);
    try {
      await apiRequest('/bookings', { method: 'POST', body: JSON.stringify(booking) });
      toast({ title: 'Booking request submitted!', description: 'We will confirm your visit shortly.' });
      setBooking(prev => ({ ...prev, preferred_date: '', message: '' }));
    } catch (err) {
      toast({ title: 'Booking error', description: err.message, type: 'error' });
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleQuickMessage = async e => {
    e.preventDefault();
    setSubmittingMsg(true);
    try {
      await apiRequest('/messages', { method: 'POST', body: JSON.stringify(quickMsg) });
      toast({ title: 'Message sent!', description: 'Thank you for contacting RentHub.' });
      setQuickMsg(prev => ({ ...prev, message: '' }));
    } catch (err) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    } finally {
      setSubmittingMsg(false);
    }
  };

  return (
    <div className="min-h-screen pb-16">
      <section className="bg-gradient-to-r from-forest-dark via-forest to-primary text-white py-12">
        <div className="container">
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-white">Book a Visit & Contact Us</h1>
          <p className="text-white/75 mt-2 max-w-2xl text-sm sm:text-base">
            Schedule an in-person or virtual viewing of any property, or message our team directly.
          </p>
        </div>
      </section>

      <div className="container mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              Schedule a Property Visit
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!user ? (
              <div className="rounded-xl bg-mint-soft border border-border p-6 text-center space-y-3">
                <p className="text-sm text-muted-foreground">
                  Only signed-in users can book a property visit or submit rent/buy requests.
                </p>
                <Button variant="default" onClick={() => openAuthModal('login')}>
                  Sign In / Register to Book
                </Button>
              </div>
            ) : (
              <form onSubmit={handleBooking} className="space-y-4">
              <div>
                <Label>Select Property *</Label>
                <Select
                  value={String(booking.house_id)}
                  onValueChange={val => setBooking({ ...booking, house_id: val })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="-- Choose a property --" />
                  </SelectTrigger>
                  <SelectContent>
                    {houses.map(h => (
                      <SelectItem key={h.id} value={String(h.id)}>
                        {h.title} — {formatPrice(h.price, h.currency)} ({h.listing_type === 'sale' ? 'Sale' : 'Rent'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="bName">Full Name *</Label>
                  <Input
                    id="bName"
                    required
                    value={booking.full_name}
                    onChange={e => setBooking({ ...booking, full_name: e.target.value })}
                    placeholder="Enter your full name"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="bPhone">Phone Number *</Label>
                  <Input
                    id="bPhone"
                    required
                    value={booking.phone}
                    onChange={e => setBooking({ ...booking, phone: e.target.value })}
                    placeholder="+94 77 XXX XXXX"
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="bEmail">Email Address *</Label>
                  <Input
                    id="bEmail"
                    type="email"
                    required
                    value={booking.email}
                    onChange={e => setBooking({ ...booking, email: e.target.value })}
                    placeholder="your@email.com"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="bDate">Preferred Visit Date</Label>
                  <Input
                    id="bDate"
                    type="date"
                    value={booking.preferred_date}
                    onChange={e => setBooking({ ...booking, preferred_date: e.target.value })}
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="bMessage">Notes or Questions</Label>
                <Textarea
                  id="bMessage"
                  value={booking.message}
                  onChange={e => setBooking({ ...booking, message: e.target.value })}
                  placeholder="Preferred time slot or specific questions..."
                  className="mt-1.5"
                />
              </div>

              <Button type="submit" variant="default" size="lg" className="w-full" disabled={submittingBooking}>
                {submittingBooking ? 'Submitting...' : 'Submit Booking Request'}
              </Button>
            </form>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contact Us</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-forest">Address</div>
                  <div className="text-muted-foreground">42 Beach Road, Negombo, Sri Lanka</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-forest">Phone & WhatsApp</div>
                  <div className="text-muted-foreground">+33 665 206 412 / +94 31 223 4567</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-forest">Email</div>
                  <a href="mailto:vihangachathum@gmail.com" className="text-primary hover:underline">
                    vihangachathum@gmail.com
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-forest">Hours</div>
                  <div className="text-muted-foreground">24/7 Online & Visit Scheduling</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MessageSquare className="h-5 w-5 text-primary" />
                Quick Message
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleQuickMessage} className="space-y-3">
                <Input
                  required
                  value={quickMsg.full_name}
                  onChange={e => setQuickMsg({ ...quickMsg, full_name: e.target.value })}
                  placeholder="Your Name *"
                />
                <Input
                  type="email"
                  required
                  value={quickMsg.email}
                  onChange={e => setQuickMsg({ ...quickMsg, email: e.target.value })}
                  placeholder="Email Address *"
                />
                <Textarea
                  required
                  value={quickMsg.message}
                  onChange={e => setQuickMsg({ ...quickMsg, message: e.target.value })}
                  placeholder="How can we help you? *"
                />
                <Button type="submit" variant="forest" className="w-full" disabled={submittingMsg}>
                  {submittingMsg ? 'Sending...' : 'Send Message'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
