import type React from "react"
import { Clock } from "lucide-react"

export const Header: React.FC = () => {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Bill and Pay</h1>
              <p className="text-sm text-gray-600">Smart timesheet management</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
