import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCharacterText(text: string): string {
  if (!text) return '';
  
  let formatted = text
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-bold">$1</strong>')
    .replace(/<b>(.+?)<\/b>/gi, '<strong class="font-bold">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em class="italic">$1</em>')
    .replace(/<i>(.+?)<\/i>/gi, '<em class="italic">$1</em>')
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong class="font-bold"><em>$1</em></strong>')
    .replace(/<b><i>(.+?)<\/i><\/b>/gi, '<strong class="font-bold"><em>$1</em></strong>')
    .replace(/<i><b>(.+?)<\/b><\/i>/gi, '<strong class="font-bold"><em>$1</em></strong>')
    .replace(/==(.+?)==/g, '<span class="text-amber-400 bg-amber-900/30 px-1 rounded">$1</span>')
    .replace(/<mark>(.+?)<\/mark>/gi, '<span class="text-amber-400 bg-amber-900/30 px-1 rounded">$1</span>');
  
  return formatted;
}

export function formatInline(text: string): string {
  if (!text) return '';
  
  let formatted = text
    .replace(/\*\*(.+?)\*\*/g, '**$1**')
    .replace(/\*(.+?)\*/g, '*$1*')
    .replace(/==(.+?)==/g, '==$1==');
  
  return formatted;
}
