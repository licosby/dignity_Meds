import type { AppLanguage } from './i18n';
import {
  ActiveScreen,
  CaregiverNotificationPayload,
  DoseStatus,
  HmiState,
  MedicalRecordCategory,
  MedicationHistoryEntry,
  MedicationHistoryOutcome,
  PatientMedicalRecord,
  PharmacyPartner,
  PortalProvider,
  PrnMedication,
  RefillMode,
  ScheduleMode,
  ScheduledMedication,
  SkipRiskLevel,
  StationConnectivityMode,
  TabletDisplayStateJson,
  TimePeriodGroup,
} from './types';

export const LOW_SUPPLY_THRESHOLD = 5;
export const REFILL_REMINDER_THRESHOLD = 7; // Refill reminder triggers whenever dosesLeft < 7
export const CAREGIVER_PIN_CODE = '2468';
export const MEDICAL_TEAM_PIN_CODE = '7391';

export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${mins.toString().padStart(2, '0')} ${period}`;
}

export function getGreetingForTime(minutes: number, firstName: string): string {
  const normalized = ((minutes % 1440) + 1440) % 1440;
  if (normalized < 720) {
    return `Good morning, ${firstName}`;
  }
  if (normalized < 1020) {
    return `Good afternoon, ${firstName}`;
  }
  return `Good evening, ${firstName}`;
}

export function formatCooldownDuration(remainingMinutes: number): string {
  if (remainingMinutes <= 0) return '0m';
  const hours = Math.floor(remainingMinutes / 60);
  const mins = remainingMinutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export interface PrnLockEvaluation {
  isLocked: boolean;
  remainingMinutes: number;
  cooldownLabel: string;
  lastTakenLabel: string;
  explanation: string;
}

export function evaluatePrnLockout(
  med: PrnMedication,
  stationMinutes: number
): PrnLockEvaluation {
  if (med.lastTakenMinutes === null) {
    return {
      isLocked: false,
      remainingMinutes: 0,
      cooldownLabel: 'Available now',
      lastTakenLabel: 'Not taken today',
      explanation: `${med.name} ${med.dose} is ready whenever you need gentle relief. Safe interval between doses is ${med.intervalHours} hours.`,
    };
  }

  const elapsed = stationMinutes - med.lastTakenMinutes;
  const intervalMinutes = med.intervalHours * 60;
  const remainingMinutes = Math.max(0, intervalMinutes - elapsed);
  const lastTakenLabel = formatMinutesToTime(med.lastTakenMinutes);

  if (remainingMinutes > 0) {
    const cooldownLabel = formatCooldownDuration(remainingMinutes);
    return {
      isLocked: true,
      remainingMinutes,
      cooldownLabel,
      lastTakenLabel,
      explanation: `Safety Guard Active: ${med.name} ${med.dose} was taken at ${lastTakenLabel}. ${med.safetyNote}, your next safe dose is available in: ${cooldownLabel}.`,
    };
  }

  return {
    isLocked: false,
    remainingMinutes: 0,
    cooldownLabel: 'Available now',
    lastTakenLabel,
    explanation: `Safe interval complete since your ${lastTakenLabel} dose. ${med.name} ${med.dose} is available if you still need relief.`,
  };
}

export function createLowSupplyNotification(
  state: Pick<HmiState, 'patientName' | 'caregiverName' | 'caregiverRelationship' | 'stationMinutes'>,
  med: Pick<ScheduledMedication, 'id' | 'name' | 'dose' | 'dosesLeft'>
): CaregiverNotificationPayload {
  const timeLabel = formatMinutesToTime(state.stationMinutes);
  return {
    id: `notif-low-${med.id}-${med.dosesLeft}-${state.stationMinutes}`,
    timestamp: `Today, ${timeLabel}`,
    recipient: {
      name: state.caregiverName,
      relationship: state.caregiverRelationship,
      device_channel: 'DignityMeds Family Companion · iOS Push',
    },
    alert_type: 'LOW_SUPPLY',
    severity: 'MODERATE',
    patient_name: state.patientName,
    medication: {
      id: med.id,
      name: med.name,
      dose: med.dose,
      doses_remaining: med.dosesLeft,
    },
    push_notification: {
      title: `Low Supply Alert: ${med.name} ${med.dose}`,
      body: `${state.patientName} has ${med.dosesLeft} dose${med.dosesLeft === 1 ? '' : 's'} remaining of ${med.name} ${med.dose}. A refill can be ordered in 1 tap from DignityMeds.`,
      category: 'DIGNITYMEDS_LOW_SUPPLY',
      suggested_action: 'Coordinate pharmacy refill or schedule cartridge swap',
    },
    acknowledged: false,
  };
}

export function createMissedDoseNotification(
  state: Pick<HmiState, 'patientName' | 'caregiverName' | 'caregiverRelationship' | 'stationMinutes'>,
  med: Pick<
    ScheduledMedication,
    'id' | 'name' | 'dose' | 'scheduledTimeLabel' | 'safeWindowEndLabel' | 'skipRiskLevel'
  >
): CaregiverNotificationPayload {
  const timeLabel = formatMinutesToTime(state.stationMinutes);
  const riskWord =
    med.skipRiskLevel === 'CRITICAL'
      ? 'critical'
      : med.skipRiskLevel === 'MODERATE'
        ? 'moderate-priority'
        : 'scheduled';

  return {
    id: `notif-missed-${med.id}-${state.stationMinutes}`,
    timestamp: `Today, ${timeLabel}`,
    recipient: {
      name: state.caregiverName,
      relationship: state.caregiverRelationship,
      device_channel: 'DignityMeds Family Companion · iOS Push',
    },
    alert_type: 'MISSED_DOSE',
    severity: med.skipRiskLevel === 'CRITICAL' ? 'HIGH' : 'MODERATE',
    patient_name: state.patientName,
    medication: {
      id: med.id,
      name: med.name,
      dose: med.dose,
      skip_risk_level: med.skipRiskLevel,
    },
    push_notification: {
      title: `Missed Dose Notice: ${med.name} ${med.dose}`,
      body: `${state.patientName} missed the ${med.scheduledTimeLabel} ${med.name} ${med.dose} dose (past the ${med.safeWindowEndLabel} ${riskWord} window). Consider a warm check-in call.`,
      category: 'DIGNITYMEDS_MISSED_DOSE',
      suggested_action: 'Check in gently with Eleanor and review next safe dose window',
    },
    acknowledged: false,
  };
}

export function createInitialHmiState(): HmiState {
  const scheduledMeds: ScheduledMedication[] = [
    {
      id: 'levothyroxine-50',
      name: 'Levothyroxine',
      dose: '50mcg',
      drugType: 'RX',
      scheduledTimeLabel: '7:00 AM',
      scheduledMinutes: 420,
      safeWindowEndLabel: '7:45 AM',
      safeWindowEndMinutes: 465,
      foodRule: 'Empty Stomach',
      instructions: ['Empty Stomach', 'Time Sensitive', 'Swallow Whole'],
      whyTakeIt: 'Supports steady morning energy, warmth, and healthy thyroid balance.',
      skipRiskLevel: 'MODERATE',
      skipRiskExplanation:
        'Moderate: Skipping can cause fatigue later this week. Best taken 30–60 minutes before breakfast.',
      status: 'TAKEN',
      lastDoseLabel: 'Today · 7:04 AM',
      takenAtLabel: '7:04 AM',
      dosesLeft: 12,
      maxCapacity: 30,
      refillsRemaining: 0,
      pillVisual: {
        shape: 'round',
        colorHex: '#F3EFE6',
        imprint: 'T50',
      },
      assignedSlots: [1, 2, 3, 4, 5, 6, 7],
    },
    {
      id: 'lisinopril-10',
      name: 'Lisinopril',
      dose: '10mg',
      drugType: 'RX',
      scheduledTimeLabel: '8:00 AM',
      scheduledMinutes: 480,
      safeWindowEndLabel: '9:30 AM',
      safeWindowEndMinutes: 570,
      foodRule: 'Take with Food',
      instructions: ['Take with Food', 'Time Sensitive', 'Swallow Whole'],
      whyTakeIt: 'Keeps your blood pressure steady and protects your kidneys.',
      skipRiskLevel: 'CRITICAL',
      skipRiskExplanation:
        'Critical: Skipping risks blood pressure spikes. Safe window: take before 9:30 AM.',
      status: 'DUE_NOW',
      lastDoseLabel: 'Yesterday · 8:04 AM',
      dosesLeft: 6,
      maxCapacity: 30,
      refillsRemaining: 2,
      pillVisual: {
        shape: 'oval',
        colorHex: '#E9B9B5',
        imprint: 'L10',
      },
      assignedSlots: [8, 9, 10, 11, 12, 13, 14],
    },
    {
      id: 'aspirin-81',
      name: 'Aspirin (Low-Dose)',
      dose: '81mg',
      drugType: 'OTC',
      scheduledTimeLabel: '8:00 AM',
      scheduledMinutes: 480,
      safeWindowEndLabel: '9:30 AM',
      safeWindowEndMinutes: 570,
      foodRule: 'Take with Food',
      instructions: ['Take with Food', 'Swallow Whole'],
      whyTakeIt: 'Helps keep blood flowing smoothly to protect your heart.',
      skipRiskLevel: 'MODERATE',
      skipRiskExplanation:
        'Moderate: Best taken daily with breakfast for gentle, consistent heart protection.',
      status: 'DUE_NOW',
      lastDoseLabel: 'Yesterday · 8:04 AM',
      dosesLeft: 22,
      maxCapacity: 30,
      refillsRemaining: 5,
      pillVisual: {
        shape: 'round',
        colorHex: '#F3C7A6',
        imprint: 'A81',
      },
      assignedSlots: [8, 9, 10, 11, 12, 13, 14],
    },
    {
      id: 'vitamin-d3-2000',
      name: 'Vitamin D3',
      dose: '2000 IU',
      drugType: 'OTC',
      scheduledTimeLabel: '8:00 AM',
      scheduledMinutes: 480,
      safeWindowEndLabel: '9:30 AM',
      safeWindowEndMinutes: 570,
      foodRule: 'Take with Food',
      instructions: ['Take with Food', 'Swallow Whole'],
      whyTakeIt: 'Helps your body absorb calcium for strong bones, balance, and immune health.',
      skipRiskLevel: 'LOW',
      skipRiskExplanation:
        'Low: Supports long-term bone strength. Taking it with breakfast helps absorption.',
      status: 'DUE_NOW',
      lastDoseLabel: 'Yesterday · 8:04 AM',
      dosesLeft: 24,
      maxCapacity: 30,
      refillsRemaining: 5,
      pillVisual: {
        shape: 'capsule',
        colorHex: '#F4DF9B',
        imprint: 'D3',
      },
      assignedSlots: [8, 9, 10, 11, 12, 13, 14],
    },
    {
      id: 'metformin-500',
      name: 'Metformin',
      dose: '500mg',
      drugType: 'RX',
      scheduledTimeLabel: '12:00 PM',
      scheduledMinutes: 720,
      safeWindowEndLabel: '1:30 PM',
      safeWindowEndMinutes: 810,
      foodRule: 'Take with Food',
      instructions: ['Take with Food', 'Swallow Whole'],
      whyTakeIt: 'Helps keep your blood sugar smooth and comfortable after midday meals.',
      skipRiskLevel: 'MODERATE',
      skipRiskExplanation:
        'Moderate: Taking with lunch prevents afternoon glucose swings and keeps your stomach comfortable.',
      status: 'UPCOMING',
      lastDoseLabel: 'Yesterday · 12:12 PM',
      dosesLeft: 5,
      maxCapacity: 30,
      refillsRemaining: 3,
      pillVisual: {
        shape: 'capsule',
        colorHex: '#FAF9F5',
        imprint: 'M500',
      },
      assignedSlots: [15, 16, 17, 18, 19, 20, 21],
    },
    {
      id: 'atorvastatin-20',
      name: 'Atorvastatin',
      dose: '20mg',
      drugType: 'RX',
      scheduledTimeLabel: '8:00 PM',
      scheduledMinutes: 1200,
      safeWindowEndLabel: '10:00 PM',
      safeWindowEndMinutes: 1320,
      foodRule: 'With or Without Food',
      instructions: ['With or Without Food', 'Swallow Whole'],
      whyTakeIt: 'Gently lowers cholesterol overnight to keep your heart arteries clear.',
      skipRiskLevel: 'LOW',
      skipRiskExplanation:
        'Low: Works steadily over months. If missed tonight, simply resume at your usual time tomorrow.',
      status: 'UPCOMING',
      lastDoseLabel: 'Yesterday · 8:05 PM',
      dosesLeft: 18,
      maxCapacity: 30,
      refillsRemaining: 4,
      pillVisual: {
        shape: 'oval',
        colorHex: '#E5E7EB',
        imprint: 'AT20',
      },
      assignedSlots: [22, 23, 24, 25, 26, 27, 28],
    },
  ];

  const prnMeds: PrnMedication[] = [
    {
      id: 'ibuprofen-200',
      name: 'Ibuprofen',
      dose: '200mg',
      drugType: 'OTC',
      purpose: 'Joint stiffness & minor aches',
      intervalHours: 6,
      lastTakenMinutes: 450, // 7:30 AM — active 5h 30m safety lockout at 8:00 AM
      safetyNote: 'To protect your stomach and liver',
      comfortTip:
        'Would you like a glass of warm water or a reminder to sit with your heating pad?',
      dosesLeft: 14,
      maxCapacity: 30,
    },
    {
      id: 'acetaminophen-500',
      name: 'Acetaminophen',
      dose: '500mg',
      drugType: 'OTC',
      purpose: 'Mild headache or everyday discomfort',
      intervalHours: 4,
      lastTakenMinutes: null,
      safetyNote: 'To protect your liver',
      comfortTip:
        'A cool cloth on your forehead and 10 minutes in a quiet chair can also ease tension.',
      dosesLeft: 16,
      maxCapacity: 30,
    },
    {
      id: 'lorazepam-05',
      name: 'Lorazepam',
      dose: '0.5mg',
      drugType: 'RX',
      purpose: 'Occasional restlessness or acute calm',
      intervalHours: 8,
      lastTakenMinutes: null,
      safetyNote: 'To prevent drowsiness and keep your footing steady',
      comfortTip:
        'Would you like a 3-minute slow breathing pause or a warm cup of chamomile tea first?',
      dosesLeft: 8,
      maxCapacity: 14,
    },
  ];

  const baseMeta = {
    patientName: 'Eleanor Vance',
    caregiverName: 'Clara Vance',
    caregiverRelationship: 'Daughter & Care Partner',
    stationMinutes: 480, // 8:00 AM
  };

  // Metformin starts at 5 doses remaining -> pre-populate its low supply caregiver notification
  const metformin = scheduledMeds.find((m) => m.id === 'metformin-500')!;
  const initialNotifications: CaregiverNotificationPayload[] = [
    createLowSupplyNotification(baseMeta, metformin),
  ];

  const medicationHistory = createInitialMedicationHistory();

  return {
    patientName: baseMeta.patientName,
    patientFirstName: 'Eleanor',
    caregiverName: baseMeta.caregiverName,
    caregiverRelationship: baseMeta.caregiverRelationship,
    pcpName: 'Dr. Sarah Patel, MD',
    stationMinutes: baseMeta.stationMinutes,
    activeScreen: 'HOME_DASHBOARD',
    previousScreen: 'HOME_DASHBOARD',
    selectedScheduledMedId: 'lisinopril-10',
    selectedPrnMedId: 'ibuprofen-200',
    refillTargetMedId: 'metformin-500',
    dispensingMedId: null,
    dispensingMedIds: [],
    cupMedId: null,
    cupMedIds: [],
    cupMedType: null,
    awaitingTakeConfirmMedId: null,
    awaitingTakeConfirmMedIds: [],
    awaitingTakeConfirmMedType: null,
    nudgeSnoozed: false,
    lastCupTakenMessage: null,
    scheduleMode: 'EPIC_MYCHART_EHR',
    lastEhrSyncLabel: 'Today at 7:45 AM via SMART on FHIR',
    selectedPharmacy: 'Walgreens',
    hardware: {
      carousel_lock: 'LOCKED',
      refill_mode: 'PRE_PACK_RFID',
      optical_sensor: 'IDLE',
      tray_weight_sensor: 'EMPTY',
      chassis_light_ring: 'GENTLE_PULSE_BLUE',
    },
    scheduledMeds,
    prnMeds,
    medicationHistory,
    caregiverNotifications: initialNotifications,
    comfortReminders: [
      { id: 'heating-pad', label: '15-minute Heating Pad Reminder', active: false },
      { id: 'warm-water', label: 'Full Glass of Warm Water', active: false },
      { id: 'breathing', label: 'Calm 4-4-6 Breathing Pause', active: false },
    ],
    simulateNextOpticalMismatch: false,
    language: 'EN',
    patientSetup: {
      loginConfigured: true,
      loginUsername: 'eleanor.vance@home.local',
      loginUpdatedAt: 'Local Encrypted Profile',
      connectivityMode: 'PORTAL_CONNECTED',
      portalProvider: 'Epic MyChart',
      portalConnected: true,
      portalAccountLabel: 'Mercy Health · MyChart (E. Vance)',
      portalLastSyncAt: 'Today at 7:45 AM',
      uploadsStopped: false,
      uploadsStoppedBy: null,
      uploadsStoppedAt: null,
      elderCaregiverProtectionEnabled: true,
      caregiverUnlockedBy: null,
      medicalRecords: [
        {
          id: 'rec-mychart-medlist',
          title: 'Active Medication List & Dosing Windows',
          category: 'Medication List',
          source: 'MYCHART_IMPORT',
          summary: '6 daily prescriptions & supplements + 3 PRN safety limits synced from Mercy Health.',
          uploadedAt: 'Today · 7:45 AM',
          uploadedBy: 'Epic MyChart (SMART on FHIR)',
        },
        {
          id: 'rec-mychart-allergies',
          title: 'Known Allergies & Drug Sensitivities',
          category: 'Allergies & Conditions',
          source: 'MYCHART_IMPORT',
          summary: 'Penicillin (mild rash). Monitor potassium with Lisinopril 10mg.',
          uploadedAt: 'Nov 14 · 10:20 AM',
          uploadedBy: 'Epic MyChart (SMART on FHIR)',
        },
        {
          id: 'rec-manual-contacts',
          title: 'Family Care Partner & Emergency Contacts',
          category: 'Emergency & Care Notes',
          source: 'MANUAL_ENTRY',
          summary: 'Primary Care Partner: Clara Vance (Daughter). Preferred Pharmacy: Walgreens #0412.',
          uploadedAt: 'Nov 14 · 10:35 AM',
          uploadedBy: 'Clara Vance (Caregiver)',
        },
      ],
    },
    hardwareTelemetry: {
      trayStatusOverride: null,
      offlineEdgeMode: false,
      networkStatusLabel: 'Online (Synced with MyChart)',
      lastMotorEventMessage: null,
      lastMotorEventTimestamp: null,
      lastOpticalInspectionMessage: null,
      lastOpticalInspectionTimestamp: null,
      carouselDropsCount: 0,
      opticalInspectionsCount: 0,
    },
    refillSession: {
      pinAuthorized: false,
      pinError: null,
      pushStatus: 'IDLE',
      rfidScanResult: null,
      openAccessStep: 1,
      filledSlotsCount: 0,
    },
  };
}

const SKIP_RISK_WEIGHT: Record<SkipRiskLevel, number> = {
  LOW: 1,
  MODERATE: 2,
  CRITICAL: 3,
};

function deriveGroupStatus(meds: ScheduledMedication[]): DoseStatus {
  if (meds.some((m) => m.status === 'DISPENSING')) return 'DISPENSING';
  if (meds.some((m) => m.status === 'CUP_READY')) return 'CUP_READY';
  if (meds.some((m) => m.status === 'AWAITING_CONFIRMATION')) return 'AWAITING_CONFIRMATION';
  if (meds.some((m) => m.status === 'DUE_NOW')) return 'DUE_NOW';
  if (meds.some((m) => m.status === 'UPCOMING')) return 'UPCOMING';
  if (meds.every((m) => m.status === 'TAKEN')) return 'TAKEN';
  if (meds.some((m) => m.status === 'MISSED')) return 'MISSED';
  return 'TAKEN';
}

export function getTimePeriodGroups(scheduledMeds: ScheduledMedication[]): TimePeriodGroup[] {
  const byMinute = new Map<number, ScheduledMedication[]>();
  for (const med of scheduledMeds) {
    const existing = byMinute.get(med.scheduledMinutes);
    if (existing) {
      existing.push(med);
    } else {
      byMinute.set(med.scheduledMinutes, [med]);
    }
  }

  return Array.from(byMinute.entries())
    .sort(([a], [b]) => a - b)
    .map(([scheduledMinutes, meds]) => {
      const highestSkipRisk = meds.reduce<SkipRiskLevel>(
        (best, med) =>
          SKIP_RISK_WEIGHT[med.skipRiskLevel] > SKIP_RISK_WEIGHT[best]
            ? med.skipRiskLevel
            : best,
        'LOW'
      );
      const earliestSafeMed = meds.reduce((earliest, med) =>
        med.safeWindowEndMinutes < earliest.safeWindowEndMinutes ? med : earliest
      );
      const dispensableMeds = meds.filter(
        (m) => m.dosesLeft > 0 && m.status !== 'TAKEN' && m.status !== 'MISSED'
      );

      return {
        scheduledMinutes,
        timeLabel: meds[0].scheduledTimeLabel,
        safeWindowEndLabel: earliestSafeMed.safeWindowEndLabel,
        meds,
        dispensableMeds,
        highestSkipRisk,
        status: deriveGroupStatus(meds),
      };
    });
}

export function getNextScheduledCupGroup(
  scheduledMeds: ScheduledMedication[]
): TimePeriodGroup | null {
  const groups = getTimePeriodGroups(scheduledMeds);
  if (groups.length === 0) return null;

  // 1. Any currently active/due cup (dispensing, cup waiting, awaiting confirm, or due now)
  const activeGroup = groups.find(
    (g) =>
      g.status === 'DISPENSING' ||
      g.status === 'CUP_READY' ||
      g.status === 'AWAITING_CONFIRMATION' ||
      g.status === 'DUE_NOW'
  );
  if (activeGroup) return activeGroup;

  // 2. Otherwise the next upcoming cup later today
  const upcomingGroup = groups.find((g) => g.status === 'UPCOMING');
  if (upcomingGroup) return upcomingGroup;

  // 3. All cups today are completed/missed -> tomorrow's first cup
  return groups[0];
}

export function startTimePeriodDispense(state: HmiState, scheduledMinutes: number): HmiState {
  if (
    state.dispensingMedIds.length > 0 ||
    state.cupMedIds.length > 0 ||
    state.awaitingTakeConfirmMedIds.length > 0
  ) {
    return state;
  }

  const targetMeds = state.scheduledMeds.filter(
    (m) =>
      m.scheduledMinutes === scheduledMinutes &&
      m.dosesLeft > 0 &&
      m.status !== 'TAKEN' &&
      m.status !== 'MISSED'
  );
  if (targetMeds.length === 0) return state;

  const targetIds = targetMeds.map((m) => m.id);
  const targetSet = new Set(targetIds);

  return {
    ...state,
    selectedScheduledMedId: targetIds[0],
    dispensingMedId: targetIds[0],
    dispensingMedIds: targetIds,
    lastCupTakenMessage: null,
    scheduledMeds: state.scheduledMeds.map((m) =>
      targetSet.has(m.id) ? { ...m, status: 'DISPENSING' } : m
    ),
    hardware: {
      ...state.hardware,
      carousel_lock: 'LOCKED',
      optical_sensor: 'INSPECTING_WELL',
      tray_weight_sensor: 'EMPTY',
      chassis_light_ring: 'GENTLE_PULSE_BLUE',
    },
  };
}

export function startScheduledDispense(state: HmiState, medId: string): HmiState {
  const med = state.scheduledMeds.find((m) => m.id === medId);
  if (
    !med ||
    med.dosesLeft <= 0 ||
    state.dispensingMedIds.length > 0 ||
    state.cupMedIds.length > 0 ||
    state.awaitingTakeConfirmMedIds.length > 0
  ) {
    return state;
  }

  return {
    ...state,
    selectedScheduledMedId: medId,
    dispensingMedId: medId,
    dispensingMedIds: [medId],
    lastCupTakenMessage: null,
    scheduledMeds: state.scheduledMeds.map((m) =>
      m.id === medId ? { ...m, status: 'DISPENSING' } : m
    ),
    hardware: {
      ...state.hardware,
      carousel_lock: 'LOCKED',
      optical_sensor: 'INSPECTING_WELL',
      tray_weight_sensor: 'EMPTY',
      chassis_light_ring: 'GENTLE_PULSE_BLUE',
    },
  };
}

export function completeScheduledDispense(state: HmiState): HmiState {
  const batchIds =
    state.dispensingMedIds.length > 0
      ? state.dispensingMedIds
      : state.dispensingMedId
        ? [state.dispensingMedId]
        : [];
  if (batchIds.length === 0) return state;

  const batchSet = new Set(batchIds);

  if (state.simulateNextOpticalMismatch) {
    return {
      ...state,
      dispensingMedId: null,
      dispensingMedIds: [],
      simulateNextOpticalMismatch: false,
      scheduledMeds: state.scheduledMeds.map((m) =>
        batchSet.has(m.id) ? { ...m, status: 'DUE_NOW' } : m
      ),
      hardware: {
        ...state.hardware,
        carousel_lock: 'LOCKED',
        optical_sensor: 'MISMATCH_ALERT',
        tray_weight_sensor: 'EMPTY',
        chassis_light_ring: 'AMBER_CAUTION',
      },
    };
  }

  return {
    ...state,
    dispensingMedId: null,
    dispensingMedIds: [],
    cupMedId: batchIds[0],
    cupMedIds: batchIds,
    cupMedType: 'SCHEDULED',
    scheduledMeds: state.scheduledMeds.map((m) =>
      batchSet.has(m.id) ? { ...m, status: 'CUP_READY' } : m
    ),
    hardware: {
      ...state.hardware,
      carousel_lock: 'LOCKED',
      optical_sensor: 'DOSE_VERIFIED',
      tray_weight_sensor: 'CUP_PRESENT',
      chassis_light_ring: 'SOLID_GREEN',
    },
  };
}

export function resolveOpticalMismatch(state: HmiState): HmiState {
  return {
    ...state,
    hardware: {
      ...state.hardware,
      optical_sensor: 'IDLE',
      chassis_light_ring: 'GENTLE_PULSE_BLUE',
    },
  };
}

export function liftCupFromTray(state: HmiState): HmiState {
  const activeCupIds =
    state.cupMedIds.length > 0 ? state.cupMedIds : state.cupMedId ? [state.cupMedId] : [];
  if (
    state.hardware.tray_weight_sensor !== 'CUP_PRESENT' ||
    activeCupIds.length === 0 ||
    !state.cupMedType
  ) {
    return state;
  }

  const cupSet = new Set(activeCupIds);
  // Machine senses the medicine cup tray is now empty -> show the "Hey, I took those" confirmation button
  const updatedScheduledMeds =
    state.cupMedType === 'SCHEDULED'
      ? state.scheduledMeds.map((m) =>
          cupSet.has(m.id) ? { ...m, status: 'AWAITING_CONFIRMATION' as const } : m
        )
      : state.scheduledMeds;

  return {
    ...state,
    cupMedId: null,
    cupMedIds: [],
    cupMedType: null,
    awaitingTakeConfirmMedId: activeCupIds[0],
    awaitingTakeConfirmMedIds: activeCupIds,
    awaitingTakeConfirmMedType: state.cupMedType,
    scheduledMeds: updatedScheduledMeds,
    hardware: {
      ...state.hardware,
      carousel_lock: 'LOCKED',
      optical_sensor: 'IDLE',
      tray_weight_sensor: 'EMPTY',
      chassis_light_ring: 'SOLID_GREEN',
    },
    hardwareTelemetry: {
      ...state.hardwareTelemetry,
      trayStatusOverride: null,
    },
  };
}

export function confirmMedicationsTaken(state: HmiState): HmiState {
  const targetIds =
    state.awaitingTakeConfirmMedIds.length > 0
      ? state.awaitingTakeConfirmMedIds
      : state.awaitingTakeConfirmMedId
        ? [state.awaitingTakeConfirmMedId]
        : [];
  if (targetIds.length === 0 || !state.awaitingTakeConfirmMedType) {
    return state;
  }

  const targetType = state.awaitingTakeConfirmMedType;
  const timeLabel = formatMinutesToTime(state.stationMinutes);

  if (targetType === 'SCHEDULED') {
    const targetSet = new Set(targetIds);
    const triggeredLowSupplyMeds: ScheduledMedication[] = [];

    const updatedMeds = state.scheduledMeds.map((m) => {
      if (!targetSet.has(m.id)) return m;
      const nextDosesLeft = Math.max(0, m.dosesLeft - 1);
      const updated: ScheduledMedication = {
        ...m,
        status: 'TAKEN',
        takenAtLabel: timeLabel,
        lastDoseLabel: `Today · ${timeLabel}`,
        dosesLeft: nextDosesLeft,
      };
      if (nextDosesLeft <= LOW_SUPPLY_THRESHOLD && m.dosesLeft > LOW_SUPPLY_THRESHOLD) {
        triggeredLowSupplyMeds.push(updated);
      }
      return updated;
    });

    const newLowNotifs = triggeredLowSupplyMeds.map((med) =>
      createLowSupplyNotification(state, med)
    );
    const nextNotifications =
      newLowNotifs.length > 0
        ? [...newLowNotifs, ...state.caregiverNotifications]
        : state.caregiverNotifications;

    const dispensedMeds = updatedMeds.filter((m) => targetSet.has(m.id));
    const batchNoteSuffix =
      dispensedMeds.length > 1
        ? ` · Combined ${dispensedMeds.length}-medication cup`
        : '';

    const newHistoryEntries: MedicationHistoryEntry[] = dispensedMeds.map((dispensedMed) => ({
      id: `hist-disp-${dispensedMed.id}-${state.stationMinutes}`,
      daysAgo: 0,
      dateLabel: 'Today · Nov 20',
      timeLabel,
      sortMinutes: state.stationMinutes,
      medicationId: dispensedMed.id,
      medicationName: dispensedMed.name,
      dose: dispensedMed.dose,
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: `Optical sensor verified · Confirmed taken after tray emptied (${dispensedMed.foodRule})${batchNoteSuffix}`,
      skipRiskLevel: dispensedMed.skipRiskLevel,
    }));

    const nextHistory = [...newHistoryEntries, ...state.medicationHistory];
    const anyLowSupply = updatedMeds.some((m) => m.dosesLeft <= LOW_SUPPLY_THRESHOLD);
    const medZeroStock = updatedMeds.some((m) => targetSet.has(m.id) && m.dosesLeft === 0);

    return {
      ...state,
      awaitingTakeConfirmMedId: null,
      awaitingTakeConfirmMedIds: [],
      awaitingTakeConfirmMedType: null,
      lastCupTakenMessage: `Take your time with a full glass of water. Have a wonderful morning, ${state.patientFirstName}!`,
      scheduledMeds: updatedMeds,
      medicationHistory: nextHistory,
      caregiverNotifications: nextNotifications,
      hardware: {
        ...state.hardware,
        carousel_lock:
          medZeroStock && state.hardware.refill_mode === 'OPEN_ACCESS'
            ? 'UNLOCKED_EMPTY'
            : 'LOCKED',
        optical_sensor: 'IDLE',
        tray_weight_sensor: 'CUP_REMOVED',
        chassis_light_ring: anyLowSupply ? 'AMBER_CAUTION' : 'OFF',
      },
    };
  }

  // PRN confirmed taken
  const targetId = targetIds[0];
  const updatedPrn = state.prnMeds.map((m) =>
    m.id === targetId
      ? {
          ...m,
          lastTakenMinutes: state.stationMinutes,
          dosesLeft: Math.max(0, m.dosesLeft - 1),
        }
      : m
  );

  const dispensedPrn = updatedPrn.find((m) => m.id === targetId);
  const nextPrnHistory = dispensedPrn
    ? [
        {
          id: `hist-prn-${dispensedPrn.id}-${state.stationMinutes}`,
          daysAgo: 0,
          dateLabel: 'Today · Nov 20',
          timeLabel,
          sortMinutes: state.stationMinutes,
          medicationId: dispensedPrn.id,
          medicationName: dispensedPrn.name,
          dose: dispensedPrn.dose,
          category: 'PRN' as const,
          outcome: 'DISPENSED' as const,
          note: `As-needed relief confirmed taken · ${dispensedPrn.intervalHours}-hour spacing guard active`,
        },
        ...state.medicationHistory,
      ]
    : state.medicationHistory;

  const anyActiveAttention = state.scheduledMeds.some(
    (m) => m.dosesLeft <= LOW_SUPPLY_THRESHOLD || m.status === 'MISSED'
  );

  return {
    ...state,
    awaitingTakeConfirmMedId: null,
    awaitingTakeConfirmMedIds: [],
    awaitingTakeConfirmMedType: null,
    lastCupTakenMessage: `Take your time with a full glass of water. Wishing you gentle relief, ${state.patientFirstName}.`,
    prnMeds: updatedPrn,
    medicationHistory: nextPrnHistory,
    hardware: {
      ...state.hardware,
      carousel_lock: 'LOCKED',
      optical_sensor: 'IDLE',
      tray_weight_sensor: 'CUP_REMOVED',
      chassis_light_ring: anyActiveAttention ? 'AMBER_CAUTION' : 'OFF',
    },
  };
}

export function dispensePrnMedication(state: HmiState, prnId: string): HmiState {
  const med = state.prnMeds.find((m) => m.id === prnId);
  if (
    !med ||
    med.dosesLeft <= 0 ||
    state.cupMedIds.length > 0 ||
    state.dispensingMedIds.length > 0 ||
    state.awaitingTakeConfirmMedIds.length > 0
  ) {
    return state;
  }

  const evaluation = evaluatePrnLockout(med, state.stationMinutes);
  if (evaluation.isLocked) {
    // Strictly keep carousel solenoid LOCKED
    return {
      ...state,
      selectedPrnMedId: prnId,
      hardware: {
        ...state.hardware,
        carousel_lock: 'LOCKED',
      },
    };
  }

  return {
    ...state,
    selectedPrnMedId: prnId,
    cupMedId: prnId,
    cupMedIds: [prnId],
    cupMedType: 'PRN',
    lastCupTakenMessage: null,
    hardware: {
      ...state.hardware,
      carousel_lock: 'LOCKED',
      optical_sensor: 'DOSE_VERIFIED',
      tray_weight_sensor: 'CUP_PRESENT',
      chassis_light_ring: 'SOLID_GREEN',
    },
  };
}

export function markTimePeriodMissed(state: HmiState, scheduledMinutes: number): HmiState {
  const dueMeds = state.scheduledMeds.filter(
    (m) =>
      m.scheduledMinutes === scheduledMinutes &&
      m.status !== 'TAKEN' &&
      m.status !== 'MISSED'
  );
  return dueMeds.reduce((acc, med) => markDoseMissed(acc, med.id), state);
}

export function markDoseMissed(state: HmiState, medId: string): HmiState {
  const med = state.scheduledMeds.find((m) => m.id === medId);
  if (!med || med.status === 'TAKEN' || med.status === 'MISSED') {
    return state;
  }

  const alreadyNotified = state.caregiverNotifications.some(
    (n) => n.alert_type === 'MISSED_DOSE' && n.medication.id === medId
  );

  const updatedMed: ScheduledMedication = { ...med, status: 'MISSED' };
  const nextNotifications = alreadyNotified
    ? state.caregiverNotifications
    : [createMissedDoseNotification(state, updatedMed), ...state.caregiverNotifications];

  const alreadyLoggedMissed = state.medicationHistory.some(
    (h) => h.daysAgo === 0 && h.outcome === 'MISSED' && h.medicationId === medId
  );
  const nextHistory = alreadyLoggedMissed
    ? state.medicationHistory
    : [
        {
          id: `hist-missed-${medId}-${state.stationMinutes}`,
          daysAgo: 0,
          dateLabel: 'Today · Nov 20',
          timeLabel: formatMinutesToTime(state.stationMinutes),
          sortMinutes: state.stationMinutes,
          medicationId: med.id,
          medicationName: med.name,
          dose: med.dose,
          category: 'SCHEDULED' as const,
          outcome: 'MISSED' as const,
          note: `Missed ${med.scheduledTimeLabel} dose (safe window ${med.safeWindowEndLabel}) · Caregiver ${state.caregiverName} notified`,
          skipRiskLevel: med.skipRiskLevel,
        },
        ...state.medicationHistory,
      ];

  return {
    ...state,
    scheduledMeds: state.scheduledMeds.map((m) => (m.id === medId ? updatedMed : m)),
    medicationHistory: nextHistory,
    caregiverNotifications: nextNotifications,
    hardware: {
      ...state.hardware,
      chassis_light_ring: 'AMBER_CAUTION',
    },
  };
}

export function advanceStationClock(state: HmiState, deltaMinutes: number): HmiState {
  const nextMinutes = Math.min(1435, state.stationMinutes + deltaMinutes);
  let nextState: HmiState = {
    ...state,
    stationMinutes: nextMinutes,
  };

  // Automatically check scheduled meds for due status or missed safe-window expiry
  const newlyMissed: ScheduledMedication[] = [];
  const updatedMeds = nextState.scheduledMeds.map((med) => {
    if (
      med.status === 'TAKEN' ||
      med.status === 'MISSED' ||
      med.status === 'CUP_READY' ||
      med.status === 'AWAITING_CONFIRMATION'
    ) {
      return med;
    }
    if (nextMinutes > med.safeWindowEndMinutes) {
      const missedMed: ScheduledMedication = { ...med, status: 'MISSED' };
      newlyMissed.push(missedMed);
      return missedMed;
    }
    if (nextMinutes >= med.scheduledMinutes && med.status === 'UPCOMING') {
      return { ...med, status: 'DUE_NOW' as const };
    }
    return med;
  });

  if (newlyMissed.length > 0) {
    const newNotifs = newlyMissed
      .filter(
        (m) =>
          !nextState.caregiverNotifications.some(
            (n) => n.alert_type === 'MISSED_DOSE' && n.medication.id === m.id
          )
      )
      .map((m) => createMissedDoseNotification(nextState, m));

    const newHistoryEntries: MedicationHistoryEntry[] = newlyMissed
      .filter(
        (m) =>
          !nextState.medicationHistory.some(
            (h) => h.daysAgo === 0 && h.outcome === 'MISSED' && h.medicationId === m.id
          )
      )
      .map((m) => ({
        id: `hist-missed-${m.id}-${nextMinutes}`,
        daysAgo: 0,
        dateLabel: 'Today · Nov 20',
        timeLabel: m.safeWindowEndLabel,
        sortMinutes: m.safeWindowEndMinutes,
        medicationId: m.id,
        medicationName: m.name,
        dose: m.dose,
        category: 'SCHEDULED',
        outcome: 'MISSED',
        note: `Missed ${m.scheduledTimeLabel} dose (past ${m.safeWindowEndLabel} window) · Caregiver ${nextState.caregiverName} notified`,
        skipRiskLevel: m.skipRiskLevel,
      }));

    nextState = {
      ...nextState,
      scheduledMeds: updatedMeds,
      medicationHistory: [...newHistoryEntries, ...nextState.medicationHistory],
      caregiverNotifications: [...newNotifs, ...nextState.caregiverNotifications],
      hardware: {
        ...nextState.hardware,
        chassis_light_ring: 'AMBER_CAUTION',
      },
    };
  } else {
    nextState = {
      ...nextState,
      scheduledMeds: updatedMeds,
    };
  }

  return nextState;
}

export function orderPharmacyRefill(
  state: HmiState,
  medId: string,
  pharmacy: PharmacyPartner
): HmiState {
  const orderNumber = `RX-${medId.slice(0, 3).toUpperCase()}-${(state.stationMinutes + 412).toString()}`;
  const orderedAt = formatMinutesToTime(state.stationMinutes);

  return {
    ...state,
    selectedPharmacy: pharmacy,
    scheduledMeds: state.scheduledMeds.map((m) =>
      m.id === medId
        ? {
            ...m,
            refillOrdered: {
              pharmacy,
              orderId: orderNumber,
              orderedAt,
            },
          }
        : m
    ),
  };
}

export function requestMyChartRefill(state: HmiState, medId: string): HmiState {
  const med = state.scheduledMeds.find((m) => m.id === medId);
  if (!med) return state;

  const requestId = `MC-${medId.slice(0, 3).toUpperCase()}-${(state.stationMinutes + 718).toString()}`;
  const sentAt = formatMinutesToTime(state.stationMinutes);

  return {
    ...state,
    scheduledMeds: state.scheduledMeds.map((m) =>
      m.id === medId
        ? {
            ...m,
            myChartRefillRequested: {
              requestId,
              sentAt,
              portalLabel: 'Epic MyChart EHR (SMART on FHIR)',
            },
          }
        : m
    ),
  };
}

export function getMedicationsNeedingRefill(state: HmiState): ScheduledMedication[] {
  return state.scheduledMeds.filter(
    (m) =>
      m.dosesLeft < REFILL_REMINDER_THRESHOLD &&
      !m.refillOrdered &&
      !m.myChartRefillRequested &&
      !m.pcpRenewalRequested
  );
}

export function sendPcpRenewalMessage(
  state: HmiState,
  medId: string,
  customMessage?: string
): HmiState {
  const med = state.scheduledMeds.find((m) => m.id === medId);
  if (!med) return state;

  const sentAt = formatMinutesToTime(state.stationMinutes);
  const message =
    customMessage?.trim() ||
    `Hello ${state.pcpName}, ${state.patientName}'s prescription for ${med.name} ${med.dose} has 0 refills remaining. Please authorize a 90-day renewal to ${state.selectedPharmacy}.`;

  return {
    ...state,
    scheduledMeds: state.scheduledMeds.map((m) =>
      m.id === medId
        ? {
            ...m,
            pcpRenewalRequested: {
              doctorName: state.pcpName,
              sentAt,
              message,
            },
          }
        : m
    ),
  };
}

