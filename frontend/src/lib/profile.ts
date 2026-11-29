// Merchant profile, kept in the browser (localStorage) until the backend has an accounts endpoint.
export type MerchantProfile = {
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  hasBusiness: boolean;
  businessName: string;
  businessType: string;
  gst: string;
};

export const BUSINESS_TYPES = [
  'Retail shop',
  'Wholesale',
  'Manufacturing',
  'Farming and food',
  'Textiles',
  'Hardware',
  'Other',
];

const KEY = 'loadloop.merchant.profile';

export function loadProfile(): MerchantProfile | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as MerchantProfile) : null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: MerchantProfile): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // Storage can be blocked (private mode); the profile then lasts only for this page view.
  }
}

/** Name to prefill on a new shipment: the business name if there is one, otherwise the person's name. */
export function profileBusinessName(): string {
  const p = loadProfile();
  if (!p) return '';
  return p.hasBusiness && p.businessName ? p.businessName : p.name;
}
