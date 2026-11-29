// Shared domain types for LoadLoop.
// These mirror the expected backend response shapes so mock data and live
// API responses are interchangeable.

export type TruckStatus = 'Available' | 'In Transit' | 'Loading' | 'Unloading' | 'Returning';

export type GeoPoint = {
  lat: number;
  lng: number;
};

export type Truck = {
  id: string;
  driver: string;
  location: GeoPoint;
  locationName: string;
  destination: string;
  destinationGeo: GeoPoint;
  totalCapacityKg: number;
  loadedWeightKg: number;
  remainingCapacityKg: number;
  status: TruckStatus;
  route: string;
  speedKmh: number;
  etaHours: number;
  // Live movement fields (sent by the live backend; optional so mock data still type-checks)
  registrationNumber?: string;
  company?: string;
  model?: string;
  totalVolumeM3?: number;
  truckType?: string;
  tripStatus?: string;
  returnDestination?: string | null;
  phase?: FleetPhase;
  movementState?: string;
  isMoving?: boolean;
  hasCargo?: boolean;
  emptyRun?: boolean;
  cargoOnboardKg?: number;
  spaceLeftKg?: number;
  spaceLeftM3?: number;
  spaceLeftPct?: number;
  canTakeMoreLoad?: boolean;
  opportunity?: string | null;
  activeLoads?: ActiveLoad[];
};

export type CargoCategory =
  | 'General'
  | 'Refrigerated'
  | 'Hazardous'
  | 'Fragile'
  | 'Oversized'
  | 'Liquids'
  | 'Electronics'
  | 'Food';

export type ShipmentStatus =
  | 'Pending'
  | 'Safety Review'
  | 'Approved'
  | 'Consolidated'
  | 'Assigned'
  | 'In Transit'
  | 'Delivered';

export type Shipment = {
  id: string;
  businessName: string;
  cargoName: string;
  category: CargoCategory;
  weightKg: number;
  volumeM3: number;
  pickupLocation: string;
  pickupGeo: GeoPoint;
  destination: string;
  destinationGeo: GeoPoint;
  pickupAt: string;
  deliveryDeadline: string;
  handling: string;
  temperatureRequirements?: string;
  hazardous: boolean;
  unNumber?: string;
  hazardClass?: string;
  packaging?: string;
  urgency?: string;
  slackHours?: number;
  urgencyNote?: string;
  status: ShipmentStatus;
};

export type SafetyResult =
  | 'Approved'
  | 'Conditional'
  | 'Blocked'
  | 'Review Required';

export type SafetyScreening = {
  groupId: string;
  shipmentIds: string[];
  cargoCategories: CargoCategory[];
  result: SafetyResult;
  reason: string;
  handlingConcerns: string[];
  requiredChecks: string[];
  suggestedAction: string;
  compatibilityMatrix?: CompatibilityEntry[];
};

export type CompatibilityEntry = {
  cargoA: CargoCategory;
  cargoB: CargoCategory;
  compatible: boolean;
  note: string;
};

export type ConsolidationGroup = {
  id: string;
  destination: string;
  destinationGeo: GeoPoint;
  shipmentIds: string[];
  shipmentCount: number;
  totalWeightKg: number;
  totalVolumeM3: number;
  route: string;
  estimatedCost: number;
  individualCost: number;
  potentialSavings: number;
  safetyStatus: SafetyResult;
  suggestedTruckId?: string;
  // Live backend only: Recommended | Assigned | Held | Blocked. Only 'Recommended' groups can be assigned.
  status?: string;
};

export type TruckMatch = {
  truckId: string;
  driver: string;
  totalCapacityKg: number;
  loadedWeightKg: number;
  availableCapacityKg: number;
  routeCompatible: boolean;
  detourKm: number;
  deliveryFeasible: boolean;
  estimatedCost: number;
  matchingScore: number;
  matchReasoning: string[];
};

export type ReturnLoad = {
  id: string;
  businessName: string;
  cargoCategory: CargoCategory;
  weightKg: number;
  volumeM3: number;
  pickup: string;
  pickupGeo: GeoPoint;
  destination: string;
  destinationGeo: GeoPoint;
  additionalDistanceKm: number;
  estimatedAdditionalCost: number;
  safetyStatus: SafetyResult;
  matchingScore: number;
};

export type CostAllocation = {
  businessName: string;
  shipmentIds: string[];
  weightSharePct: number;
  individualCost: number;
  sharedCost: number;
  savings: number;
};

export type CostBreakdown = {
  groupId: string;
  destination: string;
  individualCost: number;
  sharedCost: number;
  savings: number;
  savingsPct: number;
  allocations: CostAllocation[];
  distanceKm: number;
  costPerKm: number;
};

export type DashboardMetrics = {
  activeTrucks: number;
  availableLoads: number;
  combinedTrips: number;
  returnLoadsFound: number;
  loadsRequiringSafetyReview: number;
  estimatedSavings: number;
};

export type RecentShipment = {
  id: string;
  businessName: string;
  cargoName: string;
  destination: string;
  status: ShipmentStatus;
  createdAt: string;
};

export type RecentMatch = {
  truckId: string;
  groupId: string;
  destination: string;
  score: number;
  assignedAt: string;
};

