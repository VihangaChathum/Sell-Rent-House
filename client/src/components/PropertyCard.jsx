import { Link } from 'react-router-dom';
import { Bath, BedDouble, Eye, Heart, MapPin, Maximize2, Sparkles } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export function PropertyCard({ house }) {
  const { formatPrice, t, favoriteIds, toggleFavorite } = useApp();
  const isFav = favoriteIds.has(Number(house.id));
  const thumbnail = house.thumbnail || house.images?.[0]?.image_url || '/images/DALUWAKOTUWA VILLA/1.jpg';
  const isRent = (house.listing_type || 'rent') === 'rent';

  return (
    <Card className="group overflow-hidden border-border/80 bg-white hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col">
      {/* Image Header */}
      <div className="relative aspect-[16/10] overflow-hidden bg-secondary">
        <Link to={`/house-details?id=${house.id}`} className="block h-full w-full">
          <img
            src={thumbnail}
            alt={house.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top-left Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          {house.status === 'rented' ? (
            <Badge variant="destructive">{t('rentedBadge')}</Badge>
          ) : house.status === 'sold' ? (
            <Badge variant="destructive">{t('soldBadge')}</Badge>
          ) : (
            <Badge variant={isRent ? 'default' : 'accent'}>
              {isRent ? t('forRent') : t('forSale')}
            </Badge>
          )}
          {Boolean(house.is_featured) && (
            <Badge variant="accent" className="shadow-sm">
              <Sparkles className="h-3 w-3" />
              {t('featuredBadge')}
            </Badge>
          )}
        </div>

        {/* Top-right Favorite */}
        <button
          type="button"
          onClick={e => {
            e.preventDefault();
            toggleFavorite(house.id);
          }}
          aria-label="Toggle favorite"
          className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-all shadow-sm ${
            isFav
              ? 'bg-red-500 text-white scale-105'
              : 'bg-white/90 text-primary hover:bg-white hover:text-red-500'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
        </button>

        {/* Bottom-left Property Type */}
        <div className="absolute bottom-3 left-3">
          <span className="rounded-md bg-primary-dark/75 backdrop-blur-sm px-2.5 py-1 text-[11px] font-medium text-white">
            {house.property_type || 'House'}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-1.5">
          <span className="flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 text-accent-dark shrink-0" />
            <span className="truncate">{house.location || `${house.city || 'Negombo'}, Sri Lanka`}</span>
          </span>
          {house.views > 0 && (
            <span className="flex items-center gap-1 shrink-0 text-[11px]">
              <Eye className="h-3 w-3" /> {house.views}
            </span>
          )}
        </div>

        <Link to={`/house-details?id=${house.id}`}>
          <h3 className="font-heading text-lg font-semibold text-primary group-hover:text-accent-dark transition-colors line-clamp-1">
            {house.title}
          </h3>
        </Link>

        <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2 flex-1">
          {house.description}
        </p>

        {/* Key Specs */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-secondary/50 px-3 py-2 text-xs font-medium text-primary">
          <div className="flex items-center gap-1.5">
            <BedDouble className="h-3.5 w-3.5 text-accent-dark shrink-0" />
            <span>
              {house.bedrooms || 0} {t('beds')}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Bath className="h-3.5 w-3.5 text-accent-dark shrink-0" />
            <span>
              {house.bathrooms || 0} {t('baths')}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Maximize2 className="h-3.5 w-3.5 text-accent-dark shrink-0" />
            <span>
              {house.house_size ? `${Number(house.house_size).toLocaleString()} ${t('sqft')}` : 'Spacious'}
            </span>
          </div>
        </div>

        {/* Footer Price & CTA */}
        <div className="mt-4 pt-3.5 border-t border-border flex items-center justify-between gap-2">
          <div>
            <div className="text-lg font-bold text-primary leading-tight">
              {formatPrice(house.price, house.currency || 'USD')}
              {isRent && <span className="text-xs font-normal text-muted-foreground"> {t('perMonth')}</span>}
            </div>
            {Boolean(house.price_negotiable) && (
              <span className="text-[11px] font-medium text-emerald-700">{t('negotiable')}</span>
            )}
          </div>
          <Link to={`/house-details?id=${house.id}`}>
            <Button size="sm" variant="default">
              {t('viewDetails')}
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
