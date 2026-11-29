import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Coins,
  FileText,
  Home,
  ImagePlus,
  Link2,
  MapPin,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiRequest, uploadImages } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

const STEPS = [
  { id: 1, title: 'Basic Info', icon: FileText },
  { id: 2, title: 'Details', icon: Home },
  { id: 3, title: 'Location', icon: MapPin },
  { id: 4, title: 'Pricing', icon: Coins },
  { id: 5, title: 'Images', icon: ImagePlus },
];

const FACILITY_OPTIONS = [
  'Air Conditioning',
  'Garden',
  'Swimming Pool',
  'WiFi Ready',
  '24/7 Security',
  'CCTV',
  'Solar Power',
  'Hot Water',
  'Balcony',
  'Roller Gate',
  'Maid Quarters',
  'Ocean Breeze',
];

export function PostPropertyPage() {
  const { id: editId } = useParams();
  const isEditing = Boolean(editId);
  const { user, authLoading, toast, openAuthModal } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [loadingExisting, setLoadingExisting] = useState(isEditing);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Residential',
    listing_type: 'rent',
    property_type: 'House',
    bedrooms: 3,
    bathrooms: 2,
    floors: 1,
    house_size: 1800,
    land_size: 12,
    furnishing: 'Furnished',
    has_kitchen: true,
    has_parking: true,
    has_water: true,
    has_electricity: true,
    facilities: ['Air Conditioning', 'Garden'],
    district: 'Gampaha',
    city: 'Negombo',
    area: '',
    address: '',
    google_link: '',
    latitude: '',
    longitude: '',
    currency: 'USD',
    price: '',
    advance_payment: '',
    price_negotiable: true,
    images: [],
  });

  useEffect(() => {
    if (!editId) return;
    setLoadingExisting(true);
    apiRequest(`/houses/${editId}?skipView=1`)
      .then(res => {
        const h = res.data;
        setForm({
          title: h.title || '',
          description: h.description || '',
          category: h.category || 'Residential',
          listing_type: h.listing_type || 'rent',
          property_type: h.property_type || 'House',
          bedrooms: h.bedrooms ?? 2,
          bathrooms: h.bathrooms ?? 1,
          floors: h.floors ?? 1,
          house_size: h.house_size ?? 1500,
          land_size: h.land_size ?? 10,
          furnishing: h.furnishing || 'Furnished',
          has_kitchen: Boolean(h.has_kitchen),
          has_parking: Boolean(h.has_parking),
          has_water: Boolean(h.has_water),
          has_electricity: Boolean(h.has_electricity),
          facilities: Array.isArray(h.facilities) ? h.facilities : [],
          district: h.district || 'Gampaha',
          city: h.city || 'Negombo',
          area: h.area || '',
          address: h.address || '',
          google_link: h.google_link || '',
          latitude: h.latitude ?? '',
          longitude: h.longitude ?? '',
          currency: h.currency || 'USD',
          price: h.price ?? '',
          advance_payment: h.advance_payment ?? '',
          price_negotiable: Boolean(h.price_negotiable),
          images: (h.images || []).map(img => ({ url: img.image_url, alt_text: img.alt_text })),
        });
      })
      .catch(err => toast({ title: 'Load error', description: err.message, type: 'error' }))
      .finally(() => setLoadingExisting(false));
  }, [editId, toast]);

  if (authLoading || loadingExisting) {
    return <div className="container py-16 text-center text-muted-foreground">Loading property editor...</div>;
  }

  if (!user) {
    return (
      <div className="container py-16 max-w-lg text-center">
        <Card className="p-8 space-y-4">
          <h1 className="font-heading text-2xl font-bold text-forest">Sign In Required</h1>
          <p className="text-sm text-muted-foreground">
            Please sign in or create an account to publish and manage property listings.
          </p>
          <div className="flex justify-center gap-3">
            <Button variant="outline" onClick={() => openAuthModal('login', '/post-property')}>
              Sign In
            </Button>
            <Button variant="default" onClick={() => openAuthModal('register', '/post-property')}>
              Register
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const toggleFacility = fac => {
    setForm(prev => ({
      ...prev,
      facilities: prev.facilities.includes(fac)
        ? prev.facilities.filter(f => f !== fac)
        : [...prev.facilities, fac],
    }));
  };

  const compressImageFile = file =>
    new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const maxW = 1280;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            blob => resolve(blob ? new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' }) : file),
            'image/jpeg',
            0.78
          );
        };
        img.onerror = () => resolve(file);
        img.src = ev.target.result;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });

  const handleFileUpload = async e => {
    const files = e.target.files;
    if (!files || !files.length) return;
    setUploading(true);
    try {
      const compressed = await Promise.all(Array.from(files).map(compressImageFile));
      const res = await uploadImages(compressed);
      const uploaded = (res.files || []).map(f => ({ url: f.url, alt_text: form.title || 'Property photo' }));
      setForm(prev => ({ ...prev, images: [...prev.images, ...uploaded] }));
      toast({ title: `${uploaded.length} image(s) added!` });
    } catch (err) {
      toast({ title: 'Upload failed', description: err.message, type: 'error' });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    if (!/^https?:\/\/.+/i.test(url) && !url.startsWith('/images/')) {
      toast({ title: 'Invalid image link', description: 'Enter a valid https://... image URL.', type: 'error' });
      return;
    }
    setForm(prev => ({
      ...prev,
      images: [...prev.images, { url, alt_text: form.title || 'Property photo' }],
    }));
    setImageUrlInput('');
    toast({ title: 'Online image link added!' });
  };

  const setCoverImage = idx => {
    setForm(prev => {
      const arr = [...prev.images];
      const [chosen] = arr.splice(idx, 1);
      return { ...prev, images: [chosen, ...arr] };
    });
  };

  const removeImage = idx => {
    setForm(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }));
  };

  const validateStep = currentStep => {
    if (currentStep === 1) {
      if (!form.title || form.title.trim().length < 3) {
        toast({ title: 'Missing Title', description: 'Please enter a property title (min 3 chars).', type: 'error' });
        return false;
      }
      if (!form.description || form.description.trim().length < 10) {
        toast({ title: 'Description Required', description: 'Please describe your property (min 10 chars).', type: 'error' });
        return false;
      }
    }
    if (currentStep === 3) {
      if (!form.district || !form.city) {
        toast({ title: 'Location Required', description: 'Please provide district and city.', type: 'error' });
        return false;
      }
    }
    if (currentStep === 4) {
      if (!form.price || Number(form.price) <= 0) {
        toast({ title: 'Valid Price Required', description: 'Please enter a valid price.', type: 'error' });
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(step)) setStep(s => Math.min(5, s + 1));
  };

  const submitProperty = async (status = 'approved') => {
    if (!validateStep(1) || !validateStep(3) || !validateStep(4)) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        advance_payment: Number(form.advance_payment) || 0,
        status,
      };
      if (isEditing) {
        await apiRequest(`/owner/houses/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast({ title: 'Property updated!', description: 'Your changes are live.' });
      } else {
        await apiRequest('/owner/houses', { method: 'POST', body: JSON.stringify(payload) });
        toast({
          title: status === 'draft' ? 'Saved as draft' : 'Property published!',
          description:
            status === 'draft'
              ? 'You can publish anytime from your dashboard.'
              : 'Your listing is now live on the marketplace.',
        });
      }
      navigate('/dashboard');
    } catch (err) {
      toast({ title: 'Failed to save', description: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen pb-16">
      <section className="bg-gradient-to-r from-forest-dark via-forest to-primary text-white py-10">
        <div className="container">
          <h1 className="font-heading text-3xl font-bold text-white">
            {isEditing ? 'Edit Property Listing' : 'Post Your Property'}
          </h1>
          <p className="text-white/75 mt-1 text-sm">
            Complete the 5 guided steps to showcase your property to buyers and renters.
          </p>
        </div>
      </section>

      <div className="container max-w-4xl mt-8">
        {/* Stepper */}
        <div className="grid grid-cols-5 gap-2 mb-8">
          {STEPS.map(s => {
            const Icon = s.icon;
            const active = s.id === step;
            const completed = s.id < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => (s.id < step ? setStep(s.id) : null)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-2 rounded-xl border p-3 text-xs sm:text-sm font-medium transition ${active
                  ? 'bg-primary text-white border-primary shadow-md'
                  : completed
                    ? 'bg-mint text-primary border-primary/25 cursor-pointer'
                    : 'bg-white text-muted-foreground border-border'
                  }`}
              >
                {completed ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <Icon className="h-4 w-4 shrink-0" />}
                <span className="hidden sm:inline">{s.title}</span>
              </button>
            );
          })}
        </div>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>
              Step {step} of 5 — {STEPS[step - 1].title}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {step === 1 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="pTitle">Property Title *</Label>
                  <Input
                    id="pTitle"
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g., Modern 3-Bedroom Beach Villa in Negombo"
                    className="mt-1.5"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <Label>Listing Purpose *</Label>
                    <Select
                      value={form.listing_type}
                      onValueChange={val => setForm({ ...form, listing_type: val })}
                    >
                      <SelectTrigger className="mt-1.5">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rent">For Rent</SelectItem>
                        <SelectItem value="sale">For Sale</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Property Type *</Label>
                    <Select
                      value={form.property_type}
                      onValueChange={val => setForm({ ...form, property_type: val })}
                    >
                      <SelectTrigger className="mt-1.5">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="House">House</SelectItem>
                        <SelectItem value="Villa">Villa</SelectItem>
                        <SelectItem value="Apartment">Apartment</SelectItem>
                        <SelectItem value="Annex">Annex</SelectItem>
                        <SelectItem value="Commercial">Commercial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Category</Label>
                    <Select value={form.category} onValueChange={val => setForm({ ...form, category: val })}>
                      <SelectTrigger className="mt-1.5">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Residential">Residential</SelectItem>
                        <SelectItem value="Luxury">Luxury</SelectItem>
                        <SelectItem value="Vacation">Vacation</SelectItem>
                        <SelectItem value="Commercial">Commercial</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="pDesc">Property Description *</Label>
                  <Textarea
                    id="pDesc"
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    placeholder="Describe the neighborhood, rooms, interior finishes, nearby schools or beaches..."
                    className="mt-1.5 min-h-[140px]"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <Label>Bedrooms</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.bedrooms}
                      onChange={e => setForm({ ...form, bedrooms: e.target.value })}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label>Bathrooms</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.bathrooms}
                      onChange={e => setForm({ ...form, bathrooms: e.target.value })}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label>Number of Floors</Label>
                    <Input
                      type="number"
                      min="1"
                      value={form.floors}
                      onChange={e => setForm({ ...form, floors: e.target.value })}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label>House Size (sq ft)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.house_size}
                      onChange={e => setForm({ ...form, house_size: e.target.value })}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label>Land Size (perches)</Label>
                    <Input
                      type="number"
                      step="0.5"
                      min="0"
                      value={form.land_size}
                      onChange={e => setForm({ ...form, land_size: e.target.value })}
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label>Furnishing Status</Label>
                    <Select value={form.furnishing} onValueChange={val => setForm({ ...form, furnishing: val })}>
                      <SelectTrigger className="mt-1.5">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Furnished">Furnished</SelectItem>
                        <SelectItem value="Semi-Furnished">Semi-Furnished</SelectItem>
                        <SelectItem value="Unfurnished">Unfurnished</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label className="mb-3 block">Essential Utilities & Parking</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      ['has_parking', 'Private Parking'],
                      ['has_kitchen', 'Modern Kitchen'],
                      ['has_water', '24/7 Water'],
                      ['has_electricity', 'Electricity'],
                    ].map(([key, label]) => (
                      <label key={key} className="flex items-center gap-2 rounded-lg border border-border p-3 cursor-pointer">
                        <Checkbox
                          checked={form[key]}
                          onCheckedChange={checked => setForm({ ...form, [key]: Boolean(checked) })}
                        />
                        <span className="text-sm">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="mb-3 block">Additional Facilities</Label>
                  <div className="flex flex-wrap gap-2">
                    {FACILITY_OPTIONS.map(fac => {
                      const active = form.facilities.includes(fac);
                      return (
                        <button
                          key={fac}
                          type="button"
                          onClick={() => toggleFacility(fac)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${active
                            ? 'bg-primary text-white border-primary'
                            : 'bg-white text-foreground border-border hover:bg-mint-soft'
                            }`}
                        >
                          {active && <Check className="inline h-3 w-3 mr-1" />}
                          {fac}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <Label>District *</Label>
                    <Select value={form.district} onValueChange={val => setForm({ ...form, district: val })}>
                      <SelectTrigger className="mt-1.5">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Gampaha">Gampaha</SelectItem>
                        <SelectItem value="Colombo">Colombo</SelectItem>
                        <SelectItem value="Kandy">Kandy</SelectItem>
                        <SelectItem value="Galle">Galle</SelectItem>
                        <SelectItem value="Kalutara">Kalutara</SelectItem>
                        <SelectItem value="Kurunegala">Kurunegala</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="pCity">City / Town *</Label>
                    <Input
                      id="pCity"
                      value={form.city}
                      onChange={e => setForm({ ...form, city: e.target.value })}
                      placeholder="Negombo"
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="pArea">Area / Neighborhood</Label>
                    <Input
                      id="pArea"
                      value={form.area}
                      onChange={e => setForm({ ...form, area: e.target.value })}
                      placeholder="Kochchikade / Eththukala"
                      className="mt-1.5"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="pAddress">Full Street Address</Label>
                  <Input
                    id="pAddress"
                    value={form.address}
                    onChange={e => setForm({ ...form, address: e.target.value })}
                    placeholder="No. 42, Beach Road, Negombo"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="pGoogle">Google Maps / Profile Link (Optional)</Label>
                  <Input
                    id="pGoogle"
                    value={form.google_link}
                    onChange={e => setForm({ ...form, google_link: e.target.value })}
                    placeholder="https://maps.google.com/..."
                    className="mt-1.5"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="pLat">Latitude (Optional)</Label>
                    <Input
                      id="pLat"
                      value={form.latitude}
                      onChange={e => setForm({ ...form, latitude: e.target.value })}
                      placeholder="7.2008"
                      className="mt-1.5"
                    />
                  </div>
                  <div>
                    <Label htmlFor="pLng">Longitude (Optional)</Label>
                    <Input
                      id="pLng"
                      value={form.longitude}
                      onChange={e => setForm({ ...form, longitude: e.target.value })}
                      placeholder="79.8737"
                      className="mt-1.5"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <Label>Price Currency</Label>
                    <Select value={form.currency} onValueChange={val => setForm({ ...form, currency: val })}>
                      <SelectTrigger className="mt-1.5">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="LKR">LKR (Rs.)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-2">
                    <Label htmlFor="pPrice">
                      {form.listing_type === 'rent' ? 'Monthly Rental Price *' : 'Total Selling Price *'}
                    </Label>
                    <Input
                      id="pPrice"
                      type="number"
                      min="1"
                      value={form.price}
                      onChange={e => setForm({ ...form, price: e.target.value })}
                      placeholder={form.currency === 'USD' ? '950' : '250000'}
                      className="mt-1.5"
                    />
                  </div>
                </div>

                {form.listing_type === 'rent' && (
                  <div>
                    <Label htmlFor="pAdv">Advance / Security Deposit ({form.currency})</Label>
                    <Input
                      id="pAdv"
                      type="number"
                      min="0"
                      value={form.advance_payment}
                      onChange={e => setForm({ ...form, advance_payment: e.target.value })}
                      placeholder="Optional security deposit amount"
                      className="mt-1.5"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between rounded-xl border border-border bg-mint-soft/70 p-4">
                  <div>
                    <div className="font-medium text-sm text-forest">Price Negotiable</div>
                    <div className="text-xs text-muted-foreground">
                      Display a negotiable tag so serious buyers can reach out.
                    </div>
                  </div>
                  <Switch
                    checked={form.price_negotiable}
                    onCheckedChange={checked => setForm({ ...form, price_negotiable: checked })}
                  />
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-6">
                {/* Online Image Link Input */}
                <div className="rounded-xl border border-border bg-white p-4 space-y-2.5">
                  <Label htmlFor="imgUrlInput" className="flex items-center gap-1.5">
                    <Link2 className="h-4 w-4 text-primary" />
                    Add Online Image Link (Recommended for Cloud Hosting)
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="imgUrlInput"
                      type="url"
                      value={imageUrlInput}
                      onChange={e => setImageUrlInput(e.target.value)}
                      placeholder="https://images.unsplash.com/photo-..."
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                    />
                    <Button type="button" variant="default" onClick={handleAddImageUrl} className="shrink-0">
                      Add Link
                    </Button>
                  </div>
                </div>

                {/* File Upload Dropzone */}
                <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-primary/40 bg-mint-soft/50 p-8 text-center cursor-pointer hover:bg-mint-soft transition">
                  <Upload className="h-9 w-9 text-primary mb-2" />
                  <div className="font-semibold text-forest">
                    {uploading ? 'Uploading images...' : 'Click to upload property photos'}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Select up to 10 JPG, PNG, or WebP photos (max 5MB each). First photo becomes the cover.
                  </p>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>

                {form.images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {form.images.map((img, idx) => (
                      <div key={idx} className="relative group rounded-xl overflow-hidden border border-border bg-white">
                        <img src={img.url} alt={`Upload ${idx + 1}`} className="h-36 w-full object-cover" />
                        {idx === 0 && (
                          <Badge variant="accent" className="absolute top-2 left-2">
                            Cover
                          </Badge>
                        )}
                        <div className="p-2 flex items-center justify-between gap-1 bg-white">
                          {idx !== 0 ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs gap-1"
                              onClick={() => setCoverImage(idx)}
                            >
                              <Star className="h-3 w-3 text-accent" /> Make Cover
                            </Button>
                          ) : (
                            <span className="text-[11px] text-muted-foreground px-1">Primary photo</span>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-destructive hover:text-destructive"
                            onClick={() => removeImage(idx)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="rounded-xl border border-border bg-mint-soft/70 p-4 space-y-1 text-sm">
                  <div className="font-semibold text-forest">Ready to publish: {form.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {form.listing_type === 'rent' ? 'For Rent' : 'For Sale'} · {form.property_type} · {form.city},{' '}
                    {form.district} · {form.currency} {Number(form.price || 0).toLocaleString()} · {form.images.length} photo(s)
                  </div>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={step === 1}
                onClick={() => setStep(s => Math.max(1, s - 1))}
                className="gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" /> Previous
              </Button>

              {step < 5 ? (
                <Button type="button" variant="default" onClick={nextStep} className="gap-1.5">
                  Next Step <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={() => submitProperty('draft')}
                  >
                    Save as Draft
                  </Button>
                  <Button
                    type="button"
                    variant="default"
                    disabled={saving}
                    onClick={() => submitProperty('approved')}
                    className="gap-1.5"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Publish Listing'}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
