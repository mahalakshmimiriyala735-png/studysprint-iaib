import { AvatarId } from '../types/study';

export interface AvatarOptionMeta {
  id: AvatarId;
  label: string;
  category: 'male' | 'female' | 'neutral';
  bg: string;
  ring: string;
}

export const AVATAR_OPTIONS: AvatarOptionMeta[] = [
  {
    id: 'male-scholar',
    label: 'Scholar (Male)',
    category: 'male',
    bg: '#EEF2FF',
    ring: '#C7D2FE',
  },
  {
    id: 'male-focused',
    label: 'Focused (Male)',
    category: 'male',
    bg: '#EFF6FF',
    ring: '#BFDBFE',
  },
  {
    id: 'male-casual',
    label: 'Runner (Male)',
    category: 'male',
    bg: '#F0FDFA',
    ring: '#99F6E4',
  },
  {
    id: 'female-scholar',
    label: 'Scholar (Female)',
    category: 'female',
    bg: '#EEF2FF',
    ring: '#C7D2FE',
  },
  {
    id: 'female-focused',
    label: 'Focused (Female)',
    category: 'female',
    bg: '#EEF2FF',
    ring: '#C7D2FE',
  },
  {
    id: 'female-creative',
    label: 'Creative (Female)',
    category: 'female',
    bg: '#F0FDFA',
    ring: '#99F6E4',
  },
  {
    id: 'neutral-classic',
    label: 'Classic Owl',
    category: 'neutral',
    bg: '#EEF2FF',
    ring: '#C7D2FE',
  },
  {
    id: 'neutral-mint',
    label: 'Minimal Spark',
    category: 'neutral',
    bg: '#F0FDFA',
    ring: '#99F6E4',
  },
];

interface StudentAvatarProps {
  avatarId: AvatarId;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-14 h-14',
  xl: 'w-16 h-16',
};

