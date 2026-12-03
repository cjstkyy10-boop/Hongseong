import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Palette,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  ART_STYLES,
  HONGSEONG_SPOTS,
  PHOTOCARD_ACTIONS,
  PHOTOCARD_SEASONS,
  PHOTOCARD_TONES,
} from '../data/hongseong';
import { HongseongSpot, SavedPromptItem } from '../types/studio';

interface PhotocardPromptViewProps {
  selectedSpotId: string;
  onSelectSpot: (spotId: string) => void;
  onSavePrompt: (item: Omit<SavedPromptItem, 'id' | 'createdAt'>) => void;
  onNextToCharacter: () => void;
}

function withRo(phrase: string): string {
  const trimmed = phrase.trim();
  if (!trimmed) return phrase;
  const code = trimmed.charCodeAt(trimmed.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const jong = (code - 0xac00) % 28;
    return jong === 0 || jong === 8 ? `${trimmed}로` : `${trimmed}으로`;
  }
  return `${trimmed}로`;
}

export function PhotocardPromptView({
  selectedSpotId,
  onSelectSpot,
  onSavePrompt,
  onNextToCharacter,
}: PhotocardPromptViewProps) {
  const spot: HongseongSpot =
    HONGSEONG_SPOTS.find((s) => s.id === selectedSpotId) ?? HONGSEONG_SPOTS[0];

  const [sideTab, setSideTab] = useState<'front' | 'back' | 'slogan'>('front');
  const [showReference, setShowReference] = useState(false);

  // Front prompt blocks
  const [selectedVisuals, setSelectedVisuals] = useState<string[]>(
    spot.visualElements.slice(0, 2)
  );
  const [action, setAction] = useState(PHOTOCARD_ACTIONS[0]);
  const [season, setSeason] = useState(PHOTOCARD_SEASONS[0]);
  const [styleId, setStyleId] = useState(ART_STYLES[0].id);

  // Back prompt blocks
  const [tone, setTone] = useState(PHOTOCARD_TONES[0]);
  const [selectedBuckets, setSelectedBuckets] = useState<string[]>(
    spot.bucketIdeas.slice(0, 2)
  );
  const [customBucket, setCustomBucket] = useState('');
  const [backPoem, setBackPoem] = useState(spot.defaultPoem);

  // Slogan & Canva promotion text blocks
  const [sloganLevel, setSloganLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [sloganList, setSloganList] = useState<string[]>([
    `눈부신 바다와 노을이 머무는 ${spot.name}!`,
    `소중한 친구와 함께 걷는 아름다운 하루`,
    `지금 캔바에서 나만의 포스터를 완성해봐요!`,
  ]);
  const [hashtagList, setHashtagList] = useState<string[]>([
    `#${spot.name}`,
    '#캔바디자인',
    '#포스터제작',
    '#우리동네자랑',
    '#힐링여행',
  ]);
  const [sloganPromptText, setSloganPromptText] = useState('');
  const [sloganEdited, setSloganEdited] = useState(false);

  // Editable prompt text
  const [frontPromptText, setFrontPromptText] = useState('');
  const [frontEdited, setFrontEdited] = useState(false);
  const [backPromptText, setBackPromptText] = useState('');
  const [backEdited, setBackEdited] = useState(false);

  // Uploaded Gemini image preview
  const [uploadedFrontImg, setUploadedFrontImg] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // UI states
  const [copied, setCopied] = useState(false);
  const [savedToast, setSavedToast] = useState('');
  const [isPolishing, setIsPolishing] = useState(false);
  const [isGeneratingBack, setIsGeneratingBack] = useState(false);
  const [isGeneratingSlogan, setIsGeneratingSlogan] = useState(false);
  const [teacherTip, setTeacherTip] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const currentStyle = ART_STYLES.find((s) => s.id === styleId) ?? ART_STYLES[0];

  useEffect(() => {
    setSelectedVisuals(spot.visualElements.slice(0, 2));
    setSelectedBuckets(spot.bucketIdeas.slice(0, 2));
    setBackPoem(spot.defaultPoem);
    setSloganList([
      `눈부신 바다와 노을이 머무는 ${spot.name}!`,
      `소중한 친구와 함께 걷는 아름다운 하루`,
      `지금 캔바에서 나만의 포스터를 완성해봐요!`,
    ]);
    setFrontEdited(false);
    setBackEdited(false);
    setSloganEdited(false);
    setTeacherTip('');
  }, [spot.id]);

  const computeAutoFrontPrompt = () => {
    const sceneLead =
      selectedVisuals.length > 0
        ? `${selectedVisuals.join(', ')}이 어우러진 풍경 속에서 `
        : `${spot.tagline} 풍경 속에서 `;
    return `${sceneLead}${action} 모습을 그려줘. 시간과 계절은 ${season} 느낌으로 표현해줘. ${withRo(
      currentStyle.promptPhrase
    )} 세로형(3:4) 포토카드 앞면 그림처럼 따뜻하고 선명하게 그려줘. 그림 안에는 글자를 넣지 말아줘.`;
  };

  const computeAutoBackPrompt = () => {
    const bucketLine =
      selectedBuckets.length > 0
        ? selectedBuckets.join(', ')
        : spot.bucketIdeas.slice(0, 2).join(', ');
    return `친구에게 선물할 ${spot.name} 포토카드 뒷면 글을 쓰려고 해. ${tone} 느낌의 짧은 감성 글(시처럼 6줄, 100자 이내)을 써줘. 그리고 아래에 '<${spot.name} 버킷 리스트>' 제목으로 [${bucketLine}] 내용을 귀여운 체크리스트로 정리해줘.`;
  };

  const computeAutoSloganPrompt = () => {
    if (sloganLevel === 'beginner') {
      return `"${spot.name}"에 놀러 가고 싶어지는 짧은 포스터 제목 3개를 알려줘.`;
    }
    if (sloganLevel === 'intermediate') {
      return `너는 센스 넘치는 관광 마케터야. "${spot.name}"의 매력을 담아 초등학생이 클릭하고 싶어지는 포스터 메인 문구 3개와 인스타그램 스타일 해시태그 5개를 추천해줘.`;
    }
    return `너는 100만 여행 숏폼 크리에이터야. "${spot.name}"을 중심으로 캔바(Canva) 디자인 포스터에 쓸 메인 카피와 해시태그, 포토카드 뒷면 감성 스토리를 기획해줘.`;
  };

  useEffect(() => {
    if (!frontEdited) {
      setFrontPromptText(computeAutoFrontPrompt());
    }
  }, [spot.id, selectedVisuals, action, season, styleId, frontEdited]);

  useEffect(() => {
    if (!backEdited) {
      setBackPromptText(computeAutoBackPrompt());
    }
  }, [spot.id, tone, selectedBuckets, backEdited]);

  useEffect(() => {
    if (!sloganEdited) {
      setSloganPromptText(computeAutoSloganPrompt());
    }
  }, [spot.id, sloganLevel, sloganEdited]);

  const activePrompt =
    sideTab === 'front'
      ? frontPromptText
      : sideTab === 'back'
      ? backPromptText
      : sloganPromptText;

  const toggleVisual = (v: string) => {
    setFrontEdited(false);
    setSelectedVisuals((prev) =>
      prev.includes(v) ? prev.filter((item) => item !== v) : [...prev, v]
    );
  };

  const toggleBucket = (b: string) => {
    setBackEdited(false);
    setSelectedBuckets((prev) =>
      prev.includes(b) ? prev.filter((item) => item !== b) : [...prev, b]
    );
  };

  const handleAddCustomBucket = () => {
    const clean = customBucket.trim();
    if (!clean) return;
    if (!selectedBuckets.includes(clean)) {
      setBackEdited(false);
      setSelectedBuckets((prev) => [...prev, clean]);
    }
    setCustomBucket('');
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(activePrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveToNotebook = () => {
    const catName =
      sideTab === 'front'
        ? '포토카드 앞면'
        : sideTab === 'back'
        ? '포토카드 뒷면'
        : '핫플 로고송';
    onSavePrompt({
      category: catName,
      title:
        sideTab === 'front'
          ? `${spot.name} (${currentStyle.name})`
          : sideTab === 'back'
          ? `${spot.name} 뒷면 감성 글`
          : `${spot.name} 캔바 홍보 문구`,
      placeName: spot.name,
      promptText: activePrompt,
    });
    setSavedToast('프롬프트 모음함에 저장했어요!');
    setTimeout(() => setSavedToast(''), 2200);
  };

  const handlePolishPrompt = async () => {
    setIsPolishing(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/polish-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: sideTab === 'slogan' ? 'slogan' : sideTab === 'front' ? 'photocard' : 'back',
          draftPrompt: activePrompt,
          place: spot.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '프롬프트를 다듬지 못했어요.');
      if (sideTab === 'slogan') {
        if (data.polishedPrompt) {
          setSloganPromptText(data.polishedPrompt);
          setSloganEdited(true);
        }
        if (Array.isArray(data.slogans) && data.slogans.length > 0) {
          setSloganList(data.slogans);
        }
        if (Array.isArray(data.hashtags) && data.hashtags.length > 0) {
          setHashtagList(data.hashtags);
        }
      } else if (sideTab === 'front') {
        if (data.polishedPrompt) {
          setFrontPromptText(data.polishedPrompt);
          setFrontEdited(true);
        }
      } else {
        if (data.polishedPrompt) {
          setBackPromptText(data.polishedPrompt);
          setBackEdited(true);
        }
      }
      if (data.teacherTip) {
        setTeacherTip(data.teacherTip);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '프롬프트 다듬기 중 오류가 생겼어요.'
      );
    } finally {
      setIsPolishing(false);
    }
  };

  const handleGenerateBackPreview = async () => {
    setIsGeneratingBack(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/photocard-back', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          place: spot.name,
          tone,
          keywords: spot.songKeywords.slice(0, 3),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '뒷면 글을 만들지 못했어요.');
      if (data.poem) setBackPoem(data.poem);
      if (Array.isArray(data.bucketList) && data.bucketList.length > 0) {
        setSelectedBuckets(data.bucketList);
        setBackEdited(false);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '뒷면 글 생성 중 오류가 생겼어요.'
      );
    } finally {
      setIsGeneratingBack(false);
    }
  };

  const handleGenerateSlogans = async () => {
    setIsGeneratingSlogan(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/polish-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'slogan',
          draftPrompt: sloganPromptText,
          place: spot.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '홍보 문구를 만들지 못했어요.');
      if (Array.isArray(data.slogans) && data.slogans.length > 0) {
        setSloganList(data.slogans);
      }
      if (Array.isArray(data.hashtags) && data.hashtags.length > 0) {
        setHashtagList(data.hashtags);
      }
      if (data.teacherTip) {
        setTeacherTip(data.teacherTip);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '홍보 문구 생성 중 오류가 생겼어요.'
      );
    } finally {
      setIsGeneratingSlogan(false);
    }
  };

  const handleUploadFrontImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedFrontImg(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleOpenCanva = () => {
    window.open('https://www.canva.com/class/join', '_blank', 'noopener,noreferrer');
  };

  return (
    <main className="max-w-[1360px] mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#E86A33] mb-1">
            포토카드 및 캔바 홍보 문구 공방
          </p>
          <h1 className="font-display text-3xl md:text-4xl text-[#2D241E]">
            포토카드 프롬프트와 캔바 홍보 문구 만들기
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleOpenCanva}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#00C4CC] hover:bg-[#00B2B8] rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-xs"
          >
            <Palette className="w-3.5 h-3.5" />
            캔바(Canva) 열기
            <ExternalLink className="w-3 h-3 opacity-80" />
          </button>
          <button
            type="button"
            onClick={() => setShowReference((prev) => !prev)}
            className="px-4 py-2 text-xs font-semibold text-[#5C4C3F] bg-[#F6EFE6] hover:bg-[#EDE1D2] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            {showReference ? '예시작 닫기' : '수업 슬라이드 예시 보기'}
          </button>
          <button
            type="button"
            onClick={onNextToCharacter}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#2D241E] bg-white border border-[#DFCBB4] hover:border-[#E86A33] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            다음: 굿즈 캐릭터
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Collapsible Reference Slide (image_f885be78.png) */}
      {showReference && (
        <section className="bg-white rounded-3xl border border-[#E8DCCB] p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 rounded-2xl overflow-hidden border border-[#EFE5D8] bg-[#FFFBF5]">
            <img
              src="/assets/aistudio/image_f885be78.png"
              alt="제미나이로 홍보 문구 만들기 초·중·고급 슬라이드"
              className="w-full h-auto block"
            />
          </div>
          <div className="md:col-span-5 space-y-3">
            <p className="text-xs font-bold text-[#3D8B68]">수업 가이드 슬라이드</p>
            <h2 className="font-display text-2xl text-[#2D241E]">
              제미나이로 홍보 문구 만들기
            </h2>
            <p className="text-sm text-[#5C4C3F] leading-relaxed">
              초급(제목 3개), 중급(슬로건과 인스타 해시태그), 고급(숏폼 크리에이터 기획) 단계에
              맞춰 캔바 디자인에 바로 쓸 수 있는 홍보 문구를 제미나이 프롬프트로 생성하고 복사할 수 있어요.
            </p>
            <button
              type="button"
              onClick={handleOpenCanva}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#00C4CC] hover:bg-[#00B2B8] rounded-xl transition-colors cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
              캔바(Canva) 바로가기
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </button>
          </div>
        </section>
      )}

      {/* Main 2-Zone Workbench */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Easy Click-to-Build Selector Panel */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E8DCCB] p-6 space-y-6">
          {/* Tab: Front vs Back vs Canva Slogan */}
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EFE5D8]">
            <div className="flex items-center gap-1.5 p-1 bg-[#F6EFE6] rounded-xl overflow-x-auto">
              <button
                type="button"
                onClick={() => setSideTab('front')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  sideTab === 'front'
                    ? 'bg-white text-[#E86A33] shadow-xs'
                    : 'text-[#6B5B4E] hover:text-[#2D241E]'
                }`}
              >
                1. 앞면 그림
              </button>
              <button
                type="button"
                onClick={() => setSideTab('back')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  sideTab === 'back'
                    ? 'bg-white text-[#E86A33] shadow-xs'
                    : 'text-[#6B5B4E] hover:text-[#2D241E]'
                }`}
              >
                2. 뒷면 감성글
              </button>
              <button
                type="button"
                onClick={() => setSideTab('slogan')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  sideTab === 'slogan'
                    ? 'bg-white text-[#00C4CC] shadow-xs font-bold'
                    : 'text-[#6B5B4E] hover:text-[#2D241E]'
                }`}
              >
                3. 캔바 홍보 문구(초·중·고급)
              </button>
            </div>
          </div>

          {/* Step 1: Spot Picker */}
          <div>
            <p className="text-xs font-bold text-[#2D241E] mb-2">
              ① 탐험할 핫플 고르기
            </p>
            <div className="flex flex-wrap gap-2">
              {HONGSEONG_SPOTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSpot(s.id)}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                    s.id === spot.id
                      ? 'bg-[#2D241E] text-white'
                      : 'bg-[#F6EFE6] text-[#5C4C3F] hover:bg-[#EDE1D2]'
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          {sideTab === 'front' ? (
            <>
              <div>
                <p className="text-xs font-bold text-[#2D241E] mb-2">
                  ② 그림에 넣을 풍경 요소 고르기 (여러 개 선택 가능)
                </p>
                <div className="flex flex-wrap gap-2">
                  {spot.visualElements.map((v) => {
                    const checked = selectedVisuals.includes(v);
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => toggleVisual(v)}
                        className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#EDF8F2] border-[#3D8B68] text-[#1E6B47]'
                            : 'bg-[#FFFBF5] border-[#EFE5D8] text-[#5C4C3F] hover:border-[#D9C4AC]'
                        }`}
                      >
                        {checked ? '✓ ' : '+ '}
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#2D241E] mb-2">
                  ③ 누가 무엇을 하고 있나요?
                </p>
                <div className="flex flex-wrap gap-2">
                  {PHOTOCARD_ACTIONS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => {
                        setFrontEdited(false);
                        setAction(a);
                      }}
                      className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                        action === a
                          ? 'bg-[#E86A33] text-white'
                          : 'bg-[#F6EFE6] text-[#5C4C3F] hover:bg-[#EDE1D2]'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#2D241E] mb-2">
                  ④ 계절과 날씨·시간대 고르기
                </p>
                <div className="flex flex-wrap gap-2">
                  {PHOTOCARD_SEASONS.map((se) => (
                    <button
                      key={se}
                      type="button"
                      onClick={() => {
                        setFrontEdited(false);
                        setSeason(se);
                      }}
                      className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                        season === se
                          ? 'bg-[#2B7CB3] text-white'
                          : 'bg-[#F6EFE6] text-[#5C4C3F] hover:bg-[#EDE1D2]'
                      }`}
                    >
                      {se}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-[#2D241E] mb-2.5">
                  ⑤ 그림 스타일 고르기
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ART_STYLES.map((st) => {
                    const active = st.id === styleId;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setFrontEdited(false);
                          setStyleId(st.id);
                        }}
                        className={`rounded-2xl overflow-hidden border-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#E86A33] bg-[#FFF5EE]'
                            : 'border-[#EFE5D8] bg-[#FFFBF5] hover:border-[#D9C4AC]'
                        }`}
                      >
                        <div className="aspect-[4/3] bg-[#EDE1D2]">
                          <img
                            src={st.previewImage}
                            alt={st.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-2">
                          <p className="text-xs font-semibold text-[#2D241E] truncate">
                            {st.name}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : sideTab === 'back' ? (
            <>
              <div>
                <p className="text-xs font-bold text-[#2D241E] mb-2">
                  ② 뒷면 감성 글 분위기 고르기
                </p>
                <div className="flex flex-wrap gap-2">
                  {PHOTOCARD_TONES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setBackEdited(false);
                        setTone(t);
                      }}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                        tone === t
                          ? 'bg-[#E86A33] text-white'
                          : 'bg-[#F6EFE6] text-[#5C4C3F] hover:bg-[#EDE1D2]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-bold text-[#2D241E]">
                  ③ &lt;{spot.name} 버킷 리스트&gt; 항목 고르기
                </p>
                <div className="flex flex-wrap gap-2">
                  {spot.bucketIdeas.map((b) => {
                    const checked = selectedBuckets.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => toggleBucket(b)}
                        className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#EDF8F2] border-[#3D8B68] text-[#1E6B47]'
                            : 'bg-[#FFFBF5] border-[#EFE5D8] text-[#5C4C3F]'
                        }`}
                      >
                        {checked ? '☑ ' : '☐ '}
                        {b}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customBucket}
                    onChange={(e) => setCustomBucket(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomBucket();
                      }
                    }}
                    placeholder="나만의 버킷리스트 직접 추가하기"
                    aria-label="나만의 버킷리스트 추가"
                    className="flex-1 h-10 px-3.5 text-xs bg-[#FFFBF5] border border-[#DFCBB4] focus:border-[#E86A33] rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomBucket}
                    className="px-4 h-10 text-xs font-semibold text-[#2D241E] bg-[#F6EFE6] hover:bg-[#EDE1D2] rounded-xl whitespace-nowrap cursor-pointer"
                  >
                    추가
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#EFE5D8]">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="back-poem-edit"
                    className="text-xs font-bold text-[#2D241E]"
                  >
                    ④ 뒷면 감성 글 미리보기 (직접 수정 가능)
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateBackPreview}
                    disabled={isGeneratingBack}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#246B49] bg-[#EDF8F2] hover:bg-[#DCF1E5] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isGeneratingBack ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        글 짓는 중...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        AI로 새 감성 글 짓기
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  id="back-poem-edit"
                  rows={5}
                  value={backPoem}
                  onChange={(e) => setBackPoem(e.target.value)}
                  className="w-full p-3.5 text-sm leading-relaxed bg-[#FFFBF5] border border-[#DFCBB4] focus:border-[#E86A33] rounded-2xl resize-none"
                />
              </div>
            </>
          ) : (
            <>
              {/* Canva Slogan Studio (Beginner, Intermediate, Advanced) */}
              <div>
                <p className="text-xs font-bold text-[#2D241E] mb-2">
                  ② 캔바 홍보 문구 난이도 (슬라이드 참고)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'beginner', label: '초급 (제목 3개)' },
                      { id: 'intermediate', label: '중급 (슬로건+해시태그)' },
                      { id: 'advanced', label: '고급 (숏폼 기획)' },
                    ] as const
                  ).map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => {
                        setSloganEdited(false);
                        setSloganLevel(lvl.id);
                      }}
                      className={`px-3 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                        sloganLevel === lvl.id
                          ? 'bg-[#00C4CC] text-white'
                          : 'bg-[#F6EFE6] text-[#5C4C3F] hover:bg-[#EDE1D2]'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Instant AI Slogan Generator */}
              <div className="p-4 rounded-2xl bg-[#E6F8F9] border border-[#80E4E8] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#007A80]">
                    AI가 추천하는 캔바 포스터 문구
                  </span>
                  <button
                    type="button"
                    onClick={handleGenerateSlogans}
                    disabled={isGeneratingSlogan}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#00C4CC] hover:bg-[#00B2B8] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                  >
                    {isGeneratingSlogan ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        문구 만드는 중...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        새 문구 추천받기
                      </>
                    )}
                  </button>
                </div>
                <div className="space-y-1.5">
                  {sloganList.map((slog, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-[#B2F0F3] text-xs text-[#2D241E]"
                    >
                      <span className="font-semibold truncate">“{slog}”</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(slog);
                          setSavedToast(`"${slog}" 문구를 복사했어요! 캔바에 붙여넣으세요.`);
                          setTimeout(() => setSavedToast(''), 2200);
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-[#007A80] bg-[#E6F8F9] hover:bg-[#00C4CC] hover:text-white rounded-lg transition-colors shrink-0 cursor-pointer"
                      >
                        문구 복사
                      </button>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-[#007A80]">
                  해시태그: {hashtagList.join('  ')}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Right: Editable Final Gemini Prompt + Live Preview */}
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
                    {sideTab === 'front'
                      ? '완성된 제미나이 그림 프롬프트'
                      : sideTab === 'back'
                      ? '완성된 뒷면 글쓰기 프롬프트'
                      : '완성된 캔바 홍보 문구 프롬프트'}
                  </h2>
                  <p className="text-xs text-[#6B5B4E] mt-0.5">
                    아래 상자를 클릭해서 단어나 문장을 내 마음대로 바로 고칠 수 있어요!
                  </p>
                </div>
                {((sideTab === 'front' && frontEdited) ||
                  (sideTab === 'back' && backEdited) ||
                  (sideTab === 'slogan' && sloganEdited)) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (sideTab === 'front') {
                        setFrontEdited(false);
                        setFrontPromptText(computeAutoFrontPrompt());
                      } else if (sideTab === 'back') {
                        setBackEdited(false);
                        setBackPromptText(computeAutoBackPrompt());
                      } else {
                        setSloganEdited(false);
                        setSloganPromptText(computeAutoSloganPrompt());
                      }
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B5B4E] hover:text-[#E86A33] cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    선택대로 되돌리기
                  </button>
                )}
              </div>

              <textarea
                aria-label="생성된 제미나이 프롬프트 편집창"
                rows={5}
                value={activePrompt}
                onChange={(e) => {
                  if (sideTab === 'front') {
                    setFrontPromptText(e.target.value);
                    setFrontEdited(true);
                  } else if (sideTab === 'back') {
                    setBackPromptText(e.target.value);
                    setBackEdited(true);
                  } else {
                    setSloganPromptText(e.target.value);
                    setSloganEdited(true);
                  }
                }}
                className="w-full p-4 text-[15px] leading-relaxed font-medium text-[#2D241E] bg-[#FFFBF5] border-2 border-[#E8DCCB] focus:border-[#E86A33] focus:bg-white rounded-2xl resize-y"
              />

              {teacherTip && sideTab === 'front' && (
                <p className="text-xs font-medium text-[#246B49] bg-[#EDF8F2] px-3.5 py-2.5 rounded-xl">
                  추천 팁: {teacherTip}
                </p>
              )}

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-[#C83E2B]">
                  {errorMsg}
                </p>
              )}

              {savedToast && (
                <p role="status" className="text-xs font-semibold text-[#246B49]">
                  {savedToast}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyPrompt}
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
                      제미나이용 프롬프트 복사하기
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handlePolishPrompt}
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
                      AI로 더 멋지게 다듬기
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSaveToNotebook}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-semibold text-[#2D241E] bg-white border border-[#DFCBB4] hover:border-[#E86A33] rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  모음함 저장
                </button>
              </div>

              <div className="pt-3 border-t border-[#EFE5D8] flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B5B4E]">
                <span>1. 복사하기 → 2. 제미나이(Gemini)에 넣고 그림·문구 만들기 → 3. 캔바(Canva)로 꾸미기</span>
                <button
                  type="button"
                  onClick={handleOpenCanva}
                  className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-[#00C4CC] hover:bg-[#00B2B8] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-3.5 h-3.5" />
                  캔바 바로가기
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </button>
              </div>
            </div>
          </div>

          {/* Live Preview / Mockup */}
          {sideTab !== 'slogan' ? (
            <div className="studio-dot-grid rounded-3xl border border-[#E8DCCB] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg text-[#2D241E]">
                  내 포토카드 앞·뒷면 예상 모습
                </h3>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#2D241E] bg-white border border-[#DFCBB4] hover:border-[#E86A33] rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  제미나이에서 만든 그림 올려보기
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadFrontImage}
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#6B5B4E] text-center">
                    앞면 (그림)
                  </p>
                  <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-white border border-[#DFCBB4] shadow-xs relative">
                    <img
                      src={uploadedFrontImg || currentStyle.previewImage}
                      alt="포토카드 앞면 미리보기"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2.5 right-2.5">
                      <span className="inline-block px-2 py-0.5 text-[10px] font-medium bg-white/85 text-[#2D241E] rounded">
                        *생성형 AI로 만든 이미지입니다.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#6B5B4E] text-center">
                    뒷면 (감성 글 & 버킷리스트)
                  </p>
                  <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-[#DFCBB4] shadow-xs relative bg-[#FFF9EF]">
                    <img
                      src={uploadedFrontImg || currentStyle.previewImage}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-35"
                    />
                    <div className="relative h-full p-4 flex flex-col justify-between">
                      <div className="flex-1 bg-white/85 backdrop-blur-[2px] rounded-xl p-4 flex flex-col justify-between text-center">
                        <p className="text-xs leading-6 text-[#2D241E] font-medium whitespace-pre-line my-auto">
                          {backPoem}
                        </p>

                        <div className="pt-3 border-t border-[#E8DCCB] text-left space-y-1.5">
                          <p className="text-xs font-bold text-[#2D241E] text-center">
                            &lt;{spot.name} 버킷 리스트&gt;
                          </p>
                          {selectedBuckets.slice(0, 3).map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-2 text-[11px] text-[#3F332A]"
                            >
                              <span
                                aria-hidden="true"
                                className="w-3.5 h-3.5 mt-0.5 rounded-[3px] border border-[#5C4C3F] shrink-0"
                              />
                              <span className="leading-snug">{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#E6F8F9] rounded-3xl border border-[#80E4E8] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg text-[#005C60]">
                  캔바(Canva) 디자인 활용 팁
                </h3>
                <button
                  type="button"
                  onClick={handleOpenCanva}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#00C4CC] hover:bg-[#00B2B8] rounded-xl cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  캔바로 이동하기
                  <ExternalLink className="w-3 h-3 opacity-80" />
                </button>
              </div>
              <p className="text-xs text-[#006E73] leading-relaxed">
                위에서 만든 홍보 문구와 제미나이 AI 이미지를 복사하여 캔바(Canva)의 <strong>[텍스트 추가]</strong>와{' '}
                <strong>[업로드]</strong> 기능에 붙여넣으면, 첨부해주신 수업 슬라이드처럼 나만의 멋진 고장 홍보 포스터와 굿즈 디자인을 완성할 수 있어요!
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
