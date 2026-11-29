// Requests, offers and trips between merchants and transporters.
// Kept in this browser (localStorage) until the backend has request endpoints, so a merchant and a
// transporter only see each other's actions in the same browser. Nothing here changes the backend fleet.
import { useEffect, useState } from 'react';
import type { Shipment, Truck } from '@/types';

export const STAGES = [
  'Booking confirmed',
  'Arrived at pickup',
  'Pickup confirmed',
  'Delivery started',
  'In transit',
  'Arrived at destination',
  'Delivery completed',
];
export const LAST_STAGE = STAGES.length - 1;
// How far along the route the truck is shown at each stage.
const PROGRESS = [0, 0, 0, 0.1, 0.5, 1, 1];

/** requested: waiting for the transporter. offered: waiting for the merchant. */
export type DealStatus = 'requested' | 'offered' | 'confirmed' | 'rejected' | 'cancelled';

export type Deal = {
  id: string;
  shipmentId?: string;
  merchant: string;
  merchantPhone: string;
  truckId: string;
  driver: string;
  driverPhone: string;
  from: string;
  to: string;
  weightKg: number;
  goods: string;
  price: number | null;
  status: DealStatus;
  startedBy: 'merchant' | 'transporter';
  stage: number;
  /** Set by the admin when the truck on this trip has broken down. Adds a delay until a replacement truck is confirmed. */
  brokenDown?: boolean;
  createdAt: string;
};

export type NewDeal = Omit<Deal, 'id' | 'stage' | 'createdAt'>;

export type TransporterProfile = {
  // Driver details
  name: string;
  phone: string;
  licence: string;
  address?: string;
  // Truck details. truckId is the truck in the live fleet that was created from these details.
  truckId: string;
  /** Full number plate, typed by the driver, e.g. TN38AB1234. */
  plate?: string;
  company?: string;
  model?: string;
  /** Heaviest load the truck can carry, in kg. */
  maxWeightKg?: number;
  /** Load space of the truck, in m³. */
  capacityM3?: number;
  /** True when the body is refrigerated. */
  reefer?: boolean;
  /** City the truck is in when registered. */
  city?: string;
  available?: boolean;
  /** Space the driver says is still free on the truck, in kg. Asked before showing loads to carry. */
  spaceLeftKg?: number;
};

/** Everything a merchant enters about one cargo (same fields as the Add cargo form). */
export type CargoDetails = {
  businessName: string;
  cargoName: string;
  category: string;
  weightKg: number;
  volumeM3: number;
  pickupLocation: string;
  destination: string;
  pickupAt: string;
  deliveryDeadline: string;
  handling: string;
  temperatureRequirements?: string;
  hazardous: boolean;
  unNumber?: string;
  hazardClass?: string;
  packaging?: string;
};

/** A merchant's request to share a truck with other cargo going the same way. */
export type ShareRequest = {
  id: string;
  merchant: string;
  merchantPhone: string;
  cargo: CargoDetails;
  /** Estimated cost of sending this cargo alone vs. sharing a truck, worked out when it was posted. */
  soloCost: number;
  sharedCost: number;
  cancelled?: boolean;
  createdAt: string;
};

/** The cargo details of a backend shipment, in the same shape as a combine request. */
export const shipmentCargo = (s: Shipment): CargoDetails => ({
  businessName: s.businessName,
  cargoName: s.cargoName,
  category: s.category,
  weightKg: s.weightKg,
  volumeM3: s.volumeM3,
  pickupLocation: s.pickupLocation,
  destination: s.destination,
  pickupAt: s.pickupAt,
  deliveryDeadline: s.deliveryDeadline,
  handling: s.handling,
  temperatureRequirements: s.temperatureRequirements,
  hazardous: s.hazardous,
  unNumber: s.unNumber,
  hazardClass: s.hazardClass,
  packaging: s.packaging,
});

const DEALS_KEY = 'loadloop.deals';
const SHARE_KEY = 'loadloop.share-requests';
const POSTED_KEY = 'loadloop.posted';
const TRANSPORTER_KEY = 'loadloop.transporter.profile';
const CHANGED = 'loadloop:portal';

// Used only when the browser refuses to store (private mode, full storage).
const memory = new Map<string, string>();

