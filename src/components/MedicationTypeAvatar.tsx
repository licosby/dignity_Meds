import {
  Droplets,
  Flame,
  Heart,
  HeartPulse,
  Leaf,
  Moon,
  Pill,
  PlusCircle,
  Shield,
  Sparkles,
  Sun,
  Thermometer,
} from 'lucide-react';
import {
  MedicationIconName,
  MedicationVisualIdentity,
  getMedicationVisualIdentity,
} from '../engine/medicationVisuals';

interface MedicationTypeAvatarProps {
  name: string;
  drugType?: 'RX' | 'OTC';
  therapeuticClass?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showTooltip?: boolean;
}

const SIZE_CLASSES: Record<
  NonNullable<MedicationTypeAvatarProps['size']>,
  { box: string; icon: string }
> = {
  xs: { box: 'w-6 h-6 rounded-md', icon: 'w-3.5 h-3.5' },
  sm: { box: 'w-8 h-8 rounded-lg', icon: 'w-4 h-4' },
  md: { box: 'w-10 h-10 rounded-xl', icon: 'w-5 h-5' },
  lg: { box: 'w-12 h-12 rounded-2xl', icon: 'w-6 h-6' },
};

function renderMedicationIcon(iconName: MedicationIconName, className: string) {
  switch (iconName) {
    case 'heart-pulse':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'heart':
      return <Heart className={className} aria-hidden="true" />;
    case 'shield':
      return <Shield className={className} aria-hidden="true" />;
    case 'droplets':
      return <Droplets className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'sun':
      return <Sun className={className} aria-hidden="true" />;
    case 'flame':
      return <Flame className={className} aria-hidden="true" />;
    case 'thermometer':
      return <Thermometer className={className} aria-hidden="true" />;
    case 'moon':
      return <Moon className={className} aria-hidden="true" />;
    case 'leaf':
      return <Leaf className={className} aria-hidden="true" />;
    case 'plus-circle':
      return <PlusCircle className={className} aria-hidden="true" />;
    case 'pill':
    default:
      return <Pill className={className} aria-hidden="true" />;
  }
}

export function MedicationTypeAvatar({
  name,
  drugType,
  therapeuticClass,
  size = 'md',
  showTooltip = true,
}: MedicationTypeAvatarProps) {
  const identity: MedicationVisualIdentity = getMedicationVisualIdentity({
    name,
    drugType,
    therapeuticClass,
  });
  const sizing = SIZE_CLASSES[size];

  return (
    <span
      data-testid="med-type-avatar"
      data-med-visual-type={identity.type}
      title={showTooltip ? `${identity.label} medication` : undefined}
      aria-label={`${identity.label} icon`}
      role="img"
      className={`${sizing.box} inline-flex items-center justify-center shrink-0 border`}
      style={{
        backgroundColor: identity.bgHex,
        borderColor: identity.borderHex,
        color: identity.iconHex,
      }}
    >
      {renderMedicationIcon(identity.iconName, sizing.icon)}
    </span>
  );
}
