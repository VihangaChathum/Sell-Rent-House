import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Bath,
  BedDouble,
  Calendar,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  ExternalLink,
  Eye,
  Heart,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  MessageSquare,
  Phone,
  Share2,
  Sofa,
  User,
  Utensils,
  Zap,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { PropertyCard } from '@/components/PropertyCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';

export function HouseDetailsPage() {
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const houseId = paramId || searchParams.get('id') || '1';

  const { user, formatPrice, t, favoriteIds, toggleFavorite, toast, openAuthModal } = useApp();

  const [house, setHouse] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentImg, setCurrentImg] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const [bookingForm, setBookingForm] = useState({
    full_name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    preferred_date: '',
    message: '',
  });
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const [msgForm, setMsgForm] = useState({
    full_name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    message: '',
  });
  const [submittingMsg, setSubmittingMsg] = useState(false);

  useEffect(() => {
    if (user) {
      setBookingForm(prev => ({
        ...prev,
        full_name: prev.full_name || user.name || '',
        phone: prev.phone || user.phone || '',
        email: prev.email || user.email || '',
      }));
      setMsgForm(prev => ({
        ...prev,
        full_name: prev.full_name || user.name || '',
        phone: prev.phone || user.phone || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setCurrentImg(0);
      try {
        const res = await apiRequest(`/houses/${houseId}`);
        if (!mounted) return;
        setHouse(res.data);

        const simRes = await apiRequest(`/houses?limit=4&listing_type=${res.data.listing_type || 'rent'}`);
        if (mounted) {
          setSimilar((simRes.data || []).filter(item => item.id !== res.data.id).slice(0, 3));
        }
      } catch (err) {
        toast({ title: 'Property not found', description: err.message, type: 'error' });
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      mounted = false;
    };
  }, [houseId, toast]);

  if (loading) {
    return (
      <div className="container py-10 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-[420px] w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Skeleton className="h-96 lg:col-span-2 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!house) {
    return (
      <div className="container py-20 text-center">
        <h1 className="font-heading text-3xl font-bold text-forest">Property Not Found</h1>
        <Link to="/houses">
          <Button variant="default" className="mt-6">
            Browse Properties
          </Button>
        </Link>
      </div>
    );
  }

  const images = house.images?.length
    ? house.images
    : [{ image_url: house.thumbnail || '/images/DALUWAKOTUWA VILLA/1.jpg', alt_text: house.title }];

  const isFav = favoriteIds.has(Number(house.id));
  const isRent = (house.listing_type || 'rent') === 'rent';
  const whatsappTarget = (house.owner_phone || '+33665206412').replace(/[^\d+]/g, '');

  const handleBookingSubmit = async e => {
    e.preventDefault();
    setSubmittingBooking(true);
    try {
      await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({ house_id: house.id, ...bookingForm }),
      });
      toast({
        title: 'Visit request sent!',
        description: 'Saved in our system. The property owner will reach out shortly.',
      });
      setBookingForm(prev => ({ ...prev, preferred_date: '', message: '' }));
    } catch (err) {
      toast({ title: 'Booking failed', description: err.message, type: 'error' });
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleMessageSubmit = async e => {
    e.preventDefault();
    setSubmittingMsg(true);
    try {
      await apiRequest('/messages', {
        method: 'POST',
        body: JSON.stringify({ house_id: house.id, ...msgForm }),
      });
      toast({
        title: 'Inquiry sent!',
        description: 'Your message has been delivered to the property owner.',
      });
      setMsgForm(prev => ({ ...prev, message: '' }));
    } catch (err) {
      toast({ title: 'Message failed', description: err.message, type: 'error' });
    } finally {
      setSubmittingMsg(false);
    }
  };

  const openWhatsApp = () => {
    const text = `Hello! I'm interested in "${house.title}" (${formatPrice(house.price, house.currency)}) listed on RentHub.`;
    window.open(`https://wa.me/${whatsappTarget}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({ title: 'Link copied', description: 'Property link copied to clipboard.' });
    } catch {
      toast({ title: 'Share', description: window.location.href, type: 'info' });
    }
  };

  return (
    <div className="min-h-screen pb-16">
      {/* Breadcrumb */}
      <div className="bg-forest text-white py-5">
        <div className="container flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-white/80">
            <Link to="/" className="hover:text-mint">
              {t('navHome')}
            </Link>
            <span>›</span>
            <Link to="/houses" className="hover:text-mint">
              {t('navFind')}
            </Link>
            <span>›</span>
            <span className="text-mint font-medium truncate max-w-[240px]">{house.title}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleFavorite(house.id)}
              className="text-white hover:bg-white/10 hover:text-white gap-1.5"
            >
              <Heart className={`h-4 w-4 ${isFav ? 'fill-destructive text-destructive' : ''}`} />
              {isFav ? 'Saved' : 'Save'}
            </Button>
            <Button variant="ghost" size="sm" onClick={handleShare} className="text-white hover:bg-white/10 hover:text-white gap-1.5">
              <Share2 className="h-4 w-4" />
              Share
            </Button>
          </div>
        </div>
      </div>

      <div className="container mt-8 space-y-8">
        {/* Image Gallery */}
        <div className="space-y-3">
          <div className="relative h-[300px] sm:h-[440px] lg:h-[500px] rounded-2xl overflow-hidden bg-mint-soft shadow-md group">
            <img
              src={images[currentImg]?.image_url}
              alt={images[currentImg]?.alt_text || house.title}
              onClick={() => setLightboxOpen(true)}
              className="h-full w-full object-cover cursor-zoom-in"
            />
            {images.length > 1 && (
              <>
                <button
                  onClick={() => setCurrentImg(prev => (prev - 1 + images.length) % images.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-forest/75 text-white flex items-center justify-center hover:bg-primary transition"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setCurrentImg(prev => (prev + 1) % images.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-forest/75 text-white flex items-center justify-center hover:bg-primary transition"
                  aria-label="Next image"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
            <div className="absolute bottom-3 right-3 rounded-full bg-forest/85 px-3 py-1 text-xs text-white">
              {currentImg + 1} / {images.length}
            </div>
          </div>

          {images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentImg(idx)}
                  className={`relative h-16 w-24 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                    idx === currentImg ? 'border-primary scale-105 shadow' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.image_url} alt={img.alt_text || 'Thumb'} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Detail + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <Card className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <Badge variant={isRent ? 'default' : 'forest'}>{isRent ? t('forRent') : t('forSale')}</Badge>
                <Badge variant="outline">{house.property_type || 'Villa'}</Badge>
                {house.category && <Badge variant="secondary">{house.category}</Badge>}
                {house.status === 'rented' && <Badge variant="destructive">{t('rentedBadge')}</Badge>}
                {house.status === 'sold' && <Badge variant="destructive">{t('soldBadge')}</Badge>}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h1 className="font-heading text-2xl sm:text-4xl font-bold text-forest">{house.title}</h1>
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground mt-2">
                    <MapPin className="h-4 w-4 text-primary shrink-0" />
                    <span>{house.address || house.location}</span>
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <div className="text-2xl sm:text-3xl font-bold text-forest">
                    {formatPrice(house.price, house.currency || 'USD')}
                    {isRent && <span className="text-sm font-normal text-muted-foreground"> {t('perMonth')}</span>}
                  </div>
                  <div className="flex sm:justify-end items-center gap-2 mt-1 text-xs">
                    {Boolean(house.price_negotiable) && (
                      <span className="text-success font-semibold">{t('negotiable')}</span>
                    )}
                    {house.advance_payment > 0 && isRent && (
                      <span className="text-muted-foreground">
                        Advance: {formatPrice(house.advance_payment, house.currency || 'USD')}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" /> {house.views || 0} views
                </span>
                <span>District: {house.district || 'Gampaha'}</span>
                <span>City: {house.city || 'Negombo'}</span>
                {house.area && <span>Area: {house.area}</span>}
              </div>

              <div className="mt-6">
                <h2 className="font-heading text-xl font-semibold text-forest mb-2">Property Description</h2>
                <p className="text-sm sm:text-base text-foreground leading-relaxed whitespace-pre-line">
                  {house.description}
                </p>
              </div>

              {house.google_link && (
                <div className="mt-6">
                  <a href={house.google_link} target="_blank" rel="noreferrer">
                    <Button variant="outline" className="gap-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      View Google Profile & Location
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                </div>
              )}
            </Card>

            {/* Specifications */}
            <Card className="p-6 sm:p-8">
              <h2 className="font-heading text-xl font-semibold text-forest mb-5">Specifications & Utilities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                <SpecTile icon={<BedDouble className="h-5 w-5 text-primary" />} label="Bedrooms" value={`${house.bedrooms || 0}`} />
                <SpecTile icon={<Bath className="h-5 w-5 text-primary" />} label="Bathrooms" value={`${house.bathrooms || 0}`} />
                <SpecTile icon={<Layers className="h-5 w-5 text-primary" />} label="Floors" value={`${house.floors || 1}`} />
                <SpecTile icon={<Maximize2 className="h-5 w-5 text-primary" />} label="House Size" value={house.house_size ? `${house.house_size} sq ft` : '—'} />
                <SpecTile icon={<MapPin className="h-5 w-5 text-primary" />} label="Land Size" value={house.land_size ? `${house.land_size} perches` : 'N/A'} />
                <SpecTile icon={<Sofa className="h-5 w-5 text-primary" />} label="Furnishing" value={house.furnishing || 'Furnished'} />
                <SpecTile icon={<Car className="h-5 w-5 text-primary" />} label="Parking" value={house.has_parking ? 'Available' : 'None'} />
                <SpecTile icon={<Utensils className="h-5 w-5 text-primary" />} label="Kitchen" value={house.has_kitchen ? 'Equipped' : 'Standard'} />
                <SpecTile icon={<Droplets className="h-5 w-5 text-primary" />} label="Water" value={house.has_water ? '24/7 Supply' : 'Standard'} />
                <SpecTile icon={<Zap className="h-5 w-5 text-primary" />} label="Electricity" value={house.has_electricity ? 'Connected' : 'Pending'} />
              </div>

              {house.facilities?.length > 0 && (
                <div className="mt-6 pt-6 border-t border-border">
                  <h3 className="text-sm font-semibold text-forest mb-3">Additional Facilities</h3>
                  <div className="flex flex-wrap gap-2">
                    {house.facilities.map(f => (
                      <Badge key={f} variant="secondary" className="px-3 py-1 text-xs">
                        <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                        {f}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Property Contact
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-full bg-forest text-white flex items-center justify-center font-bold">
                    {(house.owner_name || 'N')[0]}
                  </div>
                  <div>
                    <div className="font-semibold text-forest">{house.owner_name || 'Verified Property Owner'}</div>
                    <div className="text-xs text-muted-foreground">{house.owner_district || house.district || 'Negombo'}, Sri Lanka</div>
                  </div>
                </div>
                {user ? (
                  <Button variant="default" className="w-full gap-2" onClick={openWhatsApp}>
                    <Phone className="h-4 w-4" />
                    {t('whatsappChat')}
                  </Button>
                ) : (
                  <Button variant="default" className="w-full gap-2" onClick={() => openAuthModal('login')}>
                    <Phone className="h-4 w-4" />
                    Sign In to Contact / Rent / Buy
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  {t('bookVisit')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!user ? (
                  <div className="rounded-xl bg-mint-soft border border-border p-4 text-center space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Only signed-in users can book a visit to rent or buy this property.
                    </p>
                    <Button variant="default" className="w-full" onClick={() => openAuthModal('login')}>
                      Sign In / Register to Book
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleBookingSubmit} className="space-y-3">
                    <div>
                      <Label htmlFor="bkName">Full Name *</Label>
                      <Input
                        id="bkName"
                        required
                        value={bookingForm.full_name}
                        onChange={e => setBookingForm({ ...bookingForm, full_name: e.target.value })}
                        placeholder="Your full name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="bkPhone">Phone Number *</Label>
                      <Input
                        id="bkPhone"
                        required
                        value={bookingForm.phone}
                        onChange={e => setBookingForm({ ...bookingForm, phone: e.target.value })}
                        placeholder="+94 77 XXX XXXX"
                      />
                    </div>
                    <div>
                      <Label htmlFor="bkEmail">Email *</Label>
                      <Input
                        id="bkEmail"
                        type="email"
                        required
                        value={bookingForm.email}
                        onChange={e => setBookingForm({ ...bookingForm, email: e.target.value })}
                        placeholder="you@example.com"
                      />
                    </div>
                    <div>
                      <Label htmlFor="bkDate">Preferred Visit Date</Label>
                      <Input
                        id="bkDate"
                        type="date"
                        value={bookingForm.preferred_date}
                        onChange={e => setBookingForm({ ...bookingForm, preferred_date: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="bkMsg">Notes (Optional)</Label>
                      <Textarea
                        id="bkMsg"
                        value={bookingForm.message}
                        onChange={e => setBookingForm({ ...bookingForm, message: e.target.value })}
                        placeholder="Preferred time or questions..."
                        className="min-h-[72px]"
                      />
                    </div>
                    <Button type="submit" variant="default" className="w-full" disabled={submittingBooking}>
                      {submittingBooking ? 'Submitting...' : 'Submit Booking Request'}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  {t('sendInquiry')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!user ? (
                  <div className="rounded-xl bg-mint-soft border border-border p-4 text-center space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Please sign in to send a buy or rent inquiry to the owner.
                    </p>
                    <Button variant="outline" className="w-full" onClick={() => openAuthModal('login')}>
                      Sign In to Inquire
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleMessageSubmit} className="space-y-3">
                    <div>
                      <Label htmlFor="inqName">Full Name *</Label>
                      <Input
                        id="inqName"
                        required
                        value={msgForm.full_name}
                        onChange={e => setMsgForm({ ...msgForm, full_name: e.target.value })}
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="inqEmail">Email *</Label>
                      <Input
                        id="inqEmail"
                        type="email"
                        required
                        value={msgForm.email}
                        onChange={e => setMsgForm({ ...msgForm, email: e.target.value })}
                        placeholder="you@example.com"
                      />
                    </div>
                    <div>
                      <Label htmlFor="inqMsg">Message *</Label>
                      <Textarea
                        id="inqMsg"
                        required
                        value={msgForm.message}
                        onChange={e => setMsgForm({ ...msgForm, message: e.target.value })}
                        placeholder="Ask about availability, terms, or facilities..."
                        className="min-h-[80px]"
                      />
                    </div>
                    <Button type="submit" variant="outline" className="w-full gap-2" disabled={submittingMsg}>
                      <Mail className="h-4 w-4" />
                      {submittingMsg ? 'Sending...' : t('sendInquiry')}
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {similar.length > 0 && (
          <div className="pt-8 border-t border-border">
            <h2 className="font-heading text-2xl font-bold text-forest mb-6">Similar Properties</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {similar.map(item => (
                <PropertyCard key={item.id} house={item} />
              ))}
            </div>
          </div>
        )}
      </div>

      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl p-2 bg-forest-dark border-white/10">
          <img
            src={images[currentImg]?.image_url}
            alt={images[currentImg]?.alt_text || house.title}
            className="w-full max-h-[80vh] object-contain rounded-lg"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SpecTile({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-border bg-mint-soft/70 p-3.5 flex flex-col gap-1">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-sm font-semibold text-forest">{value}</div>
    </div>
  );
}
