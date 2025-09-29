"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { X, Send, Bot, User, Mic, MicOff, Sparkles } from "lucide-react"
import type { Shift, Contractor, Timesheet } from "../types/timesheet"
import { formatWeekRange } from "../utils/dateUtils"

interface ChatModalProps {
  isOpen: boolean
  onClose: () => void
  contractors: Contractor[]
  timesheets: Timesheet[]
  onUpdateEntries: (updates: { date: string; regularHours: number; breaks: number }[]) => void
  onAddShift: (date: string, shift: Omit<Shift, "id">) => void
  onUpdateShift: (date: string, shiftId: string, shift: Partial<Shift>) => void
  onRemoveShift: (date: string, shiftId: string) => void
  onTimesheetSelectedFromChat: (timesheet: Timesheet) => void
  initialTimesheet?: Timesheet | null
  initialSelectedContractor?: Contractor | null
  onBulkUpdateEntries: (
    timesheetIds: string[],
    updates: { date: string; regularHours: number; breaks: number }[],
  ) => void
  onBulkAddShift: (timesheetIds: string[], date: string, shift: Omit<Shift, "id">) => void
}

interface ChatMessage {
  id: string
  type: "user" | "assistant"
  content: string
  timestamp: Date
}

type ChatState =
  | "initial-choice"
  | "contractor-selection"
  | "timesheet-selection"
  | "time-entry"
  | "multi-contractor-selection"
  | "multi-timesheet-selection"
  | "multi-time-entry"

declare global {
  interface Window {
    webkitSpeechRecognition: any
    SpeechRecognition: any
  }
}

