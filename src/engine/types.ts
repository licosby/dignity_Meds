import type { AppLanguage } from './i18n';

export type ActiveScreen =
  | 'HOME_DASHBOARD'
  | 'DOSING_VIEW'
  | 'SCHEDULE_VIEW'
  | 'PRN_VIEW'
  | 'INVENTORY_EHR_VIEW'
  | 'PATIENT_SETUP_VIEW'
  | 'REFILL_MODAL';

export type CarouselLockState = 'LOCKED' | 'UNLOCKED_EMPTY' | 'UNLOCKED_AUTH';
export type RefillMode = 'PRE_PACK_RFID' | 'CAREGIVER_PIN' | 'OPEN_ACCESS';
export type OpticalSensorState = 'IDLE' | 'INSPECTING_WELL' | 'DOSE_VERIFIED' | 'MISMATCH_ALERT';
export type TrayWeightSensorState = 'CUP_PRESENT' | 'CUP_REMOVED' | 'EMPTY';
export type ChassisLightRingState = 'OFF' | 'GENTLE_PULSE_BLUE' | 'SOLID_GREEN' | 'AMBER_CAUTION';

export type SkipRiskLevel = 'LOW' | 'MODERATE' | 'CRITICAL';
export type DoseStatus =
  | 'DUE_NOW'
  | 'DISPENSING'
  | 'CUP_READY'
  | 'AWAITING_CONFIRMATION'
  | 'TAKEN'
  | 'UPCOMING'
  | 'MISSED';
export type ScheduleMode = 'EPIC_MYCHART_EHR' | 'MANUAL_SETUP';
export type PharmacyPartner = 'Walgreens' | 'CVS';

export interface HardwareState {
  carousel_lock: CarouselLockState;
  refill_mode: RefillMode;
  optical_sensor: OpticalSensorState;
  tray_weight_sensor: TrayWeightSensorState;
  chassis_light_ring: ChassisLightRingState;
}

export interface ScheduledMedication {
  id: string;
  name: string;
  dose: string;
  drugType: 'RX' | 'OTC';
  scheduledTimeLabel: string; // e.g., "8:00 AM"
  scheduledMinutes: number; // minutes from midnight, e.g., 480
  safeWindowEndLabel: string; // e.g., "9:30 AM"
  safeWindowEndMinutes: number; // e.g., 570
  foodRule: 'Take with Food' | 'Empty Stomach' | 'With or Without Food';
  instructions: string[];
  whyTakeIt: string;
  skipRiskLevel: SkipRiskLevel;
  skipRiskExplanation: string;
  status: DoseStatus;
  lastDoseLabel: string;
  takenAtLabel?: string;
  dosesLeft: number;
  maxCapacity: number; // monthly supply capacity (30-day supply)
  refillsRemaining: number;
  refillOrdered?: {
    pharmacy: PharmacyPartner;
    orderId: string;
    orderedAt: string;
  };
  myChartRefillRequested?: {
    requestId: string;
    sentAt: string;
    portalLabel: string;
  };
  pcpRenewalRequested?: {
    doctorName: string;
    sentAt: string;
    message: string;
  };
  pillVisual: {
    shape: 'oval' | 'round' | 'capsule';
    colorHex: string;
    imprint: string;
  };
  assignedSlots: number[]; // slots in 28-dose carousel (1..28)
}

export interface PrnMedication {
  id: string;
  name: string;
  dose: string;
  drugType: 'RX' | 'OTC';
  purpose: string;
  intervalHours: number;
  lastTakenMinutes: number | null; // minutes from midnight, null if never taken today
  safetyNote: string;
  comfortTip: string;
  dosesLeft: number;
  maxCapacity: number;
}

export type CaregiverAlertType = 'MISSED_DOSE' | 'LOW_SUPPLY';

export interface CaregiverNotificationPayload {
  id: string;
  timestamp: string;
  recipient: {
    name: string;
    relationship: string;
    device_channel: string;
  };
  alert_type: CaregiverAlertType;
  severity: 'HIGH' | 'MODERATE';
  patient_name: string;
  medication: {
    id: string;
    name: string;
    dose: string;
    skip_risk_level?: SkipRiskLevel;
    doses_remaining?: number;
  };
  push_notification: {
    title: string;
    body: string;
    category: 'DIGNITYMEDS_MISSED_DOSE' | 'DIGNITYMEDS_LOW_SUPPLY';
    suggested_action: string;
  };
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
}

export interface ComfortReminder {
  id: string;
  label: string;
  active: boolean;
}

export type MedicationHistoryOutcome = 'DISPENSED' | 'MISSED';
export type MedicationHistoryCategory = 'SCHEDULED' | 'PRN';

export interface MedicationHistoryEntry {
  id: string;
  daysAgo: number;
  dateLabel: string;
  timeLabel: string;
  sortMinutes: number;
  medicationId: string;
  medicationName: string;
  dose: string;
  category: MedicationHistoryCategory;
  outcome: MedicationHistoryOutcome;
  note: string;
  skipRiskLevel?: SkipRiskLevel;
}