export function setScheduleMode(state: HmiState, mode: ScheduleMode): HmiState {
  return {
    ...state,
    scheduleMode: mode,
    lastEhrSyncLabel:
      mode === 'EPIC_MYCHART_EHR'
        ? `Synced at ${formatMinutesToTime(state.stationMinutes)} via SMART on FHIR`
        : state.lastEhrSyncLabel,
  };
}

export function updateManualSchedule(
  state: HmiState,
  medId: string,
  scheduledTimeLabel: string,
  foodRule: ScheduledMedication['foodRule']
): HmiState {
  return {
    ...state,
    scheduledMeds: state.scheduledMeds.map((m) => {
      if (m.id !== medId) return m;
      const otherInstructions = m.instructions.filter(
        (i) => i !== 'Take with Food' && i !== 'Empty Stomach' && i !== 'With or Without Food'
      );
      return {
        ...m,
        scheduledTimeLabel,
        foodRule,
        instructions: [foodRule, ...otherInstructions],
      };
    }),
  };
}

export function openRefillModal(
  state: HmiState,
  targetMedId?: string,
  preferredMode?: RefillMode
): HmiState {
  const resolvedMedId = targetMedId ?? state.refillTargetMedId;
  const med = state.scheduledMeds.find((m) => m.id === resolvedMedId);
  const mode = preferredMode ?? state.hardware.refill_mode;
  const shouldAutoUnlock = mode === 'OPEN_ACCESS' || (med ? med.dosesLeft === 0 : false);

  return {
    ...state,
    previousScreen:
      state.activeScreen === 'REFILL_MODAL' ? state.previousScreen : state.activeScreen,
    activeScreen: 'REFILL_MODAL',
    refillTargetMedId: resolvedMedId,
    hardware: {
      ...state.hardware,
      refill_mode: mode,
      carousel_lock: shouldAutoUnlock ? 'UNLOCKED_EMPTY' : 'LOCKED',
    },
    refillSession: {
      pinAuthorized: false,
      pinError: null,
      pushStatus: 'IDLE',
      rfidScanResult: null,
      openAccessStep: 1,
      filledSlotsCount: 0,
    },
  };
}

