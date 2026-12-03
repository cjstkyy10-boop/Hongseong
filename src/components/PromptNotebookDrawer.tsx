import { useState } from 'react';
import { Check, Copy, Trash2, X } from 'lucide-react';
import { SavedPromptItem } from '../types/studio';

interface PromptNotebookDrawerProps {
  open: boolean;
  items: SavedPromptItem[];
  onClose: () => void;
  onDeleteItem: (id: string) => void;
}

export function PromptNotebookDrawer({
  open,
  items,
  onClose,
  onDeleteItem,
}: PromptNotebookDrawerProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  if (!open) return null;

  const handleCopyOne = async (item: SavedPromptItem) => {
    try {
      await navigator.clipboard.writeText(item.promptText);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const handleCopyAll = async () => {
    const combined = items
      .map(
        (item, idx) =>
          `${idx + 1}. [${item.category}] ${item.title}\n${item.promptText}`
      )
      .join('\n\n------------------------\n\n');
    try {
      await navigator.clipboard.writeText(combined);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      setCopiedAll(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="프롬프트 모음함"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full bg-[#FFFBF5] border-l border-[#E8DCCB] flex flex-col"
      >
        <div className="px-6 py-5 bg-white border-b border-[#E8DCCB] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl text-[#2D241E]">
              내 프롬프트 모음함
            </h2>
            <p className="text-xs text-[#6B5B4E] mt-0.5 tabular-nums">
              저장한 프롬프트 {items.length}개 · 제미나이에 바로 붙여넣어 보세요
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="모음함 닫기"
            className="p-2 text-[#6B5B4E] hover:text-[#2D241E] rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E8DCCB] p-8 text-center space-y-2">
              <p className="font-display text-xl text-[#2D241E]">
                아직 저장한 프롬프트가 없어요
              </p>
              <p className="text-sm text-[#6B5B4E] leading-relaxed">
                포토카드, 굿즈 캐릭터, 핫플 로고송에서 만든 프롬프트의
                <strong> ‘모음함 저장’</strong> 버튼을 누르면 여기에 차곡차곡 모여요.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-[#E8DCCB] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#3D8B68]">
                      {item.category} · {item.createdAt}
                    </p>
                    <h3 className="text-sm font-bold text-[#2D241E] mt-0.5 truncate">
                      {item.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyOne(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#2D241E] bg-[#F6EFE6] hover:bg-[#E86A33] hover:text-white rounded-lg transition-colors cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          복사됨
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          복사
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`${item.title} 삭제`}
                      className="p-1.5 text-[#8C7A6B] hover:text-[#C83E2B] rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#4F4035] bg-[#FFFBF5] p-3 rounded-xl border border-[#EFE5D8] whitespace-pre-line">
                  {item.promptText}
                </p>
              </article>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 bg-white border-t border-[#E8DCCB]">
            <button
              type="button"
              onClick={handleCopyAll}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-[#E86A33] hover:bg-[#D45822] rounded-2xl transition-colors cursor-pointer"
            >
              {copiedAll ? (
                <>
                  <Check className="w-4 h-4" />
                  모든 프롬프트를 한 번에 복사했어요!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  저장한 프롬프트 전체 복사하기
                </>
              )}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
