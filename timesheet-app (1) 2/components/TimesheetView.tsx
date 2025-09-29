"use client"

import { useState } from "react"

import type React from "react"
import type { Timesheet } from "../types/timesheet"
import { TimesheetTable } from "./TimesheetTable"
import { ShiftsTable } from "./ShiftsTable"
import { formatWeekRange } from "../utils/dateUtils"
import { ArrowLeft, Save, Send, CheckCircle, Clock, Calendar } from "lucide-react"

interface TimesheetViewProps {
  timesheet: Timesheet
  onBack: () => void
  onUpdateEntry: (
    date: string,
    field: keyof Omit<import("../types/timesheet").TimeEntry, "date">,
    value: number,
  ) => void
  onUpdateEntries: (updates: { date: string; regularHours: number; breaks: number }[]) => void
  onSave: () => void
  onSubmit: () => void
  onAddShift: (date: string, shift: Omit<import("../types/timesheet").Shift, "id">) => void
  onUpdateShift: (date: string, shiftId: string, shift: Partial<import("../types/timesheet").Shift>) => void
  onRemoveShift: (date: string, shiftId: string) => void
}

export const TimesheetView: React.FC<TimesheetViewProps> = ({
  timesheet,
  onBack,
  onUpdateEntry,
  onUpdateEntries,
  onSave,
  onSubmit,
  onAddShift,
  onUpdateShift,
  onRemoveShift,
}) => {
  const [entryMode, setEntryMode] = useState<"hours" | "shifts">(timesheet.entryMode || "hours")

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Open":
        return "bg-amber-100 text-amber-800 border-amber-200"
      case "Submitted":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "Approved":
        return "bg-green-100 text-green-800 border-green-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const totalBreaks = timesheet.entries.reduce((sum, entry) => sum + entry.breaks, 0)
  const netHours = Math.max(0, timesheet.totalRegularHours - totalBreaks)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {formatWeekRange(timesheet.weekStart, timesheet.weekEnd)}
            </h2>
            {timesheet.contractorName && (
              <p className="text-sm text-gray-600">
                Contractor: {timesheet.contractorName} • Last updated: {new Date(timesheet.updatedAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(timesheet.status)}`}
          >
            {timesheet.status === "Approved" && <CheckCircle className="w-4 h-4" />}
            {timesheet.status}
          </div>
        </div>
      </div>

      {/* Entry Mode Toggle */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Time Entry Method</h3>
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setEntryMode("hours")}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                entryMode === "hours" ? "bg-white text-blue-600 shadow-sm" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <Clock className="w-4 h-4" />
              Hours
            </button>
            <button
              onClick={() => setEntryMode("shifts")}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                entryMode === "shifts" ? "bg-white text-blue-600 shadow-sm" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <Calendar className="w-4 h-4" />
              Shifts
            </button>
          </div>
        </div>
        <p className="text-sm text-gray-600">
          {entryMode === "hours"
            ? "Enter your work hours directly for each day"
            : "Define work shifts with start/end times and breaks"}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Work Hours</p>
              <p className="text-3xl font-bold text-blue-600">{timesheet.totalRegularHours}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <CheckCircle className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Breaks</p>
              <p className="text-3xl font-bold text-green-600">{totalBreaks.toFixed(1)}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Net Hours</p>
              <p className="text-3xl font-bold text-purple-600">{netHours.toFixed(1)}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-full">
              <CheckCircle className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Time Entry Table */}
      {entryMode === "hours" ? (
        <TimesheetTable entries={timesheet.entries} onUpdateEntry={onUpdateEntry} />
      ) : (
        <ShiftsTable
          entries={timesheet.entries}
          onAddShift={onAddShift}
          onUpdateShift={onUpdateShift}
          onRemoveShift={onRemoveShift}
        />
      )}

      {/* Action Buttons */}
      {timesheet.status === "Open" && (
        <div className="flex gap-3 justify-end">
          <button
            onClick={onSave}
            className="flex items-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            <Save className="w-4 h-4" />
            Save Draft
          </button>
          <button
            onClick={onSubmit}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Send className="w-4 h-4" />
            Submit for Approval
          </button>
        </div>
      )}
    </div>
  )
}