export function switchRefillMode(state: HmiState, mode: RefillMode): HmiState {
  return {
    ...state,
    hardware: {
      ...state.hardware,
      refill_mode: mode,
      carousel_lock: mode === 'OPEN_ACCESS' ? 'UNLOCKED_EMPTY' : 'LOCKED',
    },
    refillSession: {
      pinAuthorized: false,
      pinError: null,
      pushStatus: 'IDLE',
      rfidScanResult: null,
      openAccessStep: 1,
      filledSlotsCount: 0,
    },
  };
}

export function verifyRfidCartridge(state: HmiState): HmiState {
  const med = state.scheduledMeds.find((m) => m.id === state.refillTargetMedId);
  if (!med) return state;

  const lotNumber = `LOT-2026-${med.name.slice(0, 3).toUpperCase()}84`;
  const expirationDate = '09/2028';
  const cartridgeDoses = 28;

  return {
    ...state,
    scheduledMeds: state.scheduledMeds.map((m) =>
      m.id === med.id
        ? { ...m, dosesLeft: Math.min(m.maxCapacity, cartridgeDoses) }
        : m
    ),
    hardware: {
      ...state.hardware,
      refill_mode: 'PRE_PACK_RFID',
      carousel_lock: 'LOCKED',
      optical_sensor: 'DOSE_VERIFIED',
      chassis_light_ring: 'SOLID_GREEN',
    },
    refillSession: {
      ...state.refillSession,
      rfidScanResult: {
        verified: true,
        lotNumber,
        expirationDate,
        cartridgeDoses,
      },
    },
  };
}

