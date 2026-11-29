import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="bg-gradient-to-br from-forest-dark via-forest to-primary-dark text-white/85 border-t border-primary/30">
      <div className="container py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 border border-white/25 text-xl">
                🏠
              </span>
              <div>
                <h4 className="font-heading text-xl font-bold text-white">
                  Rent<span className="text-mint">Hub</span>
                </h4>
                <p className="text-xs text-mint">{t('brandSub')}</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-white/75">{t('footerAbout')}</p>
          </div>

          {/* Marketplace Quick Links */}
          <div>
            <h4 className="font-heading text-base font-semibold text-white mb-4">{t('footerQuickLinks')}</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-mint transition-colors">
                  {t('navHome')}
                </Link>
              </li>
              <li>
                <Link to="/houses?listing_type=rent" className="hover:text-mint transition-colors">
                  {t('navRent')}
                </Link>
              </li>
              <li>
                <Link to="/houses?listing_type=sale" className="hover:text-mint transition-colors">
                  {t('navBuy')}
                </Link>
              </li>
              <li>
                <Link to="/houses?property_type=Apartment" className="hover:text-mint transition-colors">
                  {t('secApartments')}
                </Link>
              </li>
              <li>
                <Link to="/post-property" className="hover:text-mint transition-colors">
                  {t('navPostProperty')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Locations */}
          <div>
            <h4 className="font-heading text-base font-semibold text-white mb-4">{t('footerLocations')}</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/houses?q=Colombo" className="hover:text-mint transition-colors">
                  Colombo Luxury Homes
                </Link>
              </li>
              <li>
                <Link to="/houses?q=Kandy" className="hover:text-mint transition-colors">
                  Kandy Hillside Properties
                </Link>
              </li>
              <li>
                <Link to="/houses?q=Galle" className="hover:text-mint transition-colors">
                  Galle Coastal Apartments
                </Link>
              </li>
              <li>
                <Link to="/houses?q=Wattala" className="hover:text-mint transition-colors">
                  Wattala & Gampaha
                </Link>
              </li>
              <li>
                <Link to="/houses" className="hover:text-mint transition-colors">
                  All Sri Lanka Listings
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Us */}
          <div>
            <h4 className="font-heading text-base font-semibold text-white mb-4">{t('footerContact')}</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-mint shrink-0 mt-0.5" />
                <span>42 Beach Road, Negombo, Sri Lanka</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-mint shrink-0" />
                <a href="tel:+33665206412" className="hover:text-mint transition-colors">
                  +33 665 206 412 / +94 31 223 4567
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-mint shrink-0" />
                <a href="mailto:vihangachathum@gmail.com" className="hover:text-mint transition-colors">
                  vihangachathum@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-mint shrink-0" />
                <span>24/7 Online & Visit Scheduling</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
          <p>&copy; 2026 RentHub. All rights reserved.</p>
          <p>Designed for Sri Lanka Property Seekers & Owners</p>
        </div>
      </div>
    </footer>
  );
}
