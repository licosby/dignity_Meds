export type MedicationVisualType =
  | 'BLOOD_PRESSURE'
  | 'HEART_PROTECTION'
  | 'CHOLESTEROL'
  | 'METABOLIC'
  | 'THYROID'
  | 'VITAMIN_WELLNESS'
  | 'PAIN_RELIEF'
  | 'FEVER_HEADACHE'
  | 'CALM_SLEEP'
  | 'DIGESTIVE_ALLERGY'
  | 'GENERAL_RX'
  | 'GENERAL_OTC';

export type MedicationIconName =
  | 'heart-pulse'
  | 'heart'
  | 'shield'
  | 'droplets'
  | 'sparkles'
  | 'sun'
  | 'flame'
  | 'thermometer'
  | 'moon'
  | 'leaf'
  | 'pill'
  | 'plus-circle';

export interface MedicationVisualIdentity {
  type: MedicationVisualType;
  label: string;
  iconName: MedicationIconName;
  bgHex: string;
  borderHex: string;
  iconHex: string;
}

const VISUAL_DEFINITIONS: Record<MedicationVisualType, MedicationVisualIdentity> = {
  BLOOD_PRESSURE: {
    type: 'BLOOD_PRESSURE',
    label: 'Blood Pressure',
    iconName: 'heart-pulse',
    bgHex: '#FDECEC',
    borderHex: '#F0C6C4',
    iconHex: '#B4232C',
  },
  HEART_PROTECTION: {
    type: 'HEART_PROTECTION',
    label: 'Heart Protection',
    iconName: 'heart',
    bgHex: '#FCEEE8',
    borderHex: '#EDC6B5',
    iconHex: '#C2410C',
  },
  CHOLESTEROL: {
    type: 'CHOLESTEROL',
    label: 'Cholesterol',
    iconName: 'shield',
    bgHex: '#EEF2FA',
    borderHex: '#C7D5EC',
    iconHex: '#2B4C7E',
  },
  METABOLIC: {
    type: 'METABOLIC',
    label: 'Blood Sugar',
    iconName: 'droplets',
    bgHex: '#E8F5F3',
    borderHex: '#B8DDD7',
    iconHex: '#12635B',
  },
  THYROID: {
    type: 'THYROID',
    label: 'Thyroid',
    iconName: 'sparkles',
    bgHex: '#F3EFFA',
    borderHex: '#D4C8EB',
    iconHex: '#5B3E96',
  },
  VITAMIN_WELLNESS: {
    type: 'VITAMIN_WELLNESS',
    label: 'Vitamin & Bone',
    iconName: 'sun',
    bgHex: '#FEF6E4',
    borderHex: '#ECD29A',
    iconHex: '#9E5A08',
  },
  PAIN_RELIEF: {
    type: 'PAIN_RELIEF',
    label: 'Joint & Pain',
    iconName: 'flame',
    bgHex: '#FEF1E8',
    borderHex: '#EFCBB1',
    iconHex: '#B84A14',
  },
  FEVER_HEADACHE: {
    type: 'FEVER_HEADACHE',
    label: 'Headache & Fever',
    iconName: 'thermometer',
    bgHex: '#EAF3FA',
    borderHex: '#BDD7EC',
    iconHex: '#1D5B8A',
  },
  CALM_SLEEP: {
    type: 'CALM_SLEEP',
    label: 'Calm & Sleep',
    iconName: 'moon',
    bgHex: '#EFEFF9',
    borderHex: '#CBCBE8',
    iconHex: '#4C4790',
  },
  DIGESTIVE_ALLERGY: {
    type: 'DIGESTIVE_ALLERGY',
    label: 'Digestive & Relief',
    iconName: 'leaf',
    bgHex: '#ECF6EE',
    borderHex: '#C0DEC7',
    iconHex: '#216B3A',
  },
  GENERAL_RX: {
    type: 'GENERAL_RX',
    label: 'Prescription',
    iconName: 'pill',
    bgHex: '#EAF4F1',
    borderHex: '#BCDAD0',
    iconHex: '#1B6B58',
  },
  GENERAL_OTC: {
    type: 'GENERAL_OTC',
    label: 'Over-the-Counter',
    iconName: 'plus-circle',
    bgHex: '#F6F4E8',
    borderHex: '#DDD7B8',
    iconHex: '#6E611E',
  },
};

export interface MedicationVisualLookupInput {
  name: string;
  drugType?: 'RX' | 'OTC';
  therapeuticClass?: string;
}

export function getMedicationVisualIdentity(
  input: MedicationVisualLookupInput
): MedicationVisualIdentity {
  const name = input.name.toLowerCase();
  const cls = (input.therapeuticClass ?? '').toLowerCase();
  const haystack = `${name} ${cls}`;

  // Specific high-clarity clinical matches
  if (/levothyroxine|thyroid|synthroid/.test(haystack)) {
    return VISUAL_DEFINITIONS.THYROID;
  }
  if (/aspirin|apixaban|eliquis|clopidogrel|plavix|warfarin|blood thinner|heart protection/.test(haystack)) {
    return VISUAL_DEFINITIONS.HEART_PROTECTION;
  }
  if (/lisinopril|amlodipine|losartan|metoprolol|furosemide|hydrochlorothiazide|hctz|blood pressure|heart rate|fluid balance/.test(haystack)) {
    return VISUAL_DEFINITIONS.BLOOD_PRESSURE;
  }
  if (/atorvastatin|rosuvastatin|simvastatin|statin|cholesterol|coq10|omega-3|fish oil/.test(haystack)) {
    return VISUAL_DEFINITIONS.CHOLESTEROL;
  }
  if (/metformin|empagliflozin|jardiance|insulin|glipizide|blood sugar|metabolic|diabetes/.test(haystack)) {
    return VISUAL_DEFINITIONS.METABOLIC;
  }
  if (/vitamin|calcium|alendronate|fosamax|multivitamin|bone|wellness/.test(haystack)) {
    return VISUAL_DEFINITIONS.VITAMIN_WELLNESS;
  }
  if (/acetaminophen|tylenol|fever|headache/.test(haystack)) {
    return VISUAL_DEFINITIONS.FEVER_HEADACHE;
  }
  if (/ibuprofen|naproxen|aleve|gabapentin|pain|joint|nerve|nsaid/.test(haystack)) {
    return VISUAL_DEFINITIONS.PAIN_RELIEF;
  }
  if (/lorazepam|melatonin|magnesium|sertraline|sleep|calm|mood|anxiety/.test(haystack)) {
    return VISUAL_DEFINITIONS.CALM_SLEEP;
  }
  if (/omeprazole|famotidine|pepcid|docusate|colace|cetirizine|zyrtec|loratadine|claritin|tamsulosin|flomax|stomach|acid|allergy|digestive|urinary/.test(haystack)) {
    return VISUAL_DEFINITIONS.DIGESTIVE_ALLERGY;
  }

  if (input.drugType === 'OTC') {
    return VISUAL_DEFINITIONS.GENERAL_OTC;
  }
  return VISUAL_DEFINITIONS.GENERAL_RX;
}
