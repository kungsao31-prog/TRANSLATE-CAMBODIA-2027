
import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    app: "TRANSLATE CAMBODIA 2027",
    service: "independent-backend"
  });
});

// Gemini API Key Pool
function getKeys() {
  return [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3
  ].filter(Boolean);
}

async function translateWithAI(text) {
  const keys = getKeys();

  if (!keys.length) {
    throw new Error("សូមកំណត់ Gemini API Key នៅ Backend");
  }

  const model =
    process.env.GEMINI_MODEL || "gemini-2.5-flash";

  let lastError;

  for (const key of keys) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text:
                  "Translate all lines into natural Khmer. " +
                  "Preserve every sentence and original order. " +
                  "Do not summarize. Return Khmer only.\n\n" + text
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
        lastError = new Error(
          data.error?.message || "Gemini API Error"
        );

        if ([429, 500, 502, 503].includes(response.status)) {
          continue;
        }

        throw lastError;
      }

      const result =
        data.candidates?.[0]?.content?.parts
          ?.map(p => p.text || "")
          .join("") || "";

      if (!result) throw new Error("AI មិនបានបញ្ជូនលទ្ធផល");

      return result;

    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("API Keys ទាំងអស់មានបញ្ហា");
}

// Khmer Translation API
app.post("/api/translate", async (req, res) => {
  try {
    const text = String(req.body?.text || "").trim();

    if (!text) {
      return res.status(400).json({
        error: "សូមបញ្ចូលអត្ថបទជាមុន"
      });
    }

    if (text.length > 30000) {
      return res.status(413).json({
        error: "អត្ថបទវែងពេក សូមបែងចែកជាផ្នែក"
      });
    }

    const translation = await translateWithAI(text);

    res.json({
      ok: true,
      translation,
      lines: translation.split(/\r?\n/).filter(Boolean).length
    });

  } catch (error) {
    console.error(error.message);

    res.status(502).json({
      error: error.message
    });
  }
});

// Voice API - prepared for next development phase
app.post("/api/voice", (req, res) => {
  res.status(501).json({
    error: "ប្រព័ន្ធសំឡេង AI កំពុងរៀបចំ"
  });
});

const PORT = process.env.PORT || 10000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    "TRANSLATE CAMBODIA 2027 Backend running on " + PORT
  );
});
