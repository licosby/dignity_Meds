import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAREGIVER_PIN_CODE,
  MEDICAL_TEAM_PIN_CODE,
  acknowledgeCaregiverNotification,
  addManualMedicalRecord,
  addPrnMedication,
  addScheduledMedication,
  advanceStationClock,
  buildTabletDisplayState,
  completeManualHopperReload,
  completeScheduledDispense,
  confirmMedicationsTaken,
  connectMedicalPortal,
  createInitialHmiState,
  dispensePrnMedication,
  evaluatePrnLockout,
  filterMedicationHistory,
  getMedicationsNeedingRefill,
  getMonthlySupplyChartData,
  getNextReleaseLabel,
  getNextScheduledCupGroup,
  getTimePeriodGroups,
  importMyChartRecords,
  liftCupFromTray,
  lockPatientSetupGuard,
  markDoseMissed,
  markTimePeriodMissed,
  openRefillModal,
  orderPharmacyRefill,
  removeMedicalRecord,
  requestMyChartRefill,
  resolveOpticalMismatch,
  savePatientLoginSetup,
  sendPcpRenewalMessage,
  MOTOR_ACTUATOR_TOAST_MESSAGE,
  OPTICAL_INSPECTION_VERIFIED_MESSAGE,
  TRAY_STAGING_PRESENT_STATUS,
  setAppLanguage,
  setElderCaregiverProtection,
  setStationConnectivityMode,
  setUploadsStopped,
  simulateDownwardOpticalInspection,
  simulateHopperCarouselDrop,
  snoozeNudge,
  startScheduledDispense,
  startTimePeriodDispense,
  submitCaregiverPin,
  summarizeMedicationHistory,
  switchRefillMode,
  toggleOfflineEdgeMode,
  unlockPatientSetupGuard,
  verifyCaregiverPin,
  verifyRfidCartridge,
} from './hmiEngine';
import { getLocalizedCopy } from './i18n';
import { COMMON_MEDICATION_PAIRINGS, searchCompendiumCatalog } from './drugCatalog';

test('scheduled dispense senses empty tray after lift, then confirms taken via "Hey, I took those", decrements stock to 5, and emits low-supply caregiver push notification', () => {
  let state = createInitialHmiState();
  assert.equal(state.activeScreen, 'HOME_DASHBOARD');
  // Lisinopril starts at 6 doses remaining
  const initialLisinopril = state.scheduledMeds.find((m) => m.id === 'lisinopril-10')!;
  assert.equal(initialLisinopril.dosesLeft, 6);
  assert.equal(state.caregiverNotifications.length, 1); // Metformin starts at 5

  // Step 1: Start dispensing 8:00 AM cup
  state = startScheduledDispense(state, 'lisinopril-10');
  assert.equal(state.hardware.optical_sensor, 'INSPECTING_WELL');
  assert.equal(state.hardware.chassis_light_ring, 'GENTLE_PULSE_BLUE');

  // Step 2: Optical sensor verifies drop, cup present in tray
  state = completeScheduledDispense(state);
  assert.equal(state.hardware.optical_sensor, 'DOSE_VERIFIED');
  assert.equal(state.hardware.tray_weight_sensor, 'CUP_PRESENT');
  assert.equal(state.hardware.chassis_light_ring, 'SOLID_GREEN');

  // Step 3: Senior lifts cup -> machine senses tray is empty -> awaits "Hey, I took those"
  state = liftCupFromTray(state);
  assert.equal(state.hardware.tray_weight_sensor, 'EMPTY');
  assert.equal(state.awaitingTakeConfirmMedId, 'lisinopril-10');
  assert.equal(state.awaitingTakeConfirmMedType, 'SCHEDULED');
  assert.equal(
    state.scheduledMeds.find((m) => m.id === 'lisinopril-10')!.status,
    'AWAITING_CONFIRMATION'
  );

  // Step 4: Senior taps "Hey, I took those"
  state = confirmMedicationsTaken(state);
  assert.equal(state.awaitingTakeConfirmMedId, null);
  assert.equal(state.hardware.tray_weight_sensor, 'CUP_REMOVED');
  assert.equal(
    state.lastCupTakenMessage,
    'Take your time with a full glass of water. Have a wonderful morning, Eleanor!'
  );

  const afterLisinopril = state.scheduledMeds.find((m) => m.id === 'lisinopril-10')!;
  assert.equal(afterLisinopril.status, 'TAKEN');
  assert.equal(afterLisinopril.dosesLeft, 5);
  assert.equal(afterLisinopril.lastDoseLabel, 'Today · 8:00 AM');
  assert.equal(getNextReleaseLabel(afterLisinopril), 'Tomorrow · 8:00 AM');

  // Caregiver push notification triggered for 5 doses remaining on Lisinopril
  const lowSupplyPush = state.caregiverNotifications.find(
    (n) => n.alert_type === 'LOW_SUPPLY' && n.medication.id === 'lisinopril-10'
  );
  assert.ok(lowSupplyPush, 'Expected LOW_SUPPLY caregiver push notification for Lisinopril');
  assert.equal(lowSupplyPush.patient_name, 'Eleanor Vance');
  assert.equal(lowSupplyPush.medication.name, 'Lisinopril');
  assert.equal(lowSupplyPush.medication.doses_remaining, 5);
  assert.match(lowSupplyPush.push_notification.body, /Eleanor Vance/);
  assert.match(lowSupplyPush.push_notification.body, /Lisinopril 10mg/);
  assert.match(lowSupplyPush.push_notification.body, /5 doses remaining/);
});

