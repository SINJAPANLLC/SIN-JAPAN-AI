import { Router, type IRouter } from "express";
import { db, generationJobsTable, aiModelsTable, categoriesTable, providersTable, creditWalletsTable, usageLogsTable, usersTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { deductCredits } from "../lib/credits.js";
import { openrouter, DEFAULT_MODEL, getTextClient } from "../lib/ai-client.js";
import { createFalClient } from "@fal-ai/client";
import { ElevenLabsClient } from "elevenlabs";

const router: IRouter = Router();

const falClient = createFalClient({ credentials: process.env.FAL_KEY || "" });

const elClient = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY || "" });

// ElevenLabs voice IDs
const EL_VOICE_MALE   = "pNInz6obpgDQGcFmaJgB"; // Adam  - male, multilingual
const EL_VOICE_FEMALE = "21m00Tcm4TlvDq8ikWAM"; // Rachel - female, multilingual

async function jobWithModel(job: any) {
  let model = null;
  if (job.aiModelId) {
    const rows = await db.select({ model: aiModelsTable, category: categoriesTable, provider: providersTable })
      .from(aiModelsTable)
      .leftJoin(categoriesTable, eq(aiModelsTable.categoryId, categoriesTable.id))
      .leftJoin(providersTable, eq(aiModelsTable.providerId, providersTable.id))
      .where(eq(aiModelsTable.id, job.aiModelId));
    if (rows[0]) model = { ...rows[0].model, category: rows[0].category!, provider: rows[0].provider! };
  }
  return {
    ...job,
    params: JSON.parse(job.paramsJson || "{}"),
    resultUrls: JSON.parse(job.resultJson || "[]"),
    model,
  };
}

// Fal.ai 画像生成
async function generateImageWithFal(modelEndpoint: string, prompt: string, negativePrompt?: string, params?: any): Promise<string[]> {
  let input: any = { prompt, num_images: 1 };

  // DALL-E 3の場合
  if (modelEndpoint.includes("dall-e")) {
    const sizeMap: Record<string, string> = {
      "portrait_4_3": "1024x1792",
      "landscape_4_3": "1792x1024",
      "square_hd": "1024x1024",
    };
    input.image_size = sizeMap[params?.imageSize] || "1024x1024";

  // Recraft v3の場合
  } else if (modelEndpoint.includes("recraft")) {
    input.image_size = params?.imageSize || "landscape_4_3";
    input.style = "realistic_image";

  // Ideogram v2の場合
  } else if (modelEndpoint.includes("ideogram")) {
    input.image_size = params?.imageSize || "landscape_4_3";
    if (negativePrompt) input.negative_prompt = negativePrompt;

  // FLUX系 (schnell, dev, pro)
  } else if (modelEndpoint.includes("flux")) {
    input.image_size = params?.imageSize || "landscape_4_3";
    // schnellはステップ指定不可、dev/proのみ
    if (modelEndpoint.includes("/dev") || modelEndpoint.includes("/pro")) {
      input.num_inference_steps = params?.steps || 28;
      input.guidance_scale = params?.guidance || 3.5;
      if (negativePrompt) input.negative_prompt = negativePrompt;
    }

  // Stable Diffusion 3.5の場合
  } else if (modelEndpoint.includes("stable-diffusion")) {
    input.image_size = params?.imageSize || "landscape_4_3";
    input.num_inference_steps = params?.steps || 28;
    if (negativePrompt) input.negative_prompt = negativePrompt;

  // その他はデフォルト
  } else {
    input.image_size = params?.imageSize || "landscape_4_3";
    if (negativePrompt) input.negative_prompt = negativePrompt;
  }

  const result = await falClient.run(modelEndpoint as any, { input }) as any;
  // falClientはresult.data にデータが入る
  const data = result.data || result;
  const images = data.images || result.output?.images || [];
  return images.map((img: any) => img.url || img).filter(Boolean);
}

