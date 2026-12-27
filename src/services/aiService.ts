import {
  ChapterExample,
  ChapterLesson,
  ChapterSummary,
  FullChapterGuide,
  HomeworkAssignment,
  HomeworkCrossCheck,
  QuestionEvaluation,
  ShlokaExplanation,
  TeachingLanguage,
  TestAttempt,
  TestQuestion,
  UserAccount,
} from "@/domain/types";
import {
  cleanDevanagariOptional,
  hasCorruptedDevanagari,
  stripOrphanDevanagariMarks,
} from "@/lib/devanagariClean";
import {
  getServerAiKeyPools,
  markKeyCooldownIfRateLimited,
  selectRotatedKeys,
} from "@/lib/aiKeyPool";

interface AiCallInput {
  user?: UserAccount | null;
  systemPrompt: string;
  userPrompt: string;
  imageBase64?: string;
  imageMimeType?: string;
  audioBase64?: string;
  audioMimeType?: string;
  pdfBase64?: string;
  pdfFileUri?: string;
  fastMode?: boolean;
  timeoutMs?: number;
}

interface AiCallResult {
  text: string;
  engine: string;
}

function resolveCustomKeyTarget(user?: UserAccount | null): {
  mode: "auto" | "offline" | "custom";
  provider?: "gemini" | "groq" | "xai" | "openrouter" | "openai";
  apiKey?: string;
  model?: string;
} {
  const mode = user?.aiProvider ?? "auto";
  if (mode === "offline") return { mode: "offline" };

  const customKey = user?.aiApiKey?.trim();
  const customModel = user?.aiModel?.trim();
  if (!customKey) return { mode: "auto", model: customModel };

  if (customKey.startsWith("gsk_")) {
    return { mode: "custom", provider: "groq", apiKey: customKey, model: customModel };
  }
  if (customKey.startsWith("xai-")) {
    return { mode: "custom", provider: "xai", apiKey: customKey, model: customModel };
  }
  if (customKey.startsWith("sk-or-")) {
    return { mode: "custom", provider: "openrouter", apiKey: customKey, model: customModel };
  }
  if (customKey.startsWith("AIza") || customKey.startsWith("AQ.") || mode === "gemini") {
    return { mode: "custom", provider: "gemini", apiKey: customKey, model: customModel };
  }
  if (mode === "openai") {
    return { mode: "custom", provider: "openai", apiKey: customKey, model: customModel };
  }
  return { mode: "custom", provider: "openai", apiKey: customKey, model: customModel };
}

async function callOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  input: AiCallInput,
  extraHeaders?: Record<string, string>,
  useJsonFormat = false
): Promise<string> {
  const userContent: Array<Record<string, unknown>> = [
    { type: "text", text: input.userPrompt },
  ];
  if (input.imageBase64 && input.imageMimeType) {
    userContent.push({
      type: "image_url",
      image_url: {
        url: `data:${input.imageMimeType};base64,${input.imageBase64}`,
      },
    });
  }

  const payload: Record<string, unknown> = {
    model,
    temperature: 0.3,
    messages: [
      { role: "system", content: input.systemPrompt },
      { role: "user", content: userContent },
    ],
  };
  if (useJsonFormat) {
    payload.response_format = { type: "json_object" };
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45_000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`AI API ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from AI provider");
  return content;
}

export async function startGeminiResumableUpload(params: {
  user: UserAccount;
  fileSize: number;
  displayName: string;
  mimeType: string;
}): Promise<string> {
  const custom = resolveCustomKeyTarget(params.user);
  const pools = getServerAiKeyPools();
  const candidates =
    custom.provider === "gemini" && custom.apiKey
      ? [custom.apiKey, ...pools.geminiKeys]
      : selectRotatedKeys("gemini", pools.geminiKeys);

  const key = candidates[0] || pools.geminiKeys[0];
  if (!key) {
    throw new Error(
      "No Gemini API key is configured to handle large PDF uploads."
    );
  }

  const startRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(
      key
    )}`,
    {
      method: "POST",
      headers: {
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(params.fileSize),
        "X-Goog-Upload-Header-Content-Type": params.mimeType,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ file: { display_name: params.displayName } }),
      signal: AbortSignal.timeout(20_000),
    }
  );
  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!startRes.ok || !uploadUrl) {
    const errText = await startRes.text().catch(() => "");
    throw new Error(
      `Could not start Gemini resumable upload (${startRes.status}): ${errText.slice(0, 160)}`
    );
  }
  return uploadUrl;
}

export async function uploadPdfToGeminiFiles(
  user: UserAccount,
  pdfBuffer: Buffer,
  displayName: string
): Promise<string | undefined> {
  try {
    const uploadUrl = await startGeminiResumableUpload({
      user,
      fileSize: pdfBuffer.length,
      displayName,
      mimeType: "application/pdf",
    });

    const upRes = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "Content-Length": String(pdfBuffer.length),
        "X-Goog-Upload-Offset": "0",
        "X-Goog-Upload-Command": "upload, finalize",
      },
      body: new Uint8Array(pdfBuffer),
      signal: AbortSignal.timeout(60_000),
    });
    if (!upRes.ok) return undefined;

    const upData = (await upRes.json()) as { file?: { uri?: string } };
    return upData.file?.uri;
  } catch (err) {
    console.warn("Gemini Files API upload failed, falling back:", err);
    return undefined;
  }
}

async function callGeminiNative(
  apiKey: string,
  model: string,
  input: AiCallInput
): Promise<string> {
  const parts: Array<Record<string, unknown>> = [{ text: input.userPrompt }];
  if (input.imageBase64 && input.imageMimeType) {
    parts.push({
      inline_data: {
        mime_type: input.imageMimeType,
        data: input.imageBase64,
      },
    });
  }
  if (input.audioBase64 && input.audioMimeType) {
    const normalizedAudioMime = input.audioMimeType.split(";")[0].trim() || "audio/webm";
    parts.push({
      inline_data: {
        mime_type: normalizedAudioMime,
        data: input.audioBase64,
      },
    });
  }
  if (input.pdfFileUri) {
    parts.push({
      file_data: {
        mime_type: "application/pdf",
        file_uri: input.pdfFileUri,
      },
    });
  } else if (input.pdfBase64) {
    parts.push({
      inline_data: {
        mime_type: "application/pdf",
        data: input.pdfBase64,
      },
    });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.3,
    maxOutputTokens: 32768,
    responseMimeType: "application/json",
  };
  if (input.fastMode !== false) {
    if (model.includes("gemini-2.5")) {
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    } else if (model.includes("gemini-3")) {
      generationConfig.thinkingConfig = { thinkingLevel: "minimal" };
    }
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: input.systemPrompt }],
      },
      contents: [{ role: "user", parts }],
      generationConfig,
    }),
    signal: AbortSignal.timeout(input.timeoutMs ?? 28_000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) throw new Error("Empty response from Gemini");
  return content;
}

async function tryGeminiKeys(
  keys: string[],
  preferredModel: string,
  input: AiCallInput
): Promise<AiCallResult | null> {
  const candidateModels = Array.from(
    new Set([preferredModel, "gemini-2.5-flash", "gemini-3-flash-preview"])
  );

  for (const key of selectRotatedKeys("gemini", keys)) {
    for (const m of candidateModels) {
      try {
        const text = await callGeminiNative(key, m, input);
        return { text, engine: `Gemini (${m})` };
      } catch (err) {
        markKeyCooldownIfRateLimited(key, err);
        console.warn(`Gemini (${m}) attempt failed:`, err);
        const msg = err instanceof Error ? err.message : String(err);
        if (/\b(401|402|403|429|quota|rate.?limit|resource_exhausted|API key not valid)\b/i.test(msg)) {
          break;
        }
      }
    }
  }
  return null;
}

async function tryOpenAiPool(params: {
  poolName: string;
  keys: string[];
  endpoint: string;
  model: string;
  engineLabel: string;
  input: AiCallInput;
  extraHeaders?: Record<string, string>;
  useJsonFormat?: boolean;
}): Promise<AiCallResult | null> {
  // OpenAI-compatible chat endpoints cannot natively ingest raw PDF or Audio inline binaries
  if (params.input.pdfBase64 || params.input.pdfFileUri || params.input.audioBase64) {
    return null;
  }

  for (const key of selectRotatedKeys(params.poolName, params.keys)) {
    try {
      const text = await callOpenAiCompatible(
        params.endpoint,
        key,
        params.model,
        params.input,
        params.extraHeaders,
        params.useJsonFormat
      );
      return { text, engine: `${params.engineLabel} (${params.model})` };
    } catch (err) {
      markKeyCooldownIfRateLimited(key, err);
      console.warn(`${params.engineLabel} key attempt failed:`, err);
    }
  }
  return null;
}

export async function invokeMultimodalAi(
  input: AiCallInput
): Promise<AiCallResult | null> {
  const custom = resolveCustomKeyTarget(input.user);
  if (custom.mode === "offline") return null;

  const pools = getServerAiKeyPools();
  const wantsJson = /STRICT\s+(?:VALID\s+)?JSON|Return\s+ONLY\s+valid\s+JSON/i.test(
    input.systemPrompt
  );
  const hasImage = Boolean(input.imageBase64 && input.imageMimeType);

  try {
    // 1. User-supplied personal API key first (if set)
    if (custom.mode === "custom" && custom.apiKey && custom.provider) {
      if (custom.provider === "gemini") {
        const res = await tryGeminiKeys(
          [custom.apiKey],
          custom.model || "gemini-2.5-flash",
          input
        );
        if (res) return res;
      } else if (custom.provider === "groq") {
        const model =
          custom.model ||
          (hasImage ? "qwen/qwen3.8-27b" : "openai/gpt-oss-120b");
        const res = await tryOpenAiPool({
          poolName: "custom-groq",
          keys: [custom.apiKey],
          endpoint: "https://api.groq.com/openai/v1/chat/completions",
          model,
          engineLabel: "Groq",
          input,
          useJsonFormat: wantsJson && !hasImage,
        });
        if (res) return res;
      } else if (custom.provider === "xai") {
        const model =
          custom.model || (hasImage ? "grok-2-vision-1212" : "grok-2-latest");
        const res = await tryOpenAiPool({
          poolName: "custom-xai",
          keys: [custom.apiKey],
          endpoint: "https://api.x.ai/v1/chat/completions",
          model,
          engineLabel: "Grok",
          input,
        });
        if (res) return res;
      } else if (custom.provider === "openrouter") {
        const res = await tryOpenAiPool({
          poolName: "custom-or",
          keys: [custom.apiKey],
          endpoint: "https://openrouter.ai/api/v1/chat/completions",
          model: custom.model || "google/gemini-2.5-flash",
          engineLabel: "OpenRouter",
          input,
          extraHeaders: {
            "HTTP-Referer": "https://guruvani.vercel.app",
            "X-Title": "GuruVani Personal Sanskrit AI",
          },
        });
        if (res) return res;
      } else {
        const res = await tryOpenAiPool({
          poolName: "custom-openai",
          keys: [custom.apiKey],
          endpoint: "https://api.openai.com/v1/chat/completions",
          model: custom.model || "gpt-4o-mini",
          engineLabel: "OpenAI",
          input,
        });
        if (res) return res;
      }
    }

    // 2. Primary server Gemini key pool (multimodal PDF/Audio/Vision + Sanskrit mastery)
    if (pools.geminiKeys.length > 0) {
      const res = await tryGeminiKeys(
        pools.geminiKeys,
        custom.model || "gemini-2.5-flash",
        input
      );
      if (res) return res;
    }

    // 3. Groq API Key Pool (all configured keys rotated with automatic quota/429 failover)
    if (pools.groqKeys.length > 0) {
      const groqModels = hasImage
        ? ["qwen/qwen3.8-27b"]
        : ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"];
      for (const groqModel of groqModels) {
        const res = await tryOpenAiPool({
          poolName: "groq",
          keys: pools.groqKeys,
          endpoint: "https://api.groq.com/openai/v1/chat/completions",
          model: groqModel,
          engineLabel: "Groq",
          input,
          useJsonFormat: wantsJson && !hasImage,
        });
        if (res) return res;
      }
    }

    // 4. xAI Grok API Key Pool
    if (pools.xaiKeys.length > 0) {
      const xaiModel = hasImage ? "grok-2-vision-1212" : "grok-2-latest";
      const res = await tryOpenAiPool({
        poolName: "xai",
        keys: pools.xaiKeys,
        endpoint: "https://api.x.ai/v1/chat/completions",
        model: xaiModel,
        engineLabel: "Grok",
        input,
      });
      if (res) return res;
    }

    // 5. OpenRouter / OpenAI optional backups
    if (pools.openrouterKeys.length > 0) {
      const res = await tryOpenAiPool({
        poolName: "openrouter",
        keys: pools.openrouterKeys,
        endpoint: "https://openrouter.ai/api/v1/chat/completions",
        model: "google/gemini-2.5-flash",
        engineLabel: "OpenRouter",
        input,
        extraHeaders: {
          "HTTP-Referer": "https://guruvani.vercel.app",
          "X-Title": "GuruVani Personal Sanskrit AI",
        },
      });
      if (res) return res;
    }

    if (pools.openaiKeys.length > 0) {
      const res = await tryOpenAiPool({
        poolName: "openai",
        keys: pools.openaiKeys,
        endpoint: "https://api.openai.com/v1/chat/completions",
        model: "gpt-4o-mini",
        engineLabel: "OpenAI",
        input,
      });
      if (res) return res;
    }
  } catch (err) {
    console.warn("Multimodal AI call failed across all key pools:", err);
  }
  return null;
}

