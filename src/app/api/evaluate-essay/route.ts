import { type NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  const { question, answer } = await req.json()

  // Validate input
  if (!question || !answer) {
    return NextResponse.json({ error: "Question and answer are required" }, { status: 400 })
  }

  // Check if answer is too short (basic validation)
  if (answer.trim().length < 10) {
    return NextResponse.json({ isCorrect: false })
  }

  try {
    const prompt = `Evaluate this student's answer.
                    Question: ${question}
                    Answer: ${answer}
                    
                    Instructions:
                    - Respond with only "1" for correct, "0" for incorrect
                    - If the answer is 80% or more relevant to the question, mark it as correct
                    - Check that the answer length is appropriate for the question asked
                    - Consider partial credit for answers that show understanding
                    - Be lenient with minor grammatical errors or typos
                    
                    Response:`

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "mistralai/mistral-7b-instruct",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 10,
        temperature: 0.1,
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status}`)
    }

    const result = await response.json()
    const output = result.choices?.[0]?.message?.content?.trim()

    console.log("AI Evaluation - Question:", question.substring(0, 50) + "...")
    console.log("AI Evaluation - Answer:", answer.substring(0, 50) + "...")
    console.log("AI Evaluation - Result:", output)

    const isCorrect = output === "1" || output.includes("1")

    return NextResponse.json({ isCorrect })
  } catch (error) {
    console.error("AI evaluation error:", error)

    // Fallback: if AI evaluation fails, give benefit of doubt for non-empty answers
    const fallbackCorrect = answer.trim().length >= 20

    return NextResponse.json({
      isCorrect: fallbackCorrect,
      fallback: true,
    })
  }
}
