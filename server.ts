import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '5mb' }));

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY가 설정되어 있지 않습니다. Settings > Secrets에서 API 키를 확인해 주세요.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractApiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'API 키 권한을 확인할 수 없습니다. AI Studio의 Settings > Secrets 패널을 확인해 주세요.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429') || raw.includes('UNAVAILABLE') || raw.includes('503')) {
    return {
      status: 429,
      message: 'AI 서버가 잠시 바쁘거나 일시적인 응답 지연이 발생했어요. 기본 추천 문구를 활용하시거나 3초 뒤에 다시 시도해 주세요!',
    };
  }
  return {
    status: 500,
    message: raw || 'AI와 연결하는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.',
  };
}

// 1. Polish image/character/slogan prompt for Gemini
app.post('/api/ai/polish-prompt', async (req, res) => {
  try {
    const { kind = 'photocard', draftPrompt = '', place = '풍경' } = req.body ?? {};
    const cleanDraft = String(draftPrompt).trim().slice(0, 600);
    if (!cleanDraft) {
      return res.status(400).json({ error: '다듬을 프롬프트를 먼저 만들어 주세요.' });
    }

    try {
      const ai = getAiClient();
      const kindGuide =
        kind === 'character'
          ? '굿즈용 귀여운 캐릭터 이미지 생성 프롬프트. 흰색 배경, 캐릭터 한 마리, 표정, 소품, 3D/일러스트 질감이 또렷하게 살아나도록 다듬어 주세요.'
          : kind === 'slogan'
          ? '캔바(Canva) 디자인 포스터에 바로 쓸 수 있는 감동적이고 재치 있는 홍보 문구와 슬로건, 해시태그 5개를 JSON으로 만들어 주세요.'
          : '포토카드 앞면 이미지 생성 프롬프트. 장소 이름이나 행정구역을 억지로 반복하지 않고, 눈에 보이는 풍경·인물 모습·따뜻한 빛·그림 스타일이 생생하게 그려지도록 다듬어 주세요.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `초안 프롬프트: "${cleanDraft}"\n주제: ${place}\n목적: ${kindGuide}`,
        config: {
          systemInstruction: '초등학생 미술·디지털 디자인 수업을 돕는 따뜻한 선생님입니다. 명확하고 선명한 결과가 나오도록 다듬어 주세요.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              polishedPrompt: { type: Type.STRING },
              teacherTip: { type: Type.STRING },
              slogans: { type: Type.ARRAY, items: { type: Type.STRING } },
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['polishedPrompt', 'teacherTip'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (parsed.polishedPrompt || parsed.slogans) {
        return res.json(parsed);
      }
    } catch {
      // Fallback
    }

    return res.json({
      polishedPrompt: `${cleanDraft}, 캔바 디자인 포스터용 고품질 완성도`,
      teacherTip: 'AI 서버가 잠시 바빠서 완성도를 높여주는 문구를 덧붙였어요!',
      slogans: [
        `눈부신 풍경과 추억이 가득한 ${place}!`,
        `지금 바로 캔바에서 나만의 작품을 완성해봐요!`,
        `소중한 사람과 함께 떠나는 힐링 여행!`,
      ],
      hashtags: [`#${place}`, '#캔바디자인', '#포스터제작', '#우리동네자랑', '#힐링여행'],
    });
  } catch (error) {
    const { status, message } = extractApiError(error);
    return res.status(status).json({ error: message });
  }
});

// 2. Photocard Back-Side Emotional Poem/Story + Bucket List Generator
app.post('/api/ai/photocard-back', async (req, res) => {
  try {
    const { place = '남당항', tone = '따뜻하고 포근하게', keywords = [] } = req.body ?? {};
    try {
      const ai = getAiClient();
      const keywordList = Array.isArray(keywords) ? keywords.join(', ') : '';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `장소: ${place}\n분위기: ${tone}\n단어: ${keywordList || place}`,
        config: {
          systemInstruction: '따뜻한 동화 작가입니다. 포토카드 뒷면 감성 글과 버킷리스트를 작성합니다.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              poem: { type: Type.STRING },
              bucketList: { type: Type.ARRAY, items: { type: Type.STRING } },
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['poem', 'bucketList', 'hashtags'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (parsed.poem) return res.json(parsed);
    } catch {
      // Fallback
    }

    return res.json({
      poem: `파란 하늘 아래\n살랑이는 바람을 따라\n소중한 발걸음을 옮겨봐.\n눈부신 풍경 속에서\n마음에 담아두는\n따뜻한 하루의 기록.`,
      bucketList: ['예쁜 풍경 사진 남기기', '맛있는 지역 특산물 맛보기', '기념 스탬프 꾹 찍어보기'],
      hashtags: [`#${place}`, '#여행기록', '#포토카드', '#소중한추억'],
    });
  } catch (error) {
    const { status, message } = extractApiError(error);
    return res.status(status).json({ error: message });
  }
});

// 3. Hot-Place Logo Song Lyrics & Music Style Generator
app.post('/api/ai/logosong', async (req, res) => {
  try {
    const { place = '남당항', genre = '신나는 동요·어쿠스틱 팝', tempo = '통통 튀는 보통 속도', voice = '밝은 어린이 합창', keywords = [] } = req.body ?? {};
    try {
      const ai = getAiClient();
      const kwText = Array.isArray(keywords) && keywords.length > 0 ? keywords.join(', ') : place;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `장소: ${place}, 장르: ${genre}, 템포: ${tempo}, 목소리: ${voice}, 키워드: ${kwText}`,
        config: {
          systemInstruction: '어린이 동요 및 지역 여행 CM송 전문 작곡가입니다.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              songTitle: { type: Type.STRING },
              styleKorean: { type: Type.STRING },
              styleEnglish: { type: Type.STRING },
              lyrics: { type: Type.STRING },
              geminiPrompt: { type: Type.STRING },
            },
            required: ['songTitle', 'styleKorean', 'styleEnglish', 'lyrics', 'geminiPrompt'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      if (parsed.songTitle) return res.json(parsed);
    } catch {
      // Fallback
    }

    const defaultSong = {
      songTitle: `신나게 떠나요, ${place}!`,
      styleKorean: '신나는 동요·어쿠스틱 팝, 통통 튀는 보통 속도, 밝은 어린이 합창',
      styleEnglish: 'Upbeat cheerful kids pop, clapping rhythm, bright glockenspiel, 115 BPM',
      lyrics: `[1절]\n햇살이 반짝이는 오늘 같은 날\n친구야 손잡고 다 같이 놀러 가자\n${place}의 풍경이 반겨주는 길\n우리의 웃음소리가 바람에 퍼져가\n\n[후렴]\n랄랄라 ${place}, 빛나는 보물 같은 곳!\n소중한 추억을 가득 안고 신나게 노래해\n언제나 다시 오고 싶은 따뜻한 풍경\n우리 함께 떠나요!\n\n[엔딩]\n웃음이 반짝이는 여행길로 놀러 오세요!`,
      geminiPrompt: `${place} 홍보 로고송을 만들어줘.\n\n[음악 스타일]\n신나는 동요·어쿠스틱 팝, 통통 튀는 보통 속도, 밝은 어린이 합창\n(Upbeat cheerful kids pop, 115 BPM)\n\n[노래 제목]\n신나게 떠나요, ${place}!`,
    };
    return res.json(defaultSong);
  } catch (error) {
    const { status, message } = extractApiError(error);
    return res.status(status).json({ error: message });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Haebom Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