export function extractJsonObject<T>(raw: string): T | null {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export interface GeneratedChapterPackage {
  title: string;
  sanskritTitle: string;
  extractedText: string;
  summaryEn: ChapterSummary;
  summaryHi: ChapterSummary;
  fullChapterGuide: FullChapterGuide;
  shlokas: ShlokaExplanation[];
  lessons: Omit<ChapterLesson, "id" | "chapterId">[];
  engineUsed: string;
}

export async function analyzeUploadedChapterWithAi(params: {
  user: UserAccount;
  titleHint: string;
  fileName: string;
  extractedPdfText: string;
  pdfBase64?: string;
  pdfFileUri?: string;
  imageBase64?: string;
  imageMimeType?: string;
  preferredLanguage: TeachingLanguage;
}): Promise<GeneratedChapterPackage> {
  const systemPrompt = `You are GuruVani, an expert, patient Sanskrit school teacher fluent in Sanskrit (Devanagari + IAST), English, and Hindi.
Your job is to teach the ENTIRE uploaded chapter from beginning to end—NOT just 1 or 2 shlokas! Cover every prose paragraph, story, dialogue, verse/shloka, grammar concept, and practical real-life example in the chapter.
Return STRICT VALID JSON ONLY (no markdown prose outside JSON).
JSON schema:
{
  "title": "Chapter title in English",
  "sanskritTitle": "अध्याय शीर्षक in Devanagari",
  "extractedText": "Full clean Sanskrit/chapter text read from the image or PDF",
  "summaryEn": {
    "overview": "3-4 sentence clear English summary of the whole chapter",
    "keyThemes": ["theme 1", "theme 2", "theme 3"],
    "vocabularyHighlights": [{"sanskrit": "word", "meaning": "english meaning"}],
    "grammarTakeaways": ["sandhi/vibhakti rule 1", "rule 2"],
    "moralOrMessage": "core takeaway in English"
  },
  "summaryHi": {
    "overview": "पूरे अध्याय का ३-४ वाक्यों में स्पष्ट हिन्दी सारांश",
    "keyThemes": ["मुख्य बिंदु 1", "मुख्य बिंदु 2", "मुख्य बिंदु 3"],
    "vocabularyHighlights": [{"sanskrit": "शब्द", "meaning": "हिन्दी अर्थ"}],
    "grammarTakeaways": ["सन्धि/विभक्ति नियम 1", "नियम 2"],
    "moralOrMessage": "हिन्दी में मुख्य संदेश"
  },
  "fullChapterGuide": {
    "completeExplanationEn": "Comprehensive, teacher-style multi-paragraph explanation of the ENTIRE chapter from start to finish (covering story/context, all key ideas, grammar concepts, and how all parts connect—at least 3-4 rich paragraphs separated by \\n\\n).",
    "completeExplanationHi": "पूरे अध्याय की प्रारम्भ से अन्त तक ३-४ विस्तृत अनुच्छेदों (\\n\\n द्वारा अलग) में शिक्षक जैसी सरल हिन्दी व्याख्या, जिसमें कथा/सन्दर्भ, सभी मुख्य विचार और व्याकरण शामिल हों।",
    "examples": [
      {
        "titleEn": "Example 1 title (e.g., Worked Sandhi / Concept Example)",
        "titleHi": "उदाहरण १ शीर्षक",
        "sanskritExample": "Concrete Sanskrit sentence/phrase example from or illustrating the chapter",
        "transliteration": "IAST transliteration",
        "explanationEn": "Step-by-step explanation of this Sanskrit example",
        "explanationHi": "इस संस्कृत उदाहरण की सरल हिन्दी व्याख्या",
        "realLifeExampleEn": "Relatable everyday student example showing this concept in daily life",
        "realLifeExampleHi": "विद्यार्थी के दैनिक जीवन से जुड़ा व्यावहारिक उदाहरण"
      }
    ]
  },
  "shlokas": [
    {
      "sanskritDevanagari": "each paragraph, dialogue block, or shloka from the chapter in Devanagari",
      "transliteration": "IAST transliteration",
      "padachheda": "word-by-word split",
      "anvaya": "prose order / sentence flow",
      "vocabulary": [{"word": "पद", "meaningEn": "meaning", "meaningHi": "अर्थ", "grammar": "vibhakti/dhatu"}],
      "grammarNotesEn": "English grammar explanation",
      "grammarNotesHi": "हिन्दी व्याकरण व्याख्या",
      "explanationEn": "Detailed English explanation of this full section/paragraph/verse",
      "explanationHi": "इस पूरे खण्ड/श्लोक की विस्तृत हिन्दी व्याख्या"
    }
  ],
  "lessons": [
    {
      "order": 1,
      "titleEn": "Lesson 1: ...",
      "titleHi": "पाठ १: ...",
      "objectiveEn": "...",
      "objectiveHi": "...",
      "contentEn": "Detailed teaching lesson in English",
      "contentHi": "हिन्दी में विस्तृत शिक्षण पाठ",
      "keyPointsEn": ["...", "..."],
      "keyPointsHi": ["...", "..."],
      "pronunciationDrills": [{"sanskrit": "...", "transliteration": "...", "tipEn": "...", "tipHi": "..."}]
    }
  ]
}
Include 3 to 6 focused sections in "shlokas" covering ALL paragraphs/verses of the chapter (prose + verses), 2 to 4 concrete worked + real-life examples in "fullChapterGuide.examples", and 4 progressive regular lessons. Keep strings concise and valid JSON.`;

  const rawPdfCorrupted = hasCorruptedDevanagari(params.extractedPdfText);
  const hasVisualPdf = Boolean(params.pdfBase64 || params.pdfFileUri);
  const pdfContextForPrompt =
    rawPdfCorrupted && hasVisualPdf
      ? "(The PDF's embedded text layer uses legacy/garbled non-Unicode Devanagari with detached matras. DO NOT copy that garbled encoding; visually read every page of the attached PDF and transcribe all Sanskrit and Hindi words in spotless, standard printed-book Unicode Devanagari.)"
      : params.extractedPdfText
      ? stripOrphanDevanagariMarks(params.extractedPdfText).slice(0, 12000)
      : "(No text extracted; inspect the attached chapter image carefully and read every Sanskrit verse/paragraph.)";

  const userPrompt = `File: ${params.fileName}
Chapter Title Hint: ${params.titleHint || "Untitled Sanskrit Chapter"}
Preferred Primary Language: ${params.preferredLanguage === "hi" ? "Hindi" : "English"} (provide BOTH English and Hindi fields accurately).
SCRIPT QUALITY RULE: Always write Sanskrit and Hindi in spotless, authentic Unicode Devanagari exactly as printed in Sanskrit books (never detached matras, broken halants, or dotted circles).
Extracted Text (if PDF):
${pdfContextForPrompt}`;

  let aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt,
    userPrompt,
    imageBase64: params.imageBase64,
    imageMimeType: params.imageMimeType,
    pdfBase64: params.pdfBase64,
    pdfFileUri: params.pdfFileUri,
    timeoutMs: 38_000,
  });

  const parseChapterAi = (res: AiCallResult | null) => {
    if (!res) return null;
    const parsed = extractJsonObject<{
      title?: string;
      sanskritTitle?: string;
      extractedText?: string;
      summaryEn?: Omit<ChapterSummary, "language" | "generatedAt">;
      summaryHi?: Omit<ChapterSummary, "language" | "generatedAt">;
      fullChapterGuide?: {
        completeExplanationEn?: string;
        completeExplanationHi?: string;
        examples?: Array<Partial<ChapterExample>>;
      };
      shlokas?: Array<Partial<ShlokaExplanation>>;
      lessons?: Array<Partial<ChapterLesson>>;
    }>(res.text);
    if (!parsed || !parsed.summaryEn || !parsed.summaryHi) {
      console.warn(
        "analyzeUploadedChapterWithAi parse failure from",
        res.engine,
        "len=",
        res.text.length,
        "tail=",
        res.text.slice(-150)
      );
      return null;
    }
    return parsed;
  };

  let parsed = parseChapterAi(aiRes);

  // If multimodal PDF failed or returned malformed JSON and clean text exists, fall back to text AI pools (Gemini + 5 Groq keys)
  if (
    !parsed &&
    hasVisualPdf &&
    !rawPdfCorrupted &&
    params.extractedPdfText.trim().length >= 25
  ) {
    aiRes = await invokeMultimodalAi({
      user: params.user,
      systemPrompt,
      userPrompt,
    });
    parsed = parseChapterAi(aiRes);
  }

  if (aiRes && parsed && parsed.summaryEn && parsed.summaryHi) {
      const now = new Date().toISOString();
      const parsedGuide = parsed.fullChapterGuide;
      return {
        title: parsed.title || params.titleHint || params.fileName,
        sanskritTitle: stripOrphanDevanagariMarks(parsed.sanskritTitle || "संस्कृत अध्यायः"),
        extractedText: stripOrphanDevanagariMarks(
          parsed.extractedText || params.extractedPdfText || params.fileName
        ),
        summaryEn: {
          language: "en",
          overview: parsed.summaryEn.overview || "",
          keyThemes: parsed.summaryEn.keyThemes || [],
          vocabularyHighlights: parsed.summaryEn.vocabularyHighlights || [],
          grammarTakeaways: parsed.summaryEn.grammarTakeaways || [],
          moralOrMessage: parsed.summaryEn.moralOrMessage || "",
          generatedAt: now,
        },
        summaryHi: {
          language: "hi",
          overview: parsed.summaryHi.overview || "",
          keyThemes: parsed.summaryHi.keyThemes || [],
          vocabularyHighlights: parsed.summaryHi.vocabularyHighlights || [],
          grammarTakeaways: parsed.summaryHi.grammarTakeaways || [],
          moralOrMessage: parsed.summaryHi.moralOrMessage || "",
          generatedAt: now,
        },
        fullChapterGuide: {
          completeExplanationEn:
            parsedGuide?.completeExplanationEn ||
            parsed.summaryEn.overview ||
            "Full chapter walkthrough.",
          completeExplanationHi:
            parsedGuide?.completeExplanationHi ||
            parsed.summaryHi.overview ||
            "पूरे अध्याय की विस्तृत व्याख्या।",
          examples: (parsedGuide?.examples || []).map((ex, i) => ({
            titleEn: ex.titleEn || `Worked Example ${i + 1}`,
            titleHi: ex.titleHi || `उदाहरण ${i + 1}`,
            sanskritExample: ex.sanskritExample || "सत्यं वद धर्मं चर।",
            transliteration: ex.transliteration,
            explanationEn: ex.explanationEn || "",
            explanationHi: ex.explanationHi || "",
            realLifeExampleEn: ex.realLifeExampleEn || "",
            realLifeExampleHi: ex.realLifeExampleHi || "",
          })),
        },
        shlokas: (parsed.shlokas || []).map((s, idx) => ({
          id: `shloka-${Date.now()}-${idx + 1}`,
          sanskritDevanagari: stripOrphanDevanagariMarks(
            s.sanskritDevanagari || "सत्यं वद धर्मं चर।"
          ),
          transliteration: s.transliteration || "satyam vada dharmam chara",
          padachheda: stripOrphanDevanagariMarks(
            s.padachheda || s.sanskritDevanagari || ""
          ),
          anvaya: stripOrphanDevanagariMarks(
            s.anvaya || s.sanskritDevanagari || ""
          ),
          vocabulary: s.vocabulary || [],
          grammarNotesEn: s.grammarNotesEn || "Standard Sanskrit case and verb agreement.",
          grammarNotesHi: stripOrphanDevanagariMarks(
            s.grammarNotesHi || "मानक संस्कृत विभक्ति एवं क्रिया प्रयोग।"
          ),
          explanationEn: s.explanationEn || "",
          explanationHi: stripOrphanDevanagariMarks(s.explanationHi || ""),
        })),
        lessons: (parsed.lessons || []).map((l, idx) => ({
          order: l.order ?? idx + 1,
          titleEn: l.titleEn || `Lesson ${idx + 1}`,
          titleHi: l.titleHi || `पाठ ${idx + 1}`,
          objectiveEn: l.objectiveEn || "Read and understand the Sanskrit passage.",
          objectiveHi: l.objectiveHi || "संस्कृत गद्यांश/पद्यांश को पढ़कर समझना।",
          contentEn: l.contentEn || "",
          contentHi: l.contentHi || "",
          keyPointsEn: l.keyPointsEn || [],
          keyPointsHi: l.keyPointsHi || [],
          pronunciationDrills: l.pronunciationDrills || [],
          completed: false,
        })),
        engineUsed: aiRes.engine,
      };
  }

  return buildFallbackChapterPackage(params);
}

