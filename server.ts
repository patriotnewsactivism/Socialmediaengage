import express from "express";
import { createServer as createViteServer } from "vite";
import axios from "axios";
import * as cheerio from "cheerio";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import path from "path";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  app.post("/api/analyze", async (req, res) => {
    try {
      const { mode, url, rawText, templateRule, customTemplate } = req.body;
      let contentToAnalyze = "";

      if (mode === "url") {
        if (!url) return res.status(400).json({ error: "URL is required" });
        try {
          const response = await axios.get(url, {
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
              Accept:
                "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
              "Accept-Language": "en-US,en;q=0.5",
            },
            timeout: 10000,
          });
          const $ = cheerio.load(response.data);
          
          // Clean up noise
          $("script, style, noscript, iframe, img, svg, meta, link").remove();
          contentToAnalyze = $("body").text().replace(/\s+/g, " ").trim();

          if (!contentToAnalyze || contentToAnalyze.length < 50) {
            throw new Error("Content appears empty, likely blocked by a login wall.");
          }
        } catch (fetchError: any) {
          console.error("Fetch error:", fetchError.message);
          return res.status(422).json({
            error:
              "Failed to access the post. Facebook blocks automated requests (Login walls). Please use the 'Paste Text' tab instead to analyze comments.",
            details: fetchError.message,
          });
        }
      } else {
        if (!rawText)
          return res.status(400).json({ error: "Raw text is required in paste mode" });
        contentToAnalyze = rawText;
      }

      let templateDirective = "Generate a highly engaging, authentic, conversational response. The response should be designed to encourage further interaction (e.g., asking a follow-up question) and boost algorithmic engagement metrics.";
      
      if (templateRule === "appreciation") {
        templateDirective = "Express deep gratitude and appreciation. Ensure you mention [Topic] from their post. End with a warm, polite sign-off.";
      } else if (templateRule === "question") {
        templateDirective = "Acknowledge their point briefly, then immediately ask a compelling follow-up question related to [Topic] to keep them talking and boost algorithmic engagement.";
      } else if (templateRule === "professional") {
        templateDirective = "Use a formal, professional, and authoritative tone suitable for a brand or business account acknowledging their comment on [Topic].";
      } else if (templateRule === "short") {
        templateDirective = "Keep the reply extremely short, punchy, and use emojis. Maximum 1-2 sentences. Tone: energetic.";
      } else if (templateRule === "custom" && customTemplate) {
        templateDirective = `Use the exact structure defined in this custom template: "${customTemplate}". Replace any bracketed placeholders like [Name], [Topic], or [Insight] intelligently based on the original comment.`;
      }

      const prompt = `You are an expert social media manager. I am providing you with text scraped from a social media post (or raw pasted comments).
      Your goal is to increase the author's profile engagement by intelligently responding to favorable public comments.
      
      Instructions:
      1. Extract all the public comments made by users from the text.
      2. Determine if each comment is favorable/positive towards the post author.
      3. For the favorable comments, craft the suggestedResponse adhering strictly to this Template/Strategy Rule: 
         ${templateDirective}
      4. Personalize the response seamlessly. If the user has a name in the comment data, address them.
      5. Note: If the text is messy or contains UI elements (e.g., "Like", "Reply", timestamps), ignore the noise and just extract the actual comment text.

      Content to analyze:
      ${contentToAnalyze.substring(0, 30000)}
      `;

      const responseSchema: Schema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            originalComment: { type: Type.STRING },
            author: { type: Type.STRING },
            isFavorable: { type: Type.BOOLEAN },
            suggestedResponse: { type: Type.STRING },
          },
          required: ["originalComment", "author", "isFavorable", "suggestedResponse"],
        },
      };

      const completion = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          responseSchema: responseSchema,
        },
      });

      if (!completion.text) {
        throw new Error("Empty response from AI");
      }

      const resultJson = JSON.parse(completion.text);
      res.json({ success: true, comments: resultJson });
    } catch (error: any) {
      console.error("Analysis Error:", error);
      res.status(500).json({
        error: "Failed to analyze content using AI.",
        details: error.message,
      });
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
    // Production serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
