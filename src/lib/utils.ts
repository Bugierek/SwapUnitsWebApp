import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * The unit for the visible viewport's height: dvh where the browser supports it, vh otherwise.
 * On iOS Safari 100vh is the height with the address bar hidden, so a menu sized with it runs
 * past the bottom of the screen. For menus, which only render in the browser.
 */
export function visibleViewportUnit(): 'dvh' | 'vh' {
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('height', '100dvh')
    ? 'dvh'
    : 'vh'
}
