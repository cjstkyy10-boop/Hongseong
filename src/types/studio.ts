export type StudioStep = 'explore' | 'photocard' | 'character' | 'logosong';

export interface ArtStyleOption {
  id: string;
  name: string;
  promptPhrase: string;
  shortTip: string;
  previewImage: string;
}

export interface HongseongSpot {
  id: string;
  name: string;
  shortLabel: string;
  areaName: string;
  zone: string;
  tagline: string;
  summary: string;
  highlights: string[];
  visualElements: string[];
  bucketIdeas: string[];
  songKeywords: string[];
  defaultPoem: string;
  mapX: number; // % on illustrated Hongseong map
  mapY: number; // % on illustrated Hongseong map
  previewImage: string;
}

export interface CharacterPreset {
  id: string;
  name: string;
  subjectLabel: string;
  appearance: string;
  hat: string;
  prop: string;
  personality: string;
  style: string;
  backgroundRule: string;
  fullExamplePrompt: string;
  goodsTip: string;
}

export interface LogoSongResult {
  songTitle: string;
  styleKorean: string;
  styleEnglish: string;
  lyrics: string;
  geminiPrompt: string;
}

export interface SavedPromptItem {
  id: string;
  category: '포토카드 앞면' | '포토카드 뒷면' | '굿즈 캐릭터' | '핫플 로고송';
  title: string;
  placeName: string;
  promptText: string;
  createdAt: string;
}