test('optical mismatch triggers AMBER_CAUTION and recovers cleanly', () => {
  let state = createInitialHmiState();
  state = { ...state, simulateNextOpticalMismatch: true };
  state = startScheduledDispense(state, 'lisinopril-10');
  state = completeScheduledDispense(state);

  assert.equal(state.hardware.optical_sensor, 'MISMATCH_ALERT');
  assert.equal(state.hardware.chassis_light_ring, 'AMBER_CAUTION');
  assert.equal(state.hardware.tray_weight_sensor, 'EMPTY');

  state = resolveOpticalMismatch(state);
  assert.equal(state.hardware.optical_sensor, 'IDLE');
  assert.equal(state.hardware.chassis_light_ring, 'GENTLE_PULSE_BLUE');
});

test('PRN Safety Guard keeps Ibuprofen locked for 5h 30m at 8:00 AM and unlocks after 6 hours', () => {
  let state = createInitialHmiState();
  const ibuprofen = state.prnMeds.find((m) => m.id === 'ibuprofen-200')!;

  const evalAt8am = evaluatePrnLockout(ibuprofen, state.stationMinutes);
  assert.equal(evalAt8am.isLocked, true);
  assert.equal(evalAt8am.cooldownLabel, '5h 30m');
  assert.equal(evalAt8am.lastTakenLabel, '7:30 AM');

  // Attempt to dispense while locked must keep solenoid LOCKED and not dispense cup
  const attempted = dispensePrnMedication(state, 'ibuprofen-200');
  assert.equal(attempted.hardware.carousel_lock, 'LOCKED');
  assert.equal(attempted.cupMedId, null);

  // Advance clock by 5h 30m (330 min) -> 1:30 PM -> unlocks
  const unlockedEval = evaluatePrnLockout(ibuprofen, state.stationMinutes + 330);
  assert.equal(unlockedEval.isLocked, false);
  assert.equal(unlockedEval.cooldownLabel, 'Available now');

  // Dispense available Acetaminophen -> lift cup -> tap "Hey, I took those" -> enters 4-hour lockout
  state = dispensePrnMedication(state, 'acetaminophen-500');
  assert.equal(state.hardware.tray_weight_sensor, 'CUP_PRESENT');
  state = liftCupFromTray(state);
  assert.equal(state.hardware.tray_weight_sensor, 'EMPTY');
  assert.equal(state.awaitingTakeConfirmMedId, 'acetaminophen-500');
  state = confirmMedicationsTaken(state);
  const acetaminophen = state.prnMeds.find((m) => m.id === 'acetaminophen-500')!;
  const afterEval = evaluatePrnLockout(acetaminophen, state.stationMinutes);
  assert.equal(afterEval.isLocked, true);
  assert.equal(afterEval.cooldownLabel, '4h');
});

