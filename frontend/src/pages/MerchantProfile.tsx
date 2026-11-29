import { useState } from 'react';
import { AlertCircle, Building2, CheckCircle2, UserRound } from 'lucide-react';
import { Card, CardBody, CardHeader } from '@/components/Card';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { CITY_NAMES } from '@/lib/constants';
import { BUSINESS_TYPES, loadProfile, saveProfile, type MerchantProfile } from '@/lib/profile';

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-navy-800 placeholder-slate-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

const blank: MerchantProfile = {
  name: '',
  phone: '',
  email: '',
  city: 'Coimbatore',
  address: '',
  hasBusiness: false,
  businessName: '',
  businessType: BUSINESS_TYPES[0],
  gst: '',
};

export function MerchantProfilePage() {
  const [saved, setSaved] = useState<MerchantProfile | null>(() => loadProfile());
  const [editing, setEditing] = useState(() => loadProfile() === null);
  const [form, setForm] = useState<MerchantProfile>(() => loadProfile() ?? blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (patch: Partial<MerchantProfile>) => setForm((f) => ({ ...f, ...patch }));

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = 'Enter your full name';
    if (!/^\d{10}$/.test(form.phone.trim())) e.phone = 'Enter a 10-digit phone number';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address';
    if (!form.address.trim()) e.address = 'Enter your address';
    if (form.hasBusiness && !form.businessName.trim()) e.businessName = 'Enter your business name';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    const clean: MerchantProfile = {
      ...form,
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      businessName: form.hasBusiness ? form.businessName.trim() : '',
      businessType: form.hasBusiness ? form.businessType : '',
      gst: form.hasBusiness ? form.gst.trim() : '',
    };
    saveProfile(clean);
    setSaved(clean);
    setForm(clean);
    setEditing(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Profile"
        description="Transporters see these details when you send cargo. Your business name is filled in automatically when you add cargo."
        icon={<UserRound className="h-5 w-5" />}
      />

      {saved && !editing ? (
        <Card>
          <CardHeader
            title={saved.name}
            subtitle={saved.hasBusiness ? `${saved.businessName} · ${saved.businessType}` : 'Individual shipper'}
            icon={<CheckCircle2 className="h-5 w-5" />}
            action={<Button variant="ghost" onClick={() => setEditing(true)}>Edit profile</Button>}
          />
          <CardBody className="grid grid-cols-1 gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            <Row label="Phone" value={saved.phone} />
            <Row label="Email" value={saved.email} />
            <Row label="City" value={saved.city} />
            <Row label="Address" value={saved.address} />
            <Row label="Runs a business" value={saved.hasBusiness ? 'Yes' : 'No'} />
            {saved.hasBusiness && (
              <>
                <Row label="Business name" value={saved.businessName} />
                <Row label="What the business does" value={saved.businessType} />
                <Row label="GST number" value={saved.gst || '—'} />
              </>
            )}
          </CardBody>
        </Card>
      ) : (
        <form onSubmit={save} className="space-y-6">
          <Card>
            <CardHeader title="Your profile" subtitle="Fields marked * are needed" icon={<UserRound className="h-5 w-5" />} />
            <CardBody className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name" required error={errors.name}>
                <input className={inputCls} value={form.name} onChange={(e) => set({ name: e.target.value })} />
              </Field>
              <Field label="Phone number (10 digits)" required error={errors.phone}>
                <input className={inputCls} inputMode="numeric" value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
              </Field>
              <Field label="Email" required error={errors.email}>
                <input type="email" className={inputCls} value={form.email} onChange={(e) => set({ email: e.target.value })} placeholder="you@example.com" />
              </Field>
              <Field label="City" required>
                <select className={inputCls} value={form.city} onChange={(e) => set({ city: e.target.value })}>
                  {CITY_NAMES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Address" required error={errors.address}>
                  <input className={inputCls} value={form.address} onChange={(e) => set({ address: e.target.value })} />
                </Field>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Your business" subtitle="Only if you ship goods for a business" icon={<Building2 className="h-5 w-5" />} />
            <CardBody className="space-y-4">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.hasBusiness}
                  onChange={(e) => set({ hasBusiness: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600"
                />
                I run a business
              </label>
              {form.hasBusiness && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Business name" required error={errors.businessName}>
                    <input className={inputCls} value={form.businessName} onChange={(e) => set({ businessName: e.target.value })} />
                  </Field>
                  <Field label="What does it do?" required>
                    <select className={inputCls} value={form.businessType} onChange={(e) => set({ businessType: e.target.value })}>
                      {BUSINESS_TYPES.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </Field>
                  <Field label="GST number (optional)">
                    <input className={inputCls} value={form.gst} onChange={(e) => set({ gst: e.target.value })} />
                  </Field>
                </div>
              )}
            </CardBody>
          </Card>

          <div className="flex gap-2">
            <Button type="submit">Save profile</Button>
            {saved && <Button type="button" variant="ghost" onClick={() => { setForm(saved); setErrors({}); setEditing(false); }}>Cancel</Button>}
          </div>
        </form>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-t border-slate-100 pt-2">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-navy-800">{value}</span>
    </div>
  );
}

function Field({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-600">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
          <AlertCircle className="h-3 w-3" /> {error}
        </p>
      )}
    </div>
  );
}