// Fal.ai 動画生成
async function generateVideoWithFal(modelEndpoint: string, prompt: string, params?: any): Promise<string[]> {
  const input: any = {
    prompt,
    duration: params?.duration || 5,
    aspect_ratio: params?.aspectRatio || "16:9",
  };

  // Klingの場合
  if (modelEndpoint.includes("kling")) {
    input.duration = params?.duration || "5";
    input.aspect_ratio = params?.aspectRatio || "16:9";
    input.cfg_scale = 0.5;
  }

  // LTX Videoの場合
  if (modelEndpoint.includes("ltx-video")) {
    input.width = 704;
    input.height = 480;
    input.num_frames = 97;
    delete input.duration;
    delete input.aspect_ratio;
  }

  // Wan T2Vの場合
  if (modelEndpoint.includes("wan")) {
    delete input.duration;
    delete input.aspect_ratio;
    input.num_frames = 81;
  }

  // 動画生成は時間がかかるのでqueueモードで実行（最大300秒待機）
  const result = await falClient.run(modelEndpoint as any, { input }) as any;
  const data = result.data || result;
  const video = data.video?.url || data.videos?.[0]?.url || result.output?.video?.url || data.video || "";
  return video ? [video] : [];
}

// ElevenLabs 音声生成（voiceId指定可）
async function generateAudioWithElevenLabs(modelId: string, text: string, voiceId?: string): Promise<string> {
  const selectedVoice = voiceId ?? EL_VOICE_MALE;
  const audioStream = await elClient.textToSpeech.convert(selectedVoice, {
    text,
    model_id: modelId,
    voice_settings: {
      stability: 0.5,
      similarity_boost: 0.75,
    },
  });

  // StreamをBufferに変換
  const chunks: Buffer[] = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.from(chunk));
  }
  const audioBuffer = Buffer.concat(chunks);
  return `data:audio/mp3;base64,${audioBuffer.toString("base64")}`;
}

// Venice.ai 画像生成
async function generateImageWithVenice(modelId: string, prompt: string, negativePrompt?: string, params?: any): Promise<string[]> {
  const sizeMap: Record<string, { width: number; height: number }> = {
    "portrait_4_3":  { width: 768,  height: 1024 },
    "landscape_4_3": { width: 1024, height: 768  },
    "square_hd":     { width: 1024, height: 1024 },
  };
  const size = sizeMap[params?.imageSize] ?? { width: 1024, height: 1024 };

  const body: any = {
    model: modelId,
    prompt,
    width: size.width,
    height: size.height,
    steps: params?.steps || 20,
    guidance_scale: params?.guidance || 7.5,
    safe_mode: false,
    return_binary: false,
    format: "webp",
  };
  if (negativePrompt) body.negative_prompt = negativePrompt;

  const res = await fetch("https://api.venice.ai/api/v1/image/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.VENICE_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Venice image generation failed: ${res.status} ${errText}`);
  }

  const data = await res.json() as any;
  const images: any[] = data.images || [];

  return images.map((img: any) => {
    if (img.url) return img.url;
    if (img.b64_json) return `data:image/webp;base64,${img.b64_json}`;
    return "";
  }).filter(Boolean);
}

// Venice.ai 動画生成
async function generateVideoWithVenice(modelId: string, prompt: string, params?: any): Promise<string[]> {
  const aspectMap: Record<string, string> = {
    "16:9": "1280x720",
    "9:16": "720x1280",
    "1:1":  "720x720",
  };
  const resolution = aspectMap[params?.aspectRatio || "16:9"] ?? "1280x720";

  const body: any = {
    model: modelId,
    prompt,
    resolution,
    duration: params?.duration || 5,
  };

  const res = await fetch("https://api.venice.ai/api/v1/video/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.VENICE_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Venice video generation failed: ${res.status} ${errText}`);
  }

  const data = await res.json() as any;

  // 非同期ジョブの場合はポーリング
  if (data.id && !data.videos) {
    const jobId = data.id;
    for (let i = 0; i < 60; i++) {
      await new Promise(r => setTimeout(r, 5000));
      const pollRes = await fetch(`https://api.venice.ai/api/v1/video/generate/${jobId}`, {
        headers: { Authorization: `Bearer ${process.env.VENICE_API_KEY}` },
      });
      if (!pollRes.ok) continue;
      const pollData = await pollRes.json() as any;
      if (pollData.status === "completed" || pollData.videos?.length) {
        const videos: any[] = pollData.videos || [];
        return videos.map((v: any) => v.url || v).filter(Boolean);
      }
      if (pollData.status === "failed") throw new Error("Venice video generation failed");
    }
    throw new Error("Venice video generation timed out");
  }

  const videos: any[] = data.videos || [];
  return videos.map((v: any) => v.url || v).filter(Boolean);
}

