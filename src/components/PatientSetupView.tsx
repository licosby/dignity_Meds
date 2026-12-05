import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudOff,
  FileText,
  FileUp,
  Hospital,
  Lock,
  PauseCircle,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AddManualMedicalRecordInput,
  CAREGIVER_PIN_CODE,
  MEDICAL_TEAM_PIN_CODE,
  MYCHART_AVAILABLE_RECORDS,
  verifyGuardianOrMedicalCode,
} from '../engine/hmiEngine';
import {
  HmiState,
  MedicalRecordCategory,
  PortalProvider,
  StationConnectivityMode,
} from '../engine/types';

interface PatientSetupViewProps {
  state: HmiState;
  onSaveLogin: (input: { patientName: string; username: string; password?: string }) => void;
  onSetConnectivityMode: (mode: StationConnectivityMode) => void;
  onConnectPortal: (provider: PortalProvider, accountLabel: string) => void;
  onImportMyChartRecords: (keys: string[]) => void;
  onAddManualRecord: (input: AddManualMedicalRecordInput) => void;
  onRemoveRecord: (recordId: string) => void;
  onSetUploadsStopped: (stopped: boolean) => void;
  onSetElderProtection: (enabled: boolean) => void;
  onUnlockGuard: (pin: string) => void;
  onLockGuard: () => void;
}

type UploadPaneTab = 'MYCHART' | 'MANUAL';

type PendingProtectedAction =
  | { type: 'UNLOCK_ONLY'; label: string }
  | { type: 'STOP_UPLOADS'; stopped: boolean; label: string }
  | { type: 'SWITCH_CLOSED_LOOP'; label: string }
  | { type: 'DISABLE_PROTECTION'; label: string }
  | { type: 'REMOVE_RECORD'; recordId: string; label: string };

const PORTAL_PROVIDERS: PortalProvider[] = [
  'Epic MyChart',
  'Kaiser Permanente Portal',
  'Telemedicine / Clinic Portal',
];

