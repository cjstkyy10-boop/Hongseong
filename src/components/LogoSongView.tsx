import { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  Loader2,
  Music,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  HONGSEONG_SPOTS,
  SONG_GENRES,
  SONG_TEMPOS,
  SONG_VOICES,
} from '../data/hongseong';
import { HongseongSpot, LogoSongResult, SavedPromptItem } from '../types/studio';

interface LogoSongViewProps {
  selectedSpotId: string;
  onSelectSpot: (spotId: string) => void;
  onSavePrompt: (item: Omit<SavedPromptItem, 'id' | 'createdAt'>) => void;
}

export function LogoSongView({
  selectedSpotId,
  onSelectSpot,
  onSavePrompt,
}: LogoSongViewProps) {
  const spot: HongseongSpot =
    HONGSEONG_SPOTS.find((s) => s.id === selectedSpotId) ?? HONGSEONG_SPOTS[0];

  const [genreId, setGenreId] = useState(SONG_GENRES[0].id);
  const [tempoIdx, setTempoIdx] = useState(1);
  const [voiceIdx, setVoiceIdx] = useState(0);
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>(
    spot.songKeywords.slice(0, 4)
  );
  const [customKeyword, setCustomKeyword] = useState('');

  const [songTitle, setSongTitle] = useState(`반짝반짝 ${spot.name}으로!`);
  const [styleKorean, setStyleKorean] = useState('');
  const [styleEnglish, setStyleEnglish] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [geminiPrompt, setGeminiPrompt] = useState('');
  const [isManualEdited, setIsManualEdited] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedTarget, setCopiedTarget] = useState<'all' | 'style' | 'lyrics' | null>(null);
  const [savedNotice, setSavedNotice] = useState('');

  const genre = SONG_GENRES.find((g) => g.id === genreId) ?? SONG_GENRES[0];
  const tempo = SONG_TEMPOS[tempoIdx] ?? SONG_TEMPOS[1];
  const voice = SONG_VOICES[voiceIdx] ?? SONG_VOICES[0];

  const buildDefaultSong = (
    sp: HongseongSpot,
    g: (typeof SONG_GENRES)[number],
    t: (typeof SONG_TEMPOS)[number],
    v: (typeof SONG_VOICES)[number],
    kws: string[]
  ) => {
    const kw1 = kws[0] || sp.name;
    const kw2 = kws[1] || '파란 하늘';
    const kw3 = kws[2] || '따뜻한 추억';
    const title = `신나게 떠나요, ${sp.name}!`;
    const koStyle = `${g.label}, ${t.label}, ${v.label}, 누구나 따라 부르기 쉬운 밝고 따뜻한 멜로디`;
    const enStyle = `${g.en}, ${t.en}, ${v.en}, cheerful family-friendly Korean travel jingle`;
    const defaultLyrics = `[1절]
햇살이 반짝이는 오늘 같은 날
친구야 손잡고 다 같이 놀러 가자
${kw1} 펼쳐지고 ${kw2} 반겨주는 길
우리의 웃음소리가 바람에 퍼져가

[후렴]
랄랄라 ${sp.name}, 빛나는 보물 같은 곳!
${kw3} 가득 안고 신나게 노래해
언제나 다시 오고 싶은 따뜻한 풍경
우리 함께 떠나요, 꿈이 피어나는 곳!

[엔딩]
웃음이 반짝이는 여행길로 놀러 오세요!`;

    const fullPrompt = `${sp.name} 홍보 로고송을 만들어줘.

[음악 스타일]
${koStyle}
(${enStyle})

[노래 제목]
${title}

[가사]
${defaultLyrics}`;

    return { title, koStyle, enStyle, defaultLyrics, fullPrompt };
  };

  useEffect(() => {
    setSelectedKeywords(spot.songKeywords.slice(0, 4));
    setIsManualEdited(false);
  }, [spot.id]);

  useEffect(() => {
    if (!isManualEdited) {
      const built = buildDefaultSong(spot, genre, tempo, voice, selectedKeywords);
      setSongTitle(built.title);
      setStyleKorean(built.koStyle);
      setStyleEnglish(built.enStyle);
      setLyrics(built.defaultLyrics);
      setGeminiPrompt(built.fullPrompt);
    }
  }, [spot.id, genreId, tempoIdx, voiceIdx, selectedKeywords, isManualEdited]);

  const toggleKeyword = (kw: string) => {
    setIsManualEdited(false);
    setSelectedKeywords((prev) =>
      prev.includes(kw) ? prev.filter((k) => k !== kw) : [...prev, kw]
    );
  };

  const handleAddKeyword = () => {
    const clean = customKeyword.trim();
    if (!clean) return;
    if (!selectedKeywords.includes(clean)) {
      setIsManualEdited(false);
      setSelectedKeywords((prev) => [...prev, clean]);
    }
    setCustomKeyword('');
  };

  const handleGenerateAiSong = async () => {
    setIsGenerating(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/logosong', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          place: spot.name,
          genre: genre.label,
          tempo: tempo.label,
          voice: voice.label,
          mood: '햇살처럼 밝고 따뜻한 분위기',
          keywords: selectedKeywords,
        }),
      });
      const data = (await res.json()) as LogoSongResult & { error?: string };
      if (!res.ok) throw new Error(data.error || '로고송을 만들지 못했어요.');

      setSongTitle(data.songTitle);
      setStyleKorean(data.styleKorean);
      setStyleEnglish(data.styleEnglish);
      setLyrics(data.lyrics);
      setGeminiPrompt(data.geminiPrompt);
      setIsManualEdited(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '로고송 생성 중 오류가 생겼어요.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const syncCombinedPrompt = (
    nextTitle: string,
    nextKoStyle: string,
    nextEnStyle: string,
    nextLyrics: string
  ) => {
    setGeminiPrompt(
      `${spot.name} 홍보 로고송을 만들어줘.\n\n[음악 스타일]\n${nextKoStyle}\n(${nextEnStyle})\n\n[노래 제목]\n${nextTitle}\n\n[가사]\n${nextLyrics}`
    );
  };

  const handleCopyText = async (
    text: string,
    target: 'all' | 'style' | 'lyrics'
  ) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      setCopiedTarget(null);
    }
  };

  const handleSave = () => {
    onSavePrompt({
      category: '핫플 로고송',
      title: songTitle || `${spot.name} 로고송`,
      placeName: spot.name,
      promptText: geminiPrompt,
    });
    setSavedNotice('프롬프트 모음함에 저장했어요!');
    setTimeout(() => setSavedNotice(''), 2200);
  };

  return (
    <main className="max-w-[1360px] mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div>
        <p className="text-sm font-semibold text-[#2B7CB3] mb-1">
          핫플 로고송 스튜디오 · 가사 & 음악 스타일 프롬프트
        </p>
        <h1 className="font-display text-3xl md:text-4xl text-[#2D241E]">
          제미나이로 들려줄 핫플 로고송을 만들어요
        </h1>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Easy Click-Only Music & Keyword Controls */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E8DCCB] p-6 space-y-6">
          {/* Spot Selector */}
          <div>
            <p className="text-xs font-bold text-[#2D241E] mb-2">
              ① 노래로 자랑할 핫플 고르기
            </p>
            <div className="flex flex-wrap gap-1.5">
              {HONGSEONG_SPOTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSpot(s.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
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

          {/* Genre */}
          <div>
            <p className="text-xs font-bold text-[#2D241E] mb-2">② 음악 스타일 고르기</p>
            <div className="space-y-2">
              {SONG_GENRES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setIsManualEdited(false);
                    setGenreId(g.id);
                  }}
                  className={`w-full p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                    genreId === g.id
                      ? 'bg-[#EEF7FC] border-[#2B7CB3]'
                      : 'bg-[#FFFBF5] border-[#EFE5D8] hover:border-[#D9C4AC]'
                  }`}
                >
                  <p className="text-xs font-bold text-[#2D241E]">{g.label}</p>
                  <p className="text-[11px] text-[#6B5B4E] mt-0.5">{g.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Tempo & Voice */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-bold text-[#2D241E] mb-2">③ 노래 빠르기</p>
              <div className="space-y-1.5">
                {SONG_TEMPOS.map((t, idx) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => {
                      setIsManualEdited(false);
                      setTempoIdx(idx);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                      tempoIdx === idx
                        ? 'bg-[#E86A33] text-white'
                        : 'bg-[#F6EFE6] text-[#5C4C3F]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-[#2D241E] mb-2">④ 노래 부르는 목소리</p>
              <div className="space-y-1.5">
                {SONG_VOICES.map((v, idx) => (
                  <button
                    key={v.label}
                    type="button"
                    onClick={() => {
                      setIsManualEdited(false);
                      setVoiceIdx(idx);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                      voiceIdx === idx
                        ? 'bg-[#3D8B68] text-white'
                        : 'bg-[#F6EFE6] text-[#5C4C3F]'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Keywords */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-[#2D241E]">
              ⑤ 가사에 꼭 넣고 싶은 단어 고르기
            </p>
            <div className="flex flex-wrap gap-1.5">
              {spot.songKeywords.map((kw) => {
                const checked = selectedKeywords.includes(kw);
                return (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => toggleKeyword(kw)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                      checked
                        ? 'bg-[#EDF8F2] border-[#3D8B68] text-[#1E6B47]'
                        : 'bg-[#FFFBF5] border-[#EFE5D8] text-[#5C4C3F]'
                    }`}
                  >
                    {checked ? '✓ ' : '+ '}
                    {kw}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customKeyword}
                onChange={(e) => setCustomKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddKeyword();
                  }
                }}
                placeholder="더 넣고 싶은 단어 (예: 바닷바람, 대하구이)"
                aria-label="가사에 추가할 단어"
                className="flex-1 h-10 px-3 text-xs bg-[#FFFBF5] border border-[#DFCBB4] focus:border-[#E86A33] rounded-xl"
              />
              <button
                type="button"
                onClick={handleAddKeyword}
                className="px-3.5 h-10 text-xs font-semibold text-[#2D241E] bg-[#F6EFE6] hover:bg-[#EDE1D2] rounded-xl whitespace-nowrap cursor-pointer"
              >
                추가
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerateAiSong}
            disabled={isGenerating}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-white bg-[#2B7CB3] hover:bg-[#226593] disabled:opacity-60 rounded-2xl transition-colors cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                AI가 신나는 로고송 가사를 짓고 있어요...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                AI로 맞춤 가사·스타일 새로 만들기
              </>
            )}
          </button>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-[#C83E2B]">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Right: Editable Style Tags + Editable Lyrics + Combined Gemini Prompt */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl border border-[#E8DCCB] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Music className="w-5 h-5 text-[#2B7CB3]" aria-hidden="true" />
                <h2 className="font-display text-2xl text-[#2D241E]">
                  로고송 가사 & 스타일 편집기
                </h2>
              </div>
              {isManualEdited && (
                <button
                  type="button"
                  onClick={() => setIsManualEdited(false)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B5B4E] hover:text-[#E86A33] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  기본 로고송으로 되돌리기
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="song-title-input"
                className="block text-xs font-bold text-[#2D241E] mb-1.5"
              >
                노래 제목
              </label>
              <input
                id="song-title-input"
                type="text"
                value={songTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  setSongTitle(val);
                  setIsManualEdited(true);
                  syncCombinedPrompt(val, styleKorean, styleEnglish, lyrics);
                }}
                className="w-full h-11 px-3.5 text-sm font-semibold bg-[#FFFBF5] border border-[#DFCBB4] focus:border-[#E86A33] rounded-xl"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[#EEF7FC] border border-[#C5DFEE] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1D4E72]">
                  음악 스타일 설명 (한국어 · 영어 태그)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(`${styleKorean}\n${styleEnglish}`, 'style')
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4E72] hover:underline cursor-pointer"
                >
                  {copiedTarget === 'style' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      스타일 복사됨
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      스타일만 복사
                    </>
                  )}
                </button>
              </div>
              <input
                type="text"
                aria-label="한국어 음악 스타일"
                value={styleKorean}
                onChange={(e) => {
                  const val = e.target.value;
                  setStyleKorean(val);
                  setIsManualEdited(true);
                  syncCombinedPrompt(songTitle, val, styleEnglish, lyrics);
                }}
                className="w-full h-10 px-3 text-xs font-medium bg-white border border-[#C5DFEE] rounded-xl text-[#1D3342]"
              />
              <input
                type="text"
                aria-label="영어 음악 스타일 태그"
                value={styleEnglish}
                onChange={(e) => {
                  const val = e.target.value;
                  setStyleEnglish(val);
                  setIsManualEdited(true);
                  syncCombinedPrompt(songTitle, styleKorean, val, lyrics);
                }}
                className="w-full h-9 px-3 font-mono text-[11px] bg-white/80 border border-[#C5DFEE] rounded-xl text-[#3E5C72]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="song-lyrics-edit"
                  className="text-xs font-bold text-[#2D241E]"
                >
                  로고송 가사 (직접 눌러서 고칠 수 있어요)
                </label>
                <button
                  type="button"
                  onClick={() => handleCopyText(lyrics, 'lyrics')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B5B4E] hover:text-[#E86A33] cursor-pointer"
                >
                  {copiedTarget === 'lyrics' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#3D8B68]" />
                      가사 복사됨
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      가사만 복사
                    </>
                  )}
                </button>
              </div>
              <textarea
                id="song-lyrics-edit"
                rows={9}
                value={lyrics}
                onChange={(e) => {
                  const val = e.target.value;
                  setLyrics(val);
                  setIsManualEdited(true);
                  syncCombinedPrompt(songTitle, styleKorean, styleEnglish, val);
                }}
                className="w-full p-4 text-sm leading-7 text-[#2D241E] bg-[#FFFBF5] border border-[#DFCBB4] focus:border-[#E86A33] focus:bg-white rounded-2xl resize-y"
              />
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#E8DCCB] overflow-hidden">
            <div
              className="h-4 sketchbook-rings bg-[#F6EFE6] border-b border-[#E8DCCB]"
              aria-hidden="true"
            />
            <div className="p-6 space-y-4">
              <div>
                <h3 className="font-display text-xl text-[#2D241E]">
                  제미나이 로고송 완성 프롬프트 (전체 복사)
                </h3>
                <p className="text-xs text-[#6B5B4E] mt-0.5">
                  스타일과 가사가 한 번에 합쳐져 있어 제미나이에 그대로 붙여넣기 좋아요.
                </p>
              </div>

              <textarea
                aria-label="제미나이 로고송 전체 프롬프트"
                rows={6}
                value={geminiPrompt}
                onChange={(e) => {
                  setGeminiPrompt(e.target.value);
                  setIsManualEdited(true);
                }}
                className="w-full p-4 text-xs leading-relaxed bg-[#FFFBF5] border-2 border-[#E8DCCB] focus:border-[#E86A33] focus:bg-white rounded-2xl resize-y"
              />

              {savedNotice && (
                <p role="status" className="text-xs font-semibold text-[#246B49]">
                  {savedNotice}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopyText(geminiPrompt, 'all')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#E86A33] hover:bg-[#D45822] rounded-2xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedTarget === 'all' ? (
                    <>
                      <Check className="w-4 h-4" />
                      복사 완료! 제미나이에 붙여넣어요
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      로고송 전체 프롬프트 복사하기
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
        </div>
      </section>
    </main>
  );
}