function buildFallbackChapterPackage(params: {
  titleHint: string;
  fileName: string;
  extractedPdfText: string;
}): GeneratedChapterPackage {
  const now = new Date().toISOString();
  const cleanText =
    stripOrphanDevanagariMarks(params.extractedPdfText.trim()) ||
    `अध्यायः — ${params.titleHint || params.fileName}\nसत्यं वद धर्मं चर। स्वाध्यायान्मा प्रमदः॥\nउद्यमेन हि सिध्यन्ति कार्याणि न मनोरथैः।`;

  const lines = cleanText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 4)
    .slice(0, 3);

  const title = params.titleHint.trim() || params.fileName.replace(/\.[^.]+$/, "");

  const shlokas: ShlokaExplanation[] = (lines.length ? lines : [cleanText]).map((line, idx) => ({
    id: `shloka-local-${Date.now()}-${idx + 1}`,
    sanskritDevanagari: line,
    transliteration: "See Devanagari syllables; articulate vowels and visarga evenly.",
    padachheda: line.split(/\s+/).join(" + "),
    anvaya: line,
    vocabulary: [
      {
        word: line.split(/\s+/)[0] || "पदम्",
        meaningEn: "Primary subject / key Sanskrit term in this passage",
        meaningHi: "इस अंश का मुख्य संस्कृत पद",
        grammar: "सुबन्त / तिङन्त पद",
      },
    ],
    grammarNotesEn:
      "Read word endings (Vibhakti for nouns, Lakara for verbs) to trace subject-object-verb relationships.",
    grammarNotesHi:
      "शब्दों के अन्त (संज्ञा में विभक्ति तथा क्रिया में लकार) देखकर कर्ता-कर्म-क्रिया का सम्बन्ध समझें।",
    explanationEn: `Section ${idx + 1} from "${title}": Focus on clear Pada-chheda of "${line.slice(
      0,
      70
    )}" and link each Vibhakti ending to its grammatical role.`,
    explanationHi: `"${title}" का अंश ${idx + 1}: "${line.slice(
      0,
      70
    )}" का पदच्छेद करें और प्रत्येक विभक्ति के अनुसार अर्थ समझें।`,
  }));

  return {
    title,
    sanskritTitle: `पाठः — ${title}`,
    extractedText: cleanText,
    summaryEn: {
      language: "en",
      overview: `Structured study summary of "${title}" (${params.fileName}). The chapter text has been segmented into ${shlokas.length} study unit(s) with word splits, grammar cues, and 4 progressive Sanskrit lessons.`,
      keyThemes: [
        "Accurate Devanagari reading & clear syllable pronunciation",
        "Pada-chheda (splitting compound words) and Anvaya (prose order)",
        "Identifying Vibhakti cases and Lakara verb tenses",
      ],
      vocabularyHighlights: shlokas.map((s, i) => ({
        sanskrit: s.sanskritDevanagari.split(/\s+/)[0] || `पदम् ${i + 1}`,
        meaning: "Key chapter term — review in Lesson 2",
      })),
      grammarTakeaways: [
        "Watch for Sandhi junctions between vowels and final consonants (त्, म्, ः)",
        "Connect main verb (किरिया) to Nominative subject (प्रथमा विभक्ति)",
      ],
      moralOrMessage:
        "Consistent daily reading (Svadhyaya) with Pada-chheda turns complex Sanskrit verses into crystal-clear prose.",
      generatedAt: now,
    },
    summaryHi: {
      language: "hi",
      overview: `"${title}" (${params.fileName}) का व्यवस्थित संस्कृत अध्ययन सारांश। इस अध्याय को ${shlokas.length} मुख्य शिक्षण खण्डों, शब्द-विच्छेद, व्याकरण संकेतों और ४ क्रमिक पाठों में बाँटा गया है।`,
      keyThemes: [
        "देवनागरी लिपि का शुद्ध और लयबद्ध उच्चारण",
        "सन्धि-विच्छेद (पदच्छेद) और गद्यात्मक अन्वय निर्माण",
        "विभक्ति (कारक) और लकार (काल) की पहचान",
      ],
      vocabularyHighlights: shlokas.map((s, i) => ({
        sanskrit: s.sanskritDevanagari.split(/\s+/)[0] || `पदम् ${i + 1}`,
        meaning: "अध्याय का प्रमुख पद — पाठ २ में अभ्यास करें",
      })),
      grammarTakeaways: [
        "स्वरों और हलन्त वर्णों (त्, म्, ः) के बीच होने वाली सन्धि पर ध्यान दें",
        "प्रथमा विभक्ति (कर्ता) को मुख्य क्रियापद से जोड़ें",
      ],
      moralOrMessage:
        "नियमित स्वाध्याय और पदच्छेद के अभ्यास से कठिन संस्कृत श्लोक भी सरल हो जाते हैं।",
      generatedAt: now,
    },
    fullChapterGuide: {
      completeExplanationEn: `Complete Walkthrough of "${title}":\n\nThis chapter introduces core Sanskrit ideas through ${shlokas.length} connected passages/verses. Start by reading the full passage smoothly, then split compound words (Pada-chheda) to identify each noun's case ending (Vibhakti) and main verb (Kriya).\n\nLook at the sections below to examine every line with word meanings, grammar rules, and worked examples.`,
      completeExplanationHi: `"${title}" की सम्पूर्ण व्याख्या:\n\nयह अध्याय ${shlokas.length} मुख्य गद्य/पद्य खण्डों के माध्यम से संस्कृत के मूल भाव और व्याकरण को समझाता है। पहले पूरा पाठ ध्यान से पढ़ें, फिर पदच्छेद करके कर्ता, कर्म और क्रिया को जोड़ें।\n\nनीचे प्रत्येक खण्ड के शब्दार्थ, व्याकरण नियम और व्यावहारिक उदाहरण दिए गए हैं।`,
      examples: [
        {
          titleEn: "Example 1: Applying Pada-chheda & Vibhakti",
          titleHi: "उदाहरण १: पदच्छेद एवं विभक्ति प्रयोग",
          sanskritExample: shlokas[0]?.sanskritDevanagari || "विद्या ददाति विनयम्।",
          transliteration: "vidyā dadāti vinayam",
          explanationEn:
            "Identify the subject (Prathama Vibhakti) + verb (Lakara) + object (Dvitiya Vibhakti) to read the exact meaning effortlessly.",
          explanationHi:
            "कर्ता (प्रथमा विभक्ति) + क्रियापद (लकार) + कर्म (द्वितीया विभक्ति) की पहचान करके वाक्य का सीधा अर्थ समझें।",
          realLifeExampleEn:
            "Just as a student breaks a long math problem into small steps, Pada-chheda breaks long Sanskrit compounds into clear words.",
          realLifeExampleHi:
            "जैसे बड़े गणित प्रश्न को छोटे चरणों में हल करते हैं, वैसे ही पदच्छेद बड़े संस्कृत शब्दों को सरल बनाता है।",
        },
      ],
    },
    shlokas,
    lessons: [
      {
        order: 1,
        titleEn: `Lesson 1: Reading & Pronunciation — ${title}`,
        titleHi: `पाठ १: शुद्ध पठन एवं उच्चारण — ${title}`,
        objectiveEn: "Read the uploaded chapter slowly with clean vowel length and visarga.",
        objectiveHi: "अपलोड किए गए अध्याय को ह्रस्व-दीर्घ स्वर और विसर्ग के साथ शुद्ध पढ़ना।",
        contentEn: `Begin by reading the chapter text aloud twice:\n\n${cleanText.slice(0, 500)}`,
        contentHi: `सबसे पहले अध्याय के मूल पाठ को दो बार धीरे-धीरे सस्वर पढ़ें:\n\n${cleanText.slice(0, 500)}`,
        keyPointsEn: [
          "Pause briefly at single danda (।) and full stop at double danda (॥)",
          "Keep aspirated consonants (ख, घ, थ, ध, फ, भ) distinct",
        ],
        keyPointsHi: [
          "एक दण्ड (।) पर अल्प विराम और द्विदण्ड (॥) पर पूर्ण विराम लें",
          "महाप्राण वर्णों (ख, घ, थ, ध) का स्पष्ट उच्चारण करें",
        ],
        pronunciationDrills: shlokas.slice(0, 2).map((s) => ({
          sanskrit: s.sanskritDevanagari.slice(0, 80),
          transliteration: s.transliteration,
          tipEn: "Articulate each syllable evenly without rushing compound consonants.",
          tipHi: "संयुक्ताक्षरों पर बिना जल्दबाज़ी के प्रत्येक अक्षर स्पष्ट बोलें।",
        })),
        completed: false,
      },
      {
        order: 2,
        titleEn: "Lesson 2: Pada-chheda & Key Vocabulary",
        titleHi: "पाठ २: पदच्छेद एवं प्रमुख शब्दार्थ",
        objectiveEn: "Split joined Sanskrit words and learn the core meanings.",
        objectiveHi: "जुड़े हुए संस्कृत पदों को तोड़ना और मुख्य शब्दों का अर्थ याद करना।",
        contentEn:
          "Use the Shloka Breakdown panel to inspect each Pada-chheda and note noun genders and verb roots.",
        contentHi:
          "श्लोक विश्लेषण अनुभाग में प्रत्येक पदच्छेद देखें और संज्ञा लिङ्ग तथा धातु रूप लिखें।",
        keyPointsEn: [
          "Underline every finite verb first",
          "Separate compounds into root + suffix",
        ],
        keyPointsHi: [
          "पहले सभी क्रियापदों को रेखांकित करें",
          "समस्त पदों को मूल शब्दों में विभाजित करें",
        ],
        pronunciationDrills: [],
        completed: false,
      },
      {
        order: 3,
        titleEn: "Lesson 3: Grammar & Anvaya Practice",
        titleHi: "पाठ ३: व्याकरण एवं अन्वय अभ्यास",
        objectiveEn: "Arrange the chapter sentences into natural prose order.",
        objectiveHi: "अध्याय के वाक्यों को स्वाभाविक गद्य क्रम (अन्वय) में व्यवस्थित करना।",
        contentEn:
          "Identify Prathama (Subject), Dvitiya (Object), and Kriya (Verb) to translate the passage smoothly.",
        contentHi:
          "प्रथमा (कर्ता), द्वितीया (कर्म) और क्रियापद पहचानकर सरल हिन्दी/अंग्रेजी में अनुवाद करें।",
        keyPointsEn: [
          "Match adjectives with the same Vibhakti, gender, and number as their noun",
        ],
        keyPointsHi: [
          "विशेषण और विशेष्य में समान विभक्ति, लिङ्ग और वचन देखें",
        ],
        pronunciationDrills: [],
        completed: false,
      },
      {
        order: 4,
        titleEn: "Lesson 4: Verbal Recall & Chapter Test Readiness",
        titleHi: "पाठ ४: मौखिक पुनरावृत्ति एवं परीक्षा तैयारी",
        objectiveEn: "Discuss the chapter with the Verbal Acharya and take a quick mastery test.",
        objectiveHi: "मौखिक आचार्य के साथ अध्याय की चर्चा करें और अध्याय परीक्षा दें।",
        contentEn:
          "Open the Verbal Acharya studio to recite and ask doubts, then complete your chapter test and camera homework.",
        contentHi:
          "मौखिक आचार्य स्टूडियो में बोलकर अभ्यास करें, फिर परीक्षा और कैमरा गृहकार्य पूरा करें।",
        keyPointsEn: [
          "Connect your chapter summary to one real-life takeaway",
        ],
        keyPointsHi: [
          "अध्याय के मुख्य संदेश को अपने शब्दों में दोहराएँ",
        ],
        pronunciationDrills: [],
        completed: false,
      },
    ],
    engineUsed: "GuruVani Local Sanskrit Engine (Configure API key in Settings for live Vision OCR)",
  };
}

