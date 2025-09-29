"use client"

import type React from "react"
import type { Contractor } from "../types/timesheet"
import { User, Clock, Calendar, ChevronRight } from "lucide-react"

interface ContractorSelectionProps {
  contractors: Contractor[]
  onSelectContractor: (contractor: Contractor) => void
}

export const ContractorSelection: React.FC<ContractorSelectionProps> = ({ contractors, onSelectContractor }) => {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900">Select Contractor</h2>
        <p className="text-gray-600 mt-2">Choose a contractor to manage their timesheets</p>
      </div>

      {/* Contractors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {contractors.map((contractor) => (
          <div
            key={contractor.id}
            onClick={() => onSelectContractor(contractor)}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md hover:border-blue-300 transition-all duration-200 cursor-pointer group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-100 rounded-full group-hover:bg-blue-200 transition-colors">
                  <User className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                    {contractor.name}
                  </h3>
                  <p className="text-sm text-gray-600">{contractor.email}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors" />
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="w-4 h-4" />
                <span>Department: {contractor.department}</span>
              </div>

              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>Rate: ${contractor.hourlyRate}/hour</span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="text-sm text-gray-500">Active Timesheets</span>
                <span className="text-sm font-medium text-blue-600">{contractor.activeTimesheets}</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100">
              <div
                className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                  contractor.status === "Active" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                }`}
              >
                {contractor.status}
              </div>
            </div>
          </div>
        ))}
      </div>

      {contractors.length === 0 && (
        <div className="text-center py-12">
          <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No contractors found</h3>
          <p className="text-gray-600">Add contractors to start managing timesheets.</p>
        </div>
      )}
    </div>
  )
}