export function submitCaregiverPin(state: HmiState, enteredPin: string): HmiState {
  if (enteredPin !== CAREGIVER_PIN_CODE) {
    return {
      ...state,
      hardware: {
        ...state.hardware,
        carousel_lock: 'LOCKED',
      },
      refillSession: {
        ...state.refillSession,
        pinAuthorized: false,
        pinError: 'Incorrect 4-digit PIN. Please try again or request caregiver app approval.',
      },
    };
  }

  return {
    ...state,
    hardware: {
      ...state.hardware,
      refill_mode: 'CAREGIVER_PIN',
      carousel_lock: 'UNLOCKED_AUTH',
      chassis_light_ring: 'SOLID_GREEN',
    },
    refillSession: {
      ...state.refillSession,
      pinAuthorized: true,
      pinError: null,
    },
  };
}

export function approveCaregiverPushRefill(state: HmiState): HmiState {
  return {
    ...state,
    hardware: {
      ...state.hardware,
      refill_mode: 'CAREGIVER_PIN',
      carousel_lock: 'UNLOCKED_AUTH',
      chassis_light_ring: 'SOLID_GREEN',
    },
    refillSession: {
      ...state.refillSession,
      pinAuthorized: true,
      pinError: null,
      pushStatus: 'APPROVED',
    },
  };
}

