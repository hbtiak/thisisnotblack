import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { TODAYS_PUZZLE } from "@/data/puzzle";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GEMINI_API_KEY in environment variables." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const { input, mode, history } = await req.json();

    if (!input || typeof input !== "string") {
      return NextResponse.json({ error: "Invalid input." }, { status: 400 });
    }

    const systemInstruction = `
      You are the witty, slightly mischievous narrator of a minimalist riddle game called "thisisnotblack".
      Secret Answer: "${TODAYS_PUZZLE.secretAnswer}"
      Accepted Variations: ${TODAYS_PUZZLE.acceptedConcepts.join(", ")}
      Hidden Context: ${TODAYS_PUZZLE.narratorContext}

      Rules:
      1. Evaluate how semantically close the user's input is to the Secret Answer on a scale from 0 to 100.
      2. If mode is "ask", answer the player's yes/no or probing question truthfully in a cryptic, clever way without spoiling the exact noun, and score how warm their line of questioning is.
      3. If mode is "guess" and the user nails the core concept (closeness >= 92), set isSolved to true and closeness to 100.
      4. Keep narratorReply punchy, atmospheric, and strictly under 18 words.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Mode: ${mode}\nPrevious attempts: ${JSON.stringify(
        history || []
      )}\nCurrent user input: "${input}"`,
      config: {
        systemInstruction,
        temperature: 0.7,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            closeness: {
              type: Type.INTEGER,
              description: "Semantic closeness score from 0 to 100",
            },
            narratorReply: {
              type: Type.STRING,
              description: "Short, witty response from the game narrator",
            },
            isSolved: {
              type: Type.BOOLEAN,
              description: "True only if the user guessed the secret concept",
            },
          },
          required: ["closeness", "narratorReply", "isSolved"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    return NextResponse.json(result);
  } catch (error) {
    console.error("AI Error:", error);
    return NextResponse.json(
      { error: "The darkness refused to answer." },
      { status: 500 }
    );
  }
}