test('missed dose after critical skip-risk window formats MISSED_DOSE caregiver push payload', () => {
  let state = createInitialHmiState();
  // Advance clock +100 mins (8:00 AM -> 9:40 AM, past 9:30 AM critical window for Lisinopril)
  state = advanceStationClock(state, 100);

  const lisinopril = state.scheduledMeds.find((m) => m.id === 'lisinopril-10')!;
  assert.equal(lisinopril.status, 'MISSED');
  assert.equal(state.hardware.chassis_light_ring, 'AMBER_CAUTION');

  const missedPush = state.caregiverNotifications.find(
    (n) => n.alert_type === 'MISSED_DOSE' && n.medication.id === 'lisinopril-10'
  );
  assert.ok(missedPush, 'Expected MISSED_DOSE caregiver push payload');
  assert.equal(missedPush.severity, 'HIGH');
  assert.equal(missedPush.patient_name, 'Eleanor Vance');
  assert.equal(missedPush.medication.name, 'Lisinopril');
  assert.equal(missedPush.medication.skip_risk_level, 'CRITICAL');
  assert.match(missedPush.push_notification.body, /Eleanor Vance/);
  assert.match(missedPush.push_notification.body, /Lisinopril 10mg/);
  assert.match(missedPush.push_notification.body, /missed/i);
});

test('explicit markDoseMissed triggers MISSED_DOSE push notification without duplicating', () => {
  let state = createInitialHmiState();
  state = markDoseMissed(state, 'lisinopril-10');
  state = markDoseMissed(state, 'lisinopril-10'); // idempotent

  const missedNotifs = state.caregiverNotifications.filter(
    (n) => n.alert_type === 'MISSED_DOSE' && n.medication.id === 'lisinopril-10'
  );
  assert.equal(missedNotifs.length, 1);
});

test('Tri-Modal Refill System handles RFID, Caregiver PIN validation, and Open Access reload', () => {
  let state = createInitialHmiState();
  state = openRefillModal(state, 'metformin-500', 'CAREGIVER_PIN');
  assert.equal(state.hardware.carousel_lock, 'LOCKED');

  // Wrong PIN keeps carousel locked
  state = submitCaregiverPin(state, '0000');
  assert.equal(state.hardware.carousel_lock, 'LOCKED');
  assert.ok(state.refillSession.pinError);

  // Correct PIN unlocks solenoid
  state = submitCaregiverPin(state, CAREGIVER_PIN_CODE);
  assert.equal(state.hardware.carousel_lock, 'UNLOCKED_AUTH');
  assert.equal(state.refillSession.pinAuthorized, true);

  // Switch to Open Access -> unlocks automatically -> reload 14 doses
  state = switchRefillMode(state, 'OPEN_ACCESS');
  assert.equal(state.hardware.carousel_lock, 'UNLOCKED_EMPTY');
  state = completeManualHopperReload(state, 14);
  assert.equal(state.hardware.carousel_lock, 'LOCKED');
  assert.equal(state.scheduledMeds.find((m) => m.id === 'metformin-500')!.dosesLeft, 19);

  // Switch to Pre-Pack RFID -> verifies lot & fills to 28 doses
  state = switchRefillMode(state, 'PRE_PACK_RFID');
  state = verifyRfidCartridge(state);
  assert.equal(state.refillSession.rfidScanResult?.verified, true);
  assert.equal(state.scheduledMeds.find((m) => m.id === 'metformin-500')!.dosesLeft, 28);
});

test('1-Tap pharmacy refill, PCP renewal, and TABLET_DISPLAY_STATE serialization', () => {
  let state = createInitialHmiState();
  state = orderPharmacyRefill(state, 'metformin-500', 'CVS');
  assert.equal(
    state.scheduledMeds.find((m) => m.id === 'metformin-500')!.refillOrdered?.pharmacy,
    'CVS'
  );

  state = sendPcpRenewalMessage(state, 'levothyroxine-50');
  assert.ok(
    state.scheduledMeds.find((m) => m.id === 'levothyroxine-50')!.pcpRenewalRequested?.sentAt
  );

  const json = buildTabletDisplayState(state);
  assert.equal(json.active_screen, 'DOSING_VIEW');
  assert.equal(json.header.privacy_mode, 'LOCAL_EDGE_ACTIVE');
  assert.equal(json.active_medication.name, 'Lisinopril');
  assert.equal(json.prn_guard.is_locked, true);
  assert.equal(json.hardware_status.carousel_solenoid, 'LOCKED');
  assert.ok(Array.isArray(json.caregiver_notifications));
});