export type SafetyAlert = {
  shipmentId: string;
  cargoName: string;
  category: CargoCategory;
  concern: string;
  severity: 'High' | 'Medium' | 'Low';
};

export type DashboardData = {
  metrics: DashboardMetrics;
  recentShipments: RecentShipment[];
  recommendedCombinations: ConsolidationGroup[];
  recentMatches: RecentMatch[];
  safetyAlerts: SafetyAlert[];
  costComparison: { name: string; individual: number; combined: number }[];
  capacityUtilization: { name: string; utilization: number }[];
};

export type AssignmentResult = {
  success: boolean;
  assignmentId: string;
  truckId: string;
  groupId: string;
  message: string;
};

export type FleetPhase = 'idle' | 'loading' | 'unloading' | 'outbound' | 'returning';

export type ActiveLoad = {
  shipmentId: string;
  cargoName: string;
  origin: string;
  destination: string;
  weightKg: number;
  status: string;
  returnLoad: boolean;
};

export type FleetSummary = {
  total: number;
  movingWithShipment: number;
  movingEmpty: number;
  returningWithShipment: number;
  returningEmpty: number;
  parkedFree: number;
  loadingOrUnloading: number;
  withSpaceToShare: number;
  emptyRuns: number;
  spaceAvailableKg: number;
};

export type FleetLive = { asOf: string; summary: FleetSummary; trucks: Truck[] };

export type NewTruckInput = {
  truckType: string;
  locationName: string;
  driver?: string;
  registrationNumber?: string;
  /** Who made the vehicle and which model (from the transporter's My profile). */
  company?: string;
  model?: string;
  /** The driver's own figures. Without them the backend uses the truck class defaults. */
  maxWeightKg?: number;
  maxVolumeM3?: number;
  status?: TruckStatus;
  loadedWeightKg?: number;
  loadedVolumeM3?: number;
  destination?: string;
  returnDestination?: string;
};

export type AvailabilityKind = 'free' | 'empty_return' | 'return_space' | 'on_the_way';

export type AvailabilityResult = {
  truckId: string;
  registrationNumber?: string;
  driver: string;
  truckType: string;
  kind: AvailabilityKind;
  kindLabel: string;
  headline: string;
  detail: string;
  locationName: string;
  goingTo: string;
  spaceLeftKg: number;
  spaceLeftM3: number;
  spaceLeftPct: number;
  maxWeightKg: number;
  distanceToPickupKm: number;
  extraKm: number;
  indicativePrice: number | null;
};

export type AvailabilityResponse = {
  query: { from: string; to: string | null; weightKg: number | null; volumeM3: number | null };
  count: number;
  results: AvailabilityResult[];
  hiddenTooSmall: number;
  hiddenOffRoute: number;
  note: string;
};

export type Urgency = {
  level: 'Critical' | 'High' | 'Normal';
  rank: number;
  slackHours: number;
  hoursToDeadline: number;
  pickupWindowPassed: boolean;
  note: string;
};

export type OpenLoad = {
  id: string;
  businessName: string;
  cargoName: string;
  category: string;
  weightKg: number;
  volumeM3: number;
  origin: string;
  destination: string;
  pickupWindowEnd: string;
  deliveryDeadline: string;
  returnLoad: boolean;
  groupId: string | null;
  status: string;
  urgency: Urgency;
};

export type LoadSuggestion = {
  truckId: string;
  registrationNumber?: string;
  driver: string;
  truckType: string;
  kind: 'forward' | 'return';
  state: string;
  opportunity: string | null;
  spaceLeftKg: number;
  spaceLeftPct: number;
  locationName: string;
  distanceToPickupKm: number;
  extraKm: number;
  estimatedCost: number;
  score: number;
  reason: string;
};

export type LoadSuggestions = {
  shipmentId: string;
  blocked: boolean;
  message: string;
  suggestions: LoadSuggestion[];
  rejectedCount: number;
};

export type AdminOverview = {
  asOf: string;
  summary: FleetSummary & { openLoads: number; criticalLoads: number; highLoads: number; onHold: number };
  loads: OpenLoad[];
  fleet: Truck[];
};

export type AutoAssignItem = {
  shipmentId: string;
  cargoName: string;
  route: string;
  urgency: string;
  outcome: 'proposed' | 'assigned' | 'no_truck' | 'held' | 'failed';
  truckId?: string;
  reason?: string;
  message?: string;
  estimatedCost?: number;
};

export type AutoAssignResult = { dryRun: boolean; counts: Record<string, number>; results: AutoAssignItem[]; note: string };

export type ReleaseResult = { success: boolean; truckId: string; freedShipments: string[]; parked: boolean; message: string };

export type Analytics = {
  totalShipments: number;
  consolidatedTrips: number;
  capacityUtilizationPct: number;
  emptyReturnDistanceKm: number;
  returnLoadsMatched: number;
  estimatedSavings: number;
  averageSavingsPerBusiness: number;
  safetyHolds: number;
  truckMatchingSuccessRatePct: number;
  monthlyTrend: { month: string; shipments: number; savings: number }[];
  utilizationByTruck: { truckId: string; utilization: number }[];
  savingsByCategory: { category: string; savings: number }[];
};
