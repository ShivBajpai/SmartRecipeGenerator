import { useState, useCallback } from 'react'

/**
 * Reusable boolean toggle hook for menus, modals, drawers, and panels.
 *
 * @param {boolean} initialValue - Starting open/closed state.
 * @returns {{ isOpen: boolean, open: Function, close: Function, toggle: Function }}
 */
export function useToggle(initialValue = false) {
  const [isOpen, setIsOpen] = useState(initialValue)

  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])
  const toggle = useCallback(() => setIsOpen((prev) => !prev), [])

  return { isOpen, open, close, toggle }
}