export function completeManualHopperReload(state: HmiState, dosesAdded: number): HmiState {
  const med = state.scheduledMeds.find((m) => m.id === state.refillTargetMedId);
  if (!med) return state;

  return {
    ...state,
    scheduledMeds: state.scheduledMeds.map((m) =>
      m.id === med.id
        ? { ...m, dosesLeft: Math.min(m.maxCapacity, m.dosesLeft + dosesAdded) }
        : m
    ),
    hardware: {
      ...state.hardware,
      carousel_lock: 'LOCKED',
      optical_sensor: 'DOSE_VERIFIED',
      chassis_light_ring: 'SOLID_GREEN',
    },
    refillSession: {
      ...state.refillSession,
      openAccessStep: 3,
      filledSlotsCount: dosesAdded,
    },
  };
}

export function closeRefillModal(state: HmiState): HmiState {
  const anyLow = state.scheduledMeds.some((m) => m.dosesLeft <= LOW_SUPPLY_THRESHOLD);
  return {
    ...state,
    activeScreen: state.previousScreen,
    hardware: {
      ...state.hardware,
      carousel_lock: 'LOCKED',
      optical_sensor: 'IDLE',
      chassis_light_ring: anyLow ? 'AMBER_CAUTION' : 'OFF',
    },
  };
}

export function verifyCaregiverPin(enteredPin: string): boolean {
  return enteredPin.trim() === CAREGIVER_PIN_CODE;
}

export function acknowledgeCaregiverNotification(
  state: HmiState,
  notifId: string,
  enteredPin: string
): HmiState {
  if (!verifyCaregiverPin(enteredPin)) {
    return state;
  }

  const acknowledgedAt = formatMinutesToTime(state.stationMinutes);
  return {
    ...state,
    caregiverNotifications: state.caregiverNotifications.map((n) =>
      n.id === notifId
        ? {
            ...n,
            acknowledged: true,
            acknowledgedBy: state.caregiverName,
            acknowledgedAt,
          }
        : n
    ),
  };
}

export function toggleComfortReminder(state: HmiState, reminderId: string): HmiState {
  return {
    ...state,
    comfortReminders: state.comfortReminders.map((r) =>
      r.id === reminderId ? { ...r, active: !r.active } : r
    ),
  };
}

export function setActiveScreen(state: HmiState, screen: ActiveScreen): HmiState {
  if (screen === 'REFILL_MODAL') {
    return openRefillModal(state);
  }
  return {
    ...state,
    activeScreen: screen,
    previousScreen: screen,
    lastCupTakenMessage: null,
  };
}

export function buildTabletDisplayState(state: HmiState): TabletDisplayStateJson {
  const activeMed =
    state.scheduledMeds.find((m) => m.id === state.selectedScheduledMedId) ??
    state.scheduledMeds[0];
  const activePrn =
    state.prnMeds.find((m) => m.id === state.selectedPrnMedId) ?? state.prnMeds[0];
  const prnEval = evaluatePrnLockout(activePrn, state.stationMinutes);

  const mappedScreen: TabletDisplayStateJson['active_screen'] =
    state.activeScreen === 'REFILL_MODAL'
      ? 'REFILL_MODAL'
      : state.activeScreen === 'INVENTORY_EHR_VIEW'
        ? 'INVENTORY_EHR_VIEW'
        : 'DOSING_VIEW';

  const mappedLed: TabletDisplayStateJson['hardware_status']['chassis_led'] =
    state.hardware.chassis_light_ring === 'GENTLE_PULSE_BLUE'
      ? 'PULSE_BLUE'
      : state.hardware.chassis_light_ring === 'SOLID_GREEN'
        ? 'SOLID_GREEN'
        : state.hardware.chassis_light_ring === 'AMBER_CAUTION'
          ? 'AMBER'
          : 'OFF';

  return {
    active_screen: mappedScreen,
    header: {
      greeting: getGreetingForTime(state.stationMinutes, state.patientFirstName),
      time: formatMinutesToTime(state.stationMinutes),
      privacy_mode: 'LOCAL_EDGE_ACTIVE',
    },
    active_medication: {
      name: activeMed.name,
      dose: activeMed.dose,
      food_rule: activeMed.foodRule,
      why_take_it: activeMed.whyTakeIt,
      skip_risk_level: activeMed.skipRiskLevel,
      skip_risk_explanation: activeMed.skipRiskExplanation,
    },
    prn_guard: {
      med_name: `${activePrn.name} ${activePrn.dose}`,
      last_taken: prnEval.lastTakenLabel,
      is_locked: prnEval.isLocked,
      cooldown_remaining: prnEval.cooldownLabel,
      explanation: prnEval.explanation,
    },
    inventory: {
      doses_left: activeMed.dosesLeft,
      refill_alert_active: activeMed.dosesLeft <= LOW_SUPPLY_THRESHOLD,
    },
    hardware_status: {
      carousel_solenoid: state.hardware.carousel_lock === 'LOCKED' ? 'LOCKED' : 'UNLOCKED',
      chassis_led: mappedLed,
      optical_verified: state.hardware.optical_sensor === 'DOSE_VERIFIED',
    },
    hardware_sensors: { ...state.hardware },
    caregiver_notifications: state.caregiverNotifications,
  };
}