export interface TabletDisplayStateJson {
  active_screen: 'DOSING_VIEW' | 'INVENTORY_EHR_VIEW' | 'REFILL_MODAL';
  header: {
    greeting: string;
    time: string;
    privacy_mode: 'LOCAL_EDGE_ACTIVE';
  };
  active_medication: {
    name: string;
    dose: string;
    food_rule: string;
    why_take_it: string;
    skip_risk_level: SkipRiskLevel;
    skip_risk_explanation: string;
  };
  prn_guard: {
    med_name: string;
    last_taken: string;
    is_locked: boolean;
    cooldown_remaining: string;
    explanation: string;
  };
  inventory: {
    doses_left: number;
    refill_alert_active: boolean;
  };
  hardware_status: {
    carousel_solenoid: 'LOCKED' | 'UNLOCKED';
    chassis_led: 'OFF' | 'PULSE_BLUE' | 'SOLID_GREEN' | 'AMBER';
    optical_verified: boolean;
  };
  hardware_sensors: HardwareState;
  caregiver_notifications: CaregiverNotificationPayload[];
}

export interface HmiState {
  patientName: string;
  patientFirstName: string;
  caregiverName: string;
  caregiverRelationship: string;
  pcpName: string;
  stationMinutes: number; // e.g., 480 = 8:00 AM
  activeScreen: ActiveScreen;
  previousScreen: Exclude<ActiveScreen, 'REFILL_MODAL'>;
  selectedScheduledMedId: string;
  selectedPrnMedId: string;
  refillTargetMedId: string;
  dispensingMedId: string | null;
  dispensingMedIds: string[];
  cupMedId: string | null;
  cupMedIds: string[];
  cupMedType: 'SCHEDULED' | 'PRN' | null;
  awaitingTakeConfirmMedId: string | null;
  awaitingTakeConfirmMedIds: string[];
  awaitingTakeConfirmMedType: 'SCHEDULED' | 'PRN' | null;
  nudgeSnoozed: boolean;
  lastCupTakenMessage: string | null;
  scheduleMode: ScheduleMode;
  lastEhrSyncLabel: string;
  selectedPharmacy: PharmacyPartner;
  hardware: HardwareState;
  scheduledMeds: ScheduledMedication[];
  prnMeds: PrnMedication[];
  medicationHistory: MedicationHistoryEntry[];
  caregiverNotifications: CaregiverNotificationPayload[];
  comfortReminders: ComfortReminder[];
  simulateNextOpticalMismatch: boolean;
  language: AppLanguage;
  patientSetup: PatientSetupState;
  hardwareTelemetry: HardwareTelemetryState;
  refillSession: {
    pinAuthorized: boolean;
    pinError: string | null;
    pushStatus: 'IDLE' | 'SENT' | 'APPROVED';
    rfidScanResult: {
      verified: boolean;
      lotNumber: string;
      expirationDate: string;
      cartridgeDoses: number;
    } | null;
    openAccessStep: 1 | 2 | 3;
    filledSlotsCount: number;
  };
}

export type StationConnectivityMode = 'CLOSED_LOOP' | 'PORTAL_CONNECTED';
export type PortalProvider =
  | 'Epic MyChart'
  | 'Kaiser Permanente Portal'
  | 'Telemedicine / Clinic Portal';
export type MedicalRecordSource = 'MYCHART_IMPORT' | 'MANUAL_UPLOAD' | 'MANUAL_ENTRY';
export type MedicalRecordCategory =
  | 'Medication List'
  | 'Allergies & Conditions'
  | 'Doctor Visit Summary'
  | 'Lab Results'
  | 'Emergency & Care Notes';

export interface PatientMedicalRecord {
  id: string;
  title: string;
  category: MedicalRecordCategory;
  source: MedicalRecordSource;
  summary: string;
  fileName?: string;
  fileSizeLabel?: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface PatientSetupState {
  loginConfigured: boolean;
  loginUsername: string;
  loginUpdatedAt: string;
  connectivityMode: StationConnectivityMode;
  portalProvider: PortalProvider;
  portalConnected: boolean;
  portalAccountLabel: string;
  portalLastSyncAt: string | null;
  uploadsStopped: boolean;
  uploadsStoppedBy: string | null;
  uploadsStoppedAt: string | null;
  elderCaregiverProtectionEnabled: boolean;
  caregiverUnlockedBy: {
    role: 'CAREGIVER' | 'MEDICAL_TEAM';
    name: string;
    unlockedAt: string;
  } | null;
  medicalRecords: PatientMedicalRecord[];
}

export interface HardwareTelemetryState {
  trayStatusOverride: string | null;
  offlineEdgeMode: boolean;
  networkStatusLabel: 'Online (Synced with MyChart)' | 'Offline (Local Edge Database)';
  lastMotorEventMessage: string | null;
  lastMotorEventTimestamp: string | null;
  lastOpticalInspectionMessage: string | null;
  lastOpticalInspectionTimestamp: string | null;
  carouselDropsCount: number;
  opticalInspectionsCount: number;
}

export interface TimePeriodGroup {
  scheduledMinutes: number;
  timeLabel: string;
  safeWindowEndLabel: string;
  meds: ScheduledMedication[];
  dispensableMeds: ScheduledMedication[];
  highestSkipRisk: SkipRiskLevel;
  status: DoseStatus;
}
