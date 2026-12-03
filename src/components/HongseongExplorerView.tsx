import { useState } from 'react';
import { ArrowRight, Compass, ExternalLink, MapPin, Music, Search, Sparkles } from 'lucide-react';
import { HONGSEONG_SPOTS } from '../data/hongseong';
import { HongseongSpot, StudioStep } from '../types/studio';

interface HongseongExplorerViewProps {
  selectedSpotId: string;
  onSelectSpot: (spotId: string) => void;
  onStartWithSpot: (spotId: string, targetStep: StudioStep) => void;
}

const ZONES = ['전체', '서부 해안권', '홍성읍 역사권', '남부 자연권', '동부 생태권', '남부 특산권'];

export function HongseongExplorerView({
  selectedSpotId,
  onSelectSpot,
  onStartWithSpot,
}: HongseongExplorerViewProps) {
  const [zoneFilter, setZoneFilter] = useState('전체');
  const [searchQuery, setSearchQuery] = useState('');

  const activeSpot: HongseongSpot =
    HONGSEONG_SPOTS.find((s) => s.id === selectedSpotId) ?? HONGSEONG_SPOTS[0];

  const filteredSpots =
    zoneFilter === '전체'
      ? HONGSEONG_SPOTS
      : HONGSEONG_SPOTS.filter((s) => s.zone === zoneFilter);

  const searchedSpots = searchQuery.trim()
    ? filteredSpots.filter(
        (s) =>
          s.name.includes(searchQuery.trim()) ||
          s.summary.includes(searchQuery.trim()) ||
          s.areaName.includes(searchQuery.trim()) ||
          s.tagline.includes(searchQuery.trim())
      )
    : filteredSpots;

  const handleOpenNaverSearch = (spotName: string) => {
    window.open(`https://search.naver.com/search.naver?query=홍성+${encodeURIComponent(spotName)}`, '_blank', 'noopener,noreferrer');
  };

  const handleOpenGoogleMap = (spotName: string) => {
    window.open(`https://www.google.com/maps/search/홍성+${encodeURIComponent(spotName)}`, '_blank', 'noopener,noreferrer');
  };

  const handleOpenTourSite = () => {
    window.open('https://www.hongseong.go.kr/tour.do', '_blank', 'noopener,noreferrer');
  };

  return (
    <main className="max-w-[1360px] mx-auto px-6 py-8 space-y-8">
      {/* Top Banner & Direct Web Search Links */}
      <section className="bg-white rounded-3xl border border-[#E8DCCB] p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-semibold text-[#3D8B68]">
            홍성 핫플 탐험 및 실시간 정보 검색
          </p>
          <h1 className="font-display text-3xl md:text-4xl text-[#2D241E] leading-tight">
            홍성의 아름다운 명소를 탐험하고
            <br />
            실시간 정보와 지도를 바로 확인해요
          </h1>
          <p className="text-sm text-[#6B5B4E] leading-relaxed">
            네이버 검색과 구글 지도, 홍성군 문화관광 사이트를 직접 연결해 실제 장소의 생생한 사진과
            정보를 충분히 살펴본 뒤 프롬프트를 만들 수 있어요.
          </p>
        </div>

        {/* External Explorer Links Toolbar */}
        <div className="bg-[#FFFBF5] rounded-2xl border border-[#E8DCCB] p-5 w-full lg:w-[380px] shrink-0 space-y-3">
          <p className="text-xs font-bold text-[#2D241E]">인터넷 실시간 탐험 연결</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleOpenNaverSearch(activeSpot.name)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#2D241E] bg-white border border-[#DFCBB4] hover:border-[#03C75A] hover:text-[#03C75A] rounded-xl transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#03C75A]" />
              네이버에서 검색
              <ExternalLink className="w-3 h-3 opacity-60" />
            </button>
            <button
              type="button"
              onClick={() => handleOpenGoogleMap(activeSpot.name)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#2D241E] bg-white border border-[#DFCBB4] hover:border-[#EA4335] hover:text-[#EA4335] rounded-xl transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#EA4335]" />
              구글 지도 보기
              <ExternalLink className="w-3 h-3 opacity-60" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleOpenTourSite}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#2B7CB3] hover:bg-[#226593] rounded-xl transition-colors cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            홍성군 문화관광 공식 사이트 바로가기
            <ExternalLink className="w-3.5 h-3.5 opacity-75" />
          </button>
        </div>
      </section>

      {/* Search Bar & Zone Filter */}
      <section className="bg-white rounded-3xl border border-[#E8DCCB] p-6 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {ZONES.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoneFilter(z)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                  zoneFilter === z
                    ? 'bg-[#2D241E] text-white'
                    : 'bg-[#F6EFE6] text-[#6B5B4E] hover:text-[#2D241E]'
                }`}
              >
                {z}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C7A6B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="원하는 핫플이나 키워드 검색 (예: 남당항, 억새)"
              aria-label="핫플 검색"
              className="w-full h-11 pl-10 pr-4 text-xs bg-[#FFFBF5] border border-[#DFCBB4] focus:border-[#E86A33] rounded-2xl text-[#2D241E]"
            />
          </div>
        </div>
      </section>

      {/* Main 2-Zone Interactive Detailed Map + Selected Spot Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Detailed Storybook Illustrated Map of Hongseong */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E8DCCB] p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-2xl text-[#2D241E]">
                홍성 핫플 탐험 지도
              </h2>
              <p className="text-xs text-[#6B5B4E] mt-0.5">
                지도 위 명소 깃발을 누르면 오른쪽에 자세한 안내와 검색 버튼이 열려요.
              </p>
            </div>
            <span className="text-xs font-medium text-[#3D8B68]">
              총 {searchedSpots.length}곳 검색됨
            </span>
          </div>

          {/* Rich Illustrated SVG Map of Hongseong County */}
          <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden border border-[#DFCBB4] bg-[#CBEAF8]">
            <svg
              viewBox="0 0 800 600"
              className="w-full h-full block"
              role="img"
              aria-label="홍성군 주요 명소 상세 일러스트 지도"
            >
              <defs>
                <linearGradient id="seaGradDetail" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#D7F0FC" />
                  <stop offset="55%" stopColor="#B8E2F6" />
                  <stop offset="100%" stopColor="#9ED3EE" />
                </linearGradient>
                <linearGradient id="landGradDetail" x1="0.1" y1="0" x2="0.9" y2="1">
                  <stop offset="0%" stopColor="#F6EFE0" />
                  <stop offset="55%" stopColor="#EFF0D5" />
                  <stop offset="100%" stopColor="#E1E8C3" />
                </linearGradient>
                <linearGradient id="tidalGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#E9DEC8" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#D9CBB0" stopOpacity="0.55" />
                </linearGradient>
                <linearGradient id="mountainGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9BB97A" />
                  <stop offset="100%" stopColor="#C8D9A8" />
                </linearGradient>
              </defs>

              <rect x="0" y="0" width="800" height="600" fill="url(#seaGradDetail)" />

              <path
                d="M 0 120 Q 120 150 205 90 L 205 560 Q 110 530 0 540 Z"
                fill="#A7D8F1"
                opacity="0.45"
              />

              <g stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" fill="none">
                <path d="M 32 145 Q 52 137 72 145 Q 92 153 112 145" />
                <path d="M 48 242 Q 66 235 84 242 Q 102 249 120 242" />
                <path d="M 28 455 Q 48 447 68 455 Q 88 463 108 455" />
                <path d="M 118 525 Q 140 517 162 525 Q 184 533 206 525" />
              </g>

              <path
                d="M 268 38
                   C 340 24, 435 28, 520 56
                   C 605 84, 686 92, 728 148
                   C 764 196, 772 282, 756 364
                   C 740 442, 696 512, 616 544
                   C 554 568, 466 574, 392 554
                   C 336 538, 304 494, 266 462
                   C 230 434, 186 426, 176 402
                   C 168 382, 188 362, 208 342
                   C 226 324, 218 292, 222 258
                   C 226 220, 246 196, 232 162
                   C 218 128, 224 88, 242 62
                   C 250 50, 258 41, 268 38 Z"
                fill="url(#landGradDetail)"
                stroke="#C5B293"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              {/* Jukdo */}
              <ellipse cx="90" cy="340" rx="34" ry="23" fill="#BBD8A4" stroke="#7A9F64" strokeWidth="2.2" />

              {/* Mountains & Rice Paddies */}
              <g transform="translate(442, 468)">
                <path d="M -68 38 Q -28 -26 12 38 Z" fill="url(#mountainGrad)" stroke="#7F9D63" strokeWidth="1.8" />
                <path d="M -22 42 Q 24 -36 72 42 Z" fill="url(#mountainGrad)" stroke="#739258" strokeWidth="1.8" />
              </g>

              <text x="52" y="102" fill="#2E6787" fontSize="14" fontWeight="600" fontFamily="sans-serif">
                천수만 서해 바다
              </text>
            </svg>

            {/* Interactive Hot-Place Pins */}
            {filteredSpots.map((spot) => {
              const isSelected = spot.id === activeSpot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => onSelectSpot(spot.id)}
                  style={{ left: `${spot.mapX}%`, top: `${spot.mapY}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-transform cursor-pointer whitespace-nowrap shadow-xs ${
                    isSelected
                      ? 'bg-[#E86A33] text-white scale-110 z-20 ring-2 ring-white'
                      : 'bg-white/95 text-[#2D241E] border border-[#D8C5AE] hover:border-[#E86A33] hover:scale-105 z-10'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{spot.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Spot Quick Buttons */}
          <div className="mt-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {filteredSpots.map((spot) => {
                const isSelected = spot.id === activeSpot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => onSelectSpot(spot.id)}
                    className={`px-3 py-2.5 rounded-xl text-left text-xs font-semibold border transition-colors truncate cursor-pointer ${
                      isSelected
                        ? 'bg-[#FFF3EB] border-[#E86A33] text-[#C84B17]'
                        : 'bg-[#FFFBF5] border-[#EFE5D8] text-[#2D241E] hover:border-[#D9C4AC]'
                    }`}
                  >
                    {spot.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Selected Hot-Place Explorer Card with Direct Web Search & Prompt Launch */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E8DCCB] overflow-hidden flex flex-col justify-between">
          <div>
            <div className="aspect-[16/10] bg-[#F6EFE6] overflow-hidden relative">
              <img
                src={activeSpot.previewImage}
                alt={`${activeSpot.name} 참고 풍경`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-5 pt-12">
                <p className="text-xs font-medium text-[#FFE4CC]">
                  {activeSpot.zone} · {activeSpot.areaName}
                </p>
                <h2 className="font-display text-2xl md:text-3xl text-white mt-0.5">
                  {activeSpot.name}
                </h2>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <p className="text-sm leading-relaxed text-[#4F4035]">{activeSpot.summary}</p>

              {/* Direct Web Search Button inside card */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenNaverSearch(activeSpot.name)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-[#03C75A] bg-[#EDFBF2] hover:bg-[#D9F5E6] border border-[#B3E8CD] rounded-xl transition-colors cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  네이버에서 실시간 검색
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenGoogleMap(activeSpot.name)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-[#EA4335] bg-[#FDF0EF] hover:bg-[#FCE1E0] border border-[#F6C2BE] rounded-xl transition-colors cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  구글 지도 보기
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </button>
              </div>

              {/* 3 Highlights */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-[#3D8B68]">
                  탐험 노트 · 꼭 알아둘 매력 3가지
                </h3>
                <ul className="space-y-1.5">
                  {activeSpot.highlights.map((h, i) => (
                    <li
                      key={i}
                      className="text-sm text-[#2D241E] leading-relaxed bg-[#FFFBF5] px-3.5 py-2.5 rounded-xl border border-[#EFE5D8]"
                    >
                      <span className="font-bold text-[#E86A33] mr-2 tabular-nums">
                        {i + 1}.
                      </span>
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Prompt Studio Launch Buttons */}
          <div className="p-6 pt-0 space-y-2.5">
            <button
              type="button"
              onClick={() => onStartWithSpot(activeSpot.id, 'photocard')}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-semibold text-white bg-[#E86A33] hover:bg-[#D45822] rounded-2xl transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              이 장소로 포토카드 프롬프트 만들기
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onStartWithSpot(activeSpot.id, 'character')}
                className="inline-flex items-center justify-center gap-1.5 py-3 px-4 text-xs font-semibold text-[#2D241E] bg-[#F6EFE6] hover:bg-[#EDE1D2] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#3D8B68]" />
                굿즈 캐릭터 만들기
              </button>
              <button
                type="button"
                onClick={() => onStartWithSpot(activeSpot.id, 'logosong')}
                className="inline-flex items-center justify-center gap-1.5 py-3 px-4 text-xs font-semibold text-[#2D241E] bg-[#F6EFE6] hover:bg-[#EDE1D2] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Music className="w-3.5 h-3.5 text-[#2B7CB3]" />
                핫플 로고송 만들기
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