export const ChatModal: React.FC<ChatModalProps> = ({
  isOpen,
  onClose,
  contractors,
  timesheets,
  onUpdateEntries,
  onAddShift,
  onUpdateShift,
  onRemoveShift,
  onTimesheetSelectedFromChat,
  initialTimesheet,
  initialSelectedContractor,
  onBulkUpdateEntries,
  onBulkAddShift,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [isVoiceSupported, setIsVoiceSupported] = useState(false)
  const [chatState, setChatState] = useState<ChatState>("initial-choice")
  const [selectedContractor, setSelectedContractor] = useState<Contractor | null>(null)
  const [selectedTimesheetId, setSelectedTimesheetId] = useState<string | null>(null)
  const [selectedContractorsForBulk, setSelectedContractorsForBulk] = useState<Contractor[]>([])
  const [selectedTimesheetsForBulk, setSelectedTimesheetsForBulk] = useState<Timesheet[]>([])
  const [referenceTimesheet, setReferenceTimesheet] = useState<Timesheet | null>(null)
  const [currentFact, setCurrentFact] = useState<string>("")
  const [useAI, setUseAI] = useState(true) // Toggle for AI processing
  // const [isGroupSelectionMode, setIsGroupSelectionMode] = useState(false) // New state for group selection mode

  const randomFacts = [
    "Did you know a group of owls is called a parliament?",
    "The shortest war in history lasted only 38 to 45 minutes!",
    "Honey never spoils. Archaeologists have found pots of honey in ancient Egyptian tombs that are over 3,000 years old and still edible.",
    "A single cloud can weigh more than 1 million pounds.",
    "The average person walks the equivalent of three times around the world in a lifetime.",
    "Bananas are berries, but strawberries aren't.",
    "The human brain weighs about 3 pounds but uses 20% of the body's oxygen and calories.",
    "There are more possible iterations of a game of chess than there are atoms in the known universe.",
    "A 'jiffy' is an actual unit of time: 1/100th of a second.",
    "The Great Wall of China is not visible from space with the naked eye.",
  ]

  const currentModalTimesheet = selectedTimesheetId ? timesheets.find((ts) => ts.id === selectedTimesheetId) : null

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<any | null>(null)

  // Initialize welcome message and chat state based on initial context
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      if (initialTimesheet) {
        const contractor = contractors.find((c) => c.id === initialTimesheet.contractorId)
        setSelectedContractor(contractor || null)
        setSelectedTimesheetId(initialTimesheet.id)
        setChatState("time-entry")

        const period = formatWeekRange(initialTimesheet.weekStart, initialTimesheet.weekEnd)
        let timeEntryExamples = ""
        if (initialTimesheet.entryMode === "hours") {
          timeEntryExamples = `**For Hours:**\n• "5 hours on Thursday"\n• "8h every day from Monday to Friday"\n• "Monday 6h, Tuesday 4h, skip Wednesday"`
        } else {
          timeEntryExamples = `**For Shifts:**\n• "9am to 5pm shift on Monday with 1 hour break"\n• "Monday and Tuesday 8 to 4 with 30 minute break"`
        }

        const welcomeMessage = `Hello! I'm Your AI Assistant for timesheet management. ✨
You're currently working on the timesheet for **${period}** (${contractor?.name || "Unknown Contractor"}).

**Current Status:** ${initialTimesheet.status}
**Hours Logged:** ${initialTimesheet.totalRegularHours}h
**Entry Mode:** ${initialTimesheet.entryMode === "hours" ? "Hours" : "Shifts"}

I can understand natural language! Here are some examples:

${timeEntryExamples}

What time would you like to log?`

        addMessage("assistant", welcomeMessage, 2500)
      } else if (initialSelectedContractor) {
        setSelectedContractor(initialSelectedContractor)
        setChatState("timesheet-selection")

        const welcomeMessage = `Hello! I'm Your AI Assistant for timesheet management. ✨
You've selected **${initialSelectedContractor.name}** from ${initialSelectedContractor.department}. Loading their timesheets...`

        addMessage("assistant", welcomeMessage, 2500)
        showTimesheetList(initialSelectedContractor)
      } else {
        setChatState("initial-choice")
        addMessage(
          "assistant",
          `Hello! I'm Your AI Assistant for timesheet management. ✨
Would you like to add time for a **single contractor** or **multiple contractors**?`,
          2500,
        )
      }
    }
  }, [isOpen, initialTimesheet, initialSelectedContractor, contractors, messages.length])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    })
  }
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (isOpen && inputRef.current) inputRef.current.focus()
  }, [isOpen])

  // Initialize speech recognition
  useEffect(() => {
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      setIsVoiceSupported(true)
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      recognitionRef.current = new SpeechRecognition()

      if (recognitionRef.current) {
        recognitionRef.current.continuous = false
        recognitionRef.current.interimResults = false
        recognitionRef.current.lang = "en-US"

        recognitionRef.current.onstart = () => {
          setIsListening(true)
        }

        recognitionRef.current.onresult = (event) => {
          const transcript = event.results[0][0].transcript
          setInputValue((prev) => prev + (prev ? " " : "") + transcript)
        }

        recognitionRef.current.onend = () => {
          setIsListening(false)
        }

        recognitionRef.current.onerror = (event) => {
          console.error("Speech recognition error:", event.error)
          setIsListening(false)
        }
      }

      return () => {
        if (recognitionRef.current) recognitionRef.current.stop()
      }
    }
  }, [])

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) return

    if (isListening) recognitionRef.current.stop()
    else {
      recognitionRef.current.start()
    }
  }

  const addMessage = (type: "user" | "assistant", content: string, delayMs = 0) => {
    const processedContent = content.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")

    if (delayMs > 0 && type === "assistant") {
      setIsProcessing(true)
      setCurrentFact(randomFacts[Math.floor(Math.random() * randomFacts.length)])

      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            type,
            content: processedContent,
            timestamp: new Date(),
          },
        ])
        setIsProcessing(false)
        setCurrentFact("")
      }, delayMs)
    } else {
      const newMessage: ChatMessage = {
        id: Date.now().toString(),
        type,
        content: processedContent,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, newMessage])
    }
  }

  // AI-powered natural language processing
  const processWithAI = async (
    input: string,
    timesheet: Timesheet,
  ): Promise<{
    type: "hours" | "shifts"
    entries: any[]
    confidence: number
    interpretation: string
  } | null> => {
    try {
      console.log("🤖 Processing with AI:", input)

      const context = {
        timesheet: {
          id: timesheet.id,
          contractorName: timesheet.contractorName,
          weekStart: timesheet.weekStart,
          weekEnd: timesheet.weekEnd,
          entryMode: timesheet.entryMode,
          entries: timesheet.entries.map((entry) => ({
            date: entry.date,
            dayName: new Date(entry.date).toLocaleDateString("en-US", { weekday: "long" }),
            regularHours: entry.regularHours,
            breaks: entry.breaks,
          })),
        },
      }

      console.log("📋 Context sent to AI:", JSON.stringify(context, null, 2))

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: input,
          context,
        }),
      })

      console.log("📡 API Response status:", response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.error("❌ API error response:", errorText)

        try {
          const errorData = JSON.parse(errorText)
          console.error("❌ Parsed error:", errorData)

          if (response.status === 401) {
            addMessage(
              "assistant",
              "⚠️ OpenAI API key is not configured properly. Please check your environment variables.",
              1000,
            )
          } else if (response.status === 429) {
            addMessage("assistant", "⚠️ OpenAI API rate limit exceeded. Please try again in a moment.", 1000)
          } else {
            addMessage("assistant", `⚠️ AI processing error: ${errorData.error || "Unknown error"}`, 1000)
          }
        } catch (parseError) {
          addMessage("assistant", "⚠️ There was an error processing your request. Please try again.", 1000)
        }

        return null
      }

      const result = await response.json()
      console.log("✅ AI processed result:", result)

      // Validate the result has the expected structure
      if (!result.type || !result.entries || !Array.isArray(result.entries)) {
        console.error("❌ Invalid AI result structure:", result)
        addMessage("assistant", "⚠️ AI returned an invalid response format. Please try rephrasing your request.", 1000)
        return null
      }

      // Ensure confidence is a number
      if (typeof result.confidence !== "number") {
        result.confidence = 0.8
      }

      console.log("🎯 Final AI result:", result)
      return result
    } catch (error) {
      console.error("❌ Failed to process with AI:", error)
      addMessage(
        "assistant",
        "⚠️ Network error while processing your request. Please check your connection and try again.",
        1000,
      )
      return null
    }
  }

  const renderChoiceButtons = () => {
    if (chatState !== "initial-choice") return null

    return (
      <div className="flex gap-3 justify-center mb-4">
        <button
          onClick={() => {
            addMessage("user", "Single contractor")
            setChatState("contractor-selection")
            showContractorList()
          }}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg"
        >
          Single Contractor
        </button>
        <button
          onClick={() => {
            addMessage("user", "Multiple contractors")
            setChatState("multi-contractor-selection")
            showContractorList()
          }}
          className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors shadow-lg"
        >
          Multiple Contractors
        </button>
      </div>
    )
  }

  const showContractorList = () => {
    const contractorList = contractors
      .map(
        (contractor, index) => `${index + 1}. **${contractor.name}** - ${contractor.department} (${contractor.status})`,
      )
      .join("\n")

    addMessage(
      "assistant",
      `Here are the available contractors:\n\n${contractorList}\n\nTo select, please type the contractor number (e.g., "1") or their name (e.g., "John Smith").`,
      2500,
    )
  }

  const showTimesheetList = (contractor: Contractor) => {
    const contractorTimesheets = timesheets.filter(
      (ts) => ts.contractorId === contractor.id && ts.status !== "Approved",
    )

    if (contractorTimesheets.length === 0) {
      addMessage(
        "assistant",
        `There are no open timesheets for **${contractor.name}**. All their timesheets might be approved, or none have been created yet.\n\nWould you like to choose a different contractor? (Type "back" or "choose contractor")`,
        2500,
      )
      return
    }

    const timesheetList = contractorTimesheets
      .map((timesheet, index) => {
        const period = formatWeekRange(timesheet.weekStart, timesheet.weekEnd)
        const statusEmoji = timesheet.status === "Open" ? "📝" : "📋"
        return `${index + 1}. ${statusEmoji} **${period}** (${timesheet.status}) - ${timesheet.totalRegularHours}h logged (${timesheet.entryMode})`
      })
      .join("\n")

    addMessage(
      "assistant",
      `Here are the available timesheets for **${contractor.name}**:\n\n${timesheetList}\n\nTo select, please type the timesheet number (e.g., "1").`,
      2500,
    )
  }

  const showMultiTimesheetList = (selectedContractors: Contractor[]) => {
    const allOpenTimesheets = timesheets.filter(
      (ts) => selectedContractors.some((c) => c.id === ts.contractorId) && ts.status !== "Approved",
    )

    if (allOpenTimesheets.length === 0) {
      addMessage(
        "assistant",
        `There are no open timesheets for the selected contractors. All their timesheets might be approved, or none have been created yet.\n\nWould you like to choose different contractors? (Type "back" or "choose contractors")`,
        2500,
      )
      return
    }

    const groupedTimesheets = new Map<string, Timesheet[]>()
    allOpenTimesheets.forEach((ts) => {
      const key = `${ts.weekStart}|${ts.weekEnd}|${ts.entryMode}`
      if (!groupedTimesheets.has(key)) {
        groupedTimesheets.set(key, [])
      }
      groupedTimesheets.get(key)?.push(ts)
    })

    let message = `Here are the available timesheets grouped by period and entry mode:\n\n`

    Array.from(groupedTimesheets.entries()).forEach(([key, group], groupIndex) => {
      const [weekStart, weekEnd, entryMode] = key.split("|")
      const period = formatWeekRange(weekStart, weekEnd)
      const modeDisplay = entryMode === "hours" ? "Hours" : "Shifts"
      const contractorNames = Array.from(new Set(group.map((ts) => ts.contractorName))).join(", ")

      message += `📅 **Group ${groupIndex + 1}: ${period} (${modeDisplay} mode)**\n`
      message += `   ${group.length} timesheet(s) from: ${contractorNames}\n\n`
    })

    message += `**To select a group, type the group number (e.g., "Group 1" or just "1"):**`

    addMessage("assistant", message, 2500)
  }

  // const renderGroupButtons = () => {
  //   if (chatState !== "multi-timesheet-selection" || !isGroupSelectionMode) return null

  //   const allOpenTimesheets = timesheets.filter(
  //     (ts) => selectedContractorsForBulk.some((c) => c.id === ts.contractorId) && ts.status !== "Approved",
  //   )

  //   const groupedTimesheets = new Map<string, Timesheet[]>()
  //   allOpenTimesheets.forEach((ts) => {
  //     const key = `${ts.weekStart}|${ts.weekEnd}|${ts.entryMode}`
  //     if (!groupedTimesheets.has(key)) {
  //       groupedTimesheets.set(key, [])
  //     }
  //     groupedTimesheets.get(key)?.push(ts)
  //   })

  //   return (
  //     <div className="flex flex-col gap-3 mb-4">
  //       {Array.from(groupedTimesheets.entries()).map(([key, group], groupIndex) => {
  //         const [weekStart, weekEnd, entryMode] = key.split("|")
  //         const period = formatWeekRange(weekStart, weekEnd)
  //         const modeDisplay = entryMode === "hours" ? "Hours" : "Shifts"
  //         const contractorNames = Array.from(new Set(group.map((ts) => ts.contractorName))).join(", ")

  //         return (
  //           <button
  //             key={key}
  //             onClick={() => {
  //               addMessage("user", `Group ${groupIndex + 1}: ${period} (${modeDisplay})`)
  //               setSelectedTimesheetsForBulk(group)
  //               setReferenceTimesheet(group[0])
  //               setIsGroupSelectionMode(false)
  //               setChatState("multi-time-entry")

  //               let timeEntryExamples = ""
  //               if (group[0].entryMode === "hours") {
  //                 timeEntryExamples = `**For Hours:**\n• "5 hours on Thursday"\n• "8h every day from Monday to Friday"\n• "Monday 6h, Tuesday 4h, skip Wednesday"`
  //               } else {
  //                 timeEntryExamples = `**For Shifts:**\n• "9am to 5pm shift on Monday with 1 hour break"\n• "Monday and Tuesday 8 to 4 with 30 minute break"`
  //               }

  //               const confirmationMessage = `You've selected **Group ${groupIndex + 1}** with **${group.length} timesheet(s)** for the period **${period}** in **${modeDisplay}** mode.\n\nContractors: **${contractorNames}**\n\nI can understand natural language! Here are some examples:\n\n${timeEntryExamples}\n\nWhat time would you like to log?`

  //               addMessage("assistant", confirmationMessage, 2500)
  //             }}
  //             className="flex flex-col items-start gap-2 px-6 py-4 bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200 rounded-xl hover:from-blue-100 hover:to-purple-100 hover:border-blue-300 transition-all duration-200 shadow-sm hover:shadow-md"
  //           >
  //             <div className="flex items-center gap-2">
  //               <span className="text-lg font-bold text-blue-600">Group {groupIndex + 1}</span>
  //               <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full font-medium">
  //                 {group.length} timesheet{group.length > 1 ? "s" : ""}
  //               </span>
  //             </div>
  //             <div className="text-sm font-medium text-gray-800">{period}</div>
  //             <div className="text-xs text-gray-600">
  //               {modeDisplay} mode • {contractorNames}
  //             </div>
  //           </button>
  //         )
  //       })}
  //     </div>
  //   )
  // }

  const handleContractorSelection = (input: string): Contractor | null => {
    const normalizedInput = input.toLowerCase().trim()

    const numberMatch = normalizedInput.match(/(\d+)/)
    if (numberMatch) {
      const index = Number.parseInt(numberMatch[1]) - 1
      if (index >= 0 && index < contractors.length) return contractors[index]
    }

    const contractor = contractors.find(
      (c) => c.name.toLowerCase().includes(normalizedInput) || normalizedInput.includes(c.name.toLowerCase()),
    )

    return contractor || null
  }

  const handleMultiContractorSelection = (input: string): Contractor[] => {
    const normalizedInput = input.toLowerCase().trim()
    const selected: Contractor[] = []
    const parts = normalizedInput
      .split(",")
      .map((p) => p.trim())
      .filter((p) => p.length > 0)

    parts.forEach((part) => {
      const contractor = handleContractorSelection(part)
      if (contractor && !selected.some((c) => c.id === contractor.id)) {
        selected.push(contractor)
      }
    })
    return selected
  }

  const handleTimesheetSelection = (input: string): Timesheet | null => {
    if (!selectedContractor) return null

    const contractorTimesheets = timesheets.filter(
      (ts) => ts.contractorId === selectedContractor.id && ts.status !== "Approved",
    )

    const normalizedInput = input.toLowerCase().trim()

    const numberMatch = normalizedInput.match(/(\d+)/)
    if (numberMatch) {
      const index = Number.parseInt(numberMatch[1]) - 1
      if (index >= 0 && index < contractorTimesheets.length) return contractorTimesheets[index]
    }

    return null
  }

  const handleMultiTimesheetSelection = (
    input: string,
  ): { valid: Timesheet[]; rejected: { timesheet: Timesheet; reason: string }[] } => {
    const normalizedInput = input.toLowerCase().trim()

    // Check if user is selecting a group
    const groupMatch = normalizedInput.match(/(?:group\s*)?(\d+)/)
    if (groupMatch) {
      const groupNumber = Number.parseInt(groupMatch[1]) - 1

      const allOpenTimesheets = timesheets.filter(
        (ts) => selectedContractorsForBulk.some((c) => c.id === ts.contractorId) && ts.status !== "Approved",
      )

      const groupedTimesheets = new Map<string, Timesheet[]>()
      allOpenTimesheets.forEach((ts) => {
        const key = `${ts.weekStart}|${ts.weekEnd}|${ts.entryMode}`
        if (!groupedTimesheets.has(key)) {
          groupedTimesheets.set(key, [])
        }
        groupedTimesheets.get(key)?.push(ts)
      })

      const groups = Array.from(groupedTimesheets.values())
      if (groupNumber >= 0 && groupNumber < groups.length) {
        setReferenceTimesheet(groups[groupNumber][0]) // Set reference timesheet for the first in the group
        return { valid: groups[groupNumber], rejected: [] }
      }
    }

    // Original individual timesheet selection logic
    const parts = normalizedInput
      .split(",")
      .map((p) => p.trim())
      .filter((p) => p.length > 0)

    const allAvailableTimesheets = timesheets.filter(
      (ts) => selectedContractorsForBulk.some((c) => c.id === ts.contractorId) && ts.status !== "Approved",
    )

    let firstSelected: Timesheet | null = null
    const validTimesheets: Timesheet[] = []
    const rejectedTimesheets: { timesheet: Timesheet; reason: string }[] = []

    parts.forEach((part) => {
      const numberMatch = part.match(/(\d+)/)
      if (numberMatch) {
        const index = Number.parseInt(numberMatch[1]) - 1
        if (index >= 0 && index < allAvailableTimesheets.length) {
          const currentTimesheet = allAvailableTimesheets[index]

          if (!firstSelected) {
            firstSelected = currentTimesheet
            validTimesheets.push(currentTimesheet)
          } else {
            if (
              currentTimesheet.weekStart === firstSelected.weekStart &&
              currentTimesheet.weekEnd === firstSelected.weekEnd &&
              currentTimesheet.entryMode === firstSelected.entryMode
            ) {
              validTimesheets.push(currentTimesheet)
            } else {
              let reason = ""
              if (
                currentTimesheet.weekStart !== firstSelected.weekStart ||
                currentTimesheet.weekEnd !== firstSelected.weekEnd
              ) {
                reason += "Period mismatch. "
              }
              if (currentTimesheet.entryMode !== firstSelected.entryMode) {
                reason += "Entry mode mismatch. "
              }
              rejectedTimesheets.push({ timesheet: currentTimesheet, reason: reason.trim() })
            }
          }
        }
      }
    })

    setReferenceTimesheet(firstSelected)
    return { valid: validTimesheets, rejected: rejectedTimesheets }
  }

  const resetChatState = () => {
    setInputValue("")
    setIsProcessing(false)
    setIsListening(false)
    setSelectedContractor(null)
    setSelectedTimesheetId(null)
    setSelectedContractorsForBulk([])
    setSelectedTimesheetsForBulk([])
    setReferenceTimesheet(null)
    setChatState("initial-choice")
    // setIsGroupSelectionMode(false) // Reset group selection mode

    addMessage(
      "assistant",
      `Ready for your next task! Would you like to add time for a **single contractor** or **multiple contractors**?`,
      1000,
    )
  }

  const handleBackToContractors = () => {
    setChatState("contractor-selection")
    setSelectedContractor(null)
    setSelectedTimesheetId(null)
    showContractorList()
  }

  const handleBackToTimesheets = () => {
    if (selectedContractor) {
      setChatState("timesheet-selection")
      setSelectedTimesheetId(null)
      showTimesheetList(selectedContractor)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || isProcessing) return

    const userMessage = inputValue.trim()
    addMessage("user", userMessage)
    setInputValue("")

    try {
      if (chatState === "contractor-selection") {
        if (userMessage.toLowerCase().includes("back") || userMessage.toLowerCase().includes("choose contractor")) {
          handleBackToContractors()
          return
        }

        const contractor = handleContractorSelection(userMessage)
        if (contractor) {
          setSelectedContractor(contractor)
          setChatState("timesheet-selection")
          addMessage(
            "assistant",
            `You've selected **${contractor.name}** from ${contractor.department}. Loading their timesheets...`,
            2500,
          )
          showTimesheetList(contractor)
        } else
          addMessage(
            "assistant",
            `I couldn't find that contractor.\n\nPlease try:\n• Typing a number (1, 2, 3, etc.)\n• Typing the contractor's name`,
            2500,
          )
      } else if (chatState === "multi-contractor-selection") {
        if (userMessage.toLowerCase().includes("back") || userMessage.toLowerCase().includes("start over")) {
          resetChatState()
          return
        }

        const selected = handleMultiContractorSelection(userMessage)
        if (selected.length > 0) {
          setSelectedContractorsForBulk(selected)
          const names = selected.map((c) => c.name).join(", ")
          addMessage("assistant", `You've selected **${names}**. Now, let's find their timesheets.`, 2500)
          setChatState("multi-timesheet-selection")
          showMultiTimesheetList(selected)
        } else {
          addMessage(
            "assistant",
            `I couldn't understand your contractor selection. Please list numbers or names separated by commas.`,
            2500,
          )
        }
      } else if (chatState === "timesheet-selection") {
        if (userMessage.toLowerCase().includes("back") || userMessage.toLowerCase().includes("choose contractor")) {
          handleBackToContractors()
          return
        }

        const timesheet = handleTimesheetSelection(userMessage)
        if (timesheet) {
          setSelectedTimesheetId(timesheet.id)
          onTimesheetSelectedFromChat(timesheet)
          setChatState("time-entry")
          const period = formatWeekRange(timesheet.weekStart, timesheet.weekEnd)

          let timeEntryExamples = ""
          if (timesheet.entryMode === "hours") {
            timeEntryExamples = `**For Hours:**\n• "5 hours on Thursday"\n• "8h every day from Monday to Friday"\n• "Monday 6h, Tuesday 4h, skip Wednesday"`
          } else {
            timeEntryExamples = `**For Shifts:**\n• "9am to 5pm shift on Monday with 1 hour break"\n• "Monday and Tuesday 8 to 4 with 30 minute break"`
          }

          addMessage(
            "assistant",
            `You're now working on the timesheet for **${period}**.\n\n**Current Status:** ${timesheet.status}\n**Hours Logged:** ${timesheet.totalRegularHours}h\n**Entry Mode:** ${timesheet.entryMode === "hours" ? "Hours" : "Shifts"}\n\nI can understand natural language! Here are some examples:\n\n${timeEntryExamples}\n\nWhat time would you like to log?`,
            2500,
          )
        } else
          addMessage(
            "assistant",
            `I couldn't find that timesheet.\n\nPlease try:\n• Typing a number (1, 2, 3, etc.)\n\nYou can also type "back" to choose a different contractor.`,
            2500,
          )
      } else if (chatState === "multi-timesheet-selection") {
        // setIsGroupSelectionMode(false) // Disable group mode when user types
        if (userMessage.toLowerCase().includes("back") || userMessage.toLowerCase().includes("choose contractors")) {
          setChatState("multi-contractor-selection")
          addMessage(
            "assistant",
            `Okay, let's re-select contractors. Please list the numbers or names of contractors you want to add time for, separated by commas.`,
            2500,
          )
          return
        }

        const { valid, rejected } = handleMultiTimesheetSelection(userMessage)

        if (valid.length === 0) {
          let rejectionMessage = `I couldn't find any valid timesheets from your selection.`
          if (rejected.length > 0) {
            rejectionMessage += ` The following timesheets were rejected:\n`
            rejected.forEach((r) => {
              rejectionMessage += `• **${r.timesheet.contractorName}** (${formatWeekRange(r.timesheet.weekStart, r.timesheet.weekEnd)}): ${r.reason}\n`
            })
          }
          rejectionMessage += `\nPlease try again with valid timesheet numbers, or type "back" to choose contractors again.`
          addMessage("assistant", rejectionMessage, 2500)
        } else {
          setSelectedTimesheetsForBulk(valid)
          setChatState("multi-time-entry")

          const firstValidTimesheet = valid[0]
          const period = formatWeekRange(firstValidTimesheet.weekStart, firstValidTimesheet.weekEnd)
          let timeEntryExamples = ""
          if (firstValidTimesheet.entryMode === "hours") {
            timeEntryExamples = `**For Hours:**\n• "5 hours on Thursday"\n• "8h every day from Monday to Friday"\n• "Monday 6h, Tuesday 4h, skip Wednesday"`
          } else {
            timeEntryExamples = `**For Shifts:**\n• "9am to 5pm shift on Monday with 1 hour break"\n• "Monday and Tuesday 8 to 4 with 30 minute break"`
          }

          const validContractorNames = Array.from(new Set(valid.map((ts) => ts.contractorName))).join(", ")

          let confirmationMessage = `You've successfully selected **${valid.length} timesheet(s)** for the period **${period}** with **${firstValidTimesheet.entryMode}** entry mode.`
          confirmationMessage += `\nThese selected timesheets belong to: **${validContractorNames}**.`

          if (rejected.length > 0) {
            confirmationMessage += `\n\nHowever, ${rejected.length} timesheet(s) were rejected due to period or entry mode mismatch:\n`
            rejected.forEach((r) => {
              confirmationMessage += `• **${r.timesheet.contractorName}** (${formatWeekRange(r.timesheet.weekStart, r.timesheet.weekEnd)}): ${r.reason}\n`
            })
          }
          confirmationMessage += `\n\nI can understand natural language! Here are some examples:\n\n${timeEntryExamples}\n\nWhat time would you like to log?`
          addMessage("assistant", confirmationMessage, 2500)
        }
      } else if (chatState === "time-entry") {
        if (userMessage.toLowerCase().includes("continue") || userMessage.toLowerCase().includes("more")) {
          addMessage("assistant", `Great! What time would you like to log?`, 1000)
          return
        }

        if (
          userMessage.toLowerCase().includes("back to timesheets") ||
          userMessage.toLowerCase().includes("choose timesheet")
        ) {
          handleBackToTimesheets()
          return
        }

        if (
          userMessage.toLowerCase().includes("back to contractors") ||
          userMessage.toLowerCase().includes("choose contractor")
        ) {
          handleBackToContractors()
          return
        }

        if (!currentModalTimesheet) {
          addMessage("assistant", `An error occurred. Please start over by choosing a contractor and timesheet.`, 2500)
          resetChatState()
          return
        }

        // Try AI processing first
        if (useAI) {
          setIsProcessing(true)
          setCurrentFact("Processing your request with AI...")

          const aiResult = await processWithAI(userMessage, currentModalTimesheet)
          setIsProcessing(false)
          setCurrentFact("")

          if (aiResult && aiResult.confidence > 0.7) {
            if (aiResult.type === "hours") {
              const updates = aiResult.entries.map((entry) => ({
                date: entry.date,
                regularHours: entry.regularHours,
                breaks: entry.breaks || 0,
              }))

              onUpdateEntries(updates)

              const summary = updates
                .map((u) => {
                  const date = new Date(u.date).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                  })
                  if (u.regularHours === 0) return `${date}: No work scheduled`
                  const breakText = u.breaks > 0 ? `, ${u.breaks}h break` : ""
                  return `${date}: ${u.regularHours}h${breakText}`
                })
                .join("\n")

              addMessage(
                "assistant",
                `✅ **AI Processed Successfully!** (${Math.round(aiResult.confidence * 100)}% confidence)\n\n**Interpretation:** ${aiResult.interpretation}\n\n**Updated timesheet for ${selectedContractor?.name}:**\n\n${summary}\n\nNeed to add more time? Or would you like to start fresh?`,
                2500,
              )
            } else if (aiResult.type === "shifts") {
              aiResult.entries.forEach((entry) => {
                onAddShift(entry.date, {
                  startTime: entry.startTime,
                  endTime: entry.endTime,
                  breakDuration: entry.breakDuration || 0,
                  description: entry.description || "Regular shift",
                })
              })

              const summary = aiResult.entries
                .map((s) => {
                  const date = new Date(s.date).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                  })
                  return `${date}: ${s.startTime} - ${s.endTime} (${s.breakDuration || 0}h break)`
                })
                .join("\n")

              addMessage(
                "assistant",
                `✅ **AI Processed Successfully!** (${Math.round(aiResult.confidence * 100)}% confidence)\n\n**Interpretation:** ${aiResult.interpretation}\n\n**Updated shifts for ${selectedContractor?.name}:**\n\n${summary}\n\nNeed to add more shifts? Or would you like to start fresh?`,
                2500,
              )
            }

            addMessage(
              "assistant",
              `Type **"continue"** to add more time, or I'll be ready for your next task in a moment.`,
              3000,
            )

            setTimeout(() => {
              if (chatState === "time-entry") {
                resetChatState()
              }
            }, 10000)
            return
          }
        }

        // Fallback to original parsing if AI fails or is disabled
        addMessage(
          "assistant",
          `I couldn't understand that request with high confidence. Here are some examples:\n\n• "5 hours on Thursday"\n• "8h every day from Monday to Friday"\n• "Monday 6h, Tuesday 4h, skip Wednesday"`,
          2500,
        )
      } else if (chatState === "multi-time-entry") {
        if (userMessage.toLowerCase().includes("continue") || userMessage.toLowerCase().includes("more")) {
          addMessage("assistant", `Great! What time would you like to log?`, 1000)
          return
        }

        if (
          userMessage.toLowerCase().includes("back to timesheets") ||
          userMessage.toLowerCase().includes("choose timesheet")
        ) {
          setChatState("multi-timesheet-selection")
          showMultiTimesheetList(selectedContractorsForBulk)
          return
        }

        if (
          userMessage.toLowerCase().includes("back to contractors") ||
          userMessage.toLowerCase().includes("choose contractor")
        ) {
          setChatState("multi-contractor-selection")
          addMessage(
            "assistant",
            `Okay, let's re-select contractors. Please list the numbers or names of contractors you want to add time for, separated by commas.`,
            2500,
          )
          return
        }

        if (!referenceTimesheet || selectedTimesheetsForBulk.length === 0) {
          addMessage("assistant", `An error occurred. Please start over by choosing contractors and timesheets.`, 2500)
          resetChatState()
          return
        }

        // Try AI processing for bulk updates
        if (useAI) {
          setIsProcessing(true)
          setCurrentFact("Processing bulk update with AI...")

          const aiResult = await processWithAI(userMessage, referenceTimesheet)
          setIsProcessing(false)
          setCurrentFact("")

          if (aiResult && aiResult.confidence > 0.7) {
            const timesheetIdsToUpdate = selectedTimesheetsForBulk.map((ts) => ts.id)

            if (aiResult.type === "hours") {
              const updates = aiResult.entries.map((entry) => ({
                date: entry.date,
                regularHours: entry.regularHours,
                breaks: entry.breaks || 0,
              }))

              onBulkUpdateEntries(timesheetIdsToUpdate, updates)

              const summary = updates
                .map((u) => {
                  const date = new Date(u.date).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                  })
                  if (u.regularHours === 0) return `${date}: No work scheduled`
                  const breakText = u.breaks > 0 ? `, ${u.breaks}h break` : ""
                  return `${date}: ${u.regularHours}h${breakText}`
                })
                .join("\n")

              const contractorNames = Array.from(
                new Set(selectedTimesheetsForBulk.map((ts) => ts.contractorName)),
              ).join(", ")

              addMessage(
                "assistant",
                `✅ **AI Bulk Update Successful!** (${Math.round(aiResult.confidence * 100)}% confidence)\n\n**Interpretation:** ${aiResult.interpretation}\n\n**Updated timesheets for ${contractorNames}:**\n\n${summary}\n\n**Updated ${selectedTimesheetsForBulk.length} timesheet(s)** for the period ${formatWeekRange(referenceTimesheet.weekStart, referenceTimesheet.weekEnd)}.\n\nWhat else can I help you with?`,
                2500,
              )
            } else if (aiResult.type === "shifts") {
              aiResult.entries.forEach((entry) => {
                onBulkAddShift(timesheetIdsToUpdate, entry.date, {
                  startTime: entry.startTime,
                  endTime: entry.endTime,
                  breakDuration: entry.breakDuration || 0,
                  description: entry.description || "Regular shift",
                })
              })

              const summary = aiResult.entries
                .map((s) => {
                  const date = new Date(s.date).toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                  })
                  return `${date}: ${s.startTime} - ${s.endTime} (${s.breakDuration || 0}h break)`
                })
                .join("\n")

              const contractorNames = Array.from(
                new Set(selectedTimesheetsForBulk.map((ts) => ts.contractorName)),
              ).join(", ")

              addMessage(
                "assistant",
                `✅ **AI Bulk Shift Update Successful!** (${Math.round(aiResult.confidence * 100)}% confidence)\n\n**Interpretation:** ${aiResult.interpretation}\n\n**Updated shifts for ${contractorNames}:**\n\n${summary}\n\n**Updated ${selectedTimesheetsForBulk.length} timesheet(s)** for the period ${formatWeekRange(referenceTimesheet.weekStart, referenceTimesheet.weekEnd)}.\n\nWhat else can I help you with?`,
                2500,
              )
            }

            addMessage(
              "assistant",
              `Type **"continue"** to add more time, or I'll be ready for your next task in a moment.`,
              3000,
            )

            setTimeout(() => {
              if (chatState === "multi-time-entry") {
                resetChatState()
              }
            }, 10000)
            return
          }
        }

        // Fallback message if AI processing fails
        addMessage(
          "assistant",
          `I couldn't understand that request with high confidence for bulk entry. Here are some examples:\n\n• "5 hours on Thursday"\n• "8h every day from Monday to Friday"\n• "Monday 6h, Tuesday 4h, skip Wednesday"`,
          2500,
        )
      }
    } catch (error) {
      console.error("Chatbot error:", error)
      addMessage("assistant", `An error occurred while processing your request. Please try rephrasing that.`, 2500)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl h-[600px] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                Chat with Your AI Assistant
                <Sparkles className="w-5 h-5 text-yellow-500" />
              </h2>
              <p className="text-sm text-gray-600">
                Your AI-powered timesheet assistant
                {selectedContractor && <span className="ml-2 text-blue-600">• {selectedContractor.name}</span>}
                {currentModalTimesheet && (
                  <span className="ml-2 text-green-600">
                    • {formatWeekRange(currentModalTimesheet.weekStart, currentModalTimesheet.weekEnd)}
                  </span>
                )}
                {selectedContractorsForBulk.length > 0 && chatState !== "multi-contractor-selection" && (
                  <span className="ml-2 text-blue-600">• {selectedContractorsForBulk.length} Contractors</span>
                )}
                {selectedTimesheetsForBulk.length > 0 && chatState === "multi-time-entry" && referenceTimesheet && (
                  <span className="ml-2 text-green-600">
                    • {formatWeekRange(referenceTimesheet.weekStart, referenceTimesheet.weekEnd)}
                  </span>
                )}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message) => (
            <div key={message.id} className={`flex gap-3 ${message.type === "user" ? "justify-end" : "justify-start"}`}>
              {message.type === "assistant" && (
                <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex-shrink-0 h-fit">
                  <Bot className="w-4 h-4 text-white" />
                </div>
              )}
              <div
                className={`max-w-[80%] p-4 rounded-2xl ${
                  message.type === "user" ? "bg-blue-600 text-white ml-auto" : "bg-gray-100 text-gray-900"
                }`}
              >
                <p className="whitespace-pre-line" dangerouslySetInnerHTML={{ __html: message.content }}></p>
                <p className={`text-xs mt-2 ${message.type === "user" ? "text-blue-100" : "text-gray-500"}`}>
                  {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              {message.type === "user" && (
                <div className="p-2 bg-blue-600 rounded-full flex-shrink-0 h-fit">
                  <User className="w-4 h-4 text-white" />
                </div>
              )}
            </div>
          ))}

          {/* Choice Buttons */}
          {renderChoiceButtons()}
          {/* Group Buttons */}
          {/* {renderGroupButtons()} */}

          {isProcessing && (
            <div className="flex gap-3 justify-start items-center">
              <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex-shrink-0 h-fit">
                <Sparkles className="w-4 h-4 text-white animate-pulse" />
              </div>
              <div className="flex flex-col">
                <span className="text-gray-600 text-sm font-medium">Your AI Assistant is processing with AI...</span>
                <span className="text-gray-500 text-xs italic mt-1">{currentFact}</span>
              </div>
              <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-6 border-t border-gray-200">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  chatState === "initial-choice"
                    ? "Use the buttons above to get started..."
                    : chatState === "contractor-selection"
                      ? "Type contractor number or name..."
                      : chatState === "multi-contractor-selection"
                        ? "List contractor numbers or names (e.g., '1, 3')..."
                        : chatState === "timesheet-selection"
                          ? "Type timesheet number..."
                          : chatState === "multi-timesheet-selection"
                            ? "Type group number (e.g., '1') or list timesheet numbers (e.g., '1, 3')..."
                            : chatState === "time-entry" || chatState === "multi-time-entry"
                              ? "Describe your time in natural language..."
                              : "Let's get started..."
                }
                className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none disabled:bg-gray-100 disabled:text-gray-500"
                disabled={isProcessing}
              />
              {isVoiceSupported && (chatState === "time-entry" || chatState === "multi-time-entry") && (
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  className={`absolute right-3 top-1/2 transform -translate-y-1/2 p-1 rounded-full transition-colors ${
                    isListening
                      ? "bg-red-100 text-red-600 hover:bg-red-200"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                  disabled={isProcessing}
                  title={isListening ? "Stop listening" : "Start voice input"}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={!inputValue.trim() || isProcessing}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl flex items-center gap-2"
            >
              <Send className="w-5 h-5" />
              {isProcessing && <Sparkles className="w-4 h-4 animate-pulse" />}
            </button>
          </form>
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-gray-500">
              {chatState === "initial-choice"
                ? "Click a button above to choose your workflow"
                : chatState === "contractor-selection"
                  ? "Select a contractor by number or name"
                  : chatState === "multi-contractor-selection"
                    ? "List contractor numbers or names, separated by commas"
                    : chatState === "timesheet-selection"
                      ? 'Select a timesheet by number, or type "back" for contractors'
                      : chatState === "multi-timesheet-selection"
                        ? 'Type group number (e.g., "1") or list timesheet numbers. Type "back" to re-select contractors.'
                        : chatState === "time-entry"
                          ? 'AI-powered: "worked 8 hours Monday through Friday with lunch breaks"'
                          : chatState === "multi-time-entry"
                            ? 'AI bulk entry: "8 hours daily this week except Wednesday"'
                            : "Let's get started with AI-powered timesheet management!"}
            </p>
            {isListening && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-xs text-red-600 font-medium">Listening...</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