export function createInitialMedicationHistory(): MedicationHistoryEntry[] {
  return [
    // Today (Nov 20, daysAgo: 0)
    {
      id: 'hist-d0-ibuprofen',
      daysAgo: 0,
      dateLabel: 'Today · Nov 20',
      timeLabel: '7:30 AM',
      sortMinutes: 450,
      medicationId: 'ibuprofen-200',
      medicationName: 'Ibuprofen',
      dose: '200mg',
      category: 'PRN',
      outcome: 'DISPENSED',
      note: 'As-needed relief dispensed · 6-hour spacing guard active',
    },
    {
      id: 'hist-d0-levo',
      daysAgo: 0,
      dateLabel: 'Today · Nov 20',
      timeLabel: '7:04 AM',
      sortMinutes: 424,
      medicationId: 'levothyroxine-50',
      medicationName: 'Levothyroxine',
      dose: '50mcg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray (Empty Stomach)',
      skipRiskLevel: 'MODERATE',
    },

    // Yesterday (Nov 19, daysAgo: 1)
    {
      id: 'hist-d1-atorv',
      daysAgo: 1,
      dateLabel: 'Yesterday · Nov 19',
      timeLabel: '8:05 PM',
      sortMinutes: 1205,
      medicationId: 'atorvastatin-20',
      medicationName: 'Atorvastatin',
      dose: '20mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray',
      skipRiskLevel: 'LOW',
    },
    {
      id: 'hist-d1-met',
      daysAgo: 1,
      dateLabel: 'Yesterday · Nov 19',
      timeLabel: '12:12 PM',
      sortMinutes: 732,
      medicationId: 'metformin-500',
      medicationName: 'Metformin',
      dose: '500mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken with lunch',
      skipRiskLevel: 'MODERATE',
    },
    {
      id: 'hist-d1-lis',
      daysAgo: 1,
      dateLabel: 'Yesterday · Nov 19',
      timeLabel: '8:04 AM',
      sortMinutes: 484,
      medicationId: 'lisinopril-10',
      medicationName: 'Lisinopril',
      dose: '10mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray (Take with Food)',
      skipRiskLevel: 'CRITICAL',
    },
    {
      id: 'hist-d1-levo',
      daysAgo: 1,
      dateLabel: 'Yesterday · Nov 19',
      timeLabel: '7:02 AM',
      sortMinutes: 422,
      medicationId: 'levothyroxine-50',
      medicationName: 'Levothyroxine',
      dose: '50mcg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken on empty stomach',
      skipRiskLevel: 'MODERATE',
    },

    // Wed · Nov 18 (daysAgo: 2)
    {
      id: 'hist-d2-atorv',
      daysAgo: 2,
      dateLabel: 'Wed · Nov 18',
      timeLabel: '8:10 PM',
      sortMinutes: 1210,
      medicationId: 'atorvastatin-20',
      medicationName: 'Atorvastatin',
      dose: '20mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray',
      skipRiskLevel: 'LOW',
    },
    {
      id: 'hist-d2-met',
      daysAgo: 2,
      dateLabel: 'Wed · Nov 18',
      timeLabel: '12:08 PM',
      sortMinutes: 728,
      medicationId: 'metformin-500',
      medicationName: 'Metformin',
      dose: '500mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken with lunch',
      skipRiskLevel: 'MODERATE',
    },
    {
      id: 'hist-d2-lis-missed',
      daysAgo: 2,
      dateLabel: 'Wed · Nov 18',
      timeLabel: '9:30 AM',
      sortMinutes: 570,
      medicationId: 'lisinopril-10',
      medicationName: 'Lisinopril',
      dose: '10mg',
      category: 'SCHEDULED',
      outcome: 'MISSED',
      note: 'Missed 8:00 AM dose (past 9:30 AM critical window) · Caregiver Clara Vance notified',
      skipRiskLevel: 'CRITICAL',
    },
    {
      id: 'hist-d2-levo',
      daysAgo: 2,
      dateLabel: 'Wed · Nov 18',
      timeLabel: '7:05 AM',
      sortMinutes: 425,
      medicationId: 'levothyroxine-50',
      medicationName: 'Levothyroxine',
      dose: '50mcg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken on empty stomach',
      skipRiskLevel: 'MODERATE',
    },

    // Tue · Nov 17 (daysAgo: 3)
    {
      id: 'hist-d3-atorv',
      daysAgo: 3,
      dateLabel: 'Tue · Nov 17',
      timeLabel: '8:00 PM',
      sortMinutes: 1200,
      medicationId: 'atorvastatin-20',
      medicationName: 'Atorvastatin',
      dose: '20mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray',
      skipRiskLevel: 'LOW',
    },
    {
      id: 'hist-d3-met',
      daysAgo: 3,
      dateLabel: 'Tue · Nov 17',
      timeLabel: '12:04 PM',
      sortMinutes: 724,
      medicationId: 'metformin-500',
      medicationName: 'Metformin',
      dose: '500mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken with lunch',
      skipRiskLevel: 'MODERATE',
    },
    {
      id: 'hist-d3-lis',
      daysAgo: 3,
      dateLabel: 'Tue · Nov 17',
      timeLabel: '8:02 AM',
      sortMinutes: 482,
      medicationId: 'lisinopril-10',
      medicationName: 'Lisinopril',
      dose: '10mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray (Take with Food)',
      skipRiskLevel: 'CRITICAL',
    },
    {
      id: 'hist-d3-levo',
      daysAgo: 3,
      dateLabel: 'Tue · Nov 17',
      timeLabel: '7:00 AM',
      sortMinutes: 420,
      medicationId: 'levothyroxine-50',
      medicationName: 'Levothyroxine',
      dose: '50mcg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken on empty stomach',
      skipRiskLevel: 'MODERATE',
    },

    // Mon · Nov 16 (daysAgo: 4)
    {
      id: 'hist-d4-atorv-missed',
      daysAgo: 4,
      dateLabel: 'Mon · Nov 16',
      timeLabel: '10:00 PM',
      sortMinutes: 1320,
      medicationId: 'atorvastatin-20',
      medicationName: 'Atorvastatin',
      dose: '20mg',
      category: 'SCHEDULED',
      outcome: 'MISSED',
      note: 'Missed 8:00 PM dose (low skip risk) · Resumed smoothly the next evening',
      skipRiskLevel: 'LOW',
    },
    {
      id: 'hist-d4-met',
      daysAgo: 4,
      dateLabel: 'Mon · Nov 16',
      timeLabel: '12:15 PM',
      sortMinutes: 735,
      medicationId: 'metformin-500',
      medicationName: 'Metformin',
      dose: '500mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken with lunch',
      skipRiskLevel: 'MODERATE',
    },
    {
      id: 'hist-d4-lis',
      daysAgo: 4,
      dateLabel: 'Mon · Nov 16',
      timeLabel: '8:06 AM',
      sortMinutes: 486,
      medicationId: 'lisinopril-10',
      medicationName: 'Lisinopril',
      dose: '10mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray (Take with Food)',
      skipRiskLevel: 'CRITICAL',
    },
    {
      id: 'hist-d4-levo',
      daysAgo: 4,
      dateLabel: 'Mon · Nov 16',
      timeLabel: '7:03 AM',
      sortMinutes: 423,
      medicationId: 'levothyroxine-50',
      medicationName: 'Levothyroxine',
      dose: '50mcg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken on empty stomach',
      skipRiskLevel: 'MODERATE',
    },

    // Sun · Nov 15 (daysAgo: 5)
    {
      id: 'hist-d5-atorv',
      daysAgo: 5,
      dateLabel: 'Sun · Nov 15',
      timeLabel: '8:04 PM',
      sortMinutes: 1204,
      medicationId: 'atorvastatin-20',
      medicationName: 'Atorvastatin',
      dose: '20mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray',
      skipRiskLevel: 'LOW',
    },
    {
      id: 'hist-d5-met',
      daysAgo: 5,
      dateLabel: 'Sun · Nov 15',
      timeLabel: '12:02 PM',
      sortMinutes: 722,
      medicationId: 'metformin-500',
      medicationName: 'Metformin',
      dose: '500mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken with lunch',
      skipRiskLevel: 'MODERATE',
    },
    {
      id: 'hist-d5-lis',
      daysAgo: 5,
      dateLabel: 'Sun · Nov 15',
      timeLabel: '8:01 AM',
      sortMinutes: 481,
      medicationId: 'lisinopril-10',
      medicationName: 'Lisinopril',
      dose: '10mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray (Take with Food)',
      skipRiskLevel: 'CRITICAL',
    },
    {
      id: 'hist-d5-levo',
      daysAgo: 5,
      dateLabel: 'Sun · Nov 15',
      timeLabel: '7:06 AM',
      sortMinutes: 426,
      medicationId: 'levothyroxine-50',
      medicationName: 'Levothyroxine',
      dose: '50mcg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken on empty stomach',
      skipRiskLevel: 'MODERATE',
    },

    // Sat · Nov 14 (daysAgo: 6)
    {
      id: 'hist-d6-atorv',
      daysAgo: 6,
      dateLabel: 'Sat · Nov 14',
      timeLabel: '8:02 PM',
      sortMinutes: 1202,
      medicationId: 'atorvastatin-20',
      medicationName: 'Atorvastatin',
      dose: '20mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray',
      skipRiskLevel: 'LOW',
    },
    {
      id: 'hist-d6-met',
      daysAgo: 6,
      dateLabel: 'Sat · Nov 14',
      timeLabel: '12:05 PM',
      sortMinutes: 725,
      medicationId: 'metformin-500',
      medicationName: 'Metformin',
      dose: '500mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken with lunch',
      skipRiskLevel: 'MODERATE',
    },
    {
      id: 'hist-d6-lis',
      daysAgo: 6,
      dateLabel: 'Sat · Nov 14',
      timeLabel: '8:03 AM',
      sortMinutes: 483,
      medicationId: 'lisinopril-10',
      medicationName: 'Lisinopril',
      dose: '10mg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Cup lifted from tray (Take with Food)',
      skipRiskLevel: 'CRITICAL',
    },
    {
      id: 'hist-d6-levo',
      daysAgo: 6,
      dateLabel: 'Sat · Nov 14',
      timeLabel: '7:01 AM',
      sortMinutes: 421,
      medicationId: 'levothyroxine-50',
      medicationName: 'Levothyroxine',
      dose: '50mcg',
      category: 'SCHEDULED',
      outcome: 'DISPENSED',
      note: 'Optical sensor verified · Taken on empty stomach',
      skipRiskLevel: 'MODERATE',
    },
  ];
}

export type MedicationHistoryFilter = 'ALL' | MedicationHistoryOutcome;
export type MedicationHistorySortOrder = 'NEWEST_FIRST' | 'OLDEST_FIRST';

export function filterMedicationHistory(
  entries: MedicationHistoryEntry[],
  filter: MedicationHistoryFilter = 'ALL',
  order: MedicationHistorySortOrder = 'NEWEST_FIRST'
): MedicationHistoryEntry[] {
  const withinSevenDays = entries.filter((e) => e.daysAgo >= 0 && e.daysAgo <= 6);
  const filtered =
    filter === 'ALL' ? withinSevenDays : withinSevenDays.filter((e) => e.outcome === filter);

  return [...filtered].sort((a, b) => {
    if (order === 'NEWEST_FIRST') {
      if (a.daysAgo !== b.daysAgo) return a.daysAgo - b.daysAgo;
      return b.sortMinutes - a.sortMinutes;
    }
    if (a.daysAgo !== b.daysAgo) return b.daysAgo - a.daysAgo;
    return a.sortMinutes - b.sortMinutes;
  });
}

export interface MedicationHistorySummary {
  total: number;
  dispensedCount: number;
  missedCount: number;
  scheduledAdherencePercent: number;
}

export function summarizeMedicationHistory(
  entries: MedicationHistoryEntry[]
): MedicationHistorySummary {
  const withinSevenDays = entries.filter((e) => e.daysAgo >= 0 && e.daysAgo <= 6);
  const dispensedCount = withinSevenDays.filter((e) => e.outcome === 'DISPENSED').length;
  const missedCount = withinSevenDays.filter((e) => e.outcome === 'MISSED').length;
  const scheduledEntries = withinSevenDays.filter((e) => e.category === 'SCHEDULED');
  const scheduledDispensed = scheduledEntries.filter((e) => e.outcome === 'DISPENSED').length;
  const scheduledAdherencePercent =
    scheduledEntries.length === 0
      ? 100
      : Math.round((scheduledDispensed / scheduledEntries.length) * 100);

  return {
    total: withinSevenDays.length,
    dispensedCount,
    missedCount,
    scheduledAdherencePercent,
  };
}

export function snoozeNudge(state: HmiState): HmiState {
  return {
    ...state,
    nudgeSnoozed: true,
  };
}

export interface AddScheduledMedicationInput {
  name: string;
  dose: string;
  drugType: 'RX' | 'OTC';
  scheduledTimeLabel: string;
  scheduledMinutes: number;
  foodRule: ScheduledMedication['foodRule'];
  whyTakeIt: string;
  skipRiskLevel: ScheduledMedication['skipRiskLevel'];
  skipRiskExplanation?: string;
  dosesLeft: number;
  pillShape?: 'oval' | 'round' | 'capsule';
  pillColorHex?: string;
  imprint?: string;
}