export function StudentAvatar({
  avatarId,
  size = 'md',
  className = '',
}: StudentAvatarProps) {
  const meta = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[6];

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-2xl flex items-center justify-center overflow-hidden border shrink-0 ${className}`}
      style={{
        backgroundColor: meta.bg,
        borderColor: meta.ring,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        {avatarId === 'male-scholar' && (
          <>
            {/* Shoulders & hoodie */}
            <path d="M12 64C12 51 20 44 32 44C44 44 52 51 52 64" fill="#4F46E5" />
            <path d="M25 44L32 51L39 44" stroke="#EEF0FC" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Neck & head */}
            <rect x="27" y="37" width="10" height="9" rx="4" fill="#F2C29B" />
            <circle cx="32" cy="27" r="13" fill="#FAD2B4" />
            {/* Short neatly parted hair */}
            <path d="M19 25C19 16.5 25 12 32.5 12C40 12 45 17 45 24.5C42 20.5 37 19 31.5 19.5C26 20 22 21.5 19 25Z" fill="#1E293B" />
            {/* Glasses */}
            <rect x="22.5" y="24.5" width="7.5" height="5.5" rx="2" stroke="#111C44" strokeWidth="1.7" fill="white" fillOpacity="0.35" />
            <rect x="34" y="24.5" width="7.5" height="5.5" rx="2" stroke="#111C44" strokeWidth="1.7" fill="white" fillOpacity="0.35" />
            <path d="M30 27H34" stroke="#111C44" strokeWidth="1.7" />
            {/* Eyes & warm smile */}
            <circle cx="26.2" cy="27.2" r="1.2" fill="#111C44" />
            <circle cx="37.8" cy="27.2" r="1.2" fill="#111C44" />
            <path d="M28.5 33.5C30.5 35.2 33.5 35.2 35.5 33.5" stroke="#9A5B3C" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}

        {avatarId === 'male-focused' && (
          <>
            <path d="M12 64C12 51 20 44 32 44C44 44 52 51 52 64" fill="#0D9488" />
            <path d="M26 44V52M38 44V52" stroke="#99F6E4" strokeWidth="2" strokeLinecap="round" />
            <rect x="27" y="37" width="10" height="9" rx="4" fill="#D99B72" />
            <circle cx="32" cy="27" r="13" fill="#E6AE86" />
            {/* Textured curly crop */}
            <path d="M18.5 25C18.5 16 24.5 11.5 32 11.5C39.5 11.5 45.5 16 45.5 24.5C43 20 39 18.5 35 18.5C31 18.5 27.5 19.5 23 21.5L18.5 25Z" fill="#111C44" />
            {/* Headphones arc */}
            <path d="M17.5 28C17.5 18.5 23.8 11.5 32 11.5C40.2 11.5 46.5 18.5 46.5 28" stroke="#4F46E5" strokeWidth="2.8" strokeLinecap="round" />
            <rect x="15.5" y="25" width="4.5" height="9" rx="2.2" fill="#4F46E5" />
            <rect x="44" y="25" width="4.5" height="9" rx="2.2" fill="#4F46E5" />
            <circle cx="26.8" cy="27.2" r="1.4" fill="#111C44" />
            <circle cx="37.2" cy="27.2" r="1.4" fill="#111C44" />
            <path d="M28.5 33.5C30.5 35 33.5 35 35.5 33.5" stroke="#7C4427" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}

        {avatarId === 'male-casual' && (
          <>
            <path d="M12 64C12 51 20 44 32 44C44 44 52 51 52 64" fill="#3B82F6" />
            <path d="M27 44L32 49L37 44" fill="#DBEAFE" />
            <rect x="27" y="37" width="10" height="9" rx="4" fill="#E4AE85" />
            <circle cx="32" cy="27.5" r="12.5" fill="#F0C09B" />
            {/* Swept side hair */}
            <path d="M19.5 25.5C19 16.5 25 12 32.5 12C39.5 12 44.5 16.5 44.5 24C41 20.5 35 18 28.5 19.5C24.5 20.4 21.8 22.4 19.5 25.5Z" fill="#4338CA" />
            <circle cx="27" cy="27.5" r="1.4" fill="#111C44" />
            <circle cx="37" cy="27.5" r="1.4" fill="#111C44" />
            <path d="M28.5 33.5C30.5 35.3 33.5 35.3 35.5 33.5" stroke="#8C4E32" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}

        {avatarId === 'female-scholar' && (
          <>
            {/* Hair back */}
            <path d="M17 28C17 17 23.5 11.5 32 11.5C40.5 11.5 47 17 47 28V43C47 45 45 47 42.5 47H21.5C19 47 17 45 17 43V28Z" fill="#1E293B" />
            {/* Sweater */}
            <path d="M12 64C12 51 20 44 32 44C44 44 52 51 52 64" fill="#4F46E5" />
            <path d="M26 44C28 48 36 48 38 44" stroke="#E0E7FF" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="27" y="37" width="10" height="8" rx="4" fill="#F2C29B" />
            <circle cx="32" cy="27.5" r="12.5" fill="#FAD2B4" />
            {/* Parted bangs */}
            <path d="M19.5 26C21 18.5 26 15 32 15C38 15 43 18.5 44.5 26C41 21.5 36.5 19.5 32 20C27.5 19.5 23 21.5 19.5 26Z" fill="#1E293B" />
            {/* Round glasses */}
            <circle cx="26.8" cy="28" r="3.8" stroke="#111C44" strokeWidth="1.6" fill="white" fillOpacity="0.3" />
            <circle cx="37.2" cy="28" r="3.8" stroke="#111C44" strokeWidth="1.6" fill="white" fillOpacity="0.3" />
            <path d="M30.6 28H33.4" stroke="#111C44" strokeWidth="1.6" />
            <circle cx="26.8" cy="28" r="1.2" fill="#111C44" />
            <circle cx="37.2" cy="28" r="1.2" fill="#111C44" />
            <path d="M28.8 33.8C30.6 35.4 33.4 35.4 35.2 33.8" stroke="#9A5B3C" strokeWidth="1.7" strokeLinecap="round" />
          </>
        )}

        {avatarId === 'female-focused' && (
          <>
            {/* Top bun */}
            <circle cx="32" cy="11.5" r="6" fill="#312E81" />
            <path d="M18.5 27C18.5 18 24.5 13 32 13C39.5 13 45.5 18 45.5 27V36H18.5V27Z" fill="#312E81" />
            <path d="M12 64C12 51 20 44 32 44C44 44 52 51 52 64" fill="#6366F1" />
            <rect x="27" y="37" width="10" height="8" rx="4" fill="#C98A63" />
            <circle cx="32" cy="27.5" r="12.5" fill="#DDA079" />
            <path d="M19.5 25C21.5 18 26.5 15 32 15C37.5 15 42.5 18 44.5 25C40.5 20.5 36.5 19 32 19C27.5 19 23.5 20.5 19.5 25Z" fill="#312E81" />
            <circle cx="27" cy="27.5" r="1.4" fill="#111C44" />
            <circle cx="37" cy="27.5" r="1.4" fill="#111C44" />
            <path d="M28.5 33.5C30.5 35.2 33.5 35.2 35.5 33.5" stroke="#6E3B20" strokeWidth="1.7" strokeLinecap="round" />
          </>
        )}

        {avatarId === 'female-creative' && (
          <>
            {/* Wavy bob */}
            <path d="M16.5 28C16.5 16.5 23 11 32 11C41 11 47.5 16.5 47.5 28C47.5 35 46 41 43 44H21C18 41 16.5 35 16.5 28Z" fill="#0F766E" />
            <path d="M12 64C12 51 20 44 32 44C44 44 52 51 52 64" fill="#0D9488" />
            <path d="M26 44L32 50L38 44" stroke="#CCFBF1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="27" y="37" width="10" height="8" rx="4" fill="#EEBA93" />
            <circle cx="32" cy="27.5" r="12.3" fill="#F8CBA6" />
            <path d="M20 25.5C22 18 26.5 15 32 15C38 15 42 18 44 25.5C40 21 36 19.5 31 20C26.5 20.5 23 22.2 20 25.5Z" fill="#0F766E" />
            <circle cx="27" cy="27.8" r="1.4" fill="#111C44" />
            <circle cx="37" cy="27.8" r="1.4" fill="#111C44" />
            <path d="M28.5 33.6C30.5 35.2 33.5 35.2 35.5 33.6" stroke="#8C4E32" strokeWidth="1.7" strokeLinecap="round" />
          </>
        )}

        {avatarId === 'neutral-classic' && (
          <>
            {/* Study owl emblem */}
            <circle cx="32" cy="34" r="18" fill="#4F46E5" />
            <path d="M20 22L25 27L32 25L39 27L44 22" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="25.5" cy="32" r="5.5" fill="white" />
            <circle cx="38.5" cy="32" r="5.5" fill="white" />
            <circle cx="26" cy="32" r="2.2" fill="#111C44" />
            <circle cx="38" cy="32" r="2.2" fill="#111C44" />
            <path d="M29.5 36.5L32 40L34.5 36.5H29.5Z" fill="#F59E0B" />
            <path d="M24 44.5C27 42.5 37 42.5 40 44.5" stroke="#C7D2FE" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}

        {avatarId === 'neutral-mint' && (
          <>
            {/* Geometric scholar crest */}
            <rect x="14" y="14" width="36" height="36" rx="12" fill="#0D9488" />
            <path d="M32 21L43 26.5L32 32L21 26.5L32 21Z" fill="white" />
            <path d="M25 30V37C25 39.5 28 41.5 32 41.5C36 41.5 39 39.5 39 37V30" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M43 26.5V35.5" stroke="#99F6E4" strokeWidth="2.2" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
}
