import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from '@/context/AppContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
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

export default function App() {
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
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin.html" element={<AdminPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </main>
          <Footer />
          <ToastViewport />
        </div>
      </AppProvider>
    </BrowserRouter>
  );
}