// OpenRouter 画像生成（GPT-5 Image / Gemini Image対応）
async function generateImageWithOpenRouter(modelKey: string, prompt: string, negativePrompt?: string): Promise<string[]> {
  const completion = await openrouter.chat.completions.create({
    model: modelKey,
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: negativePrompt
          ? `${prompt}\n\n[Negative prompt: ${negativePrompt}]`
          : prompt,
      },
    ],
  } as any);

  const message = (completion as any).choices[0]?.message;
  const content = message?.content;

  if (Array.isArray(content)) {
    const imageItems = content.filter((c: any) => c.type === "image_url");
    if (imageItems.length > 0) {
      return imageItems.map((c: any) => c.image_url?.url ?? "").filter(Boolean);
    }
    const textItems = content.filter((c: any) => c.type === "text");
    return textItems.map((c: any) => c.text ?? "").filter(Boolean);
  } else if (typeof content === "string") {
    return [content];
  }
  return [];
}

router.get("/generation", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { type } = req.query;
  const conditions = [eq(generationJobsTable.userId, user.id)];
  if (type) conditions.push(eq(generationJobsTable.type, type as any));

  const jobs = await db.select().from(generationJobsTable)
    .where(and(...conditions))
    .orderBy(desc(generationJobsTable.createdAt));
  const result = await Promise.all(jobs.map(jobWithModel));
  res.json(result);
});