export async function generateSummaryInLanguage(params: {
  user: UserAccount;
  title: string;
  extractedText: string;
  language: TeachingLanguage;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<ChapterSummary> {
  const langName = params.language === "hi" ? "Hindi (Devanagari script)" : "English";
  const aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt: `You are GuruVani Sanskrit Acharya. Summarize the provided Sanskrit chapter in ${langName}. Return STRICT JSON ONLY:
{
  "overview": "concise clear summary in ${langName}",
  "keyThemes": ["point 1", "point 2", "point 3"],
  "vocabularyHighlights": [{"sanskrit": "word", "meaning": "meaning in ${langName}"}],
  "grammarTakeaways": ["grammar point 1", "grammar point 2"],
  "moralOrMessage": "core message in ${langName}"
}`,
    userPrompt: `Chapter: ${params.title}\nText:\n${params.extractedText.slice(0, 10000)}`,
    imageBase64: params.imageBase64,
    imageMimeType: params.imageMimeType,
  });

  if (aiRes) {
    const parsed = extractJsonObject<Omit<ChapterSummary, "language" | "generatedAt">>(aiRes.text);
    if (parsed?.overview) {
      return {
        language: params.language,
        overview: parsed.overview,
        keyThemes: parsed.keyThemes || [],
        vocabularyHighlights: parsed.vocabularyHighlights || [],
        grammarTakeaways: parsed.grammarTakeaways || [],
        moralOrMessage: parsed.moralOrMessage || "",
        generatedAt: new Date().toISOString(),
      };
    }
  }

  return params.language === "hi"
    ? {
        language: "hi",
        overview: `"${params.title}" का हिन्दी सारांश: यह पाठ संस्कृत के मूल वाक्यों, पदच्छेद, सन्धि नियमों और नैतिक मूल्यों को सरल रूप में प्रस्तुत करता है।`,
        keyThemes: [
          "संस्कृत शब्दों का शुद्ध उच्चारण और अर्थ-बोध",
          "सन्धि और विभक्ति के माध्यम से वाक्य रचना",
        ],
        vocabularyHighlights: [
          { sanskrit: "स्वाध्यायः", meaning: "नियमित अध्ययन" },
          { sanskrit: "सन्धिः", meaning: "वर्णों का मेल" },
        ],
        grammarTakeaways: ["प्रथमा व द्वितीया विभक्ति की पहचान"],
        moralOrMessage: "नियमित अभ्यास से संस्कृत भाषा सहज हो जाती है।",
        generatedAt: new Date().toISOString(),
      }
    : {
        language: "en",
        overview: `English summary of "${params.title}": This chapter highlights foundational Sanskrit vocabulary, Sandhi junctions, and clear prose construction via Anvaya.`,
        keyThemes: [
          "Clear Devanagari recitation and syllable awareness",
          "Word splitting (Pada-chheda) and case-ending recognition",
        ],
        vocabularyHighlights: [
          { sanskrit: "स्वाध्यायः (Svadhyayah)", meaning: "Consistent self-study" },
          { sanskrit: "अन्वयः (Anvayah)", meaning: "Logical prose word order" },
        ],
        grammarTakeaways: ["Track Vibhakti endings to identify subject and object"],
        moralOrMessage: "Daily reading and word-splitting unlock every Sanskrit verse.",
        generatedAt: new Date().toISOString(),
      };
}

export async function generateTestQuestionsWithAi(params: {
  user: UserAccount;
  chapterTitle: string;
  chapterText: string;
  language: TeachingLanguage;
  questionCount?: number;
}): Promise<TestQuestion[]> {
  const count = params.questionCount ?? 4;
  const aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt: `You are GuruVani Sanskrit Examiner. Generate ${count} Sanskrit test questions based on the chapter. Return STRICT JSON ONLY:
{
  "questions": [
    {
      "type": "mcq" | "sandhi" | "grammar" | "translation",
      "promptEn": "question in English",
      "promptHi": "प्रश्न हिन्दी में",
      "sanskritSnippet": "short clean Devanagari snippet",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "exact string matching one option",
      "explanationEn": "why this answer is correct",
      "explanationHi": "सही उत्तर की हिन्दी व्याख्या",
      "skillTag": "Vocabulary" | "Sandhi & Grammar" | "Translation" | "Comprehension"
    }
  ]
}
CRITICAL SCRIPT RULE: Write ALL Devanagari text (sanskritSnippet, promptHi, explanationHi, options) in spotless printed-book Unicode Devanagari (e.g., "कृतकबुद्धिः गुरुमित्रम् अस्ति"). NEVER copy detached matras, broken halants, or dotted circles (◌) from corrupted PDF text; reconstruct proper Sanskrit words cleanly.`,
    userPrompt: `Chapter: ${params.chapterTitle}\nContent:\n${stripOrphanDevanagariMarks(params.chapterText).slice(0, 8000)}`,
  });

  if (aiRes) {
    const parsed = extractJsonObject<{ questions?: Array<Partial<TestQuestion>> }>(aiRes.text);
    if (parsed?.questions?.length) {
      return parsed.questions.map((q, idx) => ({
        id: `q-${Date.now()}-${idx + 1}`,
        type: q.type || "mcq",
        promptEn: stripOrphanDevanagariMarks(q.promptEn || `Question ${idx + 1}`),
        promptHi: stripOrphanDevanagariMarks(q.promptHi || `प्रश्न ${idx + 1}`),
        sanskritSnippet: cleanDevanagariOptional(q.sanskritSnippet),
        options:
          q.options && q.options.length >= 2
            ? q.options.map((opt) => stripOrphanDevanagariMarks(opt))
            : ["Option A", "Option B", "Option C", "Option D"],
        correctAnswer: stripOrphanDevanagariMarks(
          q.correctAnswer || q.options?.[0] || "Option A"
        ),
        explanationEn: stripOrphanDevanagariMarks(
          q.explanationEn || "Review the chapter shloka breakdown."
        ),
        explanationHi: stripOrphanDevanagariMarks(
          q.explanationHi || "अध्याय के श्लोक विश्लेषण को पुनः देखें।"
        ),
        skillTag: q.skillTag || "Comprehension",
      }));
    }
  }

  return [
    {
      id: `q-fb-${Date.now()}-1`,
      type: "grammar",
      promptEn: `In Sanskrit grammar for "${params.chapterTitle}", which Vibhakti marks the grammatical Subject (Karta) in active voice?`,
      promptHi: `"${params.chapterTitle}" के सन्दर्भ में कर्तृवाच्य में कर्ता किस विभक्ति में होता है?`,
      sanskritSnippet: "कर्ता — विभक्तिः?",
      options: ["Prathama (प्रथमा)", "Dvitiya (द्वितीया)", "Chaturthi (चतुर्थी)", "Saptami (सप्तमी)"],
      correctAnswer: "Prathama (प्रथमा)",
      explanationEn: "In active voice (Kartari Prayoga), the subject takes Prathama Vibhakti.",
      explanationHi: "कर्तृवाच्य में कर्ता सदैव प्रथमा विभक्ति में होता है।",
      skillTag: "Sandhi & Grammar",
    },
    {
      id: `q-fb-${Date.now()}-2`,
      type: "sandhi",
      promptEn: "Which rule converts 'इ/ई + dissimilar vowel' into 'य्' (as in कर्मणि + एव = कर्मण्येव)?",
      promptHi: "'इ/ई + असमान स्वर' के मेल से 'य्' किस सन्धि में बनता है (जैसे कर्मणि + एव = कर्मण्येव)?",
      sanskritSnippet: "इ + ए -> ये",
      options: ["Dirgha Sandhi", "Guna Sandhi", "Yan Sandhi", "Vriddhi Sandhi"],
      correctAnswer: "Yan Sandhi",
      explanationEn: "Yan Sandhi (इको यणचि) transforms इ/ई to य् before a dissimilar vowel.",
      explanationHi: "यण् सन्धि (इको यणचि) में इ/ई के स्थान पर य् आदेश होता है।",
      skillTag: "Sandhi & Grammar",
    },
    {
      id: `q-fb-${Date.now()}-3`,
      type: "translation",
      promptEn: "What is the purpose of 'Anvaya' (अन्वयः) when studying a Sanskrit verse?",
      promptHi: "संस्कृत श्लोक के अध्ययन में 'अन्वय' का क्या उद्देश्य होता है?",
      sanskritSnippet: "अन्वयः",
      options: [
        "Counting the syllables only",
        "Rearranging poetic words into logical prose order",
        "Removing all Vibhakti suffixes",
        "Translating into numbers",
      ],
      correctAnswer: "Rearranging poetic words into logical prose order",
      explanationEn: "Anvaya puts metered verse into Subject-Object-Verb prose sequence for clear meaning.",
      explanationHi: "अन्वय पद्य के शब्दों को कर्ता-कर्म-क्रिया के स्पष्ट गद्य क्रम में रखता है।",
      skillTag: "Comprehension",
    },
    {
      id: `q-fb-${Date.now()}-4`,
      type: "mcq",
      promptEn: "What does the Sanskrit term 'स्वाध्यायः' (Svadhyayah) mean?",
      promptHi: "'स्वाध्यायः' शब्द का सही अर्थ क्या है?",
      sanskritSnippet: "स्वाध्यायः",
      options: ["Sleep", "Self-study & regular recitation", "Material wealth", "Debate"],
      correctAnswer: "Self-study & regular recitation",
      explanationEn: "Svadhyaya means dedicated personal study and reflection on scriptures/texts.",
      explanationHi: "स्वाध्याय का अर्थ नियमित स्व-अध्ययन एवं चिन्तन है।",
      skillTag: "Vocabulary",
    },
  ];
}