const RECORD_CATEGORIES: MedicalRecordCategory[] = [
  'Medication List',
  'Allergies & Conditions',
  'Doctor Visit Summary',
  'Lab Results',
  'Emergency & Care Notes',
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PatientSetupView({
  state,
  onSaveLogin,
  onSetConnectivityMode,
  onConnectPortal,
  onImportMyChartRecords,
  onAddManualRecord,
  onRemoveRecord,
  onSetUploadsStopped,
  onSetElderProtection,
  onUnlockGuard,
  onLockGuard,
}: PatientSetupViewProps) {
  const setup = state.patientSetup;
  const isGuardLocked =
    setup.elderCaregiverProtectionEnabled && setup.caregiverUnlockedBy === null;

  // Login Setup Form State
  const [patientName, setPatientName] = useState(state.patientName);
  const [loginUsername, setLoginUsername] = useState(setup.loginUsername);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginFeedback, setLoginFeedback] = useState<string | null>(null);

  // Portal Connection Form State
  const [portalProvider, setPortalProvider] = useState<PortalProvider>(setup.portalProvider);
  const [portalAccount, setPortalAccount] = useState(setup.portalAccountLabel);
  const [portalError, setPortalError] = useState<string | null>(null);

  // Right Column Upload Tab
  const [uploadTab, setUploadTab] = useState<UploadPaneTab>(
    setup.connectivityMode === 'CLOSED_LOOP' ? 'MANUAL' : 'MYCHART'
  );

  // MyChart Digital Record Selection
  const [selectedMyChartKeys, setSelectedMyChartKeys] = useState<string[]>([
    'mychart-labs',
    'mychart-visit',
  ]);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Manual Record Upload / Notes Form
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [manualTitle, setManualTitle] = useState('');
  const [manualCategory, setManualCategory] = useState<MedicalRecordCategory>(
    'Allergies & Conditions'
  );
  const [manualSummary, setManualSummary] = useState('');
  const [attachedFile, setAttachedFile] = useState<{ name: string; sizeLabel: string } | null>(
    null
  );
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualFeedback, setManualFeedback] = useState<string | null>(null);

  // Caregiver / Medical Team PIN Verification Modal
  const [pendingAction, setPendingAction] = useState<PendingProtectedAction | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinRoleHint, setPinRoleHint] = useState<'CAREGIVER' | 'MEDICAL_TEAM'>('CAREGIVER');
  const [pinError, setPinError] = useState<string | null>(null);

  const requestProtectedAction = (action: PendingProtectedAction) => {
    if (!isGuardLocked) {
      executePendingAction(action);
      return;
    }
    setPinInput('');
    setPinError(null);
    setPendingAction(action);
  };

  const executePendingAction = (action: PendingProtectedAction) => {
    if (action.type === 'STOP_UPLOADS') {
      onSetUploadsStopped(action.stopped);
    } else if (action.type === 'SWITCH_CLOSED_LOOP') {
      onSetConnectivityMode('CLOSED_LOOP');
      setUploadTab('MANUAL');
    } else if (action.type === 'DISABLE_PROTECTION') {
      onSetElderProtection(false);
    } else if (action.type === 'REMOVE_RECORD') {
      onRemoveRecord(action.recordId);
    }
  };

  const handleVerifyPinSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = verifyGuardianOrMedicalCode(pinInput, state);
    if (!check.valid) {
      setPinError(
        `Invalid code. Enter Caregiver PIN (${CAREGIVER_PIN_CODE}) or Medical Team Code (${MEDICAL_TEAM_PIN_CODE}).`
      );
      return;
    }
    onUnlockGuard(pinInput);
    const actionToRun = pendingAction;
    setPendingAction(null);
    setPinInput('');
    setPinError(null);

    if (actionToRun && actionToRun.type !== 'UNLOCK_ONLY') {
      executePendingAction(actionToRun);
    }
  };

  const handleSaveLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginFeedback(null);

    if (!patientName.trim()) {
      setLoginError('Please enter the patient full name.');
      return;
    }
    if (!loginUsername.trim() || !loginUsername.includes('@')) {
      setLoginError('Please enter a valid login email or station username (e.g. name@home.local).');
      return;
    }
    if (loginPassword.length > 0 && loginPassword.length < 6) {
      setLoginError('New password must be at least 6 characters.');
      return;
    }

    onSaveLogin({
      patientName: patientName.trim(),
      username: loginUsername.trim(),
      password: loginPassword || undefined,
    });
    setLoginPassword('');
    setLoginFeedback('Patient login profile saved on this station.');
  };

  const handleConnectPortalSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPortalError(null);
    if (!portalAccount.trim()) {
      setPortalError('Enter a portal username or health system account ID to connect.');
      return;
    }
    onConnectPortal(portalProvider, portalAccount.trim());
    setUploadTab('MYCHART');
  };

  const toggleMyChartKey = (key: string) => {
    setSelectedMyChartKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
    setImportFeedback(null);
  };

  const handleImportMyChart = () => {
    if (selectedMyChartKeys.length === 0) return;
    onImportMyChartRecords(selectedMyChartKeys);
    setImportFeedback(
      `Imported ${selectedMyChartKeys.length} selected ${
        selectedMyChartKeys.length === 1 ? 'record' : 'records'
      } from ${setup.portalProvider}.`
    );
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachedFile({
      name: file.name,
      sizeLabel: formatFileSize(file.size),
    });
    if (!manualTitle.trim()) {
      setManualTitle(file.name.replace(/\.[^.]+$/, ''));
    }
    setManualError(null);
    setManualFeedback(null);
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    setManualError(null);
    setManualFeedback(null);

    if (setup.uploadsStopped) {
      setManualError('Record uploads are currently paused by Caregiver / Medical Team.');
      return;
    }
    if (!manualTitle.trim()) {
      setManualError('Please add a title for this record or select a file to upload.');
      return;
    }

    onAddManualRecord({
      title: manualTitle.trim(),
      category: manualCategory,
      summary: manualSummary.trim(),
      fileName: attachedFile?.name,
      fileSizeLabel: attachedFile?.sizeLabel,
    });

    setManualTitle('');
    setManualSummary('');
    setAttachedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setManualFeedback('Saved securely to this station’s local patient records.');
  };

  return (
    <div
      data-testid="patient-setup-static-page"
      className="h-full px-6 py-3 flex flex-col gap-3 overflow-hidden relative"
    >
      {/* Top Header & Caregiver / Medical Team Safety Guard Bar */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0">
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-2xl lg:text-[26px] leading-tight font-semibold text-[#192321] whitespace-nowrap">
              Patient Setup &amp; Medical Records
            </h1>
            <span
              data-testid="connectivity-status-badge"
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border whitespace-nowrap ${
                setup.connectivityMode === 'CLOSED_LOOP'
                  ? 'bg-[#F2F0E8] border-[#D4D0C5] text-[#3E4946]'
                  : 'bg-[#EEF6F3] border-[#BBD9CE] text-[#145344]'
              }`}
            >
              {setup.connectivityMode === 'CLOSED_LOOP'
                ? 'Closed-Loop · Private Local Station'
                : `Portal Connected · ${setup.portalProvider}`}
            </span>
          </div>
          <p className="text-xs text-[#52605C] mt-0.5 truncate">
            Configure login, choose Closed-Loop or Doctor Portal (MyChart), upload records manually,
            and protect upload controls for elder care.
          </p>
        </div>

        {/* Caregiver / Medical Team Access Control */}
        <div className="flex items-center gap-2.5 shrink-0">
          {setup.elderCaregiverProtectionEnabled ? (
            setup.caregiverUnlockedBy ? (
              <div
                data-testid="guardian-unlocked-banner"
                className="flex items-center gap-2.5 rounded-xl bg-[#EEF6F3] border border-[#1B6B58] px-3 py-1.5"
              >
                <Unlock className="w-4 h-4 text-[#1B6B58] shrink-0" aria-hidden="true" />
                <div className="text-xs leading-tight">
                  <p className="font-semibold text-[#124A3D]">
                    Authorized: {setup.caregiverUnlockedBy.name}
                  </p>
                  <p className="text-[11px] text-[#1B6B58]">
                    {setup.caregiverUnlockedBy.role === 'MEDICAL_TEAM'
                      ? 'Medical Team'
                      : 'Caregiver'}{' '}
                    · {setup.caregiverUnlockedBy.unlockedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLockGuard}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[#192321] hover:bg-[#2B3A37] text-white text-xs font-semibold whitespace-nowrap"
                >
                  Re-Lock Guard
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="unlock-caregiver-guard-btn"
                onClick={() =>
                  requestProtectedAction({
                    type: 'UNLOCK_ONLY',
                    label: 'Unlock Caregiver & Medical Team Settings',
                  })
                }
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#FDF9F0] hover:bg-[#FBF2DC] border border-[#E5C17B] text-xs font-semibold text-[#78350F] transition-colors whitespace-nowrap"
              >
                <Lock className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
                Caregiver / Medical Guard Locked · Unlock
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => onSetElderProtection(true)}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-white hover:bg-[#FAF9F5] border border-[#D4D0C5] text-xs font-semibold text-[#192321] whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-[#1B6B58]" aria-hidden="true" />
              Enable Elder / Caregiver Guard
            </button>
          )}
        </div>
      </div>

      {/* Main 2-Column Static Viewport Grid (Each column scrolls cleanly inside itself) */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-4 overflow-hidden">
        {/* LEFT COLUMN (5 cols): Login Setup, Closed-Loop vs Portal Mode, Safety & Stop Uploading */}
        <div
          data-testid="patient-setup-left-scroll"
          className="col-span-5 min-h-0 overflow-y-auto pr-1 flex flex-col gap-3"
        >
          {/* Card 1: Patient Login & Account Setup */}
          <section
            aria-label="Patient login setup"
            className="bg-white rounded-2xl border border-[#E3E0D7] p-4 space-y-3 shrink-0"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <UserCheck className="w-4 h-4 text-[#1B6B58] shrink-0" aria-hidden="true" />
                <h2 className="font-display text-lg font-semibold text-[#192321] whitespace-nowrap">
                  Patient Account &amp; Login
                </h2>
              </div>
              <span className="text-[11px] font-medium text-[#1B6B58] whitespace-nowrap shrink-0">
                {setup.loginUpdatedAt}
              </span>
            </div>

            <form onSubmit={handleSaveLoginSubmit} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor="setup-patient-name"
                    className="block text-xs font-semibold text-[#3E4946]"
                  >
                    Patient Full Name
                  </label>
                  <input
                    id="setup-patient-name"
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF9F5] border border-[#D4D0C5] text-sm text-[#192321] focus:outline-2 focus:outline-[#1B6B58]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="setup-login-email"
                    className="block text-xs font-semibold text-[#3E4946]"
                  >
                    Login Email / Username
                  </label>
                  <input
                    id="setup-login-email"
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF9F5] border border-[#D4D0C5] text-sm text-[#192321] focus:outline-2 focus:outline-[#1B6B58]"
                  />
                </div>
              </div>

              <div className="flex items-end gap-2.5">
                <div className="flex-1 space-y-1">
                  <label
                    htmlFor="setup-login-password"
                    className="block text-xs font-semibold text-[#3E4946]"
                  >
                    Station Password (leave blank to keep current)
                  </label>
                  <input
                    id="setup-login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="•••••••• (min 6 characters)"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF9F5] border border-[#D4D0C5] text-sm text-[#192321] focus:outline-2 focus:outline-[#1B6B58]"
                  />
                </div>

                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#192321] hover:bg-[#2B3A37] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  Save Login
                </button>
              </div>

              {loginError && (
                <p role="alert" className="text-xs font-semibold text-[#991B1B]">
                  {loginError}
                </p>
              )}
              {loginFeedback && (
                <p className="text-xs font-semibold text-[#1B6B58] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {loginFeedback}
                </p>
              )}
            </form>
          </section>

          {/* Card 2: Closed-Loop vs Doctor / Medical System Connectivity */}
          <section
            aria-label="Closed-loop or doctor portal connectivity"
            className="bg-white rounded-2xl border border-[#E3E0D7] p-4 space-y-3 shrink-0"
          >
            <div>
              <h2 className="font-display text-lg font-semibold text-[#192321]">
                Station Mode: Closed-Loop vs. Doctor Portal
              </h2>
              <p className="text-xs text-[#52605C]">
                Keep records strictly private on this station, or connect to your doctor&apos;s
                medical system.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="mode-closed-loop-btn"
                aria-pressed={setup.connectivityMode === 'CLOSED_LOOP'}
                onClick={() => {
                  if (setup.connectivityMode === 'CLOSED_LOOP') return;
                  requestProtectedAction({
                    type: 'SWITCH_CLOSED_LOOP',
                    label: 'Switch Station to Closed-Loop (Disconnect Doctor Portal)',
                  });
                }}
                className={`text-left rounded-xl p-3 border transition-colors flex flex-col gap-1.5 ${
                  setup.connectivityMode === 'CLOSED_LOOP'
                    ? 'bg-[#EEF6F3] border-2 border-[#1B6B58]'
                    : 'bg-[#FAF9F5] border-[#E3E0D7] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <CloudOff className="w-4 h-4 text-[#1B6B58]" aria-hidden="true" />
                  {isGuardLocked && setup.connectivityMode !== 'CLOSED_LOOP' && (
                    <Lock className="w-3.5 h-3.5 text-[#B45309]" aria-label="Caregiver lock active" />
                  )}
                </div>
                <span className="text-sm font-semibold text-[#192321] leading-tight">
                  Closed-Loop Local
                </span>
                <span className="text-[11px] text-[#52605C] leading-snug">
                  No external portal. Manual records stay 100% private on this device.
                </span>
              </button>

              <button
                type="button"
                data-testid="mode-portal-connected-btn"
                aria-pressed={setup.connectivityMode === 'PORTAL_CONNECTED'}
                onClick={() => {
                  onSetConnectivityMode('PORTAL_CONNECTED');
                  setUploadTab('MYCHART');
                }}
                className={`text-left rounded-xl p-3 border transition-colors flex flex-col gap-1.5 ${
                  setup.connectivityMode === 'PORTAL_CONNECTED'
                    ? 'bg-[#EEF6F3] border-2 border-[#1B6B58]'
                    : 'bg-[#FAF9F5] border-[#E3E0D7] hover:bg-white'
                }`}
              >
                <Hospital className="w-4 h-4 text-[#1B6B58]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#192321] leading-tight">
                  Doctor / MyChart
                </span>
                <span className="text-[11px] text-[#52605C] leading-snug">
                  Connect to Epic MyChart or clinic telemedicine to import digital records.
                </span>
              </button>
            </div>

            {setup.connectivityMode === 'PORTAL_CONNECTED' && (
              <form
                onSubmit={handleConnectPortalSubmit}
                className="rounded-xl bg-[#FAF9F5] border border-[#E6E3DA] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#192321]">
                    External Medical Portal Login
                  </span>
                  {setup.portalConnected && (
                    <span className="text-[11px] font-semibold text-[#1B6B58]">
                      Connected · {setup.portalLastSyncAt ?? 'Active'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Select doctor portal provider"
                    value={portalProvider}
                    onChange={(e) => setPortalProvider(e.target.value as PortalProvider)}
                    className="min-h-[38px] px-2.5 py-1 rounded-lg bg-white border border-[#D4D0C5] text-xs font-medium text-[#192321]"
                  >
                    {PORTAL_PROVIDERS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    aria-label="Portal account or MyChart ID"
                    value={portalAccount}
                    onChange={(e) => setPortalAccount(e.target.value)}
                    placeholder="MyChart Account / Clinic ID"
                    className="min-h-[38px] px-2.5 py-1 rounded-lg bg-white border border-[#D4D0C5] text-xs text-[#192321]"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  {portalError ? (
                    <span className="text-[11px] font-semibold text-[#991B1B]">{portalError}</span>
                  ) : (
                    <span className="text-[11px] text-[#52605C]">
                      Signed in as {setup.portalAccountLabel}
                    </span>
                  )}
                  <button
                    type="submit"
                    className="min-h-[36px] px-3.5 py-1 rounded-lg bg-[#1B6B58] hover:bg-[#155747] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    {setup.portalConnected ? 'Update Portal Link' : 'Connect Portal'}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Card 3: Stop Uploading Control & Elder/Dementia Caregiver Safety Lock */}
          <section
            aria-label="Stop uploading and elder caregiver safety controls"
            data-testid="upload-safety-guard-card"
            className="bg-white rounded-2xl border border-[#E3E0D7] p-4 space-y-3 shrink-0"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#192321] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                  Upload Control &amp; Elder Safety Guard
                </h2>
                <p className="text-xs text-[#52605C] mt-0.5 leading-snug">
                  Prevents patients with memory loss from accidentally pausing uploads, removing
                  records, or discontinuing medications.
                </p>
              </div>
            </div>

            {/* Elder Caregiver Protection Mode Row */}
            <div className="rounded-xl bg-[#FAF9F5] border border-[#E6E3DA] px-3 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#192321]">
                  {setup.elderCaregiverProtectionEnabled
                    ? 'Elder / Caregiver Protection: ACTIVE'
                    : 'Independent Patient Access (Unrestricted)'}
                </p>
                <p className="text-[11px] text-[#52605C] leading-snug">
                  {setup.elderCaregiverProtectionEnabled
                    ? `Only ${state.caregiverName} (Caregiver) or ${state.pcpName} (Medical Team) can stop uploads or disconnect.`
                    : 'Patient may pause uploads or change portal sync without a PIN.'}
                </p>
              </div>

              {setup.elderCaregiverProtectionEnabled ? (
                <button
                  type="button"
                  onClick={() =>
                    requestProtectedAction({
                      type: 'DISABLE_PROTECTION',
                      label: 'Switch to Independent Patient Access (Disable Elder Guard)',
                    })
                  }
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-white hover:bg-[#F3F1EA] border border-[#D4D0C5] text-[11px] font-semibold text-[#3E4946] whitespace-nowrap shrink-0"
                >
                  Change Mode
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSetElderProtection(true)}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-[#1B6B58] hover:bg-[#155747] text-white text-[11px] font-semibold whitespace-nowrap shrink-0"
                >
                  Turn Guard On
                </button>
              )}
            </div>

            {/* Stop / Resume Uploading Button (Caregiver / Medical Team Protected when Guard ON) */}
            <div
              className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                setup.uploadsStopped
                  ? 'bg-[#FDF5F5] border-[#F0D5D5]'
                  : 'bg-[#FDF9F0] border-[#EFE2C6]'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-xs font-semibold ${
                    setup.uploadsStopped ? 'text-[#991B1B]' : 'text-[#78350F]'
                  }`}
                >
                  {setup.uploadsStopped
                    ? 'Record Uploads Stopped'
                    : 'Record Uploads Currently Active'}
                </p>
                <p className="text-[11px] text-[#52605C] leading-snug">
                  {setup.uploadsStopped
                    ? `Paused by ${setup.uploadsStoppedBy} (${setup.uploadsStoppedAt}). Scheduled medications remain active.`
                    : isGuardLocked
                      ? 'Caregiver PIN or Medical Team code required to stop uploading.'
                      : 'You may pause all digital & manual record uploads at any time.'}
                </p>
              </div>

              <button
                type="button"
                data-testid="toggle-stop-uploading-btn"
                onClick={() =>
                  requestProtectedAction({
                    type: 'STOP_UPLOADS',
                    stopped: !setup.uploadsStopped,
                    label: setup.uploadsStopped
                      ? 'Resume Medical Record Uploads'
                      : 'Stop All Medical Record Uploads',
                  })
                }
                className={`min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  setup.uploadsStopped
                    ? 'bg-[#1B6B58] hover:bg-[#155747] text-white'
                    : 'bg-[#B45309] hover:bg-[#92400E] text-white'
                }`}
              >
                {isGuardLocked && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
                {setup.uploadsStopped ? (
                  <>
                    <PlayCircle className="w-4 h-4" aria-hidden="true" />
                    Resume Uploads
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-4 h-4" aria-hidden="true" />
                    Stop Uploading
                  </>
                )}
              </button>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (7 cols): MyChart Digital Import / Manual Record Upload + Stored Records Vault */}
        <section
          aria-label="Upload medical records and stored patient records"
          className="col-span-7 bg-white rounded-2xl border border-[#E3E0D7] p-4 flex flex-col gap-3 min-h-0 overflow-hidden"
        >
          {/* Mode Switcher Tabs for Record Upload */}
          <div className="flex items-center justify-between gap-3 shrink-0 pb-2.5 border-b border-[#ECEAE2]">
            <div
              role="tablist"
              aria-label="Medical record upload methods"
              className="inline-flex items-center p-1 bg-[#EAE7DE] rounded-xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={uploadTab === 'MYCHART'}
                onClick={() => setUploadTab('MYCHART')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  uploadTab === 'MYCHART'
                    ? 'bg-white text-[#192321] border border-[#D4D0C5] shadow-xs'
                    : 'text-[#52605C] hover:text-[#192321]'
                }`}
              >
                MyChart Digital Import
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={uploadTab === 'MANUAL'}
                onClick={() => setUploadTab('MANUAL')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  uploadTab === 'MANUAL'
                    ? 'bg-white text-[#192321] border border-[#D4D0C5] shadow-xs'
                    : 'text-[#52605C] hover:text-[#192321]'
                }`}
              >
                Manual Upload &amp; Notes
              </button>
            </div>

            <span className="text-xs font-mono font-semibold text-[#52605C] tabular-nums">
              {setup.medicalRecords.length} stored{' '}
              {setup.medicalRecords.length === 1 ? 'record' : 'records'}
            </span>
          </div>

          {/* Uploads Paused Banner */}
          {setup.uploadsStopped && (
            <div
              role="status"
              data-testid="uploads-stopped-banner"
              className="rounded-xl bg-[#FDF5F5] border border-[#F0D5D5] px-3.5 py-2.5 flex items-center justify-between gap-3 shrink-0"
            >
              <p className="text-xs font-semibold text-[#991B1B]">
                Uploading is currently stopped by {setup.uploadsStoppedBy}. Existing daily
                medications continue dispensing normally.
              </p>
            </div>
          )}

          {/* Internally Scrollable Upload + Stored Records Area */}
          <div
            data-testid="patient-setup-right-scroll"
            className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4"
          >
            {uploadTab === 'MYCHART' ? (
              <div className="space-y-2.5">
                {setup.connectivityMode === 'CLOSED_LOOP' || !setup.portalConnected ? (
                  <div className="rounded-xl bg-[#FAF9F5] border border-[#E3E0D7] p-4 space-y-2.5">
                    <p className="text-sm font-semibold text-[#192321]">
                      Station is currently in Closed-Loop Private Mode
                    </p>
                    <p className="text-xs text-[#52605C] leading-relaxed">
                      No external doctor or MyChart portal is connected. You can still upload PDFs,
                      summaries, or any personal health notes manually using the{' '}
                      <strong className="text-[#192321]">Manual Upload &amp; Notes</strong> tab, or
                      connect to Epic MyChart on the left.
                    </p>
                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setUploadTab('MANUAL')}
                        className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-xs font-semibold"
                      >
                        Upload Records Manually
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetConnectivityMode('PORTAL_CONNECTED')}
                        className="min-h-[40px] px-4 py-1.5 rounded-xl bg-white hover:bg-[#F3F1EA] border border-[#D4D0C5] text-xs font-semibold text-[#192321]"
                      >
                        Switch to Doctor Portal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#192321]">
                          Select Digital Records to Import from {setup.portalProvider}
                        </h3>
                        <p className="text-xs text-[#52605C]">
                          Choose only the medical records you feel comfortable importing to this
                          station.
                        </p>
                      </div>

                      <button
                        type="button"
                        data-testid="import-mychart-records-btn"
                        disabled={setup.uploadsStopped || selectedMyChartKeys.length === 0}
                        onClick={handleImportMyChart}
                        className="min-h-[42px] px-4 py-1.5 rounded-xl bg-[#1B6B58] hover:bg-[#155747] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                      >
                        Import Selected ({selectedMyChartKeys.length})
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {MYCHART_AVAILABLE_RECORDS.map((rec) => {
                        const checked = selectedMyChartKeys.includes(rec.key);
                        const alreadyImported = setup.medicalRecords.some(
                          (r) => r.title.toLowerCase() === rec.title.toLowerCase()
                        );
                        return (
                          <label
                            key={rec.key}
                            className={`rounded-xl p-2.5 border cursor-pointer flex items-start gap-2.5 transition-colors ${
                              checked
                                ? 'bg-[#EEF6F3] border-[#1B6B58]'
                                : 'bg-[#FAF9F5] border-[#E6E3DA] hover:bg-white'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={setup.uploadsStopped}
                              onChange={() => toggleMyChartKey(rec.key)}
                              className="mt-0.5 w-4 h-4 accent-[#1B6B58] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-[#192321] leading-tight">
                                  {rec.title}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#52605C] mt-0.5 leading-snug">
                                {rec.summary}
                              </p>
                              <span className="inline-block mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#1B6B58]">
                                {alreadyImported ? 'Already in Station' : rec.category}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {importFeedback && (
                      <p className="text-xs font-semibold text-[#1B6B58] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {importFeedback}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* Manual Record File Upload & Freeform Health Info Entry */
              <form onSubmit={handleManualSubmit} className="space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#192321]">
                    Manually Upload Records or Share Only What You Choose
                  </h3>
                  <p className="text-xs text-[#52605C]">
                    Works in Closed-Loop Local mode with zero external portals. Attach a document or
                    type notes directly.
                  </p>
                </div>

                {/* Real Browser File Upload Control */}
                <div className="rounded-xl border border-dashed border-[#B7C7C0] bg-[#F7FAF8] p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileUp className="w-5 h-5 text-[#1B6B58] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#192321] truncate">
                        {attachedFile
                          ? `Selected: ${attachedFile.name} (${attachedFile.sizeLabel})`
                          : 'Attach Medical Record File (PDF, Image, Discharge Summary)'}
                      </p>
                      <p className="text-[11px] text-[#52605C]">
                        Stored locally on this countertop station — optional if typing notes below.
                      </p>
                    </div>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    aria-label="Upload patient medical record file"
                    accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,.json"
                    disabled={setup.uploadsStopped}
                    onChange={handleFileChange}
                    className="sr-only"
                    id="manual-record-file-input"
                  />
                  <label
                    htmlFor="manual-record-file-input"
                    className={`min-h-[38px] inline-flex items-center px-3.5 py-1.5 rounded-xl bg-white border border-[#1B6B58] text-xs font-semibold text-[#1B6B58] whitespace-nowrap shrink-0 transition-colors ${
                      setup.uploadsStopped
                        ? 'opacity-45 cursor-not-allowed'
                        : 'hover:bg-[#EEF6F3] cursor-pointer'
                    }`}
                  >
                    Choose File
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="manual-record-title"
                      className="block text-xs font-semibold text-[#3E4946]"
                    >
                      Record Title
                    </label>
                    <input
                      id="manual-record-title"
                      type="text"
                      disabled={setup.uploadsStopped}
                      value={manualTitle}
                      onChange={(e) => setManualTitle(e.target.value)}
                      placeholder="e.g. Cardiology Discharge Summary or Allergy Note"
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF9F5] border border-[#D4D0C5] text-sm text-[#192321] disabled:opacity-50"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="manual-record-category"
                      className="block text-xs font-semibold text-[#3E4946]"
                    >
                      Category
                    </label>
                    <select
                      id="manual-record-category"
                      disabled={setup.uploadsStopped}
                      value={manualCategory}
                      onChange={(e) => setManualCategory(e.target.value as MedicalRecordCategory)}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF9F5] border border-[#D4D0C5] text-sm text-[#192321] disabled:opacity-50"
                    >
                      {RECORD_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="manual-record-summary"
                    className="block text-xs font-semibold text-[#3E4946]"
                  >
                    Notes / Information You Choose to Share (Optional)
                  </label>
                  <textarea
                    id="manual-record-summary"
                    rows={2}
                    disabled={setup.uploadsStopped}
                    value={manualSummary}
                    onChange={(e) => setManualSummary(e.target.value)}
                    placeholder="Add allergies, doctor phone number, pharmacy preferences, or special care instructions..."
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F5] border border-[#D4D0C5] text-xs text-[#192321] disabled:opacity-50"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div>
                    {manualError && (
                      <p role="alert" className="text-xs font-semibold text-[#991B1B]">
                        {manualError}
                      </p>
                    )}
                    {manualFeedback && (
                      <p className="text-xs font-semibold text-[#1B6B58] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {manualFeedback}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    data-testid="save-manual-record-btn"
                    disabled={setup.uploadsStopped}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-[#1B6B58] hover:bg-[#155747] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Save to Station Records
                  </button>
                </div>
              </form>
            )}

            {/* Stored Patient Medical Records List */}
            <div className="pt-3 border-t border-[#ECEAE2] space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52605C]">
                Stored Patient Medical Records
              </h3>

              {setup.medicalRecords.length === 0 ? (
                <p className="text-xs text-[#52605C] py-3">
                  No medical records stored yet. Import from MyChart or upload manually above.
                </p>
              ) : (
                <ul data-testid="stored-medical-records-list" className="space-y-2">
                  {setup.medicalRecords.map((record) => (
                    <li
                      key={record.id}
                      className="rounded-xl bg-[#FAF9F5] border border-[#E6E3DA] p-3 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <FileText
                          className="w-4 h-4 text-[#1B6B58] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[#192321]">
                              {record.title}
                            </span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-[#DCD8CD] text-[#3E4946]">
                              {record.source === 'MYCHART_IMPORT'
                                ? 'MyChart Import'
                                : record.source === 'MANUAL_UPLOAD'
                                  ? 'File Upload'
                                  : 'Manual Note'}
                            </span>
                            <span className="text-[10px] font-medium text-[#52605C]">
                              {record.category}
                            </span>
                          </div>
                          <p className="text-xs text-[#3E4946] mt-0.5 leading-snug">
                            {record.summary}
                          </p>
                          <p className="text-[11px] text-[#6A7672] mt-1 font-mono">
                            {record.fileName ? `${record.fileName} · ` : ''}
                            {record.uploadedAt} · {record.uploadedBy}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-label={`Remove record ${record.title}`}
                        onClick={() =>
                          requestProtectedAction({
                            type: 'REMOVE_RECORD',
                            recordId: record.id,
                            label: `Remove "${record.title}" from Patient Records`,
                          })
                        }
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white hover:bg-[#FDF5F5] border border-[#DCD8CD] hover:border-[#F0D5D5] text-[#52605C] hover:text-[#991B1B] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
                      >
                        {isGuardLocked && <Lock className="w-3 h-3" aria-hidden="true" />}
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Caregiver / Medical Team Authorization Modal */}
      {pendingAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guardian-pin-dialog-title"
          data-testid="guardian-pin-modal"
          className="absolute inset-0 z-30 bg-[#192321]/45 backdrop-blur-[1px] flex items-center justify-center p-6"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#D4D0C5] shadow-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FDF9F0] border border-[#E5C17B] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="guardian-pin-dialog-title"
                    className="font-display text-lg font-semibold text-[#192321] leading-tight"
                  >
                    Caregiver or Medical Team Verification
                  </h2>
                  <p className="text-xs text-[#52605C]">
                    Elder safety protection is enabled for {state.patientName}.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Cancel verification"
                onClick={() => {
                  setPendingAction(null);
                  setPinInput('');
                  setPinError(null);
                }}
                className="w-8 h-8 rounded-lg hover:bg-[#F2F0E8] flex items-center justify-center text-[#52605C]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-xl bg-[#FAF9F5] border border-[#E6E3DA] px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52605C]">
                Requested Action
              </p>
              <p className="text-xs font-semibold text-[#192321] mt-0.5">{pendingAction.label}</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={pinRoleHint === 'CAREGIVER'}
                onClick={() => setPinRoleHint('CAREGIVER')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold text-left ${
                  pinRoleHint === 'CAREGIVER'
                    ? 'bg-[#EEF6F3] border-[#1B6B58] text-[#124A3D]'
                    : 'bg-white border-[#D4D0C5] text-[#52605C]'
                }`}
              >
                Caregiver ({state.caregiverName})
              </button>
              <button
                type="button"
                aria-pressed={pinRoleHint === 'MEDICAL_TEAM'}
                onClick={() => setPinRoleHint('MEDICAL_TEAM')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold text-left ${
                  pinRoleHint === 'MEDICAL_TEAM'
                    ? 'bg-[#EEF6F3] border-[#1B6B58] text-[#124A3D]'
                    : 'bg-white border-[#D4D0C5] text-[#52605C]'
                }`}
              >
                Medical Team ({state.pcpName})
              </button>
            </div>

            <form onSubmit={handleVerifyPinSubmit} className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="guardian-pin-code-input"
                  className="block text-xs font-semibold text-[#3E4946]"
                >
                  {pinRoleHint === 'CAREGIVER'
                    ? `Enter Caregiver PIN (Demo PIN: ${CAREGIVER_PIN_CODE})`
                    : `Enter Medical Team Clinician Code (Demo Code: ${MEDICAL_TEAM_PIN_CODE})`}
                </label>
                <input
                  id="guardian-pin-code-input"
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(null);
                  }}
                  placeholder="4-digit authorization code"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF9F5] border border-[#D4D0C5] font-mono text-base tracking-widest text-[#192321] focus:outline-2 focus:outline-[#1B6B58]"
                />
              </div>

              {pinError && (
                <p role="alert" className="text-xs font-semibold text-[#991B1B]">
                  {pinError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPendingAction(null);
                    setPinInput('');
                    setPinError(null);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-[#FAF9F5] border border-[#D4D0C5] text-xs font-semibold text-[#192321]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="confirm-guardian-pin-btn"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-xs font-semibold"
                >
                  Verify &amp; Continue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
