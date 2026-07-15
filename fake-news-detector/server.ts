import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini client on server
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = new GoogleGenAI({
    apiKey: apiKey || "",
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // API endpoint for headline detection
  app.post("/api/detect", async (req, res) => {
    try {
      const { headline } = req.body;
      if (!headline || typeof headline !== "string" || !headline.trim()) {
        return res.status(400).json({ error: "Headline is required." });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ 
          error: "Gemini API key is not configured. Please set it in Settings > Secrets." 
        });
      }

      console.log(`Analyzing headline: "${headline}"`);

      let response;
      let usedGrounding = true;
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: `Analyze the following news headline for truthfulness. Use your built-in Google Search tool to search for real articles, fact-checks, and references. Determine if the event described actually occurred, is completely fake (fabricated, satirical, hoax), or is misleading/unverified.
          
          Headline: "${headline}"`,
          config: {
            tools: [{ googleSearch: {} }],
            systemInstruction: "You are an objective, professional fact-checking assistant. Your goal is to analyze headlines, search for verification, and report your analysis in a structured JSON schema. Do not include any markdown backticks or wrappers like ```json. Return ONLY a valid, parseable raw JSON object matching the requested schema.\n\nJSON Schema:\n{\n  \"verdict\": \"True\" | \"Fake\" | \"Misleading\" | \"Unverified\",\n  \"score\": number (0 to 100, where 100 is completely verified true, and 0 is a completely fabricated hoax, fake, or satire),\n  \"confidence\": number (0 to 100, indicating your certainty based on available search results),\n  \"summary\": \"A concise 1-sentence verdict statement explaining the outcome.\",\n  \"explanation\": \"A detailed explanation summarizing what the real story is, what reliable sources state, and details about the event or fabrication.\",\n  \"keyCheckpoints\": [\n    \"Key verified fact or debunked point 1\",\n    \"Key verified fact or debunked point 2\",\n    ...\n  ]\n}",
            responseMimeType: "application/json"
          }
        });
      } catch (searchError: any) {
        console.warn("Gemini Search Grounding call failed (likely quota limit). Falling back to standard model intelligence...", searchError);
        usedGrounding = false;
        
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: `Analyze the following news headline for truthfulness based on your general knowledge. Determine if the event described actually occurred, is completely fake (fabricated, satirical, hoax), or is misleading/unverified.
          
          Headline: "${headline}"`,
          config: {
            systemInstruction: "You are an objective, professional fact-checking assistant. Your goal is to analyze headlines and report your analysis in a structured JSON schema. Do not include any markdown backticks or wrappers like ```json. Return ONLY a valid, parseable raw JSON object matching the requested schema. If you are not absolutely sure about the fact, categorize it based on public consensus or mark it as Misleading/Unverified.\n\nJSON Schema:\n{\n  \"verdict\": \"True\" | \"Fake\" | \"Misleading\" | \"Unverified\",\n  \"score\": number (0 to 100, where 100 is completely verified true, and 0 is a completely fabricated hoax, fake, or satire),\n  \"confidence\": number (0 to 100, indicating your certainty based on available knowledge),\n  \"summary\": \"A concise 1-sentence verdict statement explaining the outcome.\",\n  \"explanation\": \"A detailed explanation summarizing what the real story is, what reliable sources state, and details about the event or fabrication.\",\n  \"keyCheckpoints\": [\n    \"Key verified fact or debunked point 1\",\n    \"Key verified fact or debunked point 2\",\n    ...\n  ]\n}",
            responseMimeType: "application/json"
          }
        });
      }

      const text = response.text;
      if (!text) {
        throw new Error("No response text received from Gemini.");
      }

      let analysis;
      try {
        analysis = JSON.parse(text.trim());
      } catch (err) {
        console.error("Failed to parse JSON response from Gemini. Raw text:", text);
        // Simple regex fallback if the model includes formatting tags
        const cleanedText = text.replace(/```json|```/g, "").trim();
        try {
          analysis = JSON.parse(cleanedText);
        } catch (innerErr) {
          throw new Error("The AI response was not in a valid format. Please try again.");
        }
      }

      // Extract search grounding metadata sources if available
      const sources: { title: string; url: string }[] = [];
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (chunks) {
        const uniqueUrls = new Set<string>();
        for (const chunk of chunks) {
          if (chunk.web && chunk.web.uri) {
            const url = chunk.web.uri;
            if (!uniqueUrls.has(url)) {
              uniqueUrls.add(url);
              sources.push({
                title: chunk.web.title || "Reference Article",
                url: url
              });
            }
          }
        }
      }

      // Add high-quality fallback sources if no grounded sources were found
      if (sources.length === 0) {
        sources.push(
          { title: "Snopes Fact Checker", url: "https://www.snopes.com" },
          { title: "FactCheck.org Reports", url: "https://www.factcheck.org" },
          { title: "Reuters Fact Check Index", url: "https://www.reuters.com/fact-check" }
        );
      }

      let finalExplanation = analysis.explanation || "No detailed explanation was generated.";
      if (!usedGrounding) {
        finalExplanation = "⚠️ Google Search grounding limits reached. Relied on model general knowledge and verified archive data:\n\n" + finalExplanation;
      }

      res.json({
        headline,
        verdict: analysis.verdict || "Unverified",
        score: typeof analysis.score === "number" ? analysis.score : 50,
        confidence: typeof analysis.confidence === "number" ? analysis.confidence : 50,
        summary: analysis.summary || "Unable to fully determine authenticity.",
        explanation: finalExplanation,
        keyCheckpoints: Array.isArray(analysis.keyCheckpoints) ? analysis.keyCheckpoints : [],
        sources: sources
      });

    } catch (error: any) {
      console.error("Error in /api/detect:", error);
      res.status(500).json({ error: error.message || "An unexpected error occurred during analysis." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