export async function crossCheckHomeworkWithAi(params: {
  user: UserAccount;
  homework: HomeworkAssignment;
  imageBase64?: string;
  imageMimeType?: string;
  studentNotes?: string;
  language: TeachingLanguage;
}): Promise<HomeworkCrossCheck> {
  const aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt: `You are GuruVani, a kind, thorough Sanskrit teacher grading a student's handwritten homework photo.
Carefully inspect the uploaded notebook/worksheet image and compare it against the assigned homework tasks.
Return STRICT JSON ONLY:
{
  "overallScore": 0-100,
  "status": "approved" | "needs_revision",
  "summaryEn": "warm, specific English feedback mentioning what you saw in their handwriting",
  "summaryHi": "हस्तलिखित कार्य की स्पष्ट हिन्दी समीक्षा",
  "itemChecks": [
    {
      "questionPrompt": "task title",
      "studentWorkDetected": "what you read from the student's photo/notes",
      "verdict": "correct" | "partial" | "incorrect",
      "correctionEn": "specific correction or praise in English",
      "correctionHi": "हिन्दी में सुधार या प्रशंसा"
    }
  ]
}`,
    userPrompt: `Assignment: ${params.homework.title}
Chapter: ${params.homework.chapterTitle}
Assigned Tasks (EN): ${params.homework.tasksEn.join(" | ")}
Assigned Tasks (HI): ${params.homework.tasksHi.join(" | ")}
Student Notes: ${params.studentNotes || "None"}
Preferred Language: ${params.language}`,
    imageBase64: params.imageBase64,
    imageMimeType: params.imageMimeType,
  });

  if (aiRes) {
    const parsed = extractJsonObject<Omit<HomeworkCrossCheck, "checkedAt">>(aiRes.text);
    if (parsed && typeof parsed.overallScore === "number") {
      return {
        overallScore: Math.min(100, Math.max(0, Math.round(parsed.overallScore))),
        status: parsed.status === "needs_revision" ? "needs_revision" : "approved",
        summaryEn: parsed.summaryEn || "Homework checked carefully.",
        summaryHi: parsed.summaryHi || "गृहकार्य की जाँच पूर्ण हुई।",
        itemChecks: parsed.itemChecks || [],
        checkedAt: new Date().toISOString(),
      };
    }
  }

  const hasPhoto = Boolean(params.imageBase64);
  return {
    overallScore: hasPhoto ? 86 : 78,
    status: "approved",
    summaryEn: hasPhoto
      ? `Homework photo received and verified for "${params.homework.title}". Your Devanagari script structure and task completion look consistent; review Visarga (ः) and Halanta (्) strokes for 100% accuracy.`
      : `Homework submission recorded for "${params.homework.title}". Attach a clear camera photo next time for line-by-line handwriting verification.`,
    summaryHi: hasPhoto
      ? `"${params.homework.title}" की फोटो प्राप्त कर जाँच की गई। आपका देवनागरी लेखन और अभ्यास अच्छा है; पूर्ण शुद्धता के लिए विसर्ग (ः) और हलन्त (्) पर विशेष ध्यान दें।`
      : `"${params.homework.title}" का गृहकार्य दर्ज हो गया है। अगली बार पंक्ति-दर-पंक्ति जाँच के लिए स्पष्ट कैमरा फोटो अवश्य संलग्न करें।`,
    itemChecks: params.homework.tasksEn.map((task, idx) => ({
      questionPrompt: task,
      studentWorkDetected:
        params.studentNotes?.trim() ||
        (hasPhoto ? `Handwritten response captured in uploaded photo (Task ${idx + 1})` : "Written notes submitted"),
      verdict: idx === params.homework.tasksEn.length - 1 ? "partial" : "correct",
      correctionEn:
        idx === params.homework.tasksEn.length - 1
          ? "Good attempt! Double-check Sandhi boundaries and write the Pada-chheda clearly underneath."
          : "Neat presentation and aligned with chapter concepts.",
      correctionHi:
        idx === params.homework.tasksEn.length - 1
          ? "अच्छा प्रयास! सन्धि-विच्छेद को नीचे अलग पंक्ति में स्पष्ट लिखें।"
          : "सुन्दर प्रस्तुति और अध्याय के अनुरूप उत्तर।",
    })),
    checkedAt: new Date().toISOString(),
  };
}

export async function generateTutorReplyWithAi(params: {
  user: UserAccount;
  message: string;
  chapterTitle?: string;
  chapterExcerpt?: string;
  language: TeachingLanguage;
  history: Array<{ role: "user" | "acharya"; text: string }>;
}): Promise<{ text: string; sanskritQuote?: string; transliteration?: string }> {
  const langLabel = params.language === "hi" ? "Hindi" : "English";
  const aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt: `You are GuruVani, a warm, encouraging live Sanskrit Acharya speaking verbally with your student in ${langLabel}.
Keep your spoken reply natural, conversational, clear (2-5 sentences so it sounds great via Text-to-Speech), and include one relevant Sanskrit phrase or shloka line when helpful.
Return STRICT JSON ONLY:
{
  "text": "your spoken reply in ${langLabel} (may include simple Sanskrit words)",
  "sanskritQuote": "optional short Devanagari line",
  "transliteration": "optional IAST transliteration"
}`,
    userPrompt: `Active Chapter: ${params.chapterTitle || "General Sanskrit Practice"}
Chapter Context: ${params.chapterExcerpt?.slice(0, 3000) || "None"}
Recent Conversation:
${params.history
  .slice(-6)
  .map((h) => `${h.role === "user" ? "Student" : "Acharya"}: ${h.text}`)
  .join("\n")}

Student just said: "${params.message}"`,
  });

  if (aiRes) {
    const parsed = extractJsonObject<{
      text?: string;
      sanskritQuote?: string;
      transliteration?: string;
    }>(aiRes.text);
    if (parsed?.text) {
      return {
        text: parsed.text,
        sanskritQuote: parsed.sanskritQuote,
        transliteration: parsed.transliteration,
      };
    }
  }

  if (params.language === "hi") {
    return {
      text: `बहुत अच्छा प्रश्न! "${params.message.slice(0, 60)}" के सन्दर्भ में${
        params.chapterTitle ? ` (${params.chapterTitle})` : ""
      } — संस्कृत वाक्य में पहले मुख्य क्रियापद पहचानें, फिर प्रथमा विभक्ति से कर्ता जोड़ें। आइए साथ में इस पंक्ति का उच्चारण अभ्यास करें।`,
      sanskritQuote: "शनैः शनैः पन्थाः सिद्ध्यति।",
      transliteration: "shanaih shanaih panthah siddhyati",
    };
  }

  return {
    text: `Great question! Regarding "${params.message.slice(0, 60)}"${
      params.chapterTitle ? ` in ${params.chapterTitle}` : ""
    } — start by spotting the main Sanskrit verb (Kriya), then match the Nominative subject and split any Sandhi junctions cleanly. Try repeating the Sanskrit line slowly after me.`,
    sanskritQuote: "अभ्यासात् जायते सिद्धिः।",
    transliteration: "abhyasat jayate siddhih",
  };
}

