
import express from "express";
import cors from "cors";
import multer from "multer";
import fs from "fs";
import path from "path";
import os from "os";

const app = express();

app.use(cors());
app.use(express.json({ limit: "30mb" }));

const PORT = process.env.PORT || 10000;
const MAX_VIDEO_MB = Number(process.env.MAX_VIDEO_MB || 500);
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const uploadDir = path.join(os.tmpdir(), "translate-cambodia");
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: MAX_VIDEO_MB * 1024 * 1024
  }
});

function getKeys() {
  return [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3
  ].filter(Boolean);
}

app.get("/", (req, res) => {
  res.json({
    ok: true,
    app: "TRANSLATE CAMBODIA 2027",
    service: "independent-backend",
    features: [
      "automatic-language-detection",
      "video-transcription",
      "khmer-translation",
      "timestamped-subtitles"
    ]
  });
});

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    app: "TRANSLATE CAMBODIA 2027",
    service: "independent-backend",
    model: MODEL,
    keysConfigured: getKeys().length
  });
});

async function uploadGeminiVideo(file, key) {
  const start = await fetch(
    "https://generativelanguage.googleapis.com/upload/v1beta/files",
    {
      method: "POST",
      headers: {
        "x-goog-api-key": key,
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(file.size),
        "X-Goog-Upload-Header-Content-Type": file.mimetype,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        file: {
          display_name: path.basename(file.originalname)
        }
      }),
      signal: AbortSignal.timeout(120000)
    }
  );

  if (!start.ok) {
    throw new Error("Gemini upload start failed: " + await start.text());
  }

  const uploadUrl = start.headers.get("x-goog-upload-url");

  if (!uploadUrl) {
    throw new Error("Gemini upload URL missing");
  }

  const bytes = fs.readFileSync(file.path);

  const finish = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "Content-Length": String(bytes.length),
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize"
    },
    body: bytes,
    signal: AbortSignal.timeout(600000)
  });

  if (!finish.ok) {
    throw new Error("Gemini video upload failed: " + await finish.text());
  }

  const data = await finish.json();

  return data.file;
}

async function waitForVideo(file, key) {
  let current = file;

  for (let i = 0; i < 60; i++) {
    if (current.state === "ACTIVE") return current;

    if (current.state === "FAILED") {
      throw new Error("Gemini មិនអាចដំណើរការវីដេអូនេះបាន");
    }

    await new Promise(resolve => setTimeout(resolve, 5000));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${current.name}`,
      {
        headers: { "x-goog-api-key": key },
        signal: AbortSignal.timeout(30000)
      }
    );

    if (!response.ok) {
      throw new Error("Cannot check video processing status");
    }

    current = await response.json();
  }

  throw new Error("Video processing timeout");
}

async function analyzeVideo(file, key) {
  const uploaded = await uploadGeminiVideo(file, key);
  const active = await waitForVideo(uploaded, key);

  const prompt = `
You are an expert multilingual video translator.

Analyze the uploaded video.

1. Automatically identify the spoken source language.
2. Listen to the original dialogue.
3. Transcribe every spoken sentence.
4. Translate all dialogue into natural Khmer.
5. Preserve the meaning, order and details.
6. Do not summarize or omit dialogue.
7. Include approximate start and end timestamps.
8. Identify speakers as male, female or unknown.
9. Return valid JSON only.

Required JSON structure:

{
  "sourceLanguage": "detected language",
  "targetLanguage": "Khmer",
  "segments": [
    {
      "start": 0.0,
      "end": 3.5,
      "speaker": "female",
      "original": "original dialogue",
      "khmer": "Khmer translation"
    }
  ]
}

Do not include Markdown.
`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key
      },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            {
              fileData: {
                mimeType: active.mimeType || file.mimetype,
                fileUri: active.uri
              }
            }
          ]
        }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json"
        }
      }),
      signal: AbortSignal.timeout(600000)
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Gemini video analysis failed");
  }

  const result = data.candidates?.[0]?.content?.parts
    ?.map(p => p.text || "")
    .join("");

  if (!result) throw new Error("AI មិនបានបញ្ជូនលទ្ធផល");

  const parsed = JSON.parse(result);

  if (!Array.isArray(parsed.segments)) {
    throw new Error("AI returned invalid subtitle data");
  }

  return parsed;
}

async function processVideo(file) {
  const keys = getKeys();

  if (!keys.length) {
    throw new Error("សូមកំណត់ Gemini API Key នៅ Render");
  }

  let lastError;

  for (const key of keys) {
    try {
      return await analyzeVideo(file, key);
    } catch (error) {
      lastError = error;
      console.error("Video processing error:", error.message);
    }
  }

  throw lastError || new Error("All API keys failed");
}

async function translateWithAI(text) {
  const keys = getKeys();

  if (!keys.length) {
    throw new Error("សូមកំណត់ Gemini API Key");
  }

  let lastError;

  for (const key of keys) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: "Translate into natural Khmer. Preserve every sentence and order. Do not summarize.\n\n" + text
              }]
            }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 8192
            }
          }),
          signal: AbortSignal.timeout(120000)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        lastError = new Error(data.error?.message || "Gemini API Error");
        continue;
      }

      const result = data.candidates?.[0]?.content?.parts
        ?.map(p => p.text || "").join("");

      if (result) return result;

      throw new Error("AI មិនបានបញ្ជូនលទ្ធផល");

    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("API Keys ទាំងអស់មានបញ្ហា");
}

// Existing text translation API
app.post("/api/translate", async (req, res) => {
  try {
    const text = String(req.body?.text || "").trim();

    if (!text) {
      return res.status(400).json({
        error: "សូមបញ្ចូលអត្ថបទ"
      });
    }

    if (text.length > 30000) {
      return res.status(413).json({
        error: "អត្ថបទវែងពេក"
      });
    }

    const translation = await translateWithAI(text);

    res.json({
      ok: true,
      translation,
      lines: translation.split(/\r?\n/).filter(Boolean).length
    });

  } catch (error) {
    res.status(502).json({ error: error.message });
  }
});

// Automatic video analysis and Khmer translation
app.post("/api/video/translate", upload.single("video"), async (req, res) => {
  let file = req.file;

  try {
    if (!file) {
      return res.status(400).json({
        error: "សូមជ្រើសរើសវីដេអូជាមុន"
      });
    }

    if (!file.mimetype.startsWith("video/")) {
      return res.status(415).json({
        error: "សូមជ្រើសរើសឯកសារវីដេអូ"
      });
    }

    const result = await processVideo(file);

    res.json({
      ok: true,
      sourceLanguage: result.sourceLanguage,
      targetLanguage: "Khmer",
      segments: result.segments,
      totalLines: result.segments.length,
      message: "AI video translation completed"
    });

  } catch (error) {
    console.error(error);

    res.status(502).json({
      error: error.message
    });

  } finally {
    if (file?.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
  }
});

// Voice generation is a separate integration step
app.post("/api/voice", (req, res) => {
  res.status(501).json({
    ok: false,
    error: "Khmer AI voice provider has not been connected yet"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("TRANSLATE CAMBODIA 2027 running on " + PORT);
});
