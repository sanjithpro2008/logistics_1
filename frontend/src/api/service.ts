import axios, { AxiosError, AxiosInstance } from 'axios';
import type {
  AdminOverview,
  Analytics,
  AssignmentResult,
  AutoAssignResult,
  AvailabilityResponse,
  FleetLive,
  FleetSummary,
  LoadSuggestions,
  NewTruckInput,
  ReleaseResult,
  ConsolidationGroup,
  CostBreakdown,
  DashboardData,
  ReturnLoad,
  SafetyScreening,
  Shipment,
  Truck,
  TruckMatch,
} from '@/types';
import {
  generateSampleShipments,
  mockAnalytics,
  mockConsolidationGroups,
  mockCostBreakdown,
  mockDashboard,
  mockReturnLoads,
  mockSafetyScreenings,
  mockShipments,
  mockTruckMatches,
  mockTrucks,
} from '@/mock/data';
import { TRUCK_TYPES, cityGeo } from '@/lib/constants';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';
const forceMock = (import.meta.env.VITE_USE_MOCK || 'true') === 'true';

// In-memory store for mock mode so mutations persist across page navigations.
// Trucks registered from a transporter's My profile page are also kept in localStorage, so they survive a reload.
const MOCK_TRUCKS_KEY = 'loadloop.mock.registered-trucks';

function loadRegisteredTrucks(): Truck[] {
  try {
    const raw = window.localStorage.getItem(MOCK_TRUCKS_KEY);
    return raw ? (JSON.parse(raw) as Truck[]) : [];
  } catch {
    return [];
  }
}

function saveRegisteredTrucks(trucks: Truck[]): void {
  try {
    window.localStorage.setItem(MOCK_TRUCKS_KEY, JSON.stringify(trucks));
  } catch {
    // Storage can be blocked; the truck then lasts until the page is reloaded.
  }
}

const mockStore = {
  trucks: [...mockTrucks, ...loadRegisteredTrucks()],
  shipments: [...mockShipments],
  groups: [...mockConsolidationGroups],
  screenings: [...mockSafetyScreenings],
};

export type ApiMode = 'live' | 'mock';

export const apiMode: ApiMode = forceMock ? 'mock' : 'live';

const client: AxiosInstance = axios.create({
  baseURL,
  timeout: 8000,
  headers: { 'Content-Type': 'application/json' },
});

// Show the backend's own error message (e.g. "Truck is already free") instead of "Request failed with status code 409".
client.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; error?: { message?: string } }>) => {
    const body = error.response?.data;
    const message = body?.error?.message ?? body?.message ?? (error.code === 'ERR_NETWORK' ? 'Cannot reach the backend. Is it running on port 8000?' : error.message);
    return Promise.reject(new Error(message));
  },
);

// Optional shared secret for /admin and tracker endpoints (matches ADMIN_API_KEY on the backend). Not real security in a browser bundle.
const adminKey = import.meta.env.VITE_ADMIN_KEY as string | undefined;
const adminHeaders = adminKey ? { 'X-Admin-Key': adminKey } : undefined;

// Simulate async latency so loading states are exercised in mock mode.
const delay = <T>(value: T, ms = 350): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

// ---------- Dashboard ----------
export async function getDashboard(): Promise<DashboardData> {
  if (apiMode === 'mock') return delay(mockDashboard);
  const { data } = await client.get<DashboardData>('/dashboard');
  return data;
}

// ---------- Trucks ----------
export async function getTrucks(): Promise<Truck[]> {
  if (apiMode === 'mock') return delay(mockStore.trucks);
  const { data } = await client.get<Truck[]>('/trucks');
  return data;
}

export async function getTruckMatches(groupId: string): Promise<TruckMatch[]> {
  if (apiMode === 'mock') return delay(mockTruckMatches, 500);
  const { data } = await client.get<TruckMatch[]>('/trucks/matches', { params: { group_id: groupId } });
  return data;
}

// ---------- Shipments ----------
export async function getShipments(): Promise<Shipment[]> {
  if (apiMode === 'mock') return delay(mockStore.shipments);
  const { data } = await client.get<Shipment[]>('/shipments');
  return data;
}

export async function createShipment(payload: Omit<Shipment, 'id' | 'status'>): Promise<Shipment> {
  if (apiMode === 'mock') {
    const id = `SHP-${Math.floor(20000 + Math.random() * 9000)}`;
    const shipment: Shipment = { ...payload, id, status: 'Pending' };
    mockStore.shipments.unshift(shipment);
    return delay(shipment, 450);
  }
  const { data } = await client.post<Shipment>('/shipments', payload);
  return data;
}

/** Reject a waiting request: the backend cancels the shipment (it cannot be cancelled once assigned or moving). */
export async function cancelShipment(id: string): Promise<void> {
  if (apiMode === 'mock') {
    mockStore.shipments = mockStore.shipments.filter((s) => s.id !== id);
    return delay(undefined, 250);
  }
  await client.delete(`/shipments/${id}`, { headers: adminHeaders });
}

