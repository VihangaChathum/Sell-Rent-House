import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Coins,
  Compass,
  Home,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { convertPrice } from '@/lib/currency';
import { useApp } from '@/context/AppContext';
import { PropertyCard } from '@/components/PropertyCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const POPULAR_LOCATIONS = [
  { name: 'Negombo', district: 'Gampaha', tag: 'Coastal Villas & Family Homes', image: '/images/DALUWAKOTUWA VILLA/1.jpg' },
  { name: 'Colombo', district: 'Colombo', tag: 'Luxury Residences & City Living', image: '/images/PALANGATHURE VILLA/1.jpg' },
  { name: 'Kandy', district: 'Kandy', tag: 'Hillside & Scenic Estates', image: '/images/PALANGATHURE VILLA/3.jpg' },
  { name: 'Galle', district: 'Galle', tag: 'Heritage & Beachfront Stays', image: '/images/KOCHCHIKADE VILLA/1.jpg' },
  { name: 'Wattala', district: 'Gampaha', tag: 'Modern Suburban Apartments', image: '/images/DALUWAKOTUWA VILLA/2.jpg' },
];

export function HomePage() {
  const { t, currency } = useApp();
  const navigate = useNavigate();

  // Search Bar State
  const [listingType, setListingType] = useState('rent');
  const [locationQuery, setLocationQuery] = useState('');
  const [propertyType, setPropertyType] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Marketplace Data
  const [houses, setHouses] = useState([]);
  const [locationCounts, setLocationCounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showcaseTab, setShowcaseTab] = useState('rent');

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        const [housesRes, locRes] = await Promise.all([
          apiRequest('/houses?limit=50&sort=newest'),
          apiRequest('/houses/locations'),
        ]);
        if (!mounted) return;
        setHouses(housesRes.data || []);
        setLocationCounts(locRes.data || []);
      } catch (err) {
        console.error('Homepage load error:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSearch = e => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (listingType) params.set('listing_type', listingType);
    if (locationQuery.trim()) params.set('q', locationQuery.trim());
    if (propertyType !== 'all') params.set('property_type', propertyType);
    if (minPrice) params.set('min_price', Math.round(convertPrice(Number(minPrice), currency, 'USD')));
    if (maxPrice) params.set('max_price', Math.round(convertPrice(Number(maxPrice), currency, 'USD')));
    navigate(`/houses?${params.toString()}`);
  };

  const featuredHouses = houses.filter(h => h.is_featured).slice(0, 3);
  const latestHouses = [...houses].sort((a, b) => b.id - a.id).slice(0, 6);
  const rentHouses = houses.filter(h => h.listing_type === 'rent').slice(0, 3);
  const saleHouses = houses.filter(h => h.listing_type === 'sale').slice(0, 3);
  const apartmentHouses = houses.filter(h => (h.property_type || '').toLowerCase() === 'apartment').slice(0, 3);
  const luxuryHouses = houses.filter(h => (h.category || '').toLowerCase() === 'luxury').slice(0, 3);

  const showcaseMap = {
    rent: rentHouses,
    sale: saleHouses,
    apartments: apartmentHouses,
    luxury: luxuryHouses,
  };

  const getCityCount = cityName => {
    return locationCounts
      .filter(l => (l.city || '').toLowerCase().includes(cityName.toLowerCase()))
      .reduce((acc, item) => acc + (item.count || 0), 0);
  };

  return (
    <div>
      {/* ── Search-Focused Hero Section ─────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-dark via-primary to-primary-light text-white">
        <div
          className="absolute inset-0 opacity-20 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/DALUWAKOTUWA VILLA/1.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-dark via-primary-dark/70 to-primary/60" />

        <div className="container relative z-10 py-14 md:py-20 lg:py-24">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/15 px-4 py-1.5 text-xs sm:text-sm font-medium text-accent-light mb-5">
              <Sparkles className="h-4 w-4 text-accent" />
              <span>{t('heroBadge')}</span>
            </div>

            <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white">
              {t('heroTitle')}
            </h1>
            <p className="mt-4 text-sm sm:text-base md:text-lg text-white/80 max-w-2xl mx-auto leading-relaxed">
              {t('heroDesc')}
            </p>
          </div>

          {/* Marketplace Search Box */}
          <div className="mt-8 max-w-5xl mx-auto rounded-2xl bg-white p-4 sm:p-6 text-foreground shadow-2xl border border-white/20">
            <Tabs value={listingType} onValueChange={setListingType} className="w-full">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <TabsList>
                  <TabsTrigger value="rent">{t('tabRent')}</TabsTrigger>
                  <TabsTrigger value="sale">{t('tabBuy')}</TabsTrigger>
                </TabsList>
                <div className="text-xs text-muted-foreground hidden sm:flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> {houses.length}+ Active Listings
                  </span>
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-accent-dark" /> Direct Owner Contact
                  </span>
                </div>
              </div>

              <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-4 relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={locationQuery}
                    onChange={e => setLocationQuery(e.target.value)}
                    placeholder={t('searchLocationPlaceholder')}
                    className="pl-9"
                  />
                </div>

                <div className="lg:col-span-2">
                  <Select value={propertyType} onValueChange={setPropertyType}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('searchTypeAll')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('searchTypeAll')}</SelectItem>
                      <SelectItem value="House">House</SelectItem>
                      <SelectItem value="Villa">Villa</SelectItem>
                      <SelectItem value="Apartment">Apartment</SelectItem>
                      <SelectItem value="Annex">Annex</SelectItem>
                      <SelectItem value="Commercial">Commercial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="lg:col-span-2">
                  <Input
                    type="number"
                    min="0"
                    value={minPrice}
                    onChange={e => setMinPrice(e.target.value)}
                    placeholder={`${t('searchMinPrice')} (${currency})`}
                  />
                </div>

                <div className="lg:col-span-2">
                  <Input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={e => setMaxPrice(e.target.value)}
                    placeholder={`${t('searchMaxPrice')} (${currency})`}
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-2">
                  <Button type="submit" variant="accent" className="w-full h-10 gap-2 font-semibold">
                    <Search className="h-4 w-4" />
                    <span>{t('searchBtn')}</span>
                  </Button>
                </div>
              </form>
            </Tabs>
          </div>
        </div>
      </section>

      {/* ── Featured Properties ─────────────────────────────────── */}
      <section className="container py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-accent-dark">{t('featuredBadge')}</span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-primary mt-1">{t('secFeatured')}</h2>
            <p className="text-sm text-muted-foreground mt-1">{t('secFeaturedSub')}</p>
          </div>
          <Link to="/houses?featured=1">
            <Button variant="outline" size="sm" className="gap-1.5">
              {t('viewAll')} <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-[410px] rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredHouses.map(house => (
              <PropertyCard key={house.id} house={house} />
            ))}
          </div>
        )}
      </section>

      {/* ── Category Explorer (Rent / Sale / Apartments / Luxury) ── */}
      <section className="bg-white border-y border-border py-14">
        <div className="container">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-accent-dark">Browse by Category</span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-primary mt-1">
                Explore Properties by Type
              </h2>
            </div>

            <Tabs value={showcaseTab} onValueChange={setShowcaseTab}>
              <TabsList className="flex-wrap h-auto">
                <TabsTrigger value="rent">{t('secRent')}</TabsTrigger>
                <TabsTrigger value="sale">{t('secSale')}</TabsTrigger>
                <TabsTrigger value="apartments">{t('secApartments')}</TabsTrigger>
                <TabsTrigger value="luxury">{t('secLuxury')}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(showcaseMap[showcaseTab] || []).map(house => (
              <PropertyCard key={house.id} house={house} />
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link
              to={
                showcaseTab === 'rent'
                  ? '/houses?listing_type=rent'
                  : showcaseTab === 'sale'
                  ? '/houses?listing_type=sale'
                  : showcaseTab === 'apartments'
                  ? '/houses?property_type=Apartment'
                  : '/houses?category=Luxury'
              }
            >
              <Button variant="default" className="gap-2">
                {t('viewAll')} {showcaseTab === 'rent' ? t('secRent') : showcaseTab === 'sale' ? t('secSale') : showcaseTab === 'apartments' ? t('secApartments') : t('secLuxury')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Popular Locations ───────────────────────────────────── */}
      <section className="container py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-accent-dark">Sri Lanka</span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-primary mt-1">{t('secLocations')}</h2>
            <p className="text-sm text-muted-foreground mt-1">{t('secLocationsSub')}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {POPULAR_LOCATIONS.map(loc => {
            const count = getCityCount(loc.name);
            return (
              <Link
                key={loc.name}
                to={`/houses?q=${encodeURIComponent(loc.name)}`}
                className="group relative h-52 rounded-xl overflow-hidden shadow-sm border border-border"
              >
                <img
                  src={loc.image}
                  alt={loc.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary-dark via-primary-dark/40 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-lg font-bold text-white">{loc.name}</h3>
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-primary-dark">
                      {count || 1}+
                    </span>
                  </div>
                  <p className="text-xs text-white/80 mt-0.5 line-clamp-1">{loc.tag}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Latest & Recently Added Properties ──────────────────── */}
      <section className="bg-white border-t border-border py-14">
        <div className="container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-accent-dark">Just Listed</span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-primary mt-1">{t('secLatest')}</h2>
              <p className="text-sm text-muted-foreground mt-1">{t('secLatestSub')}</p>
            </div>
            <Link to="/houses?sort=newest">
              <Button variant="outline" size="sm" className="gap-1.5">
                {t('viewAll')} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {latestHouses.map(house => (
              <PropertyCard key={house.id} house={house} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Why Choose Us ───────────────────────────────────────── */}
      <section className="container py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-accent-dark">Marketplace Advantage</span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-primary mt-1">{t('whyChooseTitle')}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-white p-7 border border-border shadow-sm">
            <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
              <Home className="h-6 w-6 text-accent-dark" />
            </div>
            <h3 className="font-heading text-xl font-semibold text-primary">{t('why1Title')}</h3>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{t('why1Desc')}</p>
          </div>

          <div className="rounded-2xl bg-white p-7 border border-border shadow-sm">
            <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
              <Coins className="h-6 w-6 text-accent-dark" />
            </div>
            <h3 className="font-heading text-xl font-semibold text-primary">{t('why2Title')}</h3>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{t('why2Desc')}</p>
          </div>

          <div className="rounded-2xl bg-white p-7 border border-border shadow-sm">
            <div className="h-12 w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
              <Compass className="h-6 w-6 text-accent-dark" />
            </div>
            <h3 className="font-heading text-xl font-semibold text-primary">{t('why3Title')}</h3>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{t('why3Desc')}</p>
          </div>
        </div>
      </section>

      {/* ── CTA Banner ──────────────────────────────────────────── */}
      <section className="bg-gradient-to-r from-primary-dark via-primary to-primary-light text-white py-14">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="max-w-xl text-center md:text-left">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white">{t('ctaTitle')}</h2>
            <p className="text-white/80 mt-2 text-sm sm:text-base">{t('ctaDesc')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/houses">
              <Button variant="outline" size="lg" className="bg-white/10 border-white/25 text-white hover:bg-white/20">
                {t('ctaBrowse')}
              </Button>
            </Link>
            <Link to="/post-property">
              <Button variant="accent" size="lg" className="gap-2">
                <Building2 className="h-5 w-5" />
                {t('ctaPost')}
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
