import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="bg-primary-dark text-white/80 border-t border-white/10">
      <div className="container py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 border border-accent/40 text-xl">
                🏠
              </span>
              <div>
                <h4 className="font-heading text-xl font-bold text-white">
                  Negombo<span className="text-accent">Rentals</span>
                </h4>
                <p className="text-xs text-accent-light">Rent House Marketplace</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-white/70">{t('footerAbout')}</p>
          </div>

          {/* Marketplace Quick Links */}
          <div>
            <h4 className="font-heading text-base font-semibold text-white mb-4">{t('footerQuickLinks')}</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-accent transition-colors">
                  {t('navHome')}
                </Link>
              </li>
              <li>
                <Link to="/houses?listing_type=rent" className="hover:text-accent transition-colors">
                  {t('navRent')}
                </Link>
              </li>
              <li>
                <Link to="/houses?listing_type=sale" className="hover:text-accent transition-colors">
                  {t('navBuy')}
                </Link>
              </li>
              <li>
                <Link to="/houses?property_type=Apartment" className="hover:text-accent transition-colors">
                  {t('secApartments')}
                </Link>
              </li>
              <li>
                <Link to="/post-property" className="hover:text-accent transition-colors">
                  {t('navPostProperty')}
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-accent transition-colors">
                  {t('navAdmin')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Locations */}
          <div>
            <h4 className="font-heading text-base font-semibold text-white mb-4">{t('footerLocations')}</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/houses?q=Negombo" className="hover:text-accent transition-colors">
                  Negombo Houses & Villas
                </Link>
              </li>
              <li>
                <Link to="/houses?q=Colombo" className="hover:text-accent transition-colors">
                  Colombo Luxury Homes
                </Link>
              </li>
              <li>
                <Link to="/houses?q=Kandy" className="hover:text-accent transition-colors">
                  Kandy Hillside Properties
                </Link>
              </li>
              <li>
                <Link to="/houses?q=Galle" className="hover:text-accent transition-colors">
                  Galle Coastal Apartments
                </Link>
              </li>
              <li>
                <Link to="/houses?q=Wattala" className="hover:text-accent transition-colors">
                  Wattala & Gampaha
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading text-base font-semibold text-white mb-4">{t('footerContact')}</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <span>42 Beach Road, Negombo, Sri Lanka</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-accent shrink-0" />
                <a href="tel:+33665206412" className="hover:text-accent transition-colors">
                  +33 665 206 412 / +94 31 223 4567
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-accent shrink-0" />
                <a href="mailto:indrajithhomelk@gmail.com" className="hover:text-accent transition-colors">
                  indrajithhomelk@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-accent shrink-0" />
                <span>24/7 Online & Visit Scheduling</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
          <p>&copy; 2026 NegomboRentals · Rent House. All rights reserved.</p>
          <p>Designed for Sri Lanka Property Seekers & Owners</p>
        </div>
      </div>
    </footer>
  );
}