export async function generateSimulation(count = 5): Promise<Shipment[]> {
  if (apiMode === 'mock') {
    const fresh = generateSampleShipments(count);
    mockStore.shipments.unshift(...fresh);
    return delay(fresh, 500);
  }
  const { data } = await client.post<Shipment[]>('/simulation/generate', { count });
  return data;
}

// ---------- Consolidation ----------
export async function runConsolidation(): Promise<ConsolidationGroup[]> {
  if (apiMode === 'mock') {
    // Simulate recomputation with slight variation.
    const refreshed = mockStore.groups.map((g) => ({
      ...g,
      estimatedCost: Math.round(g.estimatedCost * (0.95 + Math.random() * 0.1)),
    }));
    mockStore.groups = refreshed;
    return delay(refreshed, 900);
  }
  const { data } = await client.post<ConsolidationGroup[]>('/consolidation/run');
  return data;
}

export async function getConsolidationGroups(): Promise<ConsolidationGroup[]> {
  if (apiMode === 'mock') return delay(mockStore.groups);
  const { data } = await client.get<ConsolidationGroup[]>('/consolidation/groups');
  return data;
}

// ---------- Safety ----------
export async function checkSafety(groupId?: string): Promise<SafetyScreening[]> {
  if (apiMode === 'mock') {
    const result = groupId
      ? mockStore.screenings.filter((s) => s.groupId === groupId)
      : mockStore.screenings;
    return delay(result, 600);
  }
  const { data } = await client.post<SafetyScreening[]>('/safety/check', { group_id: groupId });
  return data;
}

// ---------- Assignments ----------
export async function assignTruck(
  truckId: string,
  groupId: string,
): Promise<AssignmentResult> {
  if (apiMode === 'mock') {
    const ok = Math.random() > 0.1;
    const result: AssignmentResult = {
      success: ok,
      assignmentId: ok ? `ASG-${Math.floor(5000 + Math.random() * 1000)}` : '',
      truckId,
      groupId,
      message: ok
        ? `Truck ${truckId} successfully assigned to group ${groupId}.`
        : `Truck ${truckId} is no longer available. Please select another truck.`,
    };
    return delay(result, 600);
  }
  const { data } = await client.post<AssignmentResult>('/assignments', { truck_id: truckId, group_id: groupId });
  return data;
}

// ---------- Return loads ----------
export async function searchReturnLoads(truckId?: string): Promise<ReturnLoad[]> {
  if (apiMode === 'mock') {
    const result = truckId
      ? mockReturnLoads.filter((r) => r.matchingScore >= 60)
      : mockReturnLoads;
    return delay(result, 650);
  }
  const { data } = await client.post<ReturnLoad[]>('/return-loads/search', { truck_id: truckId });
  return data;
}

// ---------- Costs ----------
export async function getCostBreakdown(groupId: string): Promise<CostBreakdown> {
  if (apiMode === 'mock') return delay({ ...mockCostBreakdown, groupId }, 450);
  const { data } = await client.get<CostBreakdown>(`/costs/${groupId}`);
  return data;
}

// ---------- Live fleet, availability search, admin console ----------
function liveOnly(feature: string): void {
  if (apiMode === 'mock') throw new Error(`${feature} needs the live backend. Set VITE_USE_MOCK=false and start the API.`);
}

function summarizeFleet(trucks: Truck[]): FleetSummary {
  const n = (f: (t: Truck) => boolean) => trucks.filter(f).length;
  return {
    total: trucks.length,
    movingWithShipment: n((t) => t.phase === 'outbound' && !!t.hasCargo),
    movingEmpty: n((t) => t.phase === 'outbound' && !t.hasCargo),
    returningWithShipment: n((t) => t.phase === 'returning' && !!t.hasCargo),
    returningEmpty: n((t) => t.phase === 'returning' && !t.hasCargo),
    parkedFree: n((t) => t.phase === 'idle'),
    loadingOrUnloading: n((t) => t.phase === 'loading' || t.phase === 'unloading'),
    withSpaceToShare: n((t) => !!t.canTakeMoreLoad && (t.phase === 'outbound' || t.phase === 'returning')),
    emptyRuns: n((t) => !!t.emptyRun),
    spaceAvailableKg: trucks.filter((t) => t.canTakeMoreLoad).reduce((a, t) => a + (t.spaceLeftKg ?? 0), 0),
  };
}

// Mock trucks do not carry movement fields, so derive them from status + loaded weight.
function withMovement(t: Truck): Truck {
  const phase = ({ Available: 'idle', Loading: 'loading', Unloading: 'unloading', 'In Transit': 'outbound', Returning: 'returning' } as const)[t.status];
  const hasCargo = t.loadedWeightKg > 0 && t.status !== 'Available';
  const pct = t.totalCapacityKg > 0 ? Math.round((100 * t.remainingCapacityKg) / t.totalCapacityKg) : 0;
  const moving = phase === 'outbound' || phase === 'returning';
  return {
    ...t,
    phase,
    hasCargo,
    isMoving: moving,
    emptyRun: moving && !hasCargo,
    spaceLeftKg: t.remainingCapacityKg,
    spaceLeftPct: pct,
    canTakeMoreLoad: (phase === 'idle' || moving) && pct >= 10,
    movementState:
      phase === 'idle' ? 'Parked - free'
      : phase === 'loading' ? 'Loading shipment'
      : phase === 'unloading' ? 'Unloading shipment'
      : phase === 'outbound' ? (hasCargo ? 'Moving with shipment' : 'Moving empty')
      : hasCargo ? 'Returning with shipment' : 'Returning empty (empty run)',
    opportunity: null,
  };
}

