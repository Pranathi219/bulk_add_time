export interface TimeEntry {
  date: string
  regularHours: number
  breaks: number
  shifts?: Shift[]
}

export interface Shift {
  id: string
  startTime: string // HH:MM format
  endTime: string // HH:MM format
  breakDuration: number // in hours
  description?: string
}

export interface Contractor {
  id: string
  name: string
  email: string
  department: string
  hourlyRate: number
  status: "Active" | "Inactive"
  activeTimesheets: number
}

export interface Timesheet {
  id: string
  contractorId: string
  contractorName?: string
  weekStart: string
  weekEnd: string
  entries: TimeEntry[]
  status: "Open" | "Submitted" | "Approved"
  totalRegularHours: number
  createdAt: string
  updatedAt: string
  entryMode: "hours" | "shifts"
}