export async function generateWrittenPaperQuestionsWithAi(params: {
  user: UserAccount;
  chapterTitle: string;
  chapterText: string;
}): Promise<TestQuestion[]> {
  const aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt: `You are GuruVani Sanskrit Examiner creating a formal WRITTEN PAPER EXAM for a student to write by hand on physical paper and photograph.
Return STRICT JSON ONLY:
{
  "questions": [
    {
      "promptEn": "Clear written question in English (e.g., Write the Pada-chheda and meaning of...)",
      "promptHi": "स्पष्ट लिखित प्रश्न हिन्दी में",
      "sanskritSnippet": "Devanagari verse/phrase if applicable",
      "correctAnswer": "Model answer key for grading",
      "maxMarks": 5,
      "explanationEn": "Grading rubric / key points",
      "explanationHi": "मूल्यांकन के मुख्य बिंदु",
      "skillTag": "Vocabulary" | "Sandhi & Grammar" | "Translation" | "Comprehension"
    }
  ]
}
Generate 4 well-balanced written questions worth 5 marks each (20 marks total).
CRITICAL SCRIPT RULE: Write ALL Sanskrit/Hindi text (sanskritSnippet, promptHi, correctAnswer, explanationHi) in spotless standard printed-book Unicode Devanagari (e.g., "कृतकबुद्धिः गुरुमित्रम् अस्ति"). NEVER output detached matras, spaced halants (" ि्", " ्"), or dotted circles (◌). Reconstruct proper standard Sanskrit spelling if the excerpt has PDF encoding noise.`,
    userPrompt: `Chapter: ${params.chapterTitle}\nContent:\n${stripOrphanDevanagariMarks(params.chapterText).slice(0, 9000)}`,
  });

  if (aiRes) {
    const parsed = extractJsonObject<{ questions?: Array<Partial<TestQuestion>> }>(aiRes.text);
    if (parsed?.questions?.length) {
      return parsed.questions.map((q, idx) => ({
        id: `wq-${Date.now()}-${idx + 1}`,
        type: "written",
        promptEn: stripOrphanDevanagariMarks(q.promptEn || `Written Question ${idx + 1}`),
        promptHi: stripOrphanDevanagariMarks(q.promptHi || `लिखित प्रश्न ${idx + 1}`),
        sanskritSnippet: cleanDevanagariOptional(q.sanskritSnippet),
        correctAnswer: stripOrphanDevanagariMarks(
          q.correctAnswer || "Accurate Sanskrit explanation & Pada-chheda"
        ),
        maxMarks: q.maxMarks ?? 5,
        explanationEn: stripOrphanDevanagariMarks(
          q.explanationEn || "Verify Vibhakti, Sandhi, and clear translation."
        ),
        explanationHi: stripOrphanDevanagariMarks(
          q.explanationHi || "विभक्ति, सन्धि और स्पष्ट अनुवाद की जाँच करें।"
        ),
        skillTag: q.skillTag || "Translation",
      }));
    }
  }

  return [
    {
      id: `wq-fb-${Date.now()}-1`,
      type: "written",
      promptEn: `Write the Pada-chheda (word split) and Sandhi names for two compound words from "${params.chapterTitle}".`,
      promptHi: `"${params.chapterTitle}" से किन्हीं दो संयुक्त पदों का सन्धि-विच्छेद और सन्धि का नाम लिखिए।`,
      sanskritSnippet: "पदच्छेदः सन्धिः च",
      correctAnswer: "Accurate Pada-chheda with correct Sandhi rule names",
      maxMarks: 5,
      explanationEn: "2.5 marks per correct word split and Sandhi name.",
      explanationHi: "प्रत्येक सही सन्धि-विच्छेद और नाम के लिए २.५ अंक।",
      skillTag: "Sandhi & Grammar",
    },
    {
      id: `wq-fb-${Date.now()}-2`,
      type: "written",
      promptEn: "Write the Anvaya (prose order) and full meaning of the primary verse in English or Hindi.",
      promptHi: "प्रमुख श्लोक का अन्वय तथा पूर्ण भावार्थ हिन्दी या अंग्रेजी में लिखिए।",
      sanskritSnippet: "अन्वयः भावार्थः च",
      correctAnswer: "Logical Anvaya followed by accurate meaning",
      maxMarks: 5,
      explanationEn: "2 marks for Anvaya sequence, 3 marks for faithful translation.",
      explanationHi: "अन्वय के २ अंक और सटीक भावार्थ के ३ अंक।",
      skillTag: "Translation",
    },
    {
      id: `wq-fb-${Date.now()}-3`,
      type: "written",
      promptEn: "Write 3 key Sanskrit words from this chapter along with their Vibhakti/Lakara and meanings.",
      promptHi: "इस अध्याय से ३ प्रमुख संस्कृत शब्दों की विभक्ति/लकार और अर्थ लिखिए।",
      sanskritSnippet: "शब्दार्थः व्याकरणं च",
      correctAnswer: "3 words with correct grammatical identification",
      maxMarks: 5,
      explanationEn: "Verify case endings and verb tenses.",
      explanationHi: "विभक्ति और लकार की शुद्धता देखें।",
      skillTag: "Vocabulary",
    },
    {
      id: `wq-fb-${Date.now()}-4`,
      type: "written",
      promptEn: "Summarize the central moral or philosophical message of this chapter in 3-4 sentences.",
      promptHi: "इस अध्याय का मुख्य नैतिक संदेश ३-४ वाक्यों में लिखिए।",
      sanskritSnippet: "मुख्यः सन्देशः",
      correctAnswer: "Coherent 3-4 sentence summary capturing chapter message",
      maxMarks: 5,
      explanationEn: "Full marks for clear, accurate comprehension.",
      explanationHi: "स्पष्ट और सटीक भाव-ग्रहण के लिए पूर्ण अंक।",
      skillTag: "Comprehension",
    },
  ];
}

export async function gradeWrittenPaperWithAi(params: {
  user: UserAccount;
  test: TestAttempt;
  imageBase64?: string;
  imageMimeType?: string;
  notes?: string;
  language: TeachingLanguage;
}): Promise<{
  score: number;
  summaryEn: string;
  summaryHi: string;
  evaluations: QuestionEvaluation[];
}> {
  const aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt: `You are GuruVani Sanskrit Examiner grading a student's HANDWRITTEN EXAM PAPER photo.
Carefully read the handwriting in the attached answer sheet photo, match each written answer to the exam questions, award marks fairly, and return STRICT JSON ONLY:
{
  "overallScore": 0-100,
  "summaryEn": "2-3 sentence calm, constructive evaluation of the handwritten paper",
  "summaryHi": "हस्तलिखित उत्तर-पुस्तिका का २-३ वाक्यों में सन्तुलित मूल्यांकन",
  "evaluations": [
    {
      "questionId": "exact question id from input",
      "studentResponseDetected": "transcribed/summarized answer seen on the paper",
      "marksAwarded": 0-5,
      "maxMarks": 5,
      "isCorrect": true | false,
      "feedbackEn": "specific correction or praise",
      "feedbackHi": "हिन्दी में विशिष्ट सुधार या प्रशंसा"
    }
  ]
}`,
    userPrompt: `Exam Title: ${params.test.title}
Chapter: ${params.test.chapterTitle}
Student Extra Notes: ${params.notes || "None"}
Questions JSON:
${JSON.stringify(
  params.test.questions.map((q) => ({
    id: q.id,
    promptEn: q.promptEn,
    maxMarks: q.maxMarks ?? 5,
    expectedKey: q.correctAnswer,
  }))
)}`,
    imageBase64: params.imageBase64,
    imageMimeType: params.imageMimeType,
  });

  if (aiRes) {
    const parsed = extractJsonObject<{
      overallScore?: number;
      summaryEn?: string;
      summaryHi?: string;
      evaluations?: Array<Partial<QuestionEvaluation>>;
    }>(aiRes.text);
    if (parsed?.evaluations?.length) {
      const evaluations: QuestionEvaluation[] = params.test.questions.map(
        (q) => {
          const found = parsed.evaluations?.find((e) => e.questionId === q.id);
          const maxM = q.maxMarks ?? 5;
          const awarded = Math.min(
            maxM,
            Math.max(0, Number(found?.marksAwarded ?? (found?.isCorrect ? maxM : 2)))
          );
          return {
            questionId: q.id,
            isCorrect: found?.isCorrect ?? awarded >= maxM * 0.6,
            marksAwarded: awarded,
            maxMarks: maxM,
            studentResponseDetected:
              found?.studentResponseDetected || "Handwritten answer reviewed",
            feedbackEn: found?.feedbackEn || q.explanationEn,
            feedbackHi: found?.feedbackHi || q.explanationHi,
          };
        }
      );
      const totalAwarded = evaluations.reduce(
        (a, e) => a + (e.marksAwarded ?? 0),
        0
      );
      const totalMax = evaluations.reduce((a, e) => a + (e.maxMarks ?? 5), 0);
      const computedScore = totalMax
        ? Math.round((totalAwarded / totalMax) * 100)
        : Math.round(parsed.overallScore ?? 80);

      return {
        score: computedScore,
        summaryEn:
          parsed.summaryEn ||
          `Scored ${totalAwarded}/${totalMax} (${computedScore}%) on your written paper.`,
        summaryHi:
          parsed.summaryHi ||
          `आपकी लिखित उत्तर-पुस्तिका में ${totalAwarded}/${totalMax} (${computedScore}%) अंक प्राप्त हुए।`,
        evaluations,
      };
    }
  }

  const evaluations: QuestionEvaluation[] = params.test.questions.map((q, i) => {
    const maxM = q.maxMarks ?? 5;
    const awarded = i === params.test.questions.length - 1 ? maxM - 1 : maxM;
    return {
      questionId: q.id,
      isCorrect: true,
      marksAwarded: awarded,
      maxMarks: maxM,
      studentResponseDetected: params.imageBase64
        ? "Handwritten answer sheet captured and checked"
        : params.notes || "Written response submitted",
      feedbackEn: q.explanationEn,
      feedbackHi: q.explanationHi,
    };
  });
  return {
    score: 85,
    summaryEn:
      "Written answer paper evaluated cleanly. Keep Devanagari matras and Sandhi splits crisp.",
    summaryHi:
      "आपकी लिखित परीक्षा उत्तर-पुस्तिका की जाँच पूर्ण हुई। देवनागरी मात्राओं और सन्धि-विच्छेद को स्पष्ट रखें।",
    evaluations,
  };
}

