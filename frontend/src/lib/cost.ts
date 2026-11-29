// Quick cost estimate for one cargo, using the same illustrative rate card as the backend
// (backend/app/core/constants.py VEHICLE_TYPES and services/cost_engine.py). Not market quotes.
import { cityDistanceKm } from '@/lib/constants';

type Vehicle = { name: string; maxWeightKg: number; maxVolumeM3: number; baseCost: number; costPerKm: number; reefer: boolean };

const VEHICLES: Vehicle[] = [
  { name: 'Mini Truck', maxWeightKg: 1500, maxVolumeM3: 9, baseCost: 800, costPerKm: 14, reefer: false },
  { name: 'LCV', maxWeightKg: 3500, maxVolumeM3: 18, baseCost: 1200, costPerKm: 18, reefer: false },
  { name: 'Medium Truck', maxWeightKg: 9000, maxVolumeM3: 35, baseCost: 1800, costPerKm: 24, reefer: false },
  { name: 'Heavy Truck', maxWeightKg: 16000, maxVolumeM3: 55, baseCost: 2500, costPerKm: 32, reefer: false },
  { name: 'Reefer Truck', maxWeightKg: 6000, maxVolumeM3: 24, baseCost: 2200, costPerKm: 34, reefer: true },
];

const HANDLING_PER_SHIPMENT = 250;
/** Same split as the backend: 70% by weight, 30% by volume. */
const WEIGHT_FACTOR = 0.7;

export type CostEstimate = {
  distanceKm: number;
  soloVehicle: string;
  sharedVehicle: string;
  soloCost: number;
  sharedCost: number;
  savings: number;
  savingsPct: number;
  /** Share of the shared truck this cargo fills (by weight and volume), 0 to 100. */
  sharePct: number;
  /** Cost of the whole shared truck for the trip, before it is split. */
  sharedTruckCost: number;
};

const needsCold = (c: { category: string; temperatureRequirements?: string }) =>
  c.category === 'Refrigerated' || c.category === 'Food' || !!c.temperatureRequirements?.trim();

function smallestFit(weightKg: number, volumeM3: number, reefer: boolean): Vehicle {
  const fits = VEHICLES.filter((v) => v.reefer === reefer && weightKg <= v.maxWeightKg && volumeM3 <= v.maxVolumeM3);
  return fits.sort((a, b) => a.maxWeightKg - b.maxWeightKg)[0] ?? VEHICLES.find((v) => v.reefer === reefer && v.name !== 'Mini Truck')!;
}

const tripCost = (v: Vehicle, km: number) => v.baseCost + v.costPerKm * km;

/**
 * Alone: the smallest truck that fits, paid in full.
 * Shared: a bigger truck going the same way, split by this cargo's share of its weight and volume.
 */
export function estimateCost(c: {
  weightKg: number;
  volumeM3: number;
  pickupLocation: string;
  destination: string;
  category: string;
  temperatureRequirements?: string;
}): CostEstimate | null {
  if (!(c.weightKg > 0) || !(c.volumeM3 > 0) || !c.pickupLocation || !c.destination || c.pickupLocation === c.destination) return null;
  const km = cityDistanceKm(c.pickupLocation, c.destination);
  const cold = needsCold(c);

  const solo = smallestFit(c.weightKg, c.volumeM3, cold);
  const soloCost = tripCost(solo, km) + HANDLING_PER_SHIPMENT;

  const pool = cold ? VEHICLES.find((v) => v.name === 'Reefer Truck')! : smallestFit(Math.max(c.weightKg, 9000), Math.max(c.volumeM3, 35), false);
  const share = Math.min(1, WEIGHT_FACTOR * (c.weightKg / pool.maxWeightKg) + (1 - WEIGHT_FACTOR) * (c.volumeM3 / pool.maxVolumeM3));
  const sharedCost = Math.min(soloCost, share * tripCost(pool, km) + HANDLING_PER_SHIPMENT);

  const savings = soloCost - sharedCost;
  return {
    distanceKm: Math.round(km),
    soloVehicle: solo.name,
    sharedVehicle: pool.name,
    soloCost: Math.round(soloCost),
    sharedCost: Math.round(sharedCost),
    savings: Math.round(savings),
    savingsPct: soloCost > 0 ? Math.round((100 * savings) / soloCost) : 0,
    sharePct: Math.round(share * 100),
    sharedTruckCost: Math.round(tripCost(pool, km)),
  };
}
