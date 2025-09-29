"use client"

import type React from "react"
import type { Contractor, Timesheet } from "../types/timesheet"
import { TimesheetCard } from "./TimesheetCard"
import { ArrowLeft, Plus, Calendar, Clock, User } from "lucide-react"

interface TimesheetSelectionProps {
  contractor: Contractor
  timesheets: Timesheet[]
  onViewTimesheet: (timesheet: Timesheet) => void
  onBack: () => void
}

export const TimesheetSelection: React.FC<TimesheetSelectionProps> = ({
  contractor,
  timesheets,
  onViewTimesheet,
  onBack,
}) => {
  const openTimesheets = timesheets.filter((ts) => ts.status === "Open")
  const submittedTimesheets = timesheets.filter((ts) => ts.status === "Submitted")
  const approvedTimesheets = timesheets.filter((ts) => ts.status === "Approved")

  const totalHoursThisWeek = openTimesheets.reduce((sum, ts) => sum + ts.totalRegularHours, 0)
  const totalHoursThisMonth = timesheets.reduce((sum, ts) => sum + ts.totalRegularHours, 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h2 className="text-3xl font-bold text-gray-900">{contractor.name}</h2>
            <p className="text-gray-600 mt-1">Manage timesheets for this contractor</p>
          </div>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          <Plus className="w-4 h-4" />
          New Timesheet
        </button>
      </div>

      {/* Contractor Info Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="flex items-center gap-3">
            <User className="w-8 h-8 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-gray-600">Contractor</p>
              <p className="text-lg font-semibold text-gray-900">{contractor.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Clock className="w-8 h-8 text-green-600" />
            <div>
              <p className="text-sm font-medium text-gray-600">Hourly Rate</p>
              <p className="text-lg font-semibold text-gray-900">${contractor.hourlyRate}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Calendar className="w-8 h-8 text-purple-600" />
            <div>
              <p className="text-sm font-medium text-gray-600">Department</p>
              <p className="text-lg font-semibold text-gray-900">{contractor.department}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                contractor.status === "Active" ? "bg-green-100" : "bg-gray-100"
              }`}
            >
              <div
                className={`w-3 h-3 rounded-full ${contractor.status === "Active" ? "bg-green-600" : "bg-gray-600"}`}
              />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Status</p>
              <p className="text-lg font-semibold text-gray-900">{contractor.status}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <Calendar className="w-8 h-8 text-blue-600" />
            <div>
              <p className="text-sm font-medium text-gray-600">This Week</p>
              <p className="text-2xl font-bold text-gray-900">{totalHoursThisWeek}h</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <Calendar className="w-8 h-8 text-green-600" />
            <div>
              <p className="text-sm font-medium text-gray-600">Total Hours</p>
              <p className="text-2xl font-bold text-gray-900">{totalHoursThisMonth}h</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <Calendar className="w-8 h-8 text-purple-600" />
            <div>
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-gray-900">{submittedTimesheets.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Timesheets by Status */}
      {openTimesheets.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold text-gray-900">Open Timesheets</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {openTimesheets.map((timesheet) => (
              <TimesheetCard key={timesheet.id} timesheet={timesheet} onView={onViewTimesheet} showContractor={false} />
            ))}
          </div>
        </div>
      )}

      {submittedTimesheets.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold text-gray-900">Submitted Timesheets</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {submittedTimesheets.map((timesheet) => (
              <TimesheetCard key={timesheet.id} timesheet={timesheet} onView={onViewTimesheet} showContractor={false} />
            ))}
          </div>
        </div>
      )}

      {approvedTimesheets.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xl font-semibold text-gray-900">Approved Timesheets</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {approvedTimesheets.map((timesheet) => (
              <TimesheetCard key={timesheet.id} timesheet={timesheet} onView={onViewTimesheet} showContractor={false} />
            ))}
          </div>
        </div>
      )}

      {timesheets.length === 0 && (
        <div className="text-center py-12">
          <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No timesheets found</h3>
          <p className="text-gray-600">Create a new timesheet to get started.</p>
        </div>
      )}
    </div>
  )
}