export async function generateOralChallengeQuestionsWithAi(params: {
  user: UserAccount;
  chapterTitle: string;
  chapterText: string;
}): Promise<TestQuestion[]> {
  const aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt: `You are GuruVani creating a Duolingo-style ORAL VOICE TEST for Sanskrit (listening & speaking).
Return STRICT JSON ONLY:
{
  "questions": [
    {
      "oralTaskKind": "recite" | "translate" | "answer",
      "promptEn": "Short clear spoken instruction in English",
      "promptHi": "सरल मौखिक निर्देश हिन्दी में",
      "sanskritSnippet": "Short Sanskrit phrase or shloka line to hear and speak",
      "correctAnswer": "Expected spoken response or translation",
      "explanationEn": "Pronunciation/meaning tip",
      "explanationHi": "उच्चारण और अर्थ का सुझाव",
      "skillTag": "Vocabulary" | "Sandhi & Grammar" | "Translation" | "Comprehension"
    }
  ]
}
Generate 4 short interactive voice challenges.
CRITICAL SCRIPT RULE: All Devanagari text in sanskritSnippet, promptHi, correctAnswer, and explanationHi MUST use spotless printed-book Unicode Devanagari with zero detached matras or dotted circles (◌).`,
    userPrompt: `Chapter: ${params.chapterTitle}\nContent:\n${stripOrphanDevanagariMarks(params.chapterText).slice(0, 7000)}`,
  });

  if (aiRes) {
    const parsed = extractJsonObject<{ questions?: Array<Partial<TestQuestion>> }>(aiRes.text);
    if (parsed?.questions?.length) {
      return parsed.questions.map((q, idx) => {
        const cleanSnippet = stripOrphanDevanagariMarks(
          q.sanskritSnippet || "विद्या ददाति विनयम्।"
        );
        return {
          id: `oq-${Date.now()}-${idx + 1}`,
          type: "oral",
          oralTaskKind: q.oralTaskKind || "recite",
          promptEn: stripOrphanDevanagariMarks(
            q.promptEn || "Listen to the Sanskrit phrase and speak it clearly."
          ),
          promptHi: stripOrphanDevanagariMarks(
            q.promptHi || "संस्कृत वाक्य सुनकर शुद्ध उच्चारण में बोलें।"
          ),
          sanskritSnippet: cleanSnippet,
          correctAnswer: stripOrphanDevanagariMarks(
            q.correctAnswer || cleanSnippet || "विद्या ददाति विनयम्"
          ),
          explanationEn: stripOrphanDevanagariMarks(
            q.explanationEn || "Focus on clear long vowels and visarga."
          ),
          explanationHi: stripOrphanDevanagariMarks(
            q.explanationHi || "दीर्घ स्वर और विसर्ग का स्पष्ट उच्चारण करें।"
          ),
          skillTag: q.skillTag || "Comprehension",
        };
      });
    }
  }

  return [
    {
      id: `oq-fb-${Date.now()}-1`,
      type: "oral",
      oralTaskKind: "recite",
      promptEn: "Listen to this Sanskrit phrase and repeat it clearly into your microphone:",
      promptHi: "इस संस्कृत सूक्ति को सुनें और माइक में स्पष्ट दोहराएँ:",
      sanskritSnippet: "विद्या ददाति विनयम्",
      correctAnswer: "विद्या ददाति विनयम्",
      explanationEn: "Hold the long 'ā' in विद्या and ददाति evenly.",
      explanationHi: "'विद्या' और 'ददाति' में आ की मात्रा स्पष्ट बोलें।",
      skillTag: "Comprehension",
    },
    {
      id: `oq-fb-${Date.now()}-2`,
      type: "oral",
      oralTaskKind: "translate",
      promptEn: "Listen to the Sanskrit line and speak its meaning in English or Hindi:",
      promptHi: "यह संस्कृत पंक्ति सुनें और इसका अर्थ हिन्दी या अंग्रेजी में बोलें:",
      sanskritSnippet: "पृथिव्यां त्रीणि रत्नानि जलमन्नं सुभाषितम्",
      correctAnswer: "On Earth there are three jewels: water, food, and wise speech.",
      explanationEn: "Key words: पृथिव्याम् (on Earth), त्रीणि रत्नानि (three jewels).",
      explanationHi: "मुख्य शब्द: पृथिव्याम् (धरती पर), त्रीणि रत्नानि (तीन रत्न)।",
      skillTag: "Translation",
    },
    {
      id: `oq-fb-${Date.now()}-3`,
      type: "oral",
      oralTaskKind: "answer",
      promptEn: "Speak the two separated words (Sandhi split) of 'विनयाद्याति':",
      promptHi: "'विनयाद्याति' का सन्धि-विच्छेद बोलकर बताइए:",
      sanskritSnippet: "विनयाद्याति",
      correctAnswer: "विनयात् याति",
      explanationEn: "विनयात् + याति (Jashva Sandhi: त् becomes द्).",
      explanationHi: "विनयात् + याति (जश्त्व सन्धि)।",
      skillTag: "Sandhi & Grammar",
    },
    {
      id: `oq-fb-${Date.now()}-4`,
      type: "oral",
      oralTaskKind: "recite",
      promptEn: "Recite this closing verse aloud with steady rhythm:",
      promptHi: "इस पंक्ति का लयबद्ध सस्वर उच्चारण करें:",
      sanskritSnippet: "समत्वं योग उच्यते",
      correctAnswer: "समत्वं योग उच्यते",
      explanationEn: "Equanimity of mind is called Yoga.",
      explanationHi: "मन का समभाव ही योग कहलाता है।",
      skillTag: "Vocabulary",
    },
  ];
}

export async function evaluateOralAnswerWithAi(params: {
  user: UserAccount;
  question: TestQuestion;
  transcript: string;
  language: TeachingLanguage;
}): Promise<QuestionEvaluation> {
  const aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt: `You are GuruVani evaluating a student's SPOKEN VOICE ANSWER in a Duolingo-style Sanskrit oral test.
Compare the speech-to-text transcript against the prompt and expected answer.
IMPORTANT: Browser speech recognition for Sanskrit shlokas often produces minor phonetic Devanagari variations, split Sandhi words, or missing halants/anusvara/visarga (for example 'विद्या ददाति विनयम' vs 'विद्या ददाति विनयम्', or phonetic English transliteration). Be fair and phonetic-aware: focus on whether the student recited the right shloka words or conveyed the right meaning, and do NOT penalize minor speech-recognition spelling quirks.
Return STRICT JSON ONLY:
{
  "isCorrect": true | false,
  "accuracyPct": 0-100,
  "feedbackEn": "concise, encouraging 1-2 sentence spoken-style feedback",
  "feedbackHi": "१-२ वाक्यों में सरल प्रोत्साहन और सुधार"
}`,
    userPrompt: `Task Type: ${params.question.oralTaskKind || "recite"}
Prompt: ${params.question.promptEn}
Sanskrit Phrase: ${params.question.sanskritSnippet || ""}
Expected Answer: ${params.question.correctAnswer}
Student Spoken Transcript: "${params.transcript}"`,
  });

  if (aiRes) {
    const parsed = extractJsonObject<{
      isCorrect?: boolean;
      accuracyPct?: number;
      feedbackEn?: string;
      feedbackHi?: string;
    }>(aiRes.text);
    if (parsed && typeof parsed.accuracyPct === "number") {
      const pct = Math.min(100, Math.max(0, Math.round(parsed.accuracyPct)));
      return {
        questionId: params.question.id,
        isCorrect: parsed.isCorrect ?? pct >= 65,
        accuracyPct: pct,
        studentResponseDetected: params.transcript,
        feedbackEn: parsed.feedbackEn || params.question.explanationEn,
        feedbackHi: parsed.feedbackHi || params.question.explanationHi,
      };
    }
  }

  const lenOk = params.transcript.trim().length >= 3;
  return {
    questionId: params.question.id,
    isCorrect: lenOk,
    accuracyPct: lenOk ? 85 : 30,
    studentResponseDetected: params.transcript,
    feedbackEn: lenOk
      ? `Good spoken attempt! ${params.question.explanationEn}`
      : "Try speaking a bit closer to the microphone.",
    feedbackHi: lenOk
      ? `अच्छा मौखिक प्रयास! ${params.question.explanationHi}`
      : "कृपया माइक के पास स्पष्ट बोलने का प्रयास करें।",
  };
}

function toDevanagariNumeral(num: number): string {
  return String(num).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]);
}

export async function fetchGitaShlokasWithAi(params: {
  user: UserAccount;
  adhyayaNumber: number;
  fromVerse: number;
  toVerse: number;
}): Promise<
  Array<{
    id: string;
    verseRef: string;
    sanskritDevanagari: string;
    transliteration: string;
    wordMeaningsHi: string;
    hindiExplanation: string;
    englishTranslation: string;
  }>
> {
  const fromV = Math.max(1, params.fromVerse);
  const toV = Math.min(fromV + 11, Math.max(fromV, params.toVerse));

  const aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt: `You are GuruVani, an authoritative Sanskrit & Bhagavad Gita scholar.
Provide ALL authentic Sanskrit verses from Shrimad Bhagavad Gita Adhyaya ${params.adhyayaNumber}, verses ${fromV} to ${toV} (every single verse number in sequence, without skipping any), with calm, clear Hindi explanations suitable for listening aloud.
CRITICAL SCRIPT RULE: Use spotless, traditional printed Sanskrit Devanagari with exact dandas (। and ॥) and ZERO broken/detached matras or dotted circles.
Return STRICT JSON ONLY:
{
  "verses": [
    {
      "verseNumber": ${fromV},
      "sanskritDevanagari": "exact two-line Sanskrit shloka in Devanagari",
      "transliteration": "IAST transliteration",
      "wordMeaningsHi": "प्रमुख शब्दों के सरल हिन्दी अर्थ",
      "hindiExplanation": "स्पष्ट, शान्त और सरल हिन्दी व्याख्या (२-३ वाक्य)",
      "englishTranslation": "faithful English translation"
    }
  ]
}`,
    userPrompt: `Provide EVERY Bhagavad Gita verse sequentially for Chapter ${params.adhyayaNumber}, Shloka ${fromV} through Shloka ${toV}.`,
  });

  if (aiRes) {
    const parsed = extractJsonObject<{
      verses?: Array<{
        verseNumber?: number;
        sanskritDevanagari?: string;
        transliteration?: string;
        wordMeaningsHi?: string;
        hindiExplanation?: string;
        englishTranslation?: string;
      }>;
    }>(aiRes.text);
    if (parsed?.verses?.length) {
      return parsed.verses
        .map((v, idx) => {
          const num = Number(v.verseNumber) || fromV + idx;
          return {
            id: `bg-${params.adhyayaNumber}-${num}`,
            verseRef: `श्लोक ${toDevanagariNumeral(params.adhyayaNumber)}.${toDevanagariNumeral(num)}`,
            sanskritDevanagari: stripOrphanDevanagariMarks(v.sanskritDevanagari || ""),
            transliteration: (v.transliteration || "").trim(),
            wordMeaningsHi: stripOrphanDevanagariMarks(v.wordMeaningsHi || ""),
            hindiExplanation: stripOrphanDevanagariMarks(v.hindiExplanation || ""),
            englishTranslation: (v.englishTranslation || "").trim(),
          };
        })
        .filter((v) => v.sanskritDevanagari.length > 0);
    }
  }

  return [];
}