test('7-day medication history covers past 7 days, filters & sorts chronologically, and logs live dispensed and missed doses', () => {
  let state = createInitialHmiState();

  // Verify 7-day span (daysAgo 0..6) and initial summary counts
  const distinctDays = new Set(state.medicationHistory.map((e) => e.daysAgo));
  assert.equal(distinctDays.size, 7);
  assert.ok(distinctDays.has(0) && distinctDays.has(6));

  const initialSummary = summarizeMedicationHistory(state.medicationHistory);
  assert.equal(initialSummary.missedCount, 2);
  assert.ok(initialSummary.dispensedCount >= 20);
  assert.equal(
    initialSummary.total,
    initialSummary.dispensedCount + initialSummary.missedCount
  );

  // Filter missed only & verify newest-first vs oldest-first chronological sorting
  const missedNewest = filterMedicationHistory(state.medicationHistory, 'MISSED', 'NEWEST_FIRST');
  assert.equal(missedNewest.length, 2);
  assert.equal(missedNewest[0].daysAgo, 2); // Wed Nov 18 Lisinopril
  assert.equal(missedNewest[1].daysAgo, 4); // Mon Nov 16 Atorvastatin

  const missedOldest = filterMedicationHistory(state.medicationHistory, 'MISSED', 'OLDEST_FIRST');
  assert.equal(missedOldest[0].daysAgo, 4);
  assert.equal(missedOldest[1].daysAgo, 2);

  // Live dispense scheduled Lisinopril 10mg -> lift cup -> confirm taken -> logged today at 8:00 AM
  state = startScheduledDispense(state, 'lisinopril-10');
  state = completeScheduledDispense(state);
  state = liftCupFromTray(state);
  state = confirmMedicationsTaken(state);

  const newestAll = filterMedicationHistory(state.medicationHistory, 'ALL', 'NEWEST_FIRST');
  assert.equal(newestAll[0].medicationName, 'Lisinopril');
  assert.equal(newestAll[0].outcome, 'DISPENSED');
  assert.equal(newestAll[0].daysAgo, 0);
  assert.equal(newestAll[0].timeLabel, '8:00 AM');

  // Live dispense PRN Acetaminophen -> lift cup -> confirm taken -> logged as DISPENSED PRN today
  state = dispensePrnMedication(state, 'acetaminophen-500');
  state = liftCupFromTray(state);
  state = confirmMedicationsTaken(state);
  const prnLogged = state.medicationHistory.find(
    (h) => h.daysAgo === 0 && h.medicationId === 'acetaminophen-500' && h.category === 'PRN'
  );
  assert.ok(prnLogged, 'Expected live PRN dispense entry in medicationHistory');

  // Live missed dose -> logged as MISSED today without duplication
  let missedState = createInitialHmiState();
  missedState = markDoseMissed(missedState, 'lisinopril-10');
  missedState = markDoseMissed(missedState, 'lisinopril-10');
  const todayMissedLis = missedState.medicationHistory.filter(
    (h) => h.daysAgo === 0 && h.medicationId === 'lisinopril-10' && h.outcome === 'MISSED'
  );
  assert.equal(todayMissedLis.length, 1);
});

test('pharmaceutical compendium searches Rx/OTC, exposes paired regimens, adds manual/catalog meds, snoozes nudge, and updates monthly supply chart', () => {
  const otcOnly = searchCompendiumCatalog('Vitamin', 'OTC');
  assert.ok(otcOnly.some((d) => d.name.includes('Vitamin D3')));
  assert.ok(otcOnly.every((d) => d.drugType === 'OTC'));

  const rxOnly = searchCompendiumCatalog('Amlodipine', 'RX');
  assert.equal(rxOnly.length, 1);
  assert.equal(rxOnly[0].drugType, 'RX');
  assert.ok(COMMON_MEDICATION_PAIRINGS.length >= 4);

  let state = createInitialHmiState();
  assert.equal(state.nudgeSnoozed, false);
  state = snoozeNudge(state);
  assert.equal(state.nudgeSnoozed, true);

  const initialBars = getMonthlySupplyChartData(state);
  assert.equal(initialBars.length, state.scheduledMeds.length + state.prnMeds.length);
  assert.equal(initialBars.find((b) => b.id === 'metformin-500')!.isLowSupply, true);

  // Add scheduled OTC CoQ10
  state = addScheduledMedication(state, {
    name: 'CoQ10',
    dose: '100mg',
    drugType: 'OTC',
    scheduledTimeLabel: '12:00 PM',
    scheduledMinutes: 720,
    foodRule: 'Take with Food',
    whyTakeIt: 'Supports cellular heart energy alongside statin therapy.',
    skipRiskLevel: 'LOW',
    dosesLeft: 28,
  });

  // Add PRN OTC Melatonin
  state = addPrnMedication(state, {
    name: 'Melatonin',
    dose: '3mg',
    drugType: 'OTC',
    purpose: 'Gentle evening sleep support',
    intervalHours: 24,
    dosesLeft: 24,
  });

  const updatedBars = getMonthlySupplyChartData(state);
  assert.equal(updatedBars.length, initialBars.length + 2);
  assert.ok(updatedBars.some((b) => b.name === 'CoQ10' && b.dosesLeft === 28));
  assert.ok(updatedBars.some((b) => b.name === 'Melatonin' && b.regimenType === 'PRN'));
});