export function addScheduledMedication(
  state: HmiState,
  input: AddScheduledMedicationInput
): HmiState {
  const cleanName = input.name.trim();
  const cleanDose = input.dose.trim();
  if (!cleanName || !cleanDose) return state;

  const existing = state.scheduledMeds.find(
    (m) =>
      m.name.toLowerCase() === cleanName.toLowerCase() &&
      m.dose.toLowerCase() === cleanDose.toLowerCase()
  );
  if (existing) {
    return {
      ...state,
      selectedScheduledMedId: existing.id,
      scheduledMeds: state.scheduledMeds.map((m) =>
        m.id === existing.id
          ? {
              ...m,
              scheduledTimeLabel: input.scheduledTimeLabel,
              scheduledMinutes: input.scheduledMinutes,
              foodRule: input.foodRule,
              dosesLeft: Math.min(30, Math.max(1, input.dosesLeft)),
            }
          : m
      ),
    };
  }

  const safeWindowEndMinutes = Math.min(1430, input.scheduledMinutes + 90);
  const safeWindowEndLabel = formatMinutesToTime(safeWindowEndMinutes);
  const id = `med-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36).slice(-4)}`;
  const status: ScheduledMedication['status'] =
    state.stationMinutes >= input.scheduledMinutes &&
    state.stationMinutes <= safeWindowEndMinutes
      ? 'DUE_NOW'
      : 'UPCOMING';

  const defaultSkipExplanation =
    input.skipRiskExplanation?.trim() ||
    (input.skipRiskLevel === 'CRITICAL'
      ? `Critical: Take before ${safeWindowEndLabel} to stay steady and protected.`
      : input.skipRiskLevel === 'MODERATE'
        ? `Moderate: Keeping a consistent daily window around ${input.scheduledTimeLabel} gives best comfort.`
        : `Low: Gentle daily routine. If missed once, resume at your usual time tomorrow.`);

  const newMed: ScheduledMedication = {
    id,
    name: cleanName,
    dose: cleanDose,
    drugType: input.drugType,
    scheduledTimeLabel: input.scheduledTimeLabel,
    scheduledMinutes: input.scheduledMinutes,
    safeWindowEndLabel,
    safeWindowEndMinutes,
    foodRule: input.foodRule,
    instructions: [input.foodRule, 'Swallow Whole'],
    whyTakeIt: input.whyTakeIt.trim() || `Supports your daily wellness routine (${cleanName}).`,
    skipRiskLevel: input.skipRiskLevel,
    skipRiskExplanation: defaultSkipExplanation,
    status,
    lastDoseLabel: 'Newly added',
    dosesLeft: Math.min(30, Math.max(1, input.dosesLeft)),
    maxCapacity: 30,
    refillsRemaining: input.drugType === 'RX' ? 3 : 5,
    pillVisual: {
      shape: input.pillShape ?? 'oval',
      colorHex: input.pillColorHex ?? '#E8E3D5',
      imprint: (input.imprint ?? cleanName.slice(0, 3)).toUpperCase(),
    },
    assignedSlots: [1, 2, 3, 4, 5, 6, 7],
  };

  const nextScheduledMeds = [...state.scheduledMeds, newMed].sort(
    (a, b) => a.scheduledMinutes - b.scheduledMinutes
  );

  const nextNotifications =
    newMed.dosesLeft <= LOW_SUPPLY_THRESHOLD
      ? [createLowSupplyNotification(state, newMed), ...state.caregiverNotifications]
      : state.caregiverNotifications;

  return {
    ...state,
    selectedScheduledMedId: newMed.id,
    scheduledMeds: nextScheduledMeds,
    caregiverNotifications: nextNotifications,
  };
}

export interface AddPrnMedicationInput {
  name: string;
  dose: string;
  drugType: 'RX' | 'OTC';
  purpose: string;
  intervalHours: number;
  dosesLeft: number;
}

export function addPrnMedication(state: HmiState, input: AddPrnMedicationInput): HmiState {
  const cleanName = input.name.trim();
  const cleanDose = input.dose.trim();
  if (!cleanName || !cleanDose) return state;

  const existing = state.prnMeds.find(
    (m) =>
      m.name.toLowerCase() === cleanName.toLowerCase() &&
      m.dose.toLowerCase() === cleanDose.toLowerCase()
  );
  if (existing) {
    return {
      ...state,
      selectedPrnMedId: existing.id,
    };
  }

  const newPrn: PrnMedication = {
    id: `prn-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36).slice(-4)}`,
    name: cleanName,
    dose: cleanDose,
    drugType: input.drugType,
    purpose: input.purpose.trim() || 'As-needed gentle comfort',
    intervalHours: Math.max(2, Math.min(24, input.intervalHours)),
    lastTakenMinutes: null,
    safetyNote: 'To keep your dosing safe and comfortable',
    comfortTip: 'A glass of water and a few quiet minutes of rest can complement this dose.',
    dosesLeft: Math.min(30, Math.max(1, input.dosesLeft)),
    maxCapacity: 30,
  };

  return {
    ...state,
    selectedPrnMedId: newPrn.id,
    prnMeds: [...state.prnMeds, newPrn],
  };
}

export function getNextReleaseLabel(med: ScheduledMedication): string {
  if (med.status === 'DUE_NOW') return `Due Now · ${med.scheduledTimeLabel}`;
  if (med.status === 'DISPENSING') return 'Dispensing Now';
  if (med.status === 'CUP_READY') return 'Cup Ready in Tray';
  if (med.status === 'AWAITING_CONFIRMATION') return 'Tray Empty · Confirm Taken';
  if (med.status === 'TAKEN') return `Tomorrow · ${med.scheduledTimeLabel}`;
  if (med.status === 'MISSED') return `Tomorrow · ${med.scheduledTimeLabel} (Missed Today)`;
  return `Today · ${med.scheduledTimeLabel}`;
}

export interface MonthlySupplyChartBar {
  id: string;
  name: string;
  dose: string;
  drugType: 'RX' | 'OTC';
  regimenType: 'SCHEDULED' | 'PRN';
  dosesLeft: number;
  monthlyCapacity: number;
  percentRemaining: number;
  isLowSupply: boolean;
  needsRefillReminder: boolean;
}

export function getMonthlySupplyChartData(state: HmiState): MonthlySupplyChartBar[] {
  const scheduledBars: MonthlySupplyChartBar[] = state.scheduledMeds.map((m) => ({
    id: m.id,
    name: m.name,
    dose: m.dose,
    drugType: m.drugType,
    regimenType: 'SCHEDULED',
    dosesLeft: m.dosesLeft,
    monthlyCapacity: m.maxCapacity,
    percentRemaining: Math.min(100, Math.round((m.dosesLeft / m.maxCapacity) * 100)),
    isLowSupply: m.dosesLeft <= LOW_SUPPLY_THRESHOLD,
    needsRefillReminder: m.dosesLeft < REFILL_REMINDER_THRESHOLD,
  }));

  const prnBars: MonthlySupplyChartBar[] = state.prnMeds.map((m) => ({
    id: m.id,
    name: m.name,
    dose: m.dose,
    drugType: m.drugType,
    regimenType: 'PRN',
    dosesLeft: m.dosesLeft,
    monthlyCapacity: m.maxCapacity,
    percentRemaining: Math.min(100, Math.round((m.dosesLeft / m.maxCapacity) * 100)),
    isLowSupply: m.dosesLeft <= LOW_SUPPLY_THRESHOLD,
    needsRefillReminder: m.dosesLeft < REFILL_REMINDER_THRESHOLD,
  }));

  return [...scheduledBars, ...prnBars];
}

// ---------------------------------------------------------------------------
// Patient Setup, Medical Records Upload & Elder/Caregiver Safety Lock Engine
// ---------------------------------------------------------------------------

export interface MyChartSelectableRecord {
  key: string;
  title: string;
  category: MedicalRecordCategory;
  summary: string;
}

export const MYCHART_AVAILABLE_RECORDS: MyChartSelectableRecord[] = [
  {
    key: 'mychart-meds',
    title: 'Active Medication List & Dosing Windows',
    category: 'Medication List',
    summary: 'Full prescription roster, pill strengths, food rules, and skip-risk priorities.',
  },
  {
    key: 'mychart-allergies',
    title: 'Known Allergies & Drug Interactions',
    category: 'Allergies & Conditions',
    summary: 'Penicillin allergy, hypertension, and type 2 diabetes monitoring flags.',
  },
  {
    key: 'mychart-labs',
    title: 'Recent Lab Panel (A1C, Kidney & BP Log)',
    category: 'Lab Results',
    summary: 'HbA1c 6.7%, eGFR normal, home blood pressure target < 130/80 mmHg.',
  },
  {
    key: 'mychart-visit',
    title: 'Dr. Sarah Patel Visit Summary (Nov 10)',
    category: 'Doctor Visit Summary',
    summary: 'Continue morning Lisinopril + Aspirin + Vitamin D3 cup with breakfast.',
  },
  {
    key: 'mychart-careplan',
    title: 'Care Team & Telemedicine Directives',
    category: 'Emergency & Care Notes',
    summary: 'Authorized care team: Dr. Sarah Patel, MD & Clara Vance (Care Partner).',
  },
];

export interface GuardianVerificationResult {
  valid: boolean;
  role?: 'CAREGIVER' | 'MEDICAL_TEAM';
  verifierName?: string;
}

export function verifyGuardianOrMedicalCode(
  code: string,
  state?: Pick<HmiState, 'caregiverName' | 'pcpName'>
): GuardianVerificationResult {
  const cleaned = code.trim();
  if (cleaned === CAREGIVER_PIN_CODE) {
    return {
      valid: true,
      role: 'CAREGIVER',
      verifierName: state?.caregiverName ?? 'Clara Vance',
    };
  }
  if (cleaned === MEDICAL_TEAM_PIN_CODE) {
    return {
      valid: true,
      role: 'MEDICAL_TEAM',
      verifierName: state?.pcpName ?? 'Dr. Sarah Patel, MD',
    };
  }
  return { valid: false };
}

function isProtectedActionAllowed(state: HmiState): boolean {
  if (!state.patientSetup.elderCaregiverProtectionEnabled) return true;
  return state.patientSetup.caregiverUnlockedBy !== null;
}

export function unlockPatientSetupGuard(state: HmiState, pin: string): HmiState {
  const result = verifyGuardianOrMedicalCode(pin, state);
  if (!result.valid || !result.role || !result.verifierName) return state;

  const nowLabel = formatMinutesToTime(state.stationMinutes);
  return {
    ...state,
    patientSetup: {
      ...state.patientSetup,
      caregiverUnlockedBy: {
        role: result.role,
        name: result.verifierName,
        unlockedAt: nowLabel,
      },
    },
  };
}

