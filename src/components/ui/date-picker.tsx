"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/i18n/locale-provider"

export interface DatePickerProps {
  date?: Date
  onDateChange: (date: Date | undefined) => void
  minDate?: Date
  maxDate?: Date
  placeholder?: string
  className?: string
  disabled?: boolean
  /** The trigger button's id, for a <label htmlFor>. */
  id?: string
  /** The calendar's year menu (default 1999 to this year, the FX rates' range). */
  fromYear?: number
  toYear?: number
  /** The "Today" button; by default it clears the date (the FX pickers' live rates). */
  onToday?: () => void
  /** The month the calendar opens on while no date is picked (this month when not given). */
  defaultMonth?: Date
}

export function DatePicker({
  date,
  onDateChange,
  minDate,
  maxDate,
  placeholder = "Pick a date",
  className,
  disabled,
  id,
  fromYear,
  toYear,
  onToday,
  defaultMonth,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const isMobile = useIsMobile()
  const { bundle, t } = useLocale()
  // The chosen language's medium date ("Dec 4, 2026", "4 gru 2026"); English when none is set.
  const dateLabel = date ? format(date, "PP", { locale: bundle?.dateLocale }) : null

  const handleSelect = (selectedDate: Date | undefined) => {
    // Normalize the date to UTC midnight to avoid timezone issues
    if (selectedDate) {
      const normalizedDate = new Date(Date.UTC(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate()
      ))
      onDateChange(normalizedDate)
      setOpen(false)
    } else {
      onDateChange(undefined)
    }
  }

  const handleToday = () => {
    if (onToday) onToday()
    else onDateChange(undefined)
    setOpen(false)
  }

  const triggerButton = (
    <Button
      id={id}
      variant="outline"
      disabled={disabled}
      className={cn(
        "justify-start text-left font-normal h-8 px-2 gap-2",
        !date && "text-muted-foreground",
        className
      )}
    >
      <CalendarIcon className="h-4 w-4" />
      {dateLabel ?? <span>{placeholder}</span>}
    </Button>
  )

  const calendarContent = (
    <>
      <Calendar
        mode="single"
        selected={date}
        onSelect={handleSelect}
        disabled={(day) => {
          if (minDate && day < minDate) return true
          if (maxDate && day > maxDate) return true
          return false
        }}
        defaultMonth={date ?? defaultMonth}
        fromYear={fromYear}
        toYear={toYear}
        initialFocus
      />
      <div className="border-t p-3">
        <Button
          variant="outline"
          className="w-full"
          onClick={handleToday}
        >
          {t("Today")}
        </Button>
      </div>
    </>
  )

  // Use Dialog on mobile, Popover on desktop
  if (isMobile) {
    return (
      <>
        <Button
          id={id}
          variant="outline"
          disabled={disabled}
          onClick={() => setOpen(true)}
          className={cn(
            "justify-start text-left font-normal h-8 px-2 gap-2",
            !date && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="h-4 w-4" />
          {dateLabel ?? <span>{placeholder}</span>}
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-[calc(100vw-2rem)] p-0">
            <DialogHeader className="px-4 pt-4 pb-0 text-center">
              <DialogTitle>{t("Select date")}</DialogTitle>
            </DialogHeader>
            <div className="w-full flex justify-center px-4 pb-4">
              <div className="w-fit">
                {calendarContent}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {triggerButton}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        {calendarContent}
      </PopoverContent>
    </Popover>
  )
}