export async function getFleetLive(): Promise<FleetLive> {
  if (apiMode === 'mock') {
    const trucks = mockStore.trucks.map(withMovement);
    return delay({ asOf: new Date().toISOString(), summary: summarizeFleet(trucks), trucks }, 150);
  }
  const { data } = await client.get<FleetLive>('/fleet/live');
  return data;
}

export async function createTruck(payload: NewTruckInput): Promise<Truck> {
  if (apiMode === 'mock') {
    const type = TRUCK_TYPES.find((t) => t.name === payload.truckType) ?? TRUCK_TYPES[1];
    const plateKey = (s?: string) => (s ?? '').replace(/[\s-]+/g, '').toUpperCase();
    if (payload.registrationNumber && mockStore.trucks.some((t) => plateKey(t.registrationNumber) === plateKey(payload.registrationNumber))) {
      throw new Error(`A vehicle with registration ${payload.registrationNumber} is already in the fleet.`);
    }
    const geo = cityGeo(payload.locationName);
    const status = payload.status ?? 'Available';
    const capacityKg = payload.maxWeightKg ?? type.maxWeightKg;
    const loaded = Math.min(payload.loadedWeightKg ?? 0, capacityKg);
    const destination = payload.destination ?? payload.locationName;
    const truck: Truck = {
      id: `TRK-${Date.now().toString(36).toUpperCase().slice(-5)}`,
      driver: payload.driver ?? '',
      location: geo,
      locationName: payload.locationName,
      destination,
      destinationGeo: cityGeo(destination),
      totalCapacityKg: capacityKg,
      loadedWeightKg: loaded,
      remainingCapacityKg: capacityKg - loaded,
      status,
      route: `${payload.locationName} → ${destination}`,
      speedKmh: 0,
      etaHours: 0,
      registrationNumber: payload.registrationNumber,
      company: payload.company,
      model: payload.model,
      totalVolumeM3: payload.maxVolumeM3 ?? type.maxVolumeM3,
      truckType: payload.truckType,
    };
    mockStore.trucks.push(truck);
    saveRegisteredTrucks([...loadRegisteredTrucks(), truck]);
    return delay(truck, 300);
  }
  const { data } = await client.post<Truck>('/trucks', payload);
  return data;
}

export async function searchAvailability(params: { from: string; to?: string; weightKg?: number; volumeM3?: number }): Promise<AvailabilityResponse> {
  liveOnly('Searching for free trucks');
  const { data } = await client.get<AvailabilityResponse>('/availability/search', {
    params: { from: params.from, to: params.to || undefined, weightKg: params.weightKg || undefined, volumeM3: params.volumeM3 || undefined },
  });
  return data;
}

export async function getAdminOverview(): Promise<AdminOverview> {
  liveOnly('The admin console');
  const { data } = await client.get<AdminOverview>('/admin/overview', { headers: adminHeaders });
  return data;
}

export async function getLoadSuggestions(shipmentId: string): Promise<LoadSuggestions> {
  liveOnly('Truck suggestions');
  const { data } = await client.get<LoadSuggestions>(`/admin/loads/${shipmentId}/suggestions`, { headers: adminHeaders });
  return data;
}

export async function adminAssign(truckId: string, shipmentId: string, kind?: 'forward' | 'return'): Promise<{ kind: string; dissolvedGroup: string | null }> {
  liveOnly('Assigning a truck');
  const { data } = await client.post('/admin/assign', { truckId, shipmentId, kind }, { headers: adminHeaders });
  return data;
}

export async function autoAssign(dryRun: boolean): Promise<AutoAssignResult> {
  liveOnly('Auto-assign');
  const { data } = await client.post<AutoAssignResult>('/admin/auto-assign', { dryRun }, { headers: adminHeaders });
  return data;
}

export async function releaseTruck(truckId: string, reason = ''): Promise<ReleaseResult> {
  liveOnly('Releasing a truck');
  const { data } = await client.post<ReleaseResult>(`/admin/trucks/${truckId}/release`, { reason }, { headers: adminHeaders });
  return data;
}

export async function deleteTruck(truckId: string): Promise<void> {
  liveOnly('Removing a truck');
  await client.delete(`/admin/trucks/${truckId}`, { headers: adminHeaders });
}

// ---------- Analytics ----------
export async function getAnalytics(): Promise<Analytics> {
  if (apiMode === 'mock') return delay(mockAnalytics);
  const { data } = await client.get<Analytics>('/analytics');
  return data;
}