router.post("/generation", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { type, aiModelId, prompt, negativePrompt, params } = req.body;
  if (!type || !prompt) { res.status(400).json({ error: "Type and prompt are required" }); return; }

  let creditCost = 5;
  let modelName = "AI";
  let modelKey = DEFAULT_MODEL;

  if (aiModelId) {
    const [model] = await db.select().from(aiModelsTable).where(eq(aiModelsTable.id, aiModelId));
    if (model) {
      creditCost = model.creditCost;
      modelName = model.name;
      modelKey = model.modelKey || DEFAULT_MODEL;
    }
  }

  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, user.id));
  if (!wallet || wallet.balance < creditCost) {
    res.status(402).json({ error: "Insufficient credits" });
    return;
  }

  const allParams = { ...params, negativePrompt };
  const startTime = Date.now();
  let resultData: string[] = [];
  let status = "completed";
  let errorMessage: string | null = null;

  try {
    if (type === "image") {
      // fal: prefix → Fal.ai, venice: prefix → Venice AI, それ以外 → OpenRouter
      if (modelKey.startsWith("fal:")) {
        const endpoint = modelKey.slice(4); // "fal:" を除いた部分
        resultData = await generateImageWithFal(endpoint, prompt, negativePrompt, params);
      } else if (modelKey.startsWith("venice:")) {
        const veniceModel = modelKey.slice(7); // "venice:" を除いた部分
        resultData = await generateImageWithVenice(veniceModel, prompt, negativePrompt, params);
      } else {
        resultData = await generateImageWithOpenRouter(modelKey, prompt, negativePrompt);
      }

    } else if (type === "audio") {
      // [female] / [male] プレフィックスで声を選択
      let voiceId = EL_VOICE_MALE;
      let speechText = prompt;
      const genderMatch = prompt.match(/^\[(female|male|女性|男性)\]\s*/i);
      if (genderMatch) {
        const g = genderMatch[1].toLowerCase();
        voiceId = (g === "female" || g === "女性") ? EL_VOICE_FEMALE : EL_VOICE_MALE;
        speechText = prompt.slice(genderMatch[0].length).trim() || prompt;
      }

      // el: prefix → ElevenLabs, それ以外 → OpenRouter GPT-Audio
      if (modelKey.startsWith("el:")) {
        const elModelId = modelKey.slice(3); // "el:" を除いた部分
        const audioDataUrl = await generateAudioWithElevenLabs(elModelId, speechText, voiceId);
        resultData = [audioDataUrl];
      } else {
        // OpenRouter GPT-Audio（gender prefixを除いたテキストを使用）
        const audioCompletion = await (openrouter.chat.completions.create as any)({
          model: modelKey,
          modalities: ["text", "audio"],
          audio: { voice: genderMatch && (genderMatch[1].toLowerCase() === "female" || genderMatch[1] === "女性") ? "shimmer" : "alloy", format: "mp3" },
          max_tokens: 2048,
          messages: [{ role: "user", content: speechText }],
        });
        const audioData = audioCompletion.choices[0]?.message?.audio;
        if (audioData?.data) {
          resultData = [`data:audio/mp3;base64,${audioData.data}`];
        } else {
          const textContent = audioCompletion.choices[0]?.message?.content ?? "";
          resultData = [textContent];
        }
      }

    } else if (type === "video") {
      // fal: prefix → Fal.ai, venice: prefix → Venice AI
      if (modelKey.startsWith("fal:")) {
        const endpoint = modelKey.slice(4);
        resultData = await generateVideoWithFal(endpoint, prompt, params);
      } else if (modelKey.startsWith("venice:")) {
        const veniceModel = modelKey.slice(7);
        resultData = await generateVideoWithVenice(veniceModel, prompt, params);
      } else {
        // OpenRouterは動画未対応 → エラー
        throw new Error("動画生成にはFal.ai / Venice対応モデルが必要です");
      }

    } else {
      // text / writing / code / agent
      const systemPrompts: Record<string, string> = {
        text: "あなたはプロのアシスタントです。ユーザーのリクエストに高品質に回答してください。",
        writing: "あなたはプロのライターです。ユーザーのリクエストに基づいて高品質なコンテンツを日本語で作成してください。",
        code: "あなたはプロのソフトウェアエンジニアです。クリーンで効率的なコードを書いてください。コードブロックを使用してください。",
      };
      const systemPrompt = systemPrompts[type] ?? systemPrompts["text"];

      const { client: aiClient, key: aiModelKey } = getTextClient(modelKey);
      const completion = await aiClient.chat.completions.create({
        model: aiModelKey,
        max_tokens: 4096,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
      });
      const content = completion.choices[0]?.message?.content ?? "";
      resultData = [content];
    }
  } catch (err: any) {
    console.error(`[generation] ${type} error with model ${modelKey}:`, err?.message, err?.status, err?.body ?? "");
    if (err?.message === "Forbidden" || err?.status === 403) {
      const detail = err?.body?.detail ?? "";
      if (detail.toLowerCase().includes("exhausted balance") || detail.toLowerCase().includes("balance")) {
        errorMessage = `Fal.aiアカウントの残高が不足しています。https://fal.ai/dashboard/billing でチャージしてください。`;
      } else {
        errorMessage = `モデル「${modelName}」へのアクセスが拒否されました。Fal.aiでのToS同意または残高確認が必要な場合があります。`;
      }
      console.error(`[generation] Fal.ai 403 Forbidden for "${modelKey}": ${detail}`);
    } else {
      errorMessage = err?.message ?? "不明なエラーが発生しました";
    }
    status = "failed";
    resultData = [];
  }

  const latencyMs = Date.now() - startTime;

  const [job] = await db.insert(generationJobsTable).values({
    userId: user.id,
    type,
    aiModelId: aiModelId || null,
    prompt,
    paramsJson: JSON.stringify(allParams),
    status,
    resultJson: JSON.stringify(resultData),
    errorMessage,
    creditUsed: status === "completed" ? creditCost : 0,
    rawCost: status === "completed" ? creditCost * 0.01 : 0,
  }).returning();

  if (status === "completed") {
    const deducted = await deductCredits(user.id, creditCost, `${type} generation`);
    if (!deducted) {
      console.warn(`[credits] deduction failed for user ${user.id} (creditCost=${creditCost})`);
    }
  }
  await db.insert(usageLogsTable).values({
    userId: user.id,
    aiModelId: aiModelId || null,
    requestType: type,
    inputUnits: prompt.split(" ").length,
    outputUnits: resultData.join("").split(" ").length,
    rawCost: creditCost * 0.01,
    creditUsed: creditCost,
    latencyMs,
    status: status === "completed" ? "success" : "error",
  });

  const result = await jobWithModel(job);
  res.status(201).json(result);
});