function read<T>(key: string): T | null {
  try {
    const raw = memory.get(key) ?? window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  const raw = JSON.stringify(value);
  try {
    window.localStorage.setItem(key, raw);
    memory.delete(key);
  } catch {
    memory.set(key, raw);
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Re-reads when this tab or another tab changes the stored value. */
function useStored<T>(load: () => T): T {
  const [value, setValue] = useState<T>(load);
  useEffect(() => {
    const sync = () => setValue(load());
    window.addEventListener(CHANGED, sync);
    window.addEventListener('storage', sync);
    sync();
    return () => {
      window.removeEventListener(CHANGED, sync);
      window.removeEventListener('storage', sync);
    };
  }, [load]);
  return value;
}

export const loadDeals = (): Deal[] => read<Deal[]>(DEALS_KEY) ?? [];
export const useDeals = (): Deal[] => useStored(loadDeals);

export const loadTransporter = (): TransporterProfile | null => read<TransporterProfile>(TRANSPORTER_KEY);
export const useTransporter = (): TransporterProfile | null => useStored(loadTransporter);
export const saveTransporter = (profile: TransporterProfile): void => write(TRANSPORTER_KEY, profile);

/** A transporter's truck counts as available unless they switched it off. */
export const isAvailable = (profile: TransporterProfile | null): boolean => !profile || profile.available !== false;

export function setAvailability(available: boolean): void {
  const me = loadTransporter();
  if (me) saveTransporter({ ...me, available });
}

export function setSpaceLeft(spaceLeftKg: number): void {
  const me = loadTransporter();
  if (me) saveTransporter({ ...me, spaceLeftKg });
}

// ---------- Share (combine) requests ----------

export const loadShareRequests = (): ShareRequest[] => read<ShareRequest[]>(SHARE_KEY) ?? [];
export const useShareRequests = (): ShareRequest[] => useStored(loadShareRequests);

export function createShareRequest(input: Omit<ShareRequest, 'id' | 'createdAt'>): ShareRequest {
  const request: ShareRequest = { ...input, id: `SR-${Date.now().toString(36).toUpperCase()}`, createdAt: new Date().toISOString() };
  write(SHARE_KEY, [request, ...loadShareRequests()]);
  return request;
}

export function cancelShareRequest(id: string): void {
  write(SHARE_KEY, loadShareRequests().map((r) => (r.id === id ? { ...r, cancelled: true } : r)));
  write(DEALS_KEY, loadDeals().map((d): Deal => (d.shipmentId === id && isOpen(d) ? { ...d, status: 'cancelled' } : d)));
}

// ---------- Bidding window ----------

/** Transporters can bid on a request for one day. */
export const BID_WINDOW_MS = 24 * 60 * 60 * 1000;

/** When each Add cargo request was posted in this browser (the backend does not send a created time). */
const loadPosted = (): Record<string, string> => read<Record<string, string>>(POSTED_KEY) ?? {};
export const usePosted = (): Record<string, string> => useStored(loadPosted);
export function markPosted(id: string): void {
  write(POSTED_KEY, { ...loadPosted(), [id]: new Date().toISOString() });
}

/** Starts a fresh one-day bidding window for a request that got no bids. */
export function repost(id: string): void {
  const share = loadShareRequests();
  if (share.some((r) => r.id === id)) {
    write(SHARE_KEY, share.map((r) => (r.id === id ? { ...r, createdAt: new Date().toISOString() } : r)));
  } else {
    markPosted(id);
  }
}

export const bidsFor = (requestId: string, deals: Deal[]): Deal[] =>
  deals
    .filter((d) => d.shipmentId === requestId && d.status === 'offered' && d.price !== null)
    .sort((a, b) => (a.price ?? 0) - (b.price ?? 0));

export const lowestBid = (requestId: string, deals: Deal[]): Deal | undefined => bidsFor(requestId, deals)[0];

/**
 * End of the bidding window in ms. It starts when the request was posted; for older loads with no
 * posted time it starts at the first bid. Null means nobody has bid yet and the start time is unknown.
 */
export function biddingEndsAt(requestId: string, deals: Deal[], postedAt?: string): number | null {
  const posted = postedAt ? Date.parse(postedAt) : NaN;
  if (!Number.isNaN(posted)) return posted + BID_WINDOW_MS;
  const first = deals
    .filter((d) => d.shipmentId === requestId && d.startedBy === 'transporter')
    .map((d) => Date.parse(d.createdAt))
    .filter((t) => !Number.isNaN(t));
  return first.length ? Math.min(...first) + BID_WINDOW_MS : null;
}

/** The confirmed deal for a request, if the merchant has accepted a bid. */
export const acceptedDeal = (requestId: string, deals: Deal[]): Deal | undefined =>
  deals.find((d) => d.shipmentId === requestId && d.status === 'confirmed');

export const isOpen = (d: Deal): boolean => d.status === 'requested' || d.status === 'offered';
export const isActive = (d: Deal): boolean => d.status === 'confirmed' && d.stage < LAST_STAGE;
export const isDone = (d: Deal): boolean => d.status === 'confirmed' && d.stage >= LAST_STAGE;
export const routeProgress = (d: Deal): number => PROGRESS[d.stage] ?? 0;

/** Free space on a truck after the deals already confirmed in this browser. */
export const freeKg = (truck: Truck, deals: Deal[]): number =>
  (truck.spaceLeftKg ?? truck.remainingCapacityKg) -
  deals.filter((d) => d.truckId === truck.id && isActive(d)).reduce((sum, d) => sum + d.weightKg, 0);

/** Returns false when the same request or offer is already open or under way. */
export function createDeal(input: NewDeal): boolean {
  const deals = loadDeals();
  const duplicate = deals.some(
    (d) =>
      (isOpen(d) || isActive(d)) &&
      d.truckId === input.truckId &&
      d.from === input.from &&
      d.to === input.to &&
      d.shipmentId === input.shipmentId,
  );
  if (duplicate) return false;
  const deal: Deal = {
    ...input,
    id: `DL-${Date.now().toString(36).toUpperCase()}`,
    stage: 0,
    createdAt: new Date().toISOString(),
  };
  write(DEALS_KEY, [deal, ...deals]);
  return true;
}

/** Applies a change only if the deal is still in one of the expected states. */
export function changeDeal(id: string, expected: DealStatus[], patch: Partial<Deal>): boolean {
  const deals = loadDeals();
  if (!deals.some((d) => d.id === id && expected.includes(d.status))) return false;
  write(DEALS_KEY, deals.map((d): Deal => (d.id === id ? { ...d, ...patch } : d)));
  return true;
}

/** Merchant accepts an offer. Other open offers for the same shipment are rejected. */
export function confirmDeal(id: string): boolean {
  const deals = loadDeals();
  const chosen = deals.find((d) => d.id === id && d.status === 'offered');
  if (!chosen) return false;
  write(
    DEALS_KEY,
    deals.map((d): Deal => {
      if (d.id === id) return { ...d, status: 'confirmed', stage: 0 };
      if (chosen.shipmentId && d.shipmentId === chosen.shipmentId && isOpen(d)) return { ...d, status: 'rejected' };
      return d;
    }),
  );
  return true;
}

/** Admin reports a breakdown on a trip that is under way. */
export const reportBreakdown = (id: string): boolean => changeDeal(id, ['confirmed'], { brokenDown: true });

/** Admin moves a trip onto another truck and clears the breakdown. */
export const replaceTruck = (id: string, truckId: string, driver: string, driverPhone = ''): boolean =>
  changeDeal(id, ['confirmed'], { truckId, driver, driverPhone, brokenDown: false });

export function advanceDeal(id: string): void {
  write(
    DEALS_KEY,
    loadDeals().map((d): Deal => (d.id === id && isActive(d) ? { ...d, stage: d.stage + 1 } : d)),
  );
}

export function dealStatus(
  d: Deal,
  viewer: 'merchant' | 'transporter' | 'admin',
): { label: string; tone: 'green' | 'amber' | 'red' | 'blue' | 'slate' } {
  if (isDone(d)) return { label: 'Delivered', tone: 'green' };
  if (d.status === 'confirmed') return { label: STAGES[d.stage], tone: 'blue' };
  if (d.status === 'rejected') return { label: 'Rejected', tone: 'red' };
  if (d.status === 'cancelled') return { label: 'Cancelled', tone: 'slate' };
  if (d.status === 'requested')
    return { label: viewer === 'transporter' ? 'Reply needed' : 'Waiting for transporter', tone: 'amber' };
  return { label: viewer === 'merchant' ? 'Offer · your turn' : 'Waiting for merchant', tone: 'amber' };
}