test('time-period batch dispense releases all 3 morning medications together into one cup and confirms all 3 at once', () => {
  let state = createInitialHmiState();
  const groups = getTimePeriodGroups(state.scheduledMeds);
  const eightAmGroup = groups.find((g) => g.scheduledMinutes === 480)!;
  assert.equal(eightAmGroup.meds.length, 3);
  assert.deepEqual(
    eightAmGroup.meds.map((m) => m.id),
    ['lisinopril-10', 'aspirin-81', 'vitamin-d3-2000']
  );

  // Step 1: Dispense all 3 medications for 8:00 AM together
  state = startTimePeriodDispense(state, 480);
  assert.equal(state.dispensingMedIds.length, 3);
  assert.equal(state.hardware.optical_sensor, 'INSPECTING_WELL');

  // Step 2: Optical sensor verifies all 3 in one cup
  state = completeScheduledDispense(state);
  assert.equal(state.cupMedIds.length, 3);
  assert.equal(state.hardware.tray_weight_sensor, 'CUP_PRESENT');
  assert.equal(state.hardware.optical_sensor, 'DOSE_VERIFIED');

  // Step 3: Lift cup -> tray sensed empty -> awaiting single "Hey, I took those" confirmation for all 3
  state = liftCupFromTray(state);
  assert.equal(state.hardware.tray_weight_sensor, 'EMPTY');
  assert.equal(state.awaitingTakeConfirmMedIds.length, 3);
  assert.ok(
    state.scheduledMeds
      .filter((m) => m.scheduledMinutes === 480)
      .every((m) => m.status === 'AWAITING_CONFIRMATION')
  );

  // Step 4: Tap "Hey, I took those" -> marks all 3 TAKEN, decrements each stock, logs 3 history items, triggers Lisinopril 5-dose alert
  const historyBefore = state.medicationHistory.length;
  state = confirmMedicationsTaken(state);
  assert.equal(state.awaitingTakeConfirmMedIds.length, 0);
  assert.equal(state.medicationHistory.length, historyBefore + 3);

  const lisinopril = state.scheduledMeds.find((m) => m.id === 'lisinopril-10')!;
  const aspirin = state.scheduledMeds.find((m) => m.id === 'aspirin-81')!;
  const vitD = state.scheduledMeds.find((m) => m.id === 'vitamin-d3-2000')!;
  assert.equal(lisinopril.status, 'TAKEN');
  assert.equal(aspirin.status, 'TAKEN');
  assert.equal(vitD.status, 'TAKEN');
  assert.equal(lisinopril.dosesLeft, 5);
  assert.equal(aspirin.dosesLeft, 21);
  assert.equal(vitD.dosesLeft, 23);

  const lowPush = state.caregiverNotifications.find(
    (n) => n.alert_type === 'LOW_SUPPLY' && n.medication.id === 'lisinopril-10'
  );
  assert.ok(lowPush, 'Expected Lisinopril 5-dose caregiver push notification after batch confirm');

  // Also test markTimePeriodMissed on a fresh state
  let missState = createInitialHmiState();
  missState = markTimePeriodMissed(missState, 480);
  assert.ok(
    missState.scheduledMeds
      .filter((m) => m.scheduledMinutes === 480)
      .every((m) => m.status === 'MISSED')
  );
});

test('refill reminder triggers when fewer than 7 doses remain and clears after Epic MyChart or direct pharmacy request', () => {
  let state = createInitialHmiState();
  // Lisinopril (6 left) and Metformin (5 left) are both < 7 doses
  const needing = getMedicationsNeedingRefill(state);
  assert.deepEqual(
    needing.map((m) => m.id).sort(),
    ['lisinopril-10', 'metformin-500']
  );

  // Send Lisinopril via Epic MyChart
  state = requestMyChartRefill(state, 'lisinopril-10');
  const lis = state.scheduledMeds.find((m) => m.id === 'lisinopril-10')!;
  assert.ok(lis.myChartRefillRequested?.requestId.startsWith('MC-'));
  assert.equal(getMedicationsNeedingRefill(state).length, 1);

  // Send Metformin directly to Walgreens pharmacy
  state = orderPharmacyRefill(state, 'metformin-500', 'Walgreens');
  assert.equal(getMedicationsNeedingRefill(state).length, 0);
});

