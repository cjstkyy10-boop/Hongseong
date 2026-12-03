import { StudioStep } from '../types/studio';

interface TopBarProps {
  activeStep: StudioStep;
  savedCount: number;
  onSelectStep: (step: StudioStep) => void;
  onOpenNotebook: () => void;
}

const NAV_ITEMS: { id: StudioStep; label: string }[] = [
  { id: 'explore', label: '홍성 탐험' },
  { id: 'photocard', label: '포토카드' },
  { id: 'character', label: '굿즈 캐릭터' },
  { id: 'logosong', label: '핫플 로고송' },
];

export function TopBar({
  activeStep,
  savedCount,
  onSelectStep,
  onOpenNotebook,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FFFBF5]/95 backdrop-blur-sm border-b border-[#E8DCCB]">
      <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectStep('explore')}
          className="font-display text-2xl tracking-tight text-[#2D241E] hover:text-[#E86A33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          해봄 스튜디오
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="홍성 프롬프트 수업 단계"
          className="flex items-center gap-6 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeStep === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectStep(item.id)}
                className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#E86A33]'
                    : 'text-[#6B5B4E] hover:text-[#2D241E]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-[2.5px] bg-[#E86A33] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenNotebook}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#E86A33] hover:bg-[#D45822] rounded-xl transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
          >
            {savedCount > 0 ? `프롬프트 모음함 (${savedCount})` : '프롬프트 모음함'}
          </button>
        </div>
      </div>
    </header>
  );
}
