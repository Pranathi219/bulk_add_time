"use client"

import { useState } from "react"
import { Header } from "@/components/Header"
import { ContractorSelection } from "@/components/ContractorSelection"
import { TimesheetSelection } from "@/components/TimesheetSelection"
import { TimesheetView } from "@/components/TimesheetView"
import { ChatModal } from "@/components/ChatModal"
import { MessageSquare } from "lucide-react"

import type { Contractor, Timesheet, Shift } from "@/types/timesheet"

import { useTimesheets } from "@/hooks/useTimesheets"

export default function HomePage() {
  /* HOOK */
  const {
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
    updateMultipleTimesheets, // Add this
    addShiftToMultipleTimesheets, // Add this
  } = useTimesheets()

  /* LOCAL STATE */
  const [selectedContractor, setSelectedContractor] = useState<Contractor | null>(null)
  const [view, setView] = useState<"contractor-selection" | "timesheet-selection" | "timesheet-view">(
    "contractor-selection",
  )
  const [isChatOpen, setIsChatOpen] = useState(false)

  /* NAVIGATION HANDLERS */
  const selectContractor = (c: Contractor) => {
    setSelectedContractor(c)
    setView("timesheet-selection")
  }

  const backToContractors = () => {
    setSelectedContractor(null)
    setCurrentTimesheet(null)
    setView("contractor-selection")
  }

  const viewTimesheet = (ts: Timesheet) => {
    setCurrentTimesheet(ts)
    setView("timesheet-view")
  }

  const backToTimesheets = () => {
    setCurrentTimesheet(null)
    setView("timesheet-selection")
  }

  /* TIMESHEET ACTIONS */
  const saveTimesheet = () => {
    if (!currentTimesheet) return
    updateTimesheet(currentTimesheet.id, {})
    alert("Draft saved!")
  }

  const submitTimesheet = () => {
    if (!currentTimesheet) return
    updateTimesheet(currentTimesheet.id, { status: "Submitted" })
    alert("Timesheet submitted!")
  }

  /* CHAT → HOOK BRIDGES */
  const chatUpdateEntries = (u: { date: string; regularHours: number; breaks: number }[]) =>
    currentTimesheet && updateMultipleEntries(currentTimesheet.id, u)

  const chatAddShift = (d: string, s: Omit<Shift, "id">) => currentTimesheet && addShift(currentTimesheet.id, d, s)

  const chatUpdateShift = (d: string, id: string, s: Partial<Shift>) =>
    currentTimesheet && updateShift(currentTimesheet.id, d, id, s)

  const chatRemoveShift = (d: string, id: string) => currentTimesheet && removeShift(currentTimesheet.id, d, id)

  // New handler to set currentTimesheet from chat modal
  const handleTimesheetSelectedFromChat = (timesheet: Timesheet) => {
    setCurrentTimesheet(timesheet)
  }

  // New bulk update handlers
  const chatBulkUpdateEntries = (
    timesheetIds: string[],
    updates: { date: string; regularHours: number; breaks: number }[],
  ) => {
    console.log("Bulk updating entries for timesheets:", timesheetIds, "with updates:", updates)
    updateMultipleTimesheets(timesheetIds, updates)
  }

  const chatBulkAddShift = (timesheetIds: string[], date: string, shift: Omit<Shift, "id">) => {
    console.log("Bulk adding shift for timesheets:", timesheetIds, "on date:", date, "shift:", shift)
    addShiftToMultipleTimesheets(timesheetIds, date, shift)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {view === "contractor-selection" && (
          <ContractorSelection contractors={contractors} onSelectContractor={selectContractor} />
        )}

        {view === "timesheet-selection" && selectedContractor && (
          <TimesheetSelection
            contractor={selectedContractor}
            timesheets={timesheets.filter((t) => t.contractorId === selectedContractor.id)}
            onViewTimesheet={viewTimesheet}
            onBack={backToContractors}
          />
        )}

        {view === "timesheet-view" && currentTimesheet && (
          <TimesheetView
            timesheet={currentTimesheet}
            onBack={backToTimesheets}
            onUpdateEntry={updateEntry.bind(null, currentTimesheet.id)}
            onUpdateEntries={chatUpdateEntries}
            onSave={saveTimesheet}
            onSubmit={submitTimesheet}
            onAddShift={chatAddShift}
            onUpdateShift={chatUpdateShift}
            onRemoveShift={chatRemoveShift}
          />
        )}
      </main>

      {/* Floating chat button - visible from all views */}
      <button
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-6 right-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white p-4 rounded-full shadow-lg hover:from-purple-700 hover:to-pink-700 hover:scale-110 transition-all duration-200 z-50"
        title="Chat with Karana"
      >
        <MessageSquare className="w-6 h-6" />
      </button>

      <ChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        contractors={contractors}
        timesheets={timesheets}
        onUpdateEntries={chatUpdateEntries}
        onAddShift={chatAddShift}
        onUpdateShift={chatUpdateShift}
        onRemoveShift={chatRemoveShift}
        onTimesheetSelectedFromChat={handleTimesheetSelectedFromChat}
        initialTimesheet={currentTimesheet}
        initialSelectedContractor={selectedContractor} // Pass selectedContractor here
        onBulkUpdateEntries={chatBulkUpdateEntries} // Pass new bulk handler
        onBulkAddShift={chatBulkAddShift} // Pass new bulk handler
      />
    </div>
  )
}