test('caregiver notification acknowledge requires valid caregiver PIN and records verifier details', () => {
  let state = createInitialHmiState();
  const notifId = state.caregiverNotifications[0].id;
  assert.equal(state.caregiverNotifications[0].acknowledged, false);
  assert.equal(verifyCaregiverPin('0000'), false);
  assert.equal(verifyCaregiverPin(CAREGIVER_PIN_CODE), true);

  // Wrong PIN or empty PIN must NOT acknowledge the notification
  state = acknowledgeCaregiverNotification(state, notifId, '1111');
  assert.equal(state.caregiverNotifications[0].acknowledged, false);
  assert.equal(state.caregiverNotifications[0].acknowledgedBy, undefined);

  state = acknowledgeCaregiverNotification(state, notifId, '');
  assert.equal(state.caregiverNotifications[0].acknowledged, false);

  // Valid caregiver PIN acknowledges and records caregiver name & timestamp
  state = acknowledgeCaregiverNotification(state, notifId, CAREGIVER_PIN_CODE);
  assert.equal(state.caregiverNotifications[0].acknowledged, true);
  assert.equal(state.caregiverNotifications[0].acknowledgedBy, 'Clara Vance');
  assert.equal(state.caregiverNotifications[0].acknowledgedAt, '8:00 AM');
});

test('getNextScheduledCupGroup identifies the 8:00 AM 3-med cup and advances to 12:00 PM after confirmation', () => {
  let state = createInitialHmiState();
  const initialNext = getNextScheduledCupGroup(state.scheduledMeds)!;
  assert.equal(initialNext.timeLabel, '8:00 AM');
  assert.deepEqual(
    initialNext.meds.map((m) => m.name),
    ['Lisinopril', 'Aspirin (Low-Dose)', 'Vitamin D3']
  );

  // Complete 8:00 AM batch dispense -> next scheduled cup advances to 12:00 PM Metformin
  state = startTimePeriodDispense(state, 480);
  state = completeScheduledDispense(state);
  state = liftCupFromTray(state);
  state = confirmMedicationsTaken(state);

  const afterMorningNext = getNextScheduledCupGroup(state.scheduledMeds)!;
  assert.equal(afterMorningNext.timeLabel, '12:00 PM');
  assert.deepEqual(
    afterMorningNext.meds.map((m) => m.name),
    ['Metformin']
  );
});