export function lockPatientSetupGuard(state: HmiState): HmiState {
  return {
    ...state,
    patientSetup: {
      ...state.patientSetup,
      caregiverUnlockedBy: null,
    },
  };
}

export function setElderCaregiverProtection(
  state: HmiState,
  enabled: boolean
): HmiState {
  // Turning OFF elder/caregiver protection requires an authorized Caregiver or Medical Team session
  if (!enabled && state.patientSetup.elderCaregiverProtectionEnabled && !isProtectedActionAllowed(state)) {
    return state;
  }

  return {
    ...state,
    patientSetup: {
      ...state.patientSetup,
      elderCaregiverProtectionEnabled: enabled,
      caregiverUnlockedBy: enabled ? null : state.patientSetup.caregiverUnlockedBy,
    },
  };
}

export function savePatientLoginSetup(
  state: HmiState,
  input: { patientName: string; username: string; password?: string }
): HmiState {
  const cleanName = input.patientName.trim();
  const cleanUser = input.username.trim();
  if (!cleanName || !cleanUser) return state;
  if (input.password !== undefined && input.password.length > 0 && input.password.length < 6) {
    return state;
  }

  const firstName = cleanName.split(/\s+/)[0] || state.patientFirstName;
  const nowLabel = formatMinutesToTime(state.stationMinutes);

  return {
    ...state,
    patientName: cleanName,
    patientFirstName: firstName,
    patientSetup: {
      ...state.patientSetup,
      loginConfigured: true,
      loginUsername: cleanUser,
      loginUpdatedAt: `Saved today at ${nowLabel}`,
    },
  };
}

export function setStationConnectivityMode(
  state: HmiState,
  mode: StationConnectivityMode
): HmiState {
  // Disconnecting from a doctor portal to Closed-Loop is protected when elder/caregiver guard is enabled
  if (
    mode === 'CLOSED_LOOP' &&
    state.patientSetup.connectivityMode === 'PORTAL_CONNECTED' &&
    !isProtectedActionAllowed(state)
  ) {
    return state;
  }

  return {
    ...state,
    scheduleMode: mode === 'CLOSED_LOOP' ? 'MANUAL_SETUP' : 'EPIC_MYCHART_EHR',
    patientSetup: {
      ...state.patientSetup,
      connectivityMode: mode,
      portalConnected: mode === 'CLOSED_LOOP' ? false : state.patientSetup.portalConnected,
    },
  };
}

export function connectMedicalPortal(
  state: HmiState,
  provider: PortalProvider,
  accountLabel: string
): HmiState {
  const cleanAccount = accountLabel.trim();
  if (!cleanAccount) return state;

  const nowLabel = formatMinutesToTime(state.stationMinutes);
  return {
    ...state,
    scheduleMode: 'EPIC_MYCHART_EHR',
    lastEhrSyncLabel: `Today at ${nowLabel} via ${provider}`,
    patientSetup: {
      ...state.patientSetup,
      connectivityMode: 'PORTAL_CONNECTED',
      portalProvider: provider,
      portalConnected: true,
      portalAccountLabel: cleanAccount,
      portalLastSyncAt: `Today at ${nowLabel}`,
    },
  };
}

export function setUploadsStopped(state: HmiState, stopped: boolean): HmiState {
  // Elder/caregiver protection blocks patients from stopping or changing upload settings without Caregiver/Medical Team verification
  if (!isProtectedActionAllowed(state)) {
    return state;
  }

  const nowLabel = formatMinutesToTime(state.stationMinutes);
  const actorLabel = state.patientSetup.caregiverUnlockedBy
    ? `${state.patientSetup.caregiverUnlockedBy.name} (${
        state.patientSetup.caregiverUnlockedBy.role === 'MEDICAL_TEAM'
          ? 'Medical Team'
          : 'Caregiver'
      })`
    : `${state.patientName} (Independent)`;

  return {
    ...state,
    patientSetup: {
      ...state.patientSetup,
      uploadsStopped: stopped,
      uploadsStoppedBy: stopped ? actorLabel : null,
      uploadsStoppedAt: stopped ? `Today at ${nowLabel}` : null,
    },
  };
}

export function importMyChartRecords(
  state: HmiState,
  selectedKeys: string[]
): HmiState {
  if (
    state.patientSetup.uploadsStopped ||
    state.patientSetup.connectivityMode !== 'PORTAL_CONNECTED' ||
    !state.patientSetup.portalConnected ||
    selectedKeys.length === 0
  ) {
    return state;
  }

  const nowLabel = formatMinutesToTime(state.stationMinutes);
  const existingTitles = new Set(
    state.patientSetup.medicalRecords.map((r) => r.title.toLowerCase())
  );

  const newlyImported: PatientMedicalRecord[] = [];
  for (const key of selectedKeys) {
    const template = MYCHART_AVAILABLE_RECORDS.find((item) => item.key === key);
    if (!template || existingTitles.has(template.title.toLowerCase())) continue;

    newlyImported.push({
      id: `rec-import-${key}-${Date.now().toString(36).slice(-4)}`,
      title: template.title,
      category: template.category,
      source: 'MYCHART_IMPORT',
      summary: template.summary,
      uploadedAt: `Today · ${nowLabel}`,
      uploadedBy: `${state.patientSetup.portalProvider} Digital Import`,
    });
  }

  if (newlyImported.length === 0) {
    return {
      ...state,
      patientSetup: {
        ...state.patientSetup,
        portalLastSyncAt: `Today at ${nowLabel}`,
      },
    };
  }

  return {
    ...state,
    patientSetup: {
      ...state.patientSetup,
      portalLastSyncAt: `Today at ${nowLabel}`,
      medicalRecords: [...newlyImported, ...state.patientSetup.medicalRecords],
    },
  };
}

export interface AddManualMedicalRecordInput {
  title: string;
  category: MedicalRecordCategory;
  summary: string;
  fileName?: string;
  fileSizeLabel?: string;
}

export function addManualMedicalRecord(
  state: HmiState,
  input: AddManualMedicalRecordInput
): HmiState {
  if (state.patientSetup.uploadsStopped) return state;

  const cleanTitle = input.title.trim();
  const cleanSummary = input.summary.trim();
  if (!cleanTitle) return state;

  const nowLabel = formatMinutesToTime(state.stationMinutes);
  const isFileUpload = Boolean(input.fileName && input.fileName.trim().length > 0);
  const uploader = state.patientSetup.caregiverUnlockedBy
    ? `${state.patientSetup.caregiverUnlockedBy.name} (${
        state.patientSetup.caregiverUnlockedBy.role === 'MEDICAL_TEAM'
          ? 'Medical Team'
          : 'Caregiver'
      })`
    : state.patientName;

  const newRecord: PatientMedicalRecord = {
    id: `rec-manual-${Date.now().toString(36).slice(-5)}-${Math.random().toString(36).slice(2, 5)}`,
    title: cleanTitle,
    category: input.category,
    source: isFileUpload ? 'MANUAL_UPLOAD' : 'MANUAL_ENTRY',
    summary:
      cleanSummary ||
      (isFileUpload
        ? `Manually uploaded document stored locally on this station (${input.fileName}).`
        : 'Manually entered patient health note stored locally on this station.'),
    fileName: input.fileName?.trim() || undefined,
    fileSizeLabel: input.fileSizeLabel?.trim() || undefined,
    uploadedAt: `Today · ${nowLabel}`,
    uploadedBy: uploader,
  };

  return {
    ...state,
    patientSetup: {
      ...state.patientSetup,
      medicalRecords: [newRecord, ...state.patientSetup.medicalRecords],
    },
  };
}

export function removeMedicalRecord(state: HmiState, recordId: string): HmiState {
  // Removing stored medical records is caregiver/medical-team protected when elder guard is enabled
  if (!isProtectedActionAllowed(state)) return state;

  return {
    ...state,
    patientSetup: {
      ...state.patientSetup,
      medicalRecords: state.patientSetup.medicalRecords.filter((r) => r.id !== recordId),
    },
  };
}

// ---------------------------------------------------------------------------
// IoT Hardware & Sensor Telemetry Simulator Engine (Portfolio Demo Controls)
// ---------------------------------------------------------------------------

export const MOTOR_ACTUATOR_TOAST_MESSAGE =
  '⚙️ Motor Actuator: Rotating 28-dose carousel... Solenoid released 1 unit down the delivery chute.';
export const TRAY_STAGING_PRESENT_STATUS = 'Pill Cup Present in Staging Dish';
export const OPTICAL_INSPECTION_VERIFIED_MESSAGE =
  '📷 Optical Sensor: Active (RAM Only) — Verified: Lisinopril 10mg (1 tablet). Pill count matched.';

export function simulateHopperCarouselDrop(state: HmiState): HmiState {
  const nowLabel = formatMinutesToTime(state.stationMinutes);
  const targetMed =
    state.scheduledMeds.find((m) => m.id === 'lisinopril-10') ?? state.scheduledMeds[0];

  const nextCupIds =
    state.cupMedIds.length > 0 ? state.cupMedIds : targetMed ? [targetMed.id] : [];

  return {
    ...state,
    cupMedId: state.cupMedId ?? targetMed?.id ?? null,
    cupMedIds: nextCupIds,
    cupMedType: state.cupMedType ?? 'SCHEDULED',
    hardware: {
      ...state.hardware,
      carousel_lock: 'LOCKED',
      tray_weight_sensor: 'CUP_PRESENT',
      chassis_light_ring: 'SOLID_GREEN',
    },
    hardwareTelemetry: {
      ...state.hardwareTelemetry,
      trayStatusOverride: TRAY_STAGING_PRESENT_STATUS,
      lastMotorEventMessage: MOTOR_ACTUATOR_TOAST_MESSAGE,
      lastMotorEventTimestamp: nowLabel,
      carouselDropsCount: state.hardwareTelemetry.carouselDropsCount + 1,
    },
  };
}

export function simulateDownwardOpticalInspection(state: HmiState): HmiState {
  const nowLabel = formatMinutesToTime(state.stationMinutes);
  return {
    ...state,
    hardware: {
      ...state.hardware,
      optical_sensor: 'DOSE_VERIFIED',
      chassis_light_ring: 'SOLID_GREEN',
    },
    hardwareTelemetry: {
      ...state.hardwareTelemetry,
      lastOpticalInspectionMessage: OPTICAL_INSPECTION_VERIFIED_MESSAGE,
      lastOpticalInspectionTimestamp: nowLabel,
      opticalInspectionsCount: state.hardwareTelemetry.opticalInspectionsCount + 1,
    },
  };
}

export function toggleOfflineEdgeMode(state: HmiState): HmiState {
  const nextOffline = !state.hardwareTelemetry.offlineEdgeMode;
  return {
    ...state,
    hardwareTelemetry: {
      ...state.hardwareTelemetry,
      offlineEdgeMode: nextOffline,
      networkStatusLabel: nextOffline
        ? 'Offline (Local Edge Database)'
        : 'Online (Synced with MyChart)',
    },
  };
}

export function setAppLanguage(state: HmiState, language: AppLanguage): HmiState {
  return {
    ...state,
    language,
  };
}





