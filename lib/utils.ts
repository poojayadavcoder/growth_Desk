import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Safely parse a monetary value from MongoDB/Mongoose
 * Handles Decimal128 in both lean and non-lean modes
 */

export function safeParseDecimal(decimal: any): number {
    if (decimal === null || decimal === undefined) return 0;
    
    // Handle lean mode Decimal128
    if (typeof decimal === "object" && "$numberDecimal" in decimal) {
      return parseFloat(decimal.$numberDecimal) || 0;
    }
    
    // Handle Mongoose Decimal128 object or already a number/string
    const strValue = decimal.toString();
    const parsed = parseFloat(strValue);
    
    return isNaN(parsed) ? 0 : parsed;
}
