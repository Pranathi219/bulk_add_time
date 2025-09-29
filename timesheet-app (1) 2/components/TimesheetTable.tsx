"use client"

import type React from "react"
import type { TimeEntry } from "../types/timesheet"
import { formatDisplayDate } from "../utils/dateUtils"
import { Clock, Coffee } from "lucide-react"

interface TimesheetTableProps {
  entries: TimeEntry[]
  onUpdateEntry: (date: string, field: keyof Omit<TimeEntry, "date">, value: number) => void
}

export const TimesheetTable: React.FC<TimesheetTableProps> = ({ entries, onUpdateEntry }) => {
  const handleInputChange = (date: string, field: keyof Omit<TimeEntry, "date">, value: string) => {
    const numValue = Number.parseFloat(value) || 0
    onUpdateEntry(date, field, numValue)
  }

  const totalRegular = entries.reduce((sum, entry) => sum + entry.regularHours, 0)
  const totalBreaks = entries.reduce((sum, entry) => sum + entry.breaks, 0)

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Work Hours
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Coffee className="w-4 h-4" />
                  Breaks (hours)
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Net Hours
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {entries.map((entry, index) => (
              <tr key={entry.date} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">{formatDisplayDate(entry.date)}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    max="24"
                    value={entry.regularHours || ""}
                    onChange={(e) => handleInputChange(entry.date, "regularHours", e.target.value)}
                    className="w-20 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                    placeholder="0"
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    max="24"
                    value={entry.breaks || ""}
                    onChange={(e) => handleInputChange(entry.date, "breaks", e.target.value)}
                    className="w-20 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                    placeholder="0"
                  />
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm font-medium text-gray-900">
                    {Math.max(0, entry.regularHours - entry.breaks).toFixed(2)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 border-t border-gray-200">
            <tr>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">Total</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-blue-600">
                {totalRegular.toFixed(2)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600">
                {totalBreaks.toFixed(2)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                {Math.max(0, totalRegular - totalBreaks).toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
