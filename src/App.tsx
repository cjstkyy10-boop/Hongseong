import { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { HongseongExplorerView } from './components/HongseongExplorerView';
import { PhotocardPromptView } from './components/PhotocardPromptView';
import { CharacterPromptView } from './components/CharacterPromptView';
import { LogoSongView } from './components/LogoSongView';
import { PromptNotebookDrawer } from './components/PromptNotebookDrawer';
import { HONGSEONG_SPOTS } from './data/hongseong';
import { SavedPromptItem, StudioStep } from './types/studio';

const STORAGE_PROMPTS_KEY = 'haebom_hongseong_prompts_v1';

export default function App() {
  const [activeStep, setActiveStep] = useState<StudioStep>('explore');
  const [selectedSpotId, setSelectedSpotId] = useState<string>(
    HONGSEONG_SPOTS[0].id
  );
  const [notebookOpen, setNotebookOpen] = useState(false);

  const [savedPrompts, setSavedPrompts] = useState<SavedPromptItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROMPTS_KEY);
      return raw ? (JSON.parse(raw) as SavedPromptItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROMPTS_KEY, JSON.stringify(savedPrompts));
    } catch {
      // Ignore storage errors cleanly
    }
  }, [savedPrompts]);

  const handleSavePrompt = (
    item: Omit<SavedPromptItem, 'id' | 'createdAt'>
  ) => {
    const entry: SavedPromptItem = {
      ...item,
      id: `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setSavedPrompts((prev) => [entry, ...prev].slice(0, 30));
  };

  const navigateStep = (step: StudioStep) => {
    setActiveStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFBF5] text-[#2D241E]">
      <TopBar
        activeStep={activeStep}
        savedCount={savedPrompts.length}
        onSelectStep={navigateStep}
        onOpenNotebook={() => setNotebookOpen(true)}
      />

      <div className="flex-1">
        {activeStep === 'explore' && (
          <HongseongExplorerView
            selectedSpotId={selectedSpotId}
            onSelectSpot={setSelectedSpotId}
            onStartWithSpot={(spotId, targetStep) => {
              setSelectedSpotId(spotId);
              navigateStep(targetStep);
            }}
          />
        )}

        {activeStep === 'photocard' && (
          <PhotocardPromptView
            selectedSpotId={selectedSpotId}
            onSelectSpot={setSelectedSpotId}
            onSavePrompt={handleSavePrompt}
            onNextToCharacter={() => navigateStep('character')}
          />
        )}

        {activeStep === 'character' && (
          <CharacterPromptView
            onSavePrompt={handleSavePrompt}
            onNextToLogoSong={() => navigateStep('logosong')}
          />
        )}

        {activeStep === 'logosong' && (
          <LogoSongView
            selectedSpotId={selectedSpotId}
            onSelectSpot={setSelectedSpotId}
            onSavePrompt={handleSavePrompt}
          />
        )}
      </div>

      <PromptNotebookDrawer
        open={notebookOpen}
        items={savedPrompts}
        onClose={() => setNotebookOpen(false)}
        onDeleteItem={(id) =>
          setSavedPrompts((prev) => prev.filter((p) => p.id !== id))
        }
      />

      <footer className="mt-12 border-t border-[#E8DCCB] bg-[#FFFBF5]">
        <div className="max-w-[1360px] mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B5B4E]">
          <p>해봄 스튜디오 · 홍성 핫플 탐험과 제미나이 프롬프트 공방</p>
          <p>포토카드 · 굿즈 캐릭터 · 핫플 로고송</p>
        </div>
      </footer>
    </div>
  );
}