test('getMedicationVisualIdentity assigns unique icons and color-coded avatars to all 9 default medications plus Rx/OTC fallbacks', async () => {
  const { getMedicationVisualIdentity } = await import('./medicationVisuals');
  const state = createInitialHmiState();
  const allDefaultMeds = [
    ...state.scheduledMeds.map((m) => ({ name: m.name, drugType: m.drugType })),
    ...state.prnMeds.map((m) => ({ name: m.name, drugType: m.drugType })),
  ];
  assert.equal(allDefaultMeds.length, 9);

  const identities = allDefaultMeds.map((m) => getMedicationVisualIdentity(m));
  const uniqueIcons = new Set(identities.map((id) => id.iconName));
  const uniqueTypes = new Set(identities.map((id) => id.type));

  assert.equal(uniqueIcons.size, 9, 'Every default medication must have a unique graphical icon');
  assert.equal(uniqueTypes.size, 9, 'Every default medication must map to a distinct visual type');
  for (const id of identities) {
    assert.match(id.bgHex, /^#[0-9A-Fa-f]{6}$/);
    assert.match(id.iconHex, /^#[0-9A-Fa-f]{6}$/);
    assert.ok(id.label.length > 0);
  }

  // Fallback classifications for custom unknown medications
  const fallbackRx = getMedicationVisualIdentity({ name: 'Custom Compound X', drugType: 'RX' });
  const fallbackOtc = getMedicationVisualIdentity({ name: 'Herbal Lozenges', drugType: 'OTC' });
  assert.equal(fallbackRx.type, 'GENERAL_RX');
  assert.equal(fallbackOtc.type, 'GENERAL_OTC');
});

test('patient setup supports login config, MyChart digital import, manual uploads, closed-loop mode, and caregiver/medical-team PIN protection for stopping uploads', () => {
  let state = createInitialHmiState();

  // 1. Update patient login credentials
  state = savePatientLoginSetup(state, {
    patientName: 'Eleanor M. Vance',
    username: 'eleanor.m.vance@home.local',
    password: 'securepassword',
  });
  assert.equal(state.patientName, 'Eleanor M. Vance');
  assert.equal(state.patientFirstName, 'Eleanor');
  assert.equal(state.patientSetup.loginUsername, 'eleanor.m.vance@home.local');

  // 2. Import selected digital records from MyChart
  const initialRecordCount = state.patientSetup.medicalRecords.length;
  state = importMyChartRecords(state, ['mychart-labs', 'mychart-visit']);
  assert.equal(state.patientSetup.medicalRecords.length, initialRecordCount + 2);
  assert.ok(
    state.patientSetup.medicalRecords.some((r) => r.title.includes('Recent Lab Panel'))
  );

  // 3. Elder / Caregiver Protection is ON by default -> unverified patient CANNOT stop uploads, disconnect to Closed-Loop, disable protection, or remove records
  assert.equal(state.patientSetup.elderCaregiverProtectionEnabled, true);
  assert.equal(state.patientSetup.caregiverUnlockedBy, null);

  state = setUploadsStopped(state, true);
  assert.equal(state.patientSetup.uploadsStopped, false, 'Patient must not stop uploads without caregiver/medical verification');

  state = setStationConnectivityMode(state, 'CLOSED_LOOP');
  assert.equal(state.patientSetup.connectivityMode, 'PORTAL_CONNECTED', 'Patient must not disconnect doctor portal without verification');

  state = setElderCaregiverProtection(state, false);
  assert.equal(state.patientSetup.elderCaregiverProtectionEnabled, true, 'Patient must not disable elder guard without verification');

  const firstRecordId = state.patientSetup.medicalRecords[0].id;
  state = removeMedicalRecord(state, firstRecordId);
  assert.ok(
    state.patientSetup.medicalRecords.some((r) => r.id === firstRecordId),
    'Patient must not delete medical records while guard is locked'
  );

  // 4. Wrong PIN fails to unlock; Medical Team Code (7391) unlocks and allows stopping uploads
  state = unlockPatientSetupGuard(state, '0000');
  assert.equal(state.patientSetup.caregiverUnlockedBy, null);

  state = unlockPatientSetupGuard(state, MEDICAL_TEAM_PIN_CODE);
  assert.equal(state.patientSetup.caregiverUnlockedBy?.role, 'MEDICAL_TEAM');
  assert.equal(state.patientSetup.caregiverUnlockedBy?.name, 'Dr. Sarah Patel, MD');

  state = setUploadsStopped(state, true);
  assert.equal(state.patientSetup.uploadsStopped, true);
  assert.match(state.patientSetup.uploadsStoppedBy ?? '', /Medical Team/);

  // While uploads are stopped, manual uploads and MyChart imports are blocked
  const countWhileStopped = state.patientSetup.medicalRecords.length;
  state = addManualMedicalRecord(state, {
    title: 'Blocked Upload',
    category: 'Lab Results',
    summary: 'Should not add while stopped',
  });
  assert.equal(state.patientSetup.medicalRecords.length, countWhileStopped);

  // 5. Re-lock guard, then unlock with Caregiver PIN (2468), resume uploads, switch to Closed-Loop, and manually upload a record
  state = lockPatientSetupGuard(state);
  assert.equal(state.patientSetup.caregiverUnlockedBy, null);

  state = unlockPatientSetupGuard(state, CAREGIVER_PIN_CODE);
  assert.equal(state.patientSetup.caregiverUnlockedBy?.role, 'CAREGIVER');

  state = setUploadsStopped(state, false);
  assert.equal(state.patientSetup.uploadsStopped, false);

  state = setStationConnectivityMode(state, 'CLOSED_LOOP');
  assert.equal(state.patientSetup.connectivityMode, 'CLOSED_LOOP');
  assert.equal(state.patientSetup.portalConnected, false);

  state = addManualMedicalRecord(state, {
    title: 'Cardiology Discharge PDF',
    category: 'Doctor Visit Summary',
    summary: 'Follow up in 3 months; keep taking Lisinopril 10mg.',
    fileName: 'cardiology-discharge.pdf',
    fileSizeLabel: '245 KB',
  });
  assert.equal(state.patientSetup.medicalRecords[0].source, 'MANUAL_UPLOAD');
  assert.equal(state.patientSetup.medicalRecords[0].fileName, 'cardiology-discharge.pdf');

  // Reconnect portal works cleanly
  state = connectMedicalPortal(state, 'Telemedicine / Clinic Portal', 'Dr. Patel TeleHealth');
  assert.equal(state.patientSetup.connectivityMode, 'PORTAL_CONNECTED');
  assert.equal(state.patientSetup.portalConnected, true);
});

test('IoT hardware telemetry simulator handles hopper rotation drop, downward optical inspection, and offline edge mode with zero medication lockout', () => {
  let state = createInitialHmiState();
  assert.equal(state.hardwareTelemetry.offlineEdgeMode, false);
  assert.equal(state.hardwareTelemetry.networkStatusLabel, 'Online (Synced with MyChart)');

  // 1. Toggle Network Outage (Offline Edge Mode)
  state = toggleOfflineEdgeMode(state);
  assert.equal(state.hardwareTelemetry.offlineEdgeMode, true);
  assert.equal(state.hardwareTelemetry.networkStatusLabel, 'Offline (Local Edge Database)');

  // Verify dosing schedules remain 100% functional while offline (zero medication lockout)
  let offlineDoseState = startTimePeriodDispense(state, 480);
  offlineDoseState = completeScheduledDispense(offlineDoseState);
  offlineDoseState = liftCupFromTray(offlineDoseState);
  offlineDoseState = confirmMedicationsTaken(offlineDoseState);
  assert.equal(
    offlineDoseState.scheduledMeds.find((m) => m.id === 'lisinopril-10')!.status,
    'TAKEN'
  );

  // 2. Simulate Hopper Carousel Rotation & Drop
  state = simulateHopperCarouselDrop(state);
  assert.equal(state.hardware.tray_weight_sensor, 'CUP_PRESENT');
  assert.equal(state.hardware.chassis_light_ring, 'SOLID_GREEN');
  assert.equal(state.hardwareTelemetry.trayStatusOverride, TRAY_STAGING_PRESENT_STATUS);
  assert.equal(state.hardwareTelemetry.lastMotorEventMessage, MOTOR_ACTUATOR_TOAST_MESSAGE);
  assert.equal(state.hardwareTelemetry.carouselDropsCount, 1);

  // 3. Simulate Downward Optical Inspection
  state = simulateDownwardOpticalInspection(state);
  assert.equal(state.hardware.optical_sensor, 'DOSE_VERIFIED');
  assert.equal(
    state.hardwareTelemetry.lastOpticalInspectionMessage,
    OPTICAL_INSPECTION_VERIFIED_MESSAGE
  );
  assert.equal(state.hardwareTelemetry.opticalInspectionsCount, 1);

  // 4. Toggle back Online
  state = toggleOfflineEdgeMode(state);
  assert.equal(state.hardwareTelemetry.offlineEdgeMode, false);
  assert.equal(state.hardwareTelemetry.networkStatusLabel, 'Online (Synced with MyChart)');
});

test('multilingual localization switches cleanly between EN, ES, and ZH across greetings, shields, timeline buckets, and PRN copy', () => {
  let state = createInitialHmiState();
  assert.equal(state.language, 'EN');

  const en = getLocalizedCopy('EN');
  assert.equal(en.greeting('Eleanor'), 'Good Morning, Eleanor');
  assert.equal(en.privacyShieldOnline, 'Local Edge Mode · 100% On-Device Privacy');
  assert.equal(en.timelineBuckets.MORNING.ctaLabel, 'DISPENSE 8:00 AM MEDICATION CUP');

  state = setAppLanguage(state, 'ES');
  assert.equal(state.language, 'ES');
  const es = getLocalizedCopy(state.language);
  assert.equal(es.greeting('Eleanor'), 'Buenos Días, Eleanor');
  assert.equal(es.privacyShieldOnline, 'Modo Local Seguro · 100% Privacidad en el Dispositivo');
  assert.equal(es.timelineBuckets.MORNING.ctaLabel, 'DISPENSAR VASO DE MEDICACIÓN 8:00 AM');
  assert.equal(es.dosing.prnQuickCardTitle, 'Alivio Según Necesidad: Ibuprofeno 200mg');

  state = setAppLanguage(state, 'ZH');
  assert.equal(state.language, 'ZH');
  const zh = getLocalizedCopy(state.language);
  assert.equal(zh.greeting('Eleanor'), '早上好，Eleanor');
  assert.equal(zh.privacyShieldOnline, '本地邊緣模式 · 100% 本地隱私保障');
  assert.equal(zh.timelineBuckets.MORNING.ctaLabel, '出藥 8:00 AM 藥杯');
  assert.equal(zh.dosing.prnQuickCardTitle, '按需止痛 (PRN)：布洛芬 200mg');
});







