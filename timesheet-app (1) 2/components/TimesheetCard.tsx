"use client"

import type React from "react"
import type { Timesheet } from "../types/timesheet"
import { formatWeekRange } from "../utils/dateUtils"
import { Calendar, Clock, CheckCircle, AlertCircle, FileText, User } from "lucide-react"

interface TimesheetCardProps {
  timesheet: Timesheet
  onView: (timesheet: Timesheet) => void
  showContractor?: boolean
}

export const TimesheetCard: React.FC<TimesheetCardProps> = ({ timesheet, onView, showContractor = true }) => {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Open":
        return <AlertCircle className="w-4 h-4 text-amber-500" />
      case "Submitted":
        return <FileText className="w-4 h-4 text-blue-500" />
      case "Approved":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />
    }
  }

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

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-gray-500" />
          <h3 className="text-lg font-semibold text-gray-900">
            {formatWeekRange(timesheet.weekStart, timesheet.weekEnd)}
          </h3>
        </div>
        <div
          className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(timesheet.status)}`}
        >
          {getStatusIcon(timesheet.status)}
          {timesheet.status}
        </div>
      </div>

      {showContractor && timesheet.contractorName && (
        <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-100">
          <User className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">{timesheet.contractorName}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-500" />
          <div>
            <p className="text-sm text-gray-600">Work Hours</p>
            <p className="text-lg font-semibold text-gray-900">{timesheet.totalRegularHours}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-green-500" />
          <div>
            <p className="text-sm text-gray-600">Break Hours</p>
            <p className="text-lg font-semibold text-gray-900">{totalBreaks}</p>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">Created: {new Date(timesheet.createdAt).toLocaleDateString()}</p>
        <button
          onClick={() => onView(timesheet)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          View Details
        </button>
      </div>
    </div>
  )
}
