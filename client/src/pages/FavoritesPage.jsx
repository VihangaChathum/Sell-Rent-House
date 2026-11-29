import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { PropertyCard } from '@/components/PropertyCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export function FavoritesPage() {
  const { user, favoriteIds, t } = useApp();
  const [houses, setHouses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        if (user) {
          const res = await apiRequest('/favorites');
          if (mounted) setHouses(res.data || []);
        } else {
          const res = await apiRequest('/houses?limit=50');
          if (mounted) {
            setHouses((res.data || []).filter(h => favoriteIds.has(Number(h.id))));
          }
        }
      } catch {
        // ignore
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [user, favoriteIds]);

  return (
    <div className="min-h-screen pb-16">
      <section className="bg-forest text-white py-10">
        <div className="container">
          <h1 className="font-heading text-3xl font-bold text-white flex items-center gap-3">
            <Heart className="h-7 w-7 text-primary-light fill-primary-light" />
            {t('navFavorites')}
          </h1>
          <p className="text-white/75 mt-1 text-sm">Properties you have shortlisted to compare and book.</p>
        </div>
      </section>

      <div className="container mt-10">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-96 rounded-xl" />
            ))}
          </div>
        ) : houses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-14 text-center">
            <Heart className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <h2 className="font-heading text-xl font-semibold text-forest">No saved properties yet</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Tap the heart icon on any listing to save it here.
            </p>
            <Link to="/houses">
              <Button variant="default" className="mt-5">
                Explore Properties
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {houses.map(h => (
              <PropertyCard key={h.id} house={h} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
