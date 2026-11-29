import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { convertPrice } from '@/lib/currency';
import { useApp } from '@/context/AppContext';
import { PropertyCard } from '@/components/PropertyCard';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pagination } from '@/components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';

const DISTRICTS = ['all', 'Gampaha', 'Colombo', 'Kandy', 'Galle', 'Kalutara', 'Kurunegala'];
const PROPERTY_TYPES = ['all', 'House', 'Villa', 'Apartment', 'Annex', 'Commercial'];
const FURNISHING_OPTS = ['all', 'Furnished', 'Semi-Furnished', 'Unfurnished'];

export function HousesPage() {
  const { t, currency } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [listingType, setListingType] = useState(searchParams.get('listing_type') || 'all');
  const [propertyType, setPropertyType] = useState(searchParams.get('property_type') || 'all');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [district, setDistrict] = useState(searchParams.get('district') || 'all');
  const [bedrooms, setBedrooms] = useState(searchParams.get('bedrooms') || 'all');
  const [furnishing, setFurnishing] = useState(searchParams.get('furnishing') || 'all');
  const [parkingOnly, setParkingOnly] = useState(searchParams.get('parking') === '1');
  const [featuredOnly, setFeaturedOnly] = useState(searchParams.get('featured') === '1');
  const [minPrice, setMinPrice] = useState(searchParams.get('min_price') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10));

  const [houses, setHouses] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync URL query params when navigated from header links
  useEffect(() => {
    setQ(searchParams.get('q') || '');
    setListingType(searchParams.get('listing_type') || 'all');
    setPropertyType(searchParams.get('property_type') || 'all');
    setCategory(searchParams.get('category') || 'all');
    setDistrict(searchParams.get('district') || 'all');
    setFeaturedOnly(searchParams.get('featured') === '1');
    setSort(searchParams.get('sort') || 'newest');
    setPage(parseInt(searchParams.get('page') || '1', 10));
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;
    async function fetchListings() {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        if (q.trim()) qs.set('q', q.trim());
        if (listingType !== 'all') qs.set('listing_type', listingType);
        if (propertyType !== 'all') qs.set('property_type', propertyType);
        if (category !== 'all') qs.set('category', category);
        if (district !== 'all') qs.set('district', district);
        if (bedrooms !== 'all') qs.set('bedrooms', bedrooms);
        if (furnishing !== 'all') qs.set('furnishing', furnishing);
        if (parkingOnly) qs.set('parking', '1');
        if (featuredOnly) qs.set('featured', '1');
        if (minPrice) qs.set('min_price', Math.round(convertPrice(Number(minPrice), currency, 'USD')));
        if (maxPrice) qs.set('max_price', Math.round(convertPrice(Number(maxPrice), currency, 'USD')));
        qs.set('sort', sort);
        qs.set('page', String(page));
        qs.set('limit', '9');

        const res = await apiRequest(`/houses?${qs.toString()}`);
        if (!mounted) return;
        setHouses(res.data || []);
        setPagination(res.pagination || { total: 0, page: 1, totalPages: 1 });
      } catch (err) {
        console.error('Filter load error:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchListings();
    return () => {
      mounted = false;
    };
  }, [q, listingType, propertyType, category, district, bedrooms, furnishing, parkingOnly, featuredOnly, minPrice, maxPrice, sort, page, currency]);

  const resetFilters = () => {
    setQ('');
    setListingType('all');
    setPropertyType('all');
    setCategory('all');
    setDistrict('all');
    setBedrooms('all');
    setFurnishing('all');
    setParkingOnly(false);
    setFeaturedOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  const FilterControls = () => (
    <div className="space-y-5">
      <div>
        <Label className="mb-2 block">Keyword or Location</Label>
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={e => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Negombo, Villa, Beach..."
            className="pl-9"
          />
        </div>
      </div>

      <div>
        <Label className="mb-2 block">Listing Purpose</Label>
        <Select
          value={listingType}
          onValueChange={val => {
            setListingType(val);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Rent & Sale</SelectItem>
            <SelectItem value="rent">{t('forRent')}</SelectItem>
            <SelectItem value="sale">{t('forSale')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="mb-2 block">Property Type</Label>
        <Select
          value={propertyType}
          onValueChange={val => {
            setPropertyType(val);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PROPERTY_TYPES.map(pt => (
              <SelectItem key={pt} value={pt}>
                {pt === 'all' ? t('searchTypeAll') : pt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="mb-2 block">District</Label>
        <Select
          value={district}
          onValueChange={val => {
            setDistrict(val);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DISTRICTS.map(d => (
              <SelectItem key={d} value={d}>
                {d === 'all' ? 'All Districts' : d}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="mb-2 block">Price Range ({currency})</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min="0"
            placeholder="Min"
            value={minPrice}
            onChange={e => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
          />
          <Input
            type="number"
            min="0"
            placeholder="Max"
            value={maxPrice}
            onChange={e => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div>
        <Label className="mb-2 block">Min Bedrooms</Label>
        <Select
          value={bedrooms}
          onValueChange={val => {
            setBedrooms(val);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any</SelectItem>
            <SelectItem value="1">1+ Bedrooms</SelectItem>
            <SelectItem value="2">2+ Bedrooms</SelectItem>
            <SelectItem value="3">3+ Bedrooms</SelectItem>
            <SelectItem value="4">4+ Bedrooms</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label className="mb-2 block">Furnishing</Label>
        <Select
          value={furnishing}
          onValueChange={val => {
            setFurnishing(val);
            setPage(1);
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FURNISHING_OPTS.map(opt => (
              <SelectItem key={opt} value={opt}>
                {opt === 'all' ? 'Any Furnishing' : opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3 pt-1">
        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <Checkbox
            checked={parkingOnly}
            onCheckedChange={checked => {
              setParkingOnly(Boolean(checked));
              setPage(1);
            }}
          />
          <span>Private Parking Available</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <Checkbox
            checked={featuredOnly}
            onCheckedChange={checked => {
              setFeaturedOnly(Boolean(checked));
              setPage(1);
            }}
          />
          <span>Featured Properties Only</span>
        </label>
      </div>

      <Button variant="outline" className="w-full gap-2" onClick={resetFilters}>
        <RotateCcw className="h-4 w-4" />
        {t('clearFilters')}
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Page Header */}
      <section className="bg-gradient-to-r from-primary-dark via-primary to-primary-light text-white py-10">
        <div className="container">
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-white">
            {listingType === 'sale' ? t('navBuy') : listingType === 'rent' ? t('navRent') : t('navFind')}
          </h1>
          <p className="text-white/75 mt-2 text-sm sm:text-base max-w-2xl">
            Browse verified properties across Negombo, Colombo, Kandy, Galle, and Sri Lanka.
          </p>
        </div>
      </section>

      <section className="container py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 rounded-2xl border border-border bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
                <span className="font-heading text-lg font-semibold text-primary flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-accent-dark" />
                  {t('filters')}
                </span>
              </div>
              <FilterControls />
            </div>
          </aside>

          {/* Main Results */}
          <div className="lg:col-span-9">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6 rounded-xl bg-white border border-border p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm" className="lg:hidden gap-1.5">
                      <Filter className="h-4 w-4" />
                      {t('filters')}
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left">
                    <SheetHeader>
                      <SheetTitle>{t('filters')}</SheetTitle>
                    </SheetHeader>
                    <FilterControls />
                  </SheetContent>
                </Sheet>
                <p className="text-sm text-muted-foreground">
                  Showing <span className="font-semibold text-primary">{pagination.total}</span> properties
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground hidden sm:inline">{t('sortBy')}:</span>
                <Select value={sort} onValueChange={val => setSort(val)}>
                  <SelectTrigger className="w-44 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Featured & Newest</SelectItem>
                    <SelectItem value="price_asc">Price: Low to High</SelectItem>
                    <SelectItem value="price_desc">Price: High to Low</SelectItem>
                    <SelectItem value="popular">Most Viewed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <Skeleton key={i} className="h-[390px] rounded-xl" />
                ))}
              </div>
            ) : houses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-white p-14 text-center">
                <h3 className="font-heading text-xl font-semibold text-primary">{t('noResults')}</h3>
                <p className="text-sm text-muted-foreground mt-2">{t('noResultsSub')}</p>
                <Button variant="accent" className="mt-5" onClick={resetFilters}>
                  {t('clearFilters')}
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {houses.map(house => (
                    <PropertyCard key={house.id} house={house} />
                  ))}
                </div>
                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={p => {
                    setPage(p);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