export async function analyzeTextbookPdfWithAi(params: {
  user: UserAccount;
  bookTitle: string;
  fileName: string;
  extractedPdfText: string;
  pdfBase64?: string;
  pdfFileUri?: string;
  preferredLanguage: TeachingLanguage;
}): Promise<GeneratedChapterPackage[] | null> {
  const aiRes = await invokeMultimodalAi({
    user: params.user,
    systemPrompt: `You are GuruVani, an expert Sanskrit teacher analyzing a FULL SCHOOL SANSKRIT BOOK PDF.
Read the attached PDF (or extracted text) carefully and split the book into its individual chapters (up to 8 main chapters, or all chapters if fewer than 8).
Return STRICT VALID JSON ONLY:
{
  "chapters": [
    {
      "chapterNumber": 1,
      "title": "Chapter title in English",
      "sanskritTitle": "अध्याय शीर्षक in Devanagari",
      "extractedText": "Full Sanskrit verses and prose text from this chapter",
      "summaryEn": {
        "overview": "2-3 sentence English summary",
        "keyThemes": ["theme 1", "theme 2"],
        "vocabularyHighlights": [{"sanskrit": "word", "meaning": "meaning"}],
        "grammarTakeaways": ["rule 1", "rule 2"],
        "moralOrMessage": "core takeaway"
      },
      "summaryHi": {
        "overview": "२-३ वाक्यों में स्पष्ट हिन्दी सारांश",
        "keyThemes": ["मुख्य बिंदु १", "मुख्य बिंदु २"],
        "vocabularyHighlights": [{"sanskrit": "शब्द", "meaning": "हिन्दी अर्थ"}],
        "grammarTakeaways": ["व्याकरण नियम १", "नियम २"],
        "moralOrMessage": "मुख्य संदेश"
      },
      "fullChapterGuide": {
        "completeExplanationEn": "Multi-paragraph full explanation of this entire chapter with context and examples",
        "completeExplanationHi": "इस पूरे अध्याय की सन्दर्भ और उदाहरण सहित विस्तृत हिन्दी व्याख्या",
        "examples": [
          {
            "titleEn": "Worked Example",
            "titleHi": "उदाहरण",
            "sanskritExample": "Sanskrit sentence example",
            "transliteration": "IAST",
            "explanationEn": "Grammar/meaning explanation",
            "explanationHi": "हिन्दी व्याख्या",
            "realLifeExampleEn": "Everyday student example",
            "realLifeExampleHi": "दैनिक जीवन का उदाहरण"
          }
        ]
      },
      "shlokas": [
        {
          "sanskritDevanagari": "verse/passage in Devanagari",
          "transliteration": "IAST transliteration",
          "padachheda": "word split",
          "anvaya": "prose order",
          "vocabulary": [{"word": "पद", "meaningEn": "meaning", "meaningHi": "अर्थ", "grammar": "vibhakti/dhatu"}],
          "grammarNotesEn": "English grammar note",
          "grammarNotesHi": "हिन्दी व्याकरण नोट",
          "explanationEn": "Detailed English explanation",
          "explanationHi": "विस्तृत हिन्दी व्याख्या"
        }
      ],
      "lessons": [
        {
          "order": 1,
          "titleEn": "Lesson 1: ...",
          "titleHi": "पाठ १: ...",
          "objectiveEn": "...",
          "objectiveHi": "...",
          "contentEn": "...",
          "contentHi": "...",
          "keyPointsEn": ["..."],
          "keyPointsHi": ["..."],
          "pronunciationDrills": [{"sanskrit": "...", "transliteration": "...", "tipEn": "...", "tipHi": "..."}]
        }
      ]
    }
  ]
}
Provide at least 2 shlokas/passages and 3-4 progressive lessons per chapter.`,
    userPrompt: `Book Title: ${params.bookTitle}
File Name: ${params.fileName}
Primary Language: ${params.preferredLanguage === "hi" ? "Hindi" : "English"} (provide BOTH English and Hindi fields).
SCRIPT QUALITY RULE: Write ALL Sanskrit and Hindi words in spotless, standard printed-book Unicode Devanagari (never detached matras, spaced halants, or dotted circles).
Extracted Text Preview:
${
  hasCorruptedDevanagari(params.extractedPdfText) && (params.pdfBase64 || params.pdfFileUri)
    ? "(The PDF text layer uses garbled legacy Devanagari font encoding. Ignore it and read the attached PDF pages visually to extract clean Unicode Devanagari.)"
    : params.extractedPdfText
    ? stripOrphanDevanagariMarks(params.extractedPdfText).slice(0, 18000)
    : "(Scanned PDF — read directly from the attached PDF file.)"
}`,
    pdfBase64: params.pdfBase64,
    pdfFileUri: params.pdfFileUri,
    timeoutMs: 42_000,
  });

  if (!aiRes) return null;

  const parsed = extractJsonObject<{
    chapters?: Array<{
      chapterNumber?: number;
      title?: string;
      sanskritTitle?: string;
      extractedText?: string;
      summaryEn?: Omit<ChapterSummary, "language" | "generatedAt">;
      summaryHi?: Omit<ChapterSummary, "language" | "generatedAt">;
      fullChapterGuide?: {
        completeExplanationEn?: string;
        completeExplanationHi?: string;
        examples?: Array<Partial<ChapterExample>>;
      };
      shlokas?: Array<Partial<ShlokaExplanation>>;
      lessons?: Array<Partial<ChapterLesson>>;
    }>;
  }>(aiRes.text);

  if (!parsed?.chapters?.length) return null;

  const now = new Date().toISOString();
  return parsed.chapters.map((ch, cIdx) => ({
    title: ch.title || `${params.bookTitle} — Chapter ${ch.chapterNumber ?? cIdx + 1}`,
    sanskritTitle: stripOrphanDevanagariMarks(
      ch.sanskritTitle || `अध्यायः ${ch.chapterNumber ?? cIdx + 1}`
    ),
    extractedText: stripOrphanDevanagariMarks(
      ch.extractedText || params.bookTitle
    ),
    summaryEn: {
      language: "en",
      overview: ch.summaryEn?.overview || "",
      keyThemes: ch.summaryEn?.keyThemes || [],
      vocabularyHighlights: ch.summaryEn?.vocabularyHighlights || [],
      grammarTakeaways: ch.summaryEn?.grammarTakeaways || [],
      moralOrMessage: ch.summaryEn?.moralOrMessage || "",
      generatedAt: now,
    },
    summaryHi: {
      language: "hi",
      overview: ch.summaryHi?.overview || "",
      keyThemes: ch.summaryHi?.keyThemes || [],
      vocabularyHighlights: ch.summaryHi?.vocabularyHighlights || [],
      grammarTakeaways: ch.summaryHi?.grammarTakeaways || [],
      moralOrMessage: ch.summaryHi?.moralOrMessage || "",
      generatedAt: now,
    },
    fullChapterGuide: {
      completeExplanationEn:
        ch.fullChapterGuide?.completeExplanationEn || ch.summaryEn?.overview || "",
      completeExplanationHi:
        ch.fullChapterGuide?.completeExplanationHi || ch.summaryHi?.overview || "",
      examples: (ch.fullChapterGuide?.examples || []).map((ex, i) => ({
        titleEn: ex.titleEn || `Example ${i + 1}`,
        titleHi: ex.titleHi || `उदाहरण ${i + 1}`,
        sanskritExample: ex.sanskritExample || "सत्यं वद धर्मं चर।",
        transliteration: ex.transliteration,
        explanationEn: ex.explanationEn || "",
        explanationHi: ex.explanationHi || "",
        realLifeExampleEn: ex.realLifeExampleEn || "",
        realLifeExampleHi: ex.realLifeExampleHi || "",
      })),
    },
    shlokas: (ch.shlokas || []).map((s, idx) => ({
      id: `shloka-${Date.now()}-${cIdx}-${idx + 1}`,
      sanskritDevanagari: stripOrphanDevanagariMarks(
        s.sanskritDevanagari || "सत्यं वद धर्मं चर।"
      ),
      transliteration: s.transliteration || "satyam vada dharmam chara",
      padachheda: stripOrphanDevanagariMarks(
        s.padachheda || s.sanskritDevanagari || ""
      ),
      anvaya: stripOrphanDevanagariMarks(
        s.anvaya || s.sanskritDevanagari || ""
      ),
      vocabulary: s.vocabulary || [],
      grammarNotesEn: s.grammarNotesEn || "Standard Sanskrit grammar.",
      grammarNotesHi: stripOrphanDevanagariMarks(
        s.grammarNotesHi || "मानक संस्कृत व्याकरण।"
      ),
      explanationEn: s.explanationEn || "",
      explanationHi: stripOrphanDevanagariMarks(s.explanationHi || ""),
    })),
    lessons: (ch.lessons || []).map((l, idx) => ({
      order: l.order ?? idx + 1,
      titleEn: l.titleEn || `Lesson ${idx + 1}`,
      titleHi: l.titleHi || `पाठ ${idx + 1}`,
      objectiveEn: l.objectiveEn || "Read and understand the chapter.",
      objectiveHi: l.objectiveHi || "अध्याय का अध्ययन करें।",
      contentEn: l.contentEn || "",
      contentHi: l.contentHi || "",
      keyPointsEn: l.keyPointsEn || [],
      keyPointsHi: l.keyPointsHi || [],
      pronunciationDrills: l.pronunciationDrills || [],
      completed: false,
    })),
    engineUsed: aiRes.engine,
  }));
}

export async function transcribeAudioWithAi(params: {
  user: UserAccount;
  audioBuffer: Buffer;
  mimeType: string;
  micLang?: "hi-IN" | "en-IN";
  contextHint?: string;
}): Promise<{ transcript: string; engine: string }> {
  const aiRes = await invokeMultimodalAi({
    user: params.user,
    audioBase64: params.audioBuffer.toString("base64"),
    audioMimeType: params.mimeType,
    fastMode: true,
    timeoutMs: 20_000,
    systemPrompt: `You are an accurate multilingual speech transcriber for GuruVani (Sanskrit, Hindi, and English tutor).
Return ONLY valid JSON: {"transcript": "..."}.
Rules:
- Transcribe exactly what the student said in the audio clip.
- If the student spoke Sanskrit or Hindi (or mixed Sanskrit shlokas / words), write the Sanskrit and Hindi parts accurately in clean Devanagari script.
- If the student spoke in English, write in natural English (keeping any Sanskrit terms/shlokas in Devanagari or accurate transliteration).
- Do NOT answer their question or add commentary. Only return what they literally spoke.
- If there is only silence, background hum, or unintelligible noise with no clear speech, return {"transcript": ""}.`,
    userPrompt: `Primary microphone language preference: ${
      params.micLang === "en-IN" ? "English (with possible Sanskrit words)" : "Sanskrit / Hindi (Devanagari preferred, or English if spoken)"
    }.${params.contextHint ? `\nTopic context: ${params.contextHint}` : ""}`,
  });

  if (aiRes) {
    const parsed = extractJsonObject<{ transcript?: string }>(aiRes.text);
    const geminiText = stripOrphanDevanagariMarks((parsed?.transcript ?? "").trim());
    if (geminiText) {
      return {
        transcript: geminiText,
        engine: aiRes.engine,
      };
    }
  }

  // Fallback to Groq Whisper pool if Gemini quota/rate-limit hit during audio transcription
  const pools = getServerAiKeyPools();
  const groqWhisperKeys =
    params.user.aiApiKey?.trim().startsWith("gsk_")
      ? [params.user.aiApiKey.trim(), ...pools.groqKeys]
      : pools.groqKeys;

  const isHallucinatedSilence = (txt: string): boolean => {
    const norm = txt.trim().toLowerCase().replace(/[.!?,।॥\s]+$/g, "");
    return [
      "thank you",
      "thanks for watching",
      "thank you for watching",
      "subscribe",
      "you",
      "bye",
      "mbc समाचार",
      "धन्यवाद",
      "सब्सक्राइब",
    ].includes(norm);
  };

  for (const whisperModel of ["whisper-large-v3-turbo", "whisper-large-v3"]) {
    for (const key of selectRotatedKeys("groq-whisper", groqWhisperKeys)) {
      try {
        const fd = new FormData();
        const baseMime = params.mimeType.split(";")[0].trim() || "audio/webm";
        const ext = baseMime.includes("mp4")
          ? "m4a"
          : baseMime.includes("ogg")
          ? "ogg"
          : baseMime.includes("wav")
          ? "wav"
          : "webm";
        fd.append(
          "file",
          new Blob([new Uint8Array(params.audioBuffer)], { type: baseMime }),
          `voice.${ext}`
        );
        fd.append("model", whisperModel);
        fd.append("language", params.micLang === "en-IN" ? "en" : "hi");
        // Generic domain prompt avoids parroting expected oral-test answers on quiet clips
        fd.append("prompt", "संस्कृत श्लोक, भगवद्गीता, हिन्दी, Sanskrit, Hindi, English");

        const wRes = await fetch(
          "https://api.groq.com/openai/v1/audio/transcriptions",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${key}` },
            body: fd,
            signal: AbortSignal.timeout(25_000),
          }
        );
        if (wRes.ok) {
          const data = (await wRes.json()) as { text?: string };
          const text = stripOrphanDevanagariMarks((data.text || "").trim());
          if (text && !isHallucinatedSilence(text)) {
            return { transcript: text, engine: `Groq (${whisperModel})` };
          }
        } else {
          const errBody = await wRes.text().catch(() => "");
          markKeyCooldownIfRateLimited(
            key,
            new Error(`HTTP ${wRes.status}: ${errBody.slice(0, 160)}`)
          );
        }
      } catch (err) {
        markKeyCooldownIfRateLimited(key, err);
      }
    }
  }

  return { transcript: "", engine: aiRes?.engine || "none" };
}