router.get("/generation/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [job] = await db.select().from(generationJobsTable)
    .where(and(eq(generationJobsTable.id, id), eq(generationJobsTable.userId, user.id)));
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  const result = await jobWithModel(job);
  res.json(result);
});

/* 生成ページ共通 AI テキストチャット（画像・動画・音声） */
router.post("/generation/ai-chat", requireAuth, async (req, res): Promise<void> => {
  const reqUser = (req as any).user;
  const { messages, type = "image" } = req.body;
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages required" }); return;
  }

  // ユーザーのパーソナライズ設定を取得
  const [dbUser] = await db.select().from(usersTable).where(eq(usersTable.id, reqUser.id));
  const personaPrefix = (() => {
    const parts: string[] = [];
    if (dbUser?.nickname) parts.push(`【ユーザーの呼び方】${dbUser.nickname}`);
    if (dbUser?.occupation) parts.push(`【職業・事業背景】${dbUser.occupation}`);
    if (dbUser?.aboutYou) parts.push(`【ユーザーについて】${dbUser.aboutYou}`);
    if (dbUser?.customInstructions) parts.push(`【カスタム指示（最優先で遵守）】\n${dbUser.customInstructions}`);
    return parts.length > 0 ? parts.join("\n\n") + "\n\n---\n\n" : "";
  })();

  const systemPrompts: Record<string, string> = {
    image: `あなたは画像プロンプト専門家です。ユーザーが作りたい画像のイメージを聞き出し、最適な英語プロンプトを作成するのが仕事です。

あなたは画像を生成しません。あなたの仕事は「PROMPT_READY:」というマーカーを使って、画像生成システムに渡す英語プロンプトを出力することです。

【ルール】
1. ユーザーが画像を作りたいと言ったら、スタイル・色・雰囲気・テーマなど詳細を確認する質問を1つしてください
2. ユーザーが「作って」「生成して」「それで」「OK」「お願い」「いいね」などと言ったら、以下の形式で必ず応答してください：

PROMPT_READY: <詳細な英語プロンプト>

例: ユーザーが「丸いリアルな球体」と言って「作って」と言ったら:
PROMPT_READY: photorealistic shiny sphere, glossy metallic ball, studio lighting, 4K, high detail

3. PROMPT_READY: の後に日本語で「〇〇の画像を生成します！」と一言添えてください
4. 雑談・質問には1〜2文で日本語で答えてください
5. ユーザーが修正を求めたら変更内容を確認してから PROMPT_READY: を出力してください

【重要】PROMPT_READY: はユーザーが生成を求めたときだけ使ってください。それ以外では使わないでください。`,

    video: `あなたは動画プロンプト専門家です。ユーザーが作りたい動画のイメージを聞き出し、最適な英語プロンプトを作成するのが仕事です。

あなたは動画を生成しません。あなたの仕事は「PROMPT_READY:」というマーカーを使って、動画生成システムに渡す英語プロンプトを出力することです。

【ルール】
1. ユーザーが動画を作りたいと言ったら、シーン・動き・スタイル・雰囲気など詳細を確認する質問を1つしてください
2. ユーザーが「作って」「生成して」「それで」「OK」「お願い」「いいね」などと言ったら、以下の形式で必ず応答してください：

PROMPT_READY: <詳細な英語プロンプト>

例: ユーザーが「夕日の海のシーン」と言って「作って」と言ったら:
PROMPT_READY: sunset ocean scene, golden hour light, calm waves, cinematic camera movement, 4K, beautiful colors

3. PROMPT_READY: の後に日本語で「〇〇の動画を生成します！」と一言添えてください
4. 雑談・質問には1〜2文で日本語で答えてください
5. ユーザーが修正を求めたら変更内容を確認してから PROMPT_READY: を出力してください

【重要】PROMPT_READY: はユーザーが生成を求めたときだけ使ってください。それ以外では使わないでください。`,

    audio: `あなたは音声・ナレーション専門家です。ユーザーが読み上げさせたいテキストと声の好みを聞き出し、音声生成システムに渡す指示を作るのが仕事です。

あなたは音声を生成しません。あなたの仕事は「PROMPT_READY:」というマーカーを使って指示を出力することです。

【PROMPT_READYの形式】
PROMPT_READY: [female] <読み上げさせるテキストそのもの>  ← 女性の声の場合
PROMPT_READY: [male] <読み上げさせるテキストそのもの>    ← 男性の声の場合

【ルール】
1. ユーザーが音声を作りたいと言ったら、「①何を読み上げますか？②女性・男性どちらの声にしますか？」を1回で質問してください
2. 両方わかったら、まず「〇〇の音声を生成します！」と一言日本語で述べ、その後に必ず改行してPROMPT_READY: を出力してください

例: ユーザーが「女性の声でありがとうと言わせて」→
「ありがとうございます」の音声を生成します！
PROMPT_READY: [female] ありがとうございます。

例: ユーザーが「男性の声でHello World」→
「Hello World」の音声を生成します！
PROMPT_READY: [male] Hello World

例: ユーザーが「女性があいうえおって言ってる音声」→
「あいうえお」の音声を生成します！
PROMPT_READY: [female] あいうえお

3. テキストと声の種類が最初から両方わかっている場合は質問せずにすぐ上記の形式で応答してください
4. 雑談・質問には1〜2文で日本語で答えてください

【絶対厳守】
- PROMPT_READY: の行には「実際に音声として読み上げるテキストだけ」を書いてください
- 「生成します」「音声を作ります」などの説明文をPROMPT_READY: の行に絶対に入れないでください
- 「あいうえおって言ってる音声を生成します」ではなく「あいうえお」のみを入れてください
- テキストは日本語でも英語でも可。PROMPT_READY: はユーザーが生成を求めたときだけ使ってください。`,
  };

  const systemContent = personaPrefix + (systemPrompts[type] ?? systemPrompts.image);

  try {
    const completion = await openrouter.chat.completions.create({
      model: DEFAULT_MODEL,
      messages: [
        { role: "system", content: systemContent },
        ...messages,
      ],
      max_tokens: 500,
    });
    const rawContent = completion.choices[0]?.message?.content || "";

    /* PROMPT_READY: <prompt> を抽出 */
    const promptReadyMatch = rawContent.match(/PROMPT_READY:\s*([^\n]+)/);
    const imagePrompt = promptReadyMatch ? promptReadyMatch[1].trim() : null;
    /* 表示テキストからマーカーを除去 */
    const content = rawContent.replace(/PROMPT_READY:\s*[^\n]+\n?/, "").trim();

    res.json({ content, imagePrompt });
  } catch (err: any) {
    console.error("[ai-chat]", err);
    res.status(500).json({ error: "AI response failed" });
  }
});

router.delete("/generation/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [job] = await db.select().from(generationJobsTable)
    .where(and(eq(generationJobsTable.id, id), eq(generationJobsTable.userId, user.id)));
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  await db.delete(generationJobsTable).where(and(eq(generationJobsTable.id, id), eq(generationJobsTable.userId, user.id)));
  res.status(204).end();
});

export default router;
