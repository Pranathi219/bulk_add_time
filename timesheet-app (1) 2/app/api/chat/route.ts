import { type NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  try {
    const { message, context } = await req.json()
    console.log("🔥 API Route - Received message:", message)
    console.log("📋 API Route - Context:", JSON.stringify(context, null, 2))

    // Check if we have the OpenAI API key from environment variables
    const openaiApiKey = process.env.OPENAI_API_KEY
    if (!openaiApiKey) {
      console.error("❌ No OpenAI API key found in environment variables")
      return NextResponse.json(
        {
          error: "OpenAI API key not configured. Please set OPENAI_API_KEY in your environment variables.",
        },
        { status: 500 },
      )
    }

    console.log("✅ Using OpenAI API key from environment:", openaiApiKey.substring(0, 20) + "...")

    const systemPrompt = `You are Your AI Assistant, a timesheet assistant. Your job is to parse natural language time entries and convert them to structured data.

Context: ${JSON.stringify(context, null, 2)}

Parse the user's message and extract time entries. Return a JSON response with this EXACT structure:

For HOURS mode:
{
  "type": "hours",
  "entries": [
    {
      "date": "2024-01-15",
      "regularHours": 8,
      "breaks": 1,
      "description": "Regular workday"
    }
  ],
  "confidence": 0.95,
  "interpretation": "Added 8 hours with 1 hour break on Monday"
}

For SHIFTS mode:
{
  "type": "shifts", 
  "entries": [
    {
      "date": "2024-01-15",
      "startTime": "09:00",
      "endTime": "17:00", 
      "breakDuration": 1,
      "description": "Morning shift"
    }
  ],
  "confidence": 0.95,
  "interpretation": "Added 9am to 5pm shift with 1 hour break on Monday"
}

CRITICAL RULES:
- Always use ISO date format (YYYY-MM-DD) from the context dates
- Use 24-hour time format (HH:MM) for shifts
- Map day names to actual dates from the context timesheet entries
- If no break is mentioned, default to 0 for breaks/breakDuration
- Set confidence to 0.9 or higher for clear requests
- Handle ranges like "Monday to Friday" by creating entries for each day
- Handle phrases like "skip Wednesday" by setting hours to 0 for Wednesday
- Be flexible with time formats (9am = "09:00", 5pm = "17:00", etc.)
- Use the timesheet's entryMode to determine if you should return "hours" or "shifts" type

Examples based on context:
- "8 hours on Monday" → Find Monday's date from context, set regularHours: 8
- "9am to 5pm Monday" → Find Monday's date, set startTime: "09:00", endTime: "17:00"
- "Monday to Friday 8h each" → Create entries for each weekday with 8 hours
- "Skip Tuesday" → Set regularHours: 0 for Tuesday's date

IMPORTANT: Return ONLY valid JSON. Do not include any explanatory text before or after the JSON.`

    console.log("🤖 Making OpenAI API call...")

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: message,
          },
        ],
        temperature: 0.1,
        max_tokens: 1500,
      }),
    })

    console.log("📡 OpenAI Response status:", response.status)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("❌ OpenAI API error:", response.status, errorData)

      if (response.status === 401) {
        return NextResponse.json(
          {
            error: "Invalid OpenAI API key. Please check your OPENAI_API_KEY environment variable.",
            details: errorData,
          },
          { status: 401 },
        )
      }

      if (response.status === 429) {
        return NextResponse.json(
          {
            error: "OpenAI API rate limit exceeded. Please try again later.",
            details: errorData,
          },
          { status: 429 },
        )
      }

      return NextResponse.json(
        {
          error: `OpenAI API error: ${response.status}`,
          details: errorData,
        },
        { status: response.status },
      )
    }

    const data = await response.json()
    console.log("✅ OpenAI API response received:", data)

    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error("❌ Invalid OpenAI response structure:", data)
      return NextResponse.json(
        {
          error: "Invalid response from OpenAI API",
          responseData: data,
        },
        { status: 500 },
      )
    }

    const aiResponse = data.choices[0].message.content
    console.log("🎯 Raw AI response:", aiResponse)

    // Try to extract and parse JSON from the response
    let parsedResponse
    try {
      // First, try to parse the response directly
      parsedResponse = JSON.parse(aiResponse)
      console.log("✅ Direct JSON parse successful")
    } catch (error) {
      console.log("⚠️ Direct parse failed, trying to extract JSON...")
      // If that fails, try to extract JSON from within the response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        try {
          parsedResponse = JSON.parse(jsonMatch[0])
          console.log("✅ Extracted JSON parse successful")
        } catch (innerError) {
          console.error("❌ Failed to parse extracted JSON:", innerError)
          return NextResponse.json(
            {
              error: "AI returned invalid JSON format",
              rawResponse: aiResponse,
              parseError: innerError.message,
            },
            { status: 500 },
          )
        }
      } else {
        console.error("❌ No JSON found in AI response:", aiResponse)
        return NextResponse.json(
          {
            error: "AI did not return valid JSON",
            rawResponse: aiResponse,
          },
          { status: 500 },
        )
      }
    }

    // Validate the response structure
    if (!parsedResponse.type || !parsedResponse.entries || !Array.isArray(parsedResponse.entries)) {
      console.error("❌ Invalid response structure:", parsedResponse)
      return NextResponse.json(
        {
          error: "AI returned invalid response structure",
          parsedResponse,
          expectedFields: ["type", "entries", "confidence", "interpretation"],
        },
        { status: 500 },
      )
    }

    // Ensure confidence is set
    if (typeof parsedResponse.confidence !== "number") {
      parsedResponse.confidence = 0.8
      console.log("⚠️ Set default confidence to 0.8")
    }

    // Ensure interpretation is set
    if (!parsedResponse.interpretation) {
      parsedResponse.interpretation = "Time entries processed"
      console.log("⚠️ Set default interpretation")
    }

    console.log("🎉 Successfully parsed AI response:", parsedResponse)
    return NextResponse.json(parsedResponse)
  } catch (error) {
    console.error("💥 API route error:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error.message,
        stack: error.stack,
      },
      { status: 500 },
    )
  }
}
