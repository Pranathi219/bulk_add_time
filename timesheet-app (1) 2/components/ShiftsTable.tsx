"use client"

import type React from "react"
import { useState } from "react"
import type { TimeEntry, Shift } from "../types/timesheet"
import { formatDisplayDate } from "../utils/dateUtils"
import { Plus, Edit2, Trash2, Clock, Coffee } from "lucide-react"

interface ShiftsTableProps {
  entries: TimeEntry[]
  onAddShift: (date: string, shift: Omit<Shift, "id">) => void
  onUpdateShift: (date: string, shiftId: string, shift: Partial<Shift>) => void
  onRemoveShift: (date: string, shiftId: string) => void
}

interface ShiftFormData {
  startTime: string
  endTime: string
  breakDuration: number
  description: string
}

export const ShiftsTable: React.FC<ShiftsTableProps> = ({ entries, onAddShift, onUpdateShift, onRemoveShift }) => {
  const [editingShift, setEditingShift] = useState<{
    date: string
    shiftId?: string
  } | null>(null)
  const [formData, setFormData] = useState<ShiftFormData>({
    startTime: "09:00",
    endTime: "17:00",
    breakDuration: 1,
    description: "",
  })
  const calculateShiftHours = (startTime: string, endTime: string, breakDuration: number): number => {
    const [startHour, startMin] = startTime.split(":").map(Number)
    const [endHour, endMin] = endTime.split(":").map(Number)

    const startMinutes = startHour * 60 + startMin
    const endMinutes = endHour * 60 + endMin

    let totalMinutes = endMinutes - startMinutes
    if (totalMinutes < 0) totalMinutes += 24 * 60 // Handle overnight shifts

    const totalHours = totalMinutes / 60
    return Math.max(0, totalHours - breakDuration)
  }
  const handleAddShift = (date: string) => {
    setEditingShift({
      date,
    })
    setFormData({
      startTime: "09:00",
      endTime: "17:00",
      breakDuration: 1,
      description: "",
    })
  }
  const handleEditShift = (date: string, shift: Shift) => {
    setEditingShift({
      date,
      shiftId: shift.id,
    })
    setFormData({
      startTime: shift.startTime,
      endTime: shift.endTime,
      breakDuration: shift.breakDuration,
      description: shift.description || "",
    })
  }
  const handleSaveShift = () => {
    if (!editingShift) return

    const shiftData = {
      startTime: formData.startTime,
      endTime: formData.endTime,
      breakDuration: formData.breakDuration,
      description: formData.description,
    }

    if (editingShift.shiftId) {
      onUpdateShift(editingShift.date, editingShift.shiftId, shiftData)
    } else {
      onAddShift(editingShift.date, shiftData)
    }

    setEditingShift(null)
  }
  const handleCancelEdit = () => {
    setEditingShift(null)
  }

  const getTotalHoursForDate = (entry: TimeEntry): number => {
    if (!entry.shifts || entry.shifts.length === 0) return entry.regularHours

    return entry.shifts.reduce((total, shift) => {
      return total + calculateShiftHours(shift.startTime, shift.endTime, shift.breakDuration)
    }, 0)
  }

  const getTotalBreaksForDate = (entry: TimeEntry): number => {
    if (!entry.shifts || entry.shifts.length === 0) return entry.breaks

    return entry.shifts.reduce((total, shift) => total + shift.breakDuration, 0)
  }

  const totalRegular = entries.reduce((sum, entry) => sum + getTotalHoursForDate(entry), 0)
  const totalBreaks = entries.reduce((sum, entry) => sum + getTotalBreaksForDate(entry), 0)

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Shifts</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Work Hours
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Coffee className="w-4 h-4" />
                  Breaks
                </div>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {entries.map((entry, index) => (
              <tr key={entry.date} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">{formatDisplayDate(entry.date)}</div>
                </td>
                <td className="px-6 py-4">
                  <div className="space-y-2">
                    {entry.shifts && entry.shifts.length > 0 ? (
                      entry.shifts.map((shift) => (
                        <div key={shift.id} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                          <div className="flex-1">
                            <div className="text-sm font-medium text-gray-900">
                              {shift.startTime} - {shift.endTime}
                            </div>
                            {shift.description && <div className="text-xs text-gray-600">{shift.description}</div>}
                            <div className="text-xs text-gray-500">Break: {shift.breakDuration}h</div>
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleEditShift(entry.date, shift)}
                              className="p-1 text-blue-600 hover:bg-blue-100 rounded"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => onRemoveShift(entry.date, shift.id)}
                              className="p-1 text-red-600 hover:bg-red-100 rounded"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-gray-500 italic">No shifts scheduled</div>
                    )}

                    {editingShift?.date === entry.date && (
                      <div className="bg-blue-50 rounded-lg p-3 space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">Start Time</label>
                            <input
                              type="time"
                              value={formData.startTime}
                              onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">End Time</label>
                            <input
                              type="time"
                              value={formData.endTime}
                              onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                              className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Break Duration (hours)</label>
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max="8"
                            value={formData.breakDuration}
                            onChange={(e) =>
                              setFormData({ ...formData, breakDuration: Number.parseFloat(e.target.value) || 0 })
                            }
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">Description (optional)</label>
                          <input
                            type="text"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="e.g., Morning shift, Overtime"
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={handleSaveShift}
                            className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                          >
                            Save
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="px-3 py-1 bg-gray-300 text-gray-700 text-xs rounded hover:bg-gray-400"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm font-medium text-gray-900">{getTotalHoursForDate(entry).toFixed(2)}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm font-medium text-gray-900">{getTotalBreaksForDate(entry).toFixed(2)}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button
                    onClick={() => handleAddShift(entry.date)}
                    className="flex items-center gap-1 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    Add Shift
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 border-t border-gray-200">
            <tr>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">Total</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {entries.reduce((sum, entry) => sum + (entry.shifts?.length || 0), 0)} shifts
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-blue-600">
                {totalRegular.toFixed(2)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600">
                {totalBreaks.toFixed(2)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                Net: {Math.max(0, totalRegular - totalBreaks).toFixed(2)}h
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
