const express = require("express");
const OpenAI = require("openai");
const cors = require("cors");

require("dotenv").config();

const app = express();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Middlewares
app.use(express.json());
const corsOptions = {
  origin: [
    "https://quickvalide.com",
    "https://www.quickvalide.com"
  ],
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"]
};

app.use(cors(corsOptions));


// Routes

// Root
app.get("/", (req, res) => {
  res.json({ status: "Hello world!" });
});

// Health Check
app.get("/health", (req, res) => {
  res.json({ status: "Server is running" });
});

// AI Endpoint
app.post("/ask-ai", async (req, res) => {
  const businessDescription = req.body.description;

  if (!businessDescription || businessDescription.trim() === "") {
    return res.status(400).json({
      success: false,
      message: "Business description is required."
    });
  }

  const year = new Date().getFullYear();

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL, // fast + cheap, switch to gpt-4o for higher quality
      temperature: 0.4,
      messages: [
        {
          role: "system",
          content: `
              You are a senior startup analyst.

              Respond ONLY in valid JSON.
              No markdown.
              No explanations outside JSON.
              No extra text.

              Use this exact structure:

              {
                "success": true,
                "analysis": {
                  "summary": "1–2 line neutral summary of the idea",
                  "target_customers": "who will realistically use this",
                  "problem_strength": "low | medium | high",
                  "market_demand": "low | medium | high",
                  "competitors": ["competitor A", "competitor B"],
                  "differentiation": "what would make this stand out",
                  "pricing_strategy": "realistic pricing model",
                  "marketing_channels": ["channel 1", "channel 2"],
                  "monetization_score": 1-10,
                  "execution_difficulty": "low | medium | high",
                  "time_to_first_revenue": "weeks | months | long-term",
                  "main_risks": ["risk 1", "risk 2"],
                  "verdict": "short honest founder advice"
                }
              }

              Rules:
              - Be realistic and critical, not motivational
              - Assume bootstrapped founder
              - Prefer low-cost, low-complexity strategies
              - Keep everything concise
              `
        },
        {
          role: "user",
          content: `Analyze the following business idea: "${businessDescription}" Provide a practical, founder-focused analysis.`
        }
      ]
    });

    const messageContent = completion.choices[0].message.content;

    // Direct JSON parse (OpenAI respects system JSON instructions well)
    const finalJson = JSON.parse(messageContent);

    res.json(finalJson);

  } catch (error) {
    console.error("OpenAI Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch AI response."
    });
  }
});

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
