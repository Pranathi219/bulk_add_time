"use client"

import { useState, useEffect } from "react"
import type { Timesheet, TimeEntry, Shift, Contractor } from "../types/timesheet"
import { getWeekStart, getWeekEnd, getWeekDates } from "../utils/dateUtils"

const STORAGE_KEYS = {
  CONTRACTORS: "timesheet-contractors",
  TIMESHEETS: "timesheet-timesheets",
}

const saveToStorage = (key: string, data: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    console.log(`✅ Saved ${key} to localStorage:`, data.length || Object.keys(data).length, "items")
  } catch (error) {
    console.error("Failed to save to localStorage:", error)
  }
}

const loadFromStorage = (key: string, defaultValue: any) => {
  try {
    const stored = localStorage.getItem(key)
    if (stored) {
      const parsed = JSON.parse(stored)
      console.log(`📂 Loaded ${key} from localStorage:`, parsed.length || Object.keys(parsed).length, "items")
      return parsed
    }
    console.log(`🆕 No stored data for ${key}, using defaults`)
    return defaultValue
  } catch (error) {
    console.error("Failed to load from localStorage:", error)
    return defaultValue
  }
}

export const useTimesheets = () => {
  const [contractors, setContractorsState] = useState<Contractor[]>([])
  const [timesheets, setTimesheetsState] = useState<Timesheet[]>([])
  const [currentTimesheet, setCurrentTimesheet] = useState<Timesheet | null>(null)

  // Wrapper functions to save to localStorage whenever state changes
  const setContractors = (newContractors: Contractor[]) => {
    setContractorsState(newContractors)
    saveToStorage(STORAGE_KEYS.CONTRACTORS, newContractors)
  }

  const setTimesheets = (newTimesheets: Timesheet[]) => {
    setTimesheetsState(newTimesheets)
    saveToStorage(STORAGE_KEYS.TIMESHEETS, newTimesheets)
  }

  // Load from localStorage first, then initialize with sample data if empty
  useEffect(() => {
    const storedContractors = loadFromStorage(STORAGE_KEYS.CONTRACTORS, [])
    const storedTimesheets = loadFromStorage(STORAGE_KEYS.TIMESHEETS, [])

    if (storedContractors.length > 0 && storedTimesheets.length > 0) {
      setContractorsState(storedContractors)
      setTimesheetsState(storedTimesheets)
      return
    }

    // Initialize with sample data only if localStorage is empty
    const now = new Date()
    const thisWeekStart = getWeekStart(now)
    const thisWeekEnd = getWeekEnd(now)

    const lastWeekStart = new Date(thisWeekStart)
    lastWeekStart.setDate(lastWeekStart.getDate() - 7)
    const lastWeekEnd = new Date(thisWeekEnd)
    lastWeekEnd.setDate(lastWeekEnd.getDate() - 7)

    const twoWeeksAgoStart = new Date(thisWeekStart)
    twoWeeksAgoStart.setDate(twoWeeksAgoStart.getDate() - 14)
    const twoWeeksAgoEnd = new Date(thisWeekEnd)
    twoWeeksAgoEnd.setDate(twoWeeksAgoEnd.getDate() - 14)

    const sampleContractors: Contractor[] = [
      {
        id: "1",
        name: "John Smith",
        email: "john.smith@example.com",
        department: "Engineering",
        hourlyRate: 75,
        status: "Active",
        activeTimesheets: 2,
      },
      {
        id: "2",
        name: "Sarah Johnson",
        email: "sarah.johnson@example.com",
        department: "Design",
        hourlyRate: 65,
        status: "Active",
        activeTimesheets: 1,
      },
      {
        id: "3",
        name: "Mike Davis",
        email: "mike.davis@example.com",
        department: "Marketing",
        hourlyRate: 55,
        status: "Active",
        activeTimesheets: 3,
      },
      {
        id: "4",
        name: "Emily Chen",
        email: "emily.chen@example.com",
        department: "Development",
        hourlyRate: 80,
        status: "Inactive",
        activeTimesheets: 0,
      },
      {
        id: "5",
        name: "David Lee",
        email: "david.lee@example.com",
        department: "Engineering",
        hourlyRate: 78,
        status: "Active",
        activeTimesheets: 1,
      },
      {
        id: "6",
        name: "Jessica Brown",
        email: "jessica.brown@example.com",
        department: "HR",
        hourlyRate: 45,
        status: "Active",
        activeTimesheets: 2,
      },
    ]

    const createEmptyEntries = (startDate: Date): TimeEntry[] => {
      return getWeekDates(startDate).map((date) => ({
        date,
        regularHours: 0,
        breaks: 0,
        shifts: [],
      }))
    }

    const sampleTimesheets: Timesheet[] = [
      // John Smith's timesheets
      {
        id: "1",
        contractorId: "1",
        contractorName: "John Smith",
        weekStart: thisWeekStart.toISOString().split("T")[0],
        weekEnd: thisWeekEnd.toISOString().split("T")[0],
        entries: createEmptyEntries(thisWeekStart),
        status: "Open",
        totalRegularHours: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        entryMode: "hours",
      },
      {
        id: "2",
        contractorId: "1",
        contractorName: "John Smith",
        weekStart: lastWeekStart.toISOString().split("T")[0],
        weekEnd: lastWeekEnd.toISOString().split("T")[0],
        entries: [
          { date: getWeekDates(lastWeekStart)[0], regularHours: 8, breaks: 1, shifts: [] },
          { date: getWeekDates(lastWeekStart)[1], regularHours: 8, breaks: 1, shifts: [] },
          { date: getWeekDates(lastWeekStart)[2], regularHours: 8, breaks: 1, shifts: [] },
          { date: getWeekDates(lastWeekStart)[3], regularHours: 8, breaks: 1, shifts: [] },
          { date: getWeekDates(lastWeekStart)[4], regularHours: 6, breaks: 0.5, shifts: [] },
          { date: getWeekDates(lastWeekStart)[5], regularHours: 0, breaks: 0, shifts: [] },
          { date: getWeekDates(lastWeekStart)[6], regularHours: 0, breaks: 0, shifts: [] },
        ],
        status: "Submitted",
        totalRegularHours: 38,
        createdAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        entryMode: "hours",
      },
      // Sarah Johnson's timesheet (shifts mode)
      {
        id: "3",
        contractorId: "2",
        contractorName: "Sarah Johnson",
        weekStart: thisWeekStart.toISOString().split("T")[0],
        weekEnd: thisWeekEnd.toISOString().split("T")[0],
        entries: createEmptyEntries(thisWeekStart),
        status: "Open",
        totalRegularHours: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        entryMode: "shifts",
      },
      // Mike Davis's timesheets
      {
        id: "4",
        contractorId: "3",
        contractorName: "Mike Davis",
        weekStart: thisWeekStart.toISOString().split("T")[0],
        weekEnd: thisWeekEnd.toISOString().split("T")[0],
        entries: [
          { date: getWeekDates(thisWeekStart)[0], regularHours: 7, breaks: 0.5, shifts: [] },
          { date: getWeekDates(thisWeekStart)[1], regularHours: 8, breaks: 1, shifts: [] },
          { date: getWeekDates(thisWeekStart)[2], regularHours: 6, breaks: 0.5, shifts: [] },
          { date: getWeekDates(thisWeekStart)[3], regularHours: 0, breaks: 0, shifts: [] },
          { date: getWeekDates(thisWeekStart)[4], regularHours: 0, breaks: 0, shifts: [] },
          { date: getWeekDates(thisWeekStart)[5], regularHours: 0, breaks: 0, shifts: [] },
          { date: getWeekDates(thisWeekStart)[6], regularHours: 0, breaks: 0, shifts: [] },
        ],
        status: "Open",
        totalRegularHours: 21,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        entryMode: "hours",
      },
      {
        id: "5",
        contractorId: "3",
        contractorName: "Mike Davis",
        weekStart: lastWeekStart.toISOString().split("T")[0],
        weekEnd: lastWeekEnd.toISOString().split("T")[0],
        entries: createEmptyEntries(lastWeekStart),
        status: "Open",
        totalRegularHours: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        entryMode: "hours",
      },
      {
        id: "6",
        contractorId: "3",
        contractorName: "Mike Davis",
        weekStart: twoWeeksAgoStart.toISOString().split("T")[0],
        weekEnd: twoWeeksAgoEnd.toISOString().split("T")[0],
        entries: [
          { date: getWeekDates(twoWeeksAgoStart)[0], regularHours: 8, breaks: 1, shifts: [] },
          { date: getWeekDates(twoWeeksAgoStart)[1], regularHours: 8, breaks: 1, shifts: [] },
          { date: getWeekDates(twoWeeksAgoStart)[2], regularHours: 8, breaks: 1, shifts: [] },
          { date: getWeekDates(twoWeeksAgoStart)[3], regularHours: 8, breaks: 1, shifts: [] },
          { date: getWeekDates(twoWeeksAgoStart)[4], regularHours: 8, breaks: 1, shifts: [] },
          { date: getWeekDates(twoWeeksAgoStart)[5], regularHours: 0, breaks: 0, shifts: [] },
          { date: getWeekDates(twoWeeksAgoStart)[6], regularHours: 0, breaks: 0, shifts: [] },
        ],
        status: "Approved",
        totalRegularHours: 40,
        createdAt: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        entryMode: "hours",
      },
      // David Lee's timesheet (same period as John Smith's open timesheet, different entry mode)
      {
        id: "7",
        contractorId: "5",
        contractorName: "David Lee",
        weekStart: thisWeekStart.toISOString().split("T")[0],
        weekEnd: thisWeekEnd.toISOString().split("T")[0],
        entries: createEmptyEntries(thisWeekStart),
        status: "Open",
        totalRegularHours: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        entryMode: "shifts", // Different entry mode
      },
      // Jessica Brown's timesheets
      {
        id: "8",
        contractorId: "6",
        contractorName: "Jessica Brown",
        weekStart: thisWeekStart.toISOString().split("T")[0],
        weekEnd: thisWeekEnd.toISOString().split("T")[0],
        entries: createEmptyEntries(thisWeekStart),
        status: "Open",
        totalRegularHours: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        entryMode: "hours",
      },
      {
        id: "9",
        contractorId: "6",
        contractorName: "Jessica Brown",
        weekStart: lastWeekStart.toISOString().split("T")[0],
        weekEnd: lastWeekEnd.toISOString().split("T")[0],
        entries: createEmptyEntries(lastWeekStart),
        status: "Open",
        totalRegularHours: 0,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        entryMode: "hours",
      },
    ]

    // Save initial data to localStorage
    setContractors(sampleContractors)
    setTimesheets(sampleTimesheets)
  }, [])

  const calculateHoursFromShifts = (shifts: Shift[]): number => {
    return shifts.reduce((total, shift) => {
      const [startHour, startMin] = shift.startTime.split(":").map(Number)
      const [endHour, endMin] = shift.endTime.split(":").map(Number)

      const startMinutes = startHour * 60 + startMin
      const endMinutes = endHour * 60 + endMin

      let totalMinutes = endMinutes - startMinutes
      if (totalMinutes < 0) totalMinutes += 24 * 60 // Handle overnight shifts

      const totalHours = totalMinutes / 60
      return total + Math.max(0, totalHours - shift.breakDuration)
    }, 0)
  }

  const updateTimesheet = (timesheetId: string, updates: Partial<Timesheet>) => {
    const updatedTimesheets = timesheets.map((ts) => {
      if (ts.id === timesheetId) {
        const newTimesheet = {
          ...ts,
          ...updates,
          updatedAt: new Date().toISOString(),
        }

        // Determine the effective entries and entryMode for calculation
        const effectiveEntries = updates.entries || ts.entries
        const effectiveEntryMode = updates.entryMode || ts.entryMode

        if (effectiveEntryMode === "shifts") {
          newTimesheet.totalRegularHours = effectiveEntries.reduce(
            (sum, entry) => sum + calculateHoursFromShifts(entry.shifts || []),
            0,
          )
        } else {
          // 'hours' mode
          newTimesheet.totalRegularHours = effectiveEntries.reduce((sum, entry) => sum + entry.regularHours, 0)
        }
        return newTimesheet
      }
      return ts
    })

    // Update state and save to localStorage
    setTimesheets(updatedTimesheets)

    // Update current timesheet if it's the one being modified
    if (currentTimesheet?.id === timesheetId) {
      const updatedCurrentTimesheet = updatedTimesheets.find((ts) => ts.id === timesheetId)
      if (updatedCurrentTimesheet) {
        setCurrentTimesheet(updatedCurrentTimesheet)
      }
    }
  }

  const updateEntry = (timesheetId: string, date: string, field: keyof Omit<TimeEntry, "date">, value: number) => {
    const timesheet = timesheets.find((ts) => ts.id === timesheetId)
    if (!timesheet) return

    const updatedEntries = timesheet.entries.map((entry) =>
      entry.date === date ? { ...entry, [field]: value } : entry,
    )

    updateTimesheet(timesheetId, { entries: updatedEntries })
  }

  const updateMultipleEntries = (
    timesheetId: string,
    updates: { date: string; regularHours: number; breaks: number }[],
  ) => {
    const timesheet = timesheets.find((ts) => ts.id === timesheetId)
    if (!timesheet) return

    const updatedEntries = timesheet.entries.map((entry) => {
      const update = updates.find((u) => u.date === entry.date)
      if (update) {
        // Explicitly ensure regularHours and breaks are numbers and non-negative
        const newRegularHours = Number(update.regularHours)
        const newBreaks = Number(update.breaks)
        return {
          ...entry,
          regularHours: isNaN(newRegularHours) || newRegularHours < 0 ? 0 : newRegularHours,
          breaks: isNaN(newBreaks) || newBreaks < 0 ? 0 : newBreaks,
        }
      }
      return entry
    })

    updateTimesheet(timesheetId, {
      entries: updatedEntries,
    })
  }

  const addShift = (timesheetId: string, date: string, shift: Omit<Shift, "id">) => {
    const timesheet = timesheets.find((ts) => ts.id === timesheetId)
    if (!timesheet) return

    const newShift: Shift = {
      ...shift,
      id: Date.now().toString(),
    }

    const updatedEntries = timesheet.entries.map((entry) => {
      if (entry.date === date) {
        return {
          ...entry,
          shifts: [...(entry.shifts || []), newShift],
        }
      }
      return entry
    })

    updateTimesheet(timesheetId, {
      entries: updatedEntries,
    })
  }

  const updateShift = (timesheetId: string, date: string, shiftId: string, shiftUpdates: Partial<Shift>) => {
    const timesheet = timesheets.find((ts) => ts.id === timesheetId)
    if (!timesheet) return

    const updatedEntries = timesheet.entries.map((entry) => {
      if (entry.date === date && entry.shifts) {
        return {
          ...entry,
          shifts: entry.shifts.map((shift) => (shift.id === shiftId ? { ...shift, ...shiftUpdates } : shift)),
        }
      }
      return entry
    })

    updateTimesheet(timesheetId, {
      entries: updatedEntries,
    })
  }

  const removeShift = (timesheetId: string, date: string, shiftId: string) => {
    const timesheet = timesheets.find((ts) => ts.id === timesheetId)
    if (!timesheet) return

    const updatedEntries = timesheet.entries.map((entry) => {
      if (entry.date === date && entry.shifts) {
        return {
          ...entry,
          shifts: entry.shifts.filter((shift) => shift.id !== shiftId),
        }
      }
      return entry
    })

    updateTimesheet(timesheetId, {
      entries: updatedEntries,
    })
  }

  const updateMultipleTimesheets = (
    timesheetIds: string[],
    updates: { date: string; regularHours: number; breaks: number }[],
  ) => {
    console.log("🔄 Bulk updating timesheets:", timesheetIds, "with updates:", updates)

    const updatedTimesheets = timesheets.map((ts) => {
      if (timesheetIds.includes(ts.id)) {
        console.log(`📝 Updating timesheet ${ts.id} for ${ts.contractorName}`)

        const updatedEntries = ts.entries.map((entry) => {
          const update = updates.find((u) => u.date === entry.date)
          if (update) {
            const newRegularHours = Number(update.regularHours)
            const newBreaks = Number(update.breaks)
            return {
              ...entry,
              regularHours: isNaN(newRegularHours) || newRegularHours < 0 ? 0 : newRegularHours,
              breaks: isNaN(newBreaks) || newBreaks < 0 ? 0 : newBreaks,
            }
          }
          return entry
        })

        const newTimesheet = {
          ...ts,
          entries: updatedEntries,
          updatedAt: new Date().toISOString(),
        }

        // Calculate total hours based on entry mode
        if (ts.entryMode === "shifts") {
          newTimesheet.totalRegularHours = updatedEntries.reduce(
            (sum, entry) => sum + calculateHoursFromShifts(entry.shifts || []),
            0,
          )
        } else {
          newTimesheet.totalRegularHours = updatedEntries.reduce((sum, entry) => sum + entry.regularHours, 0)
        }

        console.log(`✅ Updated timesheet ${ts.id}: ${newTimesheet.totalRegularHours}h total`)
        return newTimesheet
      }
      return ts
    })

    // Update state and save to localStorage
    setTimesheets(updatedTimesheets)

    // Update current timesheet if it's one of the updated ones
    if (currentTimesheet && timesheetIds.includes(currentTimesheet.id)) {
      const updatedCurrentTimesheet = updatedTimesheets.find((ts) => ts.id === currentTimesheet.id)
      if (updatedCurrentTimesheet) {
        setCurrentTimesheet(updatedCurrentTimesheet)
      }
    }
  }

  const addShiftToMultipleTimesheets = (timesheetIds: string[], date: string, shift: Omit<Shift, "id">) => {
    console.log("🔄 Bulk adding shift to timesheets:", timesheetIds, "on date:", date, "shift:", shift)

    const updatedTimesheets = timesheets.map((ts) => {
      if (timesheetIds.includes(ts.id)) {
        console.log(`📝 Adding shift to timesheet ${ts.id} for ${ts.contractorName}`)

        const newShift: Shift = {
          ...shift,
          id: `${Date.now()}-${ts.id}`, // Unique ID per timesheet
        }

        const updatedEntries = ts.entries.map((entry) => {
          if (entry.date === date) {
            return {
              ...entry,
              shifts: [...(entry.shifts || []), newShift],
            }
          }
          return entry
        })

        const newTimesheet = {
          ...ts,
          entries: updatedEntries,
          updatedAt: new Date().toISOString(),
        }

        // Calculate total hours for shifts mode
        if (ts.entryMode === "shifts") {
          newTimesheet.totalRegularHours = updatedEntries.reduce(
            (sum, entry) => sum + calculateHoursFromShifts(entry.shifts || []),
            0,
          )
        } else {
          newTimesheet.totalRegularHours = updatedEntries.reduce((sum, entry) => sum + entry.regularHours, 0)
        }

        console.log(`✅ Added shift to timesheet ${ts.id}: ${newTimesheet.totalRegularHours}h total`)
        return newTimesheet
      }
      return ts
    })

    // Update state and save to localStorage
    setTimesheets(updatedTimesheets)

    // Update current timesheet if it's one of the updated ones
    if (currentTimesheet && timesheetIds.includes(currentTimesheet.id)) {
      const updatedCurrentTimesheet = updatedTimesheets.find((ts) => ts.id === currentTimesheet.id)
      if (updatedCurrentTimesheet) {
        setCurrentTimesheet(updatedCurrentTimesheet)
      }
    }
  }

  // Debug function to clear localStorage
  const clearStoredData = () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.CONTRACTORS)
      localStorage.removeItem(STORAGE_KEYS.TIMESHEETS)
      console.log("🗑️ Cleared all stored timesheet data")
    } catch (error) {
      console.error("Failed to clear localStorage:", error)
    }
  }

  return {
    contractors,
    timesheets,
    currentTimesheet,
    setCurrentTimesheet,
    updateEntry,
    updateMultipleEntries,
    updateTimesheet,
    addShift,
    updateShift,
    removeShift,
    updateMultipleTimesheets, // New bulk function
    addShiftToMultipleTimesheets, // New bulk function
    clearStoredData, // Export for debugging
  }
}
