import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from '@/context/AppContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AuthDialog } from '@/components/AuthDialog';
import { ToastViewport } from '@/components/ToastViewport';
import { HomePage } from '@/pages/HomePage';
import { HousesPage } from '@/pages/HousesPage';
import { HouseDetailsPage } from '@/pages/HouseDetailsPage';
import { BookingPage } from '@/pages/BookingPage';
import { FavoritesPage } from '@/pages/FavoritesPage';
import { LoginPage, RegisterPage } from '@/pages/AuthPages';
import { PostPropertyPage } from '@/pages/PostPropertyPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { AdminPage } from '@/pages/AdminPage';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

function AdminMovedNotice() {
  const adminUrl = `${window.location.protocol}//${window.location.hostname}:4000`;
  return (
    <div className="container py-20 max-w-md text-center">
      <Card className="p-8 space-y-4">
        <h1 className="font-heading text-2xl font-bold text-forest">Separate Admin Panel</h1>
        <p className="text-sm text-muted-foreground">
          For security, the Admin Control Center runs on its own separate port and login.
        </p>
        <a href={adminUrl}>
          <Button variant="default" className="w-full">
            Open Admin Panel ({adminUrl})
          </Button>
        </a>
      </Card>
    </div>
  );
}

export default function App() {
  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const isAdminMode =
    typeof window !== 'undefined' &&
    (window.location.port === '4000' ||
      (!isLocalHost && (window.location.pathname === '/admin' || window.location.pathname === '/admin.html')));

  if (isAdminMode) {
    return (
      <BrowserRouter>
        <AppProvider>
          <AdminPage />
          <ToastViewport />
        </AppProvider>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <AppProvider>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/index.html" element={<HomePage />} />
              <Route path="/houses" element={<HousesPage />} />
              <Route path="/houses.html" element={<HousesPage />} />
              <Route path="/house-details" element={<HouseDetailsPage />} />
              <Route path="/house-details.html" element={<HouseDetailsPage />} />
              <Route path="/property/:id" element={<HouseDetailsPage />} />
              <Route path="/booking" element={<BookingPage />} />
              <Route path="/booking.html" element={<BookingPage />} />
              <Route path="/favorites" element={<FavoritesPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/post-property" element={<PostPropertyPage />} />
              <Route path="/post-property/:id" element={<PostPropertyPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/admin" element={<AdminMovedNotice />} />
              <Route path="/admin.html" element={<AdminMovedNotice />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </main>
          <Footer />
          <AuthDialog />
          <ToastViewport />
        </div>
      </AppProvider>
    </BrowserRouter>
  );
}
