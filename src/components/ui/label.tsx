import { forwardRef } from "react"
import { cn } from "@/lib/utils"

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {}

const Label = forwardRef<HTMLLabelElement, LabelProps>(({ className, ...props }, ref) => (
  <label
    className={cn("text-sm font-medium text-gray-700 leading-none", className)}
    ref={ref}
    {...props}
  />
))
Label.displayName = "Label"

export { Label }
