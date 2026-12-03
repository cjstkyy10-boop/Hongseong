import { useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  Copy,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  CHARACTER_BG_RULES,
  CHARACTER_HATS,
  CHARACTER_PERSONALITIES,
  CHARACTER_PRESETS,
  CHARACTER_PROPS,
  CHARACTER_STYLES,
} from '../data/hongseong';
import { CharacterPreset, SavedPromptItem } from '../types/studio';

interface CharacterPromptViewProps {
  onSavePrompt: (item: Omit<SavedPromptItem, 'id' | 'createdAt'>) => void;
  onNextToLogoSong: () => void;
}

function withEulReul(word: string): string {
  const trimmed = word.trim();
  if (!trimmed) return word;
  const code = trimmed.charCodeAt(trimmed.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const jong = (code - 0xac00) % 28;
    return jong === 0 ? `${trimmed}를` : `${trimmed}을`;
  }
  return `${trimmed}를`;
}

export function CharacterPromptView({
  onSavePrompt,
  onNextToLogoSong,
}: CharacterPromptViewProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    CHARACTER_PRESETS[0].id
  );
  const [customSubject, setCustomSubject] = useState('');
  const [hat, setHat] = useState(CHARACTER_PRESETS[0].hat);
  const [prop, setProp] = useState(CHARACTER_PRESETS[0].prop);
  const [personality, setPersonality] = useState(CHARACTER_PRESETS[0].personality);
  const [style, setStyle] = useState(CHARACTER_PRESETS[0].style);
  const [bgRule, setBgRule] = useState(CHARACTER_PRESETS[0].backgroundRule);

  const [promptText, setPromptText] = useState(
    CHARACTER_PRESETS[0].fullExamplePrompt
  );
  const [isCustomMixed, setIsCustomMixed] = useState(false);

  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [isPolishing, setIsPolishing] = useState(false);
  const [teacherTip, setTeacherTip] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const activePreset: CharacterPreset =
    CHARACTER_PRESETS.find((c) => c.id === selectedPresetId) ??
    CHARACTER_PRESETS[0];

  const composeCustomPrompt = (params: {
    preset: CharacterPreset;
    subjectOverride: string;
    hatVal: string;
    propVal: string;
    personalityVal: string;
    styleVal: string;
    bgVal: string;
  }) => {
    const subjectLine = params.subjectOverride.trim()
      ? `${withEulReul(params.subjectOverride.trim())} 귀여운 캐릭터로 만들어줘.`
      : `${params.preset.subjectLabel} 만들어줘. ${params.preset.appearance}.`;

    const accessoryLine = params.hatVal.includes('등에')
      ? `${params.hatVal}가 있고, ${params.propVal} 모습을 하고 있어.`
      : `머리에는 ${withEulReul(params.hatVal)} 쓰고, 한 손에는 ${withEulReul(
          params.propVal
        )} 들고 있어.`;

    return `${subjectLine} ${accessoryLine} ${params.personalityVal}처럼 표현해줘. ${params.styleVal}, ${params.bgVal}.`;
  };

  const handleSelectPreset = (preset: CharacterPreset) => {
    setSelectedPresetId(preset.id);
    setCustomSubject('');
    setHat(preset.hat);
    setProp(preset.prop);
    setPersonality(preset.personality);
    setStyle(preset.style);
    setBgRule(preset.backgroundRule);
    setPromptText(preset.fullExamplePrompt);
    setIsCustomMixed(false);
    setTeacherTip('');
  };

  const applyMix = (patch: {
    subjectOverride?: string;
    hatVal?: string;
    propVal?: string;
    personalityVal?: string;
    styleVal?: string;
    bgVal?: string;
  }) => {
    const nextSubject =
      patch.subjectOverride !== undefined ? patch.subjectOverride : customSubject;
    const nextHat = patch.hatVal ?? hat;
    const nextProp = patch.propVal ?? prop;
    const nextPersonality = patch.personalityVal ?? personality;
    const nextStyle = patch.styleVal ?? style;
    const nextBg = patch.bgVal ?? bgRule;

    setCustomSubject(nextSubject);
    setHat(nextHat);
    setProp(nextProp);
    setPersonality(nextPersonality);
    setStyle(nextStyle);
    setBgRule(nextBg);
    setIsCustomMixed(true);

    setPromptText(
      composeCustomPrompt({
        preset: activePreset,
        subjectOverride: nextSubject,
        hatVal: nextHat,
        propVal: nextProp,
        personalityVal: nextPersonality,
        styleVal: nextStyle,
        bgVal: nextBg,
      })
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSave = () => {
    const titleName = customSubject.trim() || activePreset.name;
    onSavePrompt({
      category: '굿즈 캐릭터',
      title: `${titleName} 굿즈 캐릭터`,
      placeName: '홍성',
      promptText,
    });
    setSavedNotice('프롬프트 모음함에 저장했어요!');
    setTimeout(() => setSavedNotice(''), 2200);
  };

  const handlePolish = async () => {
    setIsPolishing(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/polish-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'character',
          draftPrompt: promptText,
          place: customSubject.trim() || activePreset.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '프롬프트를 다듬지 못했어요.');
      if (data.polishedPrompt) {
        setPromptText(data.polishedPrompt);
        setIsCustomMixed(true);
      }
      if (data.teacherTip) {
        setTeacherTip(data.teacherTip);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '다듬기 요청 중 문제가 생겼어요.'
      );
    } finally {
      setIsPolishing(false);
    }
  };

  return (
    <main className="max-w-[1360px] mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#3D8B68] mb-1">
            굿즈 캐릭터 프롬프트 공방 · 키링·스티커·배지 만들기
          </p>
          <h1 className="font-display text-3xl md:text-4xl text-[#2D241E]">
            특산물과 명소로 귀여운 캐릭터를 만들어요
          </h1>
        </div>
        <button
          type="button"
          onClick={onNextToLogoSong}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#2D241E] bg-white border border-[#DFCBB4] hover:border-[#E86A33] rounded-xl transition-colors whitespace-nowrap self-start cursor-pointer"
        >
          다음: 핫플 로고송 만들기
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Top Row: Official 6 Character Starter Templates */}
      <section className="bg-white rounded-3xl border border-[#E8DCCB] p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl text-[#2D241E]">
            1단계 · 대표 캐릭터 고르기 (누르면 바로 완성!)
          </h2>
          <span className="text-xs text-[#6B5B4E]">
            홍성 6대 특산물·명소 추천 예시
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {CHARACTER_PRESETS.map((preset) => {
            const active = preset.id === selectedPresetId && !customSubject.trim();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FFF4EC] border-[#E86A33]'
                    : 'bg-[#FFFBF5] border-[#EFE5D8] hover:border-[#D9C4AC]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <h3 className="font-display text-xl text-[#2D241E]">
                    {preset.name}
                  </h3>
                  <span className="text-[11px] font-semibold text-[#3D8B68]">
                    {active ? '선택됨' : '선택하기'}
                  </span>
                </div>
                <p className="text-xs text-[#5C4C3F] leading-relaxed line-clamp-2">
                  {preset.personality} · {preset.hat} · {preset.prop}
                </p>
              </button>
            );
          })}
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
          <label
            htmlFor="custom-character-subject"
            className="text-xs font-bold text-[#2D241E] whitespace-nowrap"
          >
            다른 소재로 만들고 싶다면:
          </label>
          <input
            id="custom-character-subject"
            type="text"
            value={customSubject}
            onChange={(e) => applyMix({ subjectOverride: e.target.value })}
            placeholder="예: 홍성 마늘, 딸기, 스카이타워, 죽도 대나무"
            className="flex-1 h-10 px-3.5 text-xs bg-[#FFFBF5] border border-[#DFCBB4] focus:border-[#E86A33] rounded-xl"
          />
        </div>
      </section>

      {/* Main 2-Zone Customizer + Editable Prompt */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E8DCCB] p-6 space-y-6">
          <div>
            <h2 className="font-display text-2xl text-[#2D241E]">
              2단계 · 내 마음대로 꾸미기 (선택 사항)
            </h2>
            <p className="text-xs text-[#6B5B4E] mt-0.5">
              모자, 소품, 성격, 그림 스타일을 바꾸면 프롬프트가 자동으로 다시 쓰여요.
            </p>
          </div>

          <div>
            <p className="text-xs font-bold text-[#2D241E] mb-2">① 모자 · 머리장식</p>
            <div className="flex flex-wrap gap-2">
              {CHARACTER_HATS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => applyMix({ hatVal: h })}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                    hat === h
                      ? 'bg-[#2D241E] text-white'
                      : 'bg-[#F6EFE6] text-[#5C4C3F] hover:bg-[#EDE1D2]'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-[#2D241E] mb-2">② 손에 든 소품 · 포즈</p>
            <div className="flex flex-wrap gap-2">
              {CHARACTER_PROPS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => applyMix({ propVal: p })}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                    prop === p
                      ? 'bg-[#E86A33] text-white'
                      : 'bg-[#F6EFE6] text-[#5C4C3F] hover:bg-[#EDE1D2]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-[#2D241E] mb-2">③ 성격 · 역할</p>
            <div className="flex flex-wrap gap-2">
              {CHARACTER_PERSONALITIES.map((per) => (
                <button
                  key={per}
                  type="button"
                  onClick={() => applyMix({ personalityVal: per })}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                    personality === per
                      ? 'bg-[#3D8B68] text-white'
                      : 'bg-[#F6EFE6] text-[#5C4C3F] hover:bg-[#EDE1D2]'
                  }`}
                >
                  {per}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-[#2D241E] mb-2">④ 캐릭터 그림 스타일</p>
            <div className="space-y-1.5">
              {CHARACTER_STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => applyMix({ styleVal: st })}
                  className={`w-full px-3.5 py-2.5 text-left text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                    style === st
                      ? 'bg-[#FFF4EC] border-[#E86A33] text-[#C84B17]'
                      : 'bg-[#FFFBF5] border-[#EFE5D8] text-[#5C4C3F] hover:border-[#D9C4AC]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-[#2D241E] mb-2">
              ⑤ 굿즈(키링·스티커) 만들기 좋은 배경 조건
            </p>
            <div className="space-y-1.5">
              {CHARACTER_BG_RULES.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => applyMix({ bgVal: bg })}
                  className={`w-full px-3.5 py-2.5 text-left text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                    bgRule === bg
                      ? 'bg-[#EDF8F2] border-[#3D8B68] text-[#1E6B47]'
                      : 'bg-[#FFFBF5] border-[#EFE5D8] text-[#5C4C3F] hover:border-[#D9C4AC]'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Editable Final Character Prompt + Goods Ideas */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-3xl border border-[#E8DCCB] overflow-hidden">
            <div
              className="h-4 sketchbook-rings bg-[#F6EFE6] border-b border-[#E8DCCB]"
              aria-hidden="true"
            />
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl text-[#2D241E]">
                    완성된 캐릭터 프롬프트
                  </h2>
                  <p className="text-xs text-[#6B5B4E] mt-0.5">
                    글자를 직접 고치거나 색깔·소품을 덧붙여서 바로 복사해 보세요.
                  </p>
                </div>
                {isCustomMixed && (
                  <button
                    type="button"
                    onClick={() => handleSelectPreset(activePreset)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B5B4E] hover:text-[#E86A33] cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    원래 예시로 되돌리기
                  </button>
                )}
              </div>

              <textarea
                aria-label="완성된 굿즈 캐릭터 프롬프트 편집창"
                rows={7}
                value={promptText}
                onChange={(e) => {
                  setPromptText(e.target.value);
                  setIsCustomMixed(true);
                }}
                className="w-full p-4 text-[15px] leading-relaxed font-medium text-[#2D241E] bg-[#FFFBF5] border-2 border-[#E8DCCB] focus:border-[#E86A33] focus:bg-white rounded-2xl resize-y"
              />

              {teacherTip && (
                <p className="text-xs font-medium text-[#246B49] bg-[#EDF8F2] px-3.5 py-2.5 rounded-xl">
                  추천 팁: {teacherTip}
                </p>
              )}

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-[#C83E2B]">
                  {errorMsg}
                </p>
              )}

              {savedNotice && (
                <p role="status" className="text-xs font-semibold text-[#246B49]">
                  {savedNotice}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#E86A33] hover:bg-[#D45822] rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      복사 완료! 제미나이에 붙여넣어요
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      제미나이용 캐릭터 프롬프트 복사
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handlePolish}
                  disabled={isPolishing}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold text-[#2D241E] bg-[#F6EFE6] hover:bg-[#EDE1D2] disabled:opacity-60 rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isPolishing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      다듬는 중...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#E86A33]" />
                      AI로 더 귀엽게 다듬기
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold text-[#2D241E] bg-white border border-[#DFCBB4] hover:border-[#E86A33] rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  모음함 저장
                </button>
              </div>
            </div>
          </div>

          <div className="bg-[#FEF8E2] rounded-3xl border border-[#EAD89C] p-6 space-y-3">
            <h3 className="font-display text-xl text-[#382E17]">
              제미나이 그림으로 굿즈 만드는 꿀팁
            </h3>
            <p className="text-sm text-[#5A4B24] leading-relaxed">
              {activePreset.goodsTip}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="bg-white/80 rounded-2xl p-3.5">
                <p className="text-xs font-bold text-[#2D241E]">01. 흰색 배경 유지</p>
                <p className="text-xs text-[#6B5B4E] mt-1">
                  배경이 하얘야 오려내서 스티커나 키링으로 만들기 쉬워요.
                </p>
              </div>
              <div className="bg-white/80 rounded-2xl p-3.5">
                <p className="text-xs font-bold text-[#2D241E]">02. 캐릭터 한 마리만</p>
                <p className="text-xs text-[#6B5B4E] mt-1">
                  여러 마리가 겹치지 않게 한 마리만 또렷하게 그려달라고 해요.
                </p>
              </div>
              <div className="bg-white/80 rounded-2xl p-3.5">
                <p className="text-xs font-bold text-[#2D241E]">03. 포토카드에 활용</p>
                <p className="text-xs text-[#6B5B4E] mt-1">
                  완성된 캐릭터는 내 포토카드 모서리 스티커로도 꾸밀 수 있어요.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
