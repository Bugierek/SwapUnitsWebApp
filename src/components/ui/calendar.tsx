"use client"

import * as React from "react"
import { format } from "date-fns"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DateLib, DayPicker, DayPickerProps, CaptionProps, useNavigation } from "react-day-picker"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useLocale } from "@/i18n/locale-provider"
import { capitalize } from "@/i18n/unit-names"

// fromYear/toYear bound the year menu: by default 1999 (the first ECB rates) to this year.
export type CalendarProps = DayPickerProps & { fromYear?: number; toYear?: number }

interface CustomCaptionProps extends CaptionProps {
  fromYear: number
  toYear: number
}

function CustomCaption(props: CustomCaptionProps) {
  const { goToMonth, nextMonth, previousMonth } = useNavigation()
  const { fromYear, toYear, calendarMonth } = props
  const { bundle } = useLocale()
  
  const currentMonth = calendarMonth.date
  
  // Month names from the same date-fns locale as the weekdays (English: January … December),
  // standalone and capitalized as menu items (Polish, French, Spanish and Italian write them in lowercase).
  const dateLocale = bundle?.dateLocale
  const months = React.useMemo(
    () => Array.from({ length: 12 }, (_, i) => capitalize(format(new Date(2000, i, 1), "LLLL", { locale: dateLocale }))),
    [dateLocale]
  )
  
  const years = Array.from(
    { length: toYear - fromYear + 1 },
    (_, i) => fromYear + i
  )

  return (
    <div className="flex items-center justify-center gap-2 pt-1 mb-2">
      {/* Previous arrow */}
      <Button
        variant="outline"
        className="h-9 w-9 md:h-7 md:w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
        disabled={!previousMonth}
        onClick={() => previousMonth && goToMonth(previousMonth)}
      >
        <ChevronLeft className="h-5 w-5 md:h-4 md:w-4" />
      </Button>
      
      {/* Month dropdown */}
      <Select
        value={currentMonth.getMonth().toString()}
        onValueChange={(value) => {
          const newDate = new Date(currentMonth)
          newDate.setMonth(parseInt(value))
          goToMonth(newDate)
        }}
      >
        <SelectTrigger className="h-9 md:h-7 w-[124px] text-base md:text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {months.map((month, i) => (
            <SelectItem key={i} value={i.toString()} className="text-base md:text-sm">
              {month}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      
      {/* Year dropdown */}
      <Select
        value={currentMonth.getFullYear().toString()}
        onValueChange={(value) => {
          const newDate = new Date(currentMonth)
          newDate.setFullYear(parseInt(value))
          goToMonth(newDate)
        }}
      >
        <SelectTrigger className="h-9 md:h-7 w-[80px] text-base md:text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          {years.map((year) => (
            <SelectItem key={year} value={year.toString()} className="text-base md:text-sm">
              {year}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      
      {/* Next arrow */}
      <Button
        variant="outline"
        className="h-9 w-9 md:h-7 md:w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
        disabled={!nextMonth}
        onClick={() => nextMonth && goToMonth(nextMonth)}
      >
        <ChevronRight className="h-5 w-5 md:h-4 md:w-4" />
      </Button>
    </div>
  )
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  fromYear = 1999,
  toYear = new Date().getFullYear(),
  ...props
}: CalendarProps) {
  const { bundle, t } = useLocale()
  
  return (
    <DayPicker
      // The chosen language's date-fns locale: weekday names, the first day of the week and the
      // dates in screen-reader labels (undefined in English, react-day-picker's default).
      locale={bundle?.dateLocale}
      labels={{
        labelDayButton: (date, modifiers, options, dateLib) => {
          let label = (dateLib ?? new DateLib(options)).format(date, "PPPP")
          if (modifiers.today) label = t("Today, {date}", { date: label })
          if (modifiers.selected) label = t("{date}, selected", { date: label })
          return label
        },
      }}
      showOutsideDays={showOutsideDays}
      fixedWeeks
      fromYear={fromYear}
      toYear={toYear}
      className={cn("p-4 md:p-3", className)}
      components={{
        MonthCaption: (captionProps) => <CustomCaption {...captionProps} fromYear={fromYear} toYear={toYear} />,
      }}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        month_caption: "invisible",
        caption_label: "invisible",
        nav: "hidden",
        month_grid: "w-full border-collapse space-y-1",
        weekdays: "flex",
        weekday:
          "text-muted-foreground rounded-md w-11 md:w-9 font-normal text-base md:text-[0.8rem]",
        week: "flex w-full mt-2",
        day: "h-11 w-11 md:h-9 md:w-9 text-center text-base md:text-sm p-0 relative",
        day_button: cn(
          buttonVariants({ variant: "ghost" }),
          "h-11 w-11 md:h-9 md:w-9 p-0 font-normal aria-selected:opacity-100 cursor-pointer"
        ),
        range_end: "day-range-end",
        selected:
          "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
        today: "bg-accent text-accent-foreground",
        outside:
          "day-outside text-muted-foreground aria-selected:bg-accent/50 aria-selected:text-muted-foreground",
        disabled: "text-muted-foreground opacity-50",
        range_middle:
          "aria-selected:bg-accent aria-selected:text-accent-foreground",
        hidden: "invisible",
        ...classNames,
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
