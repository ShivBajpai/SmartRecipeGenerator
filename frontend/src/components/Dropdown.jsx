import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckIcon, ChevronDownIcon, SearchIcon } from './Icons'

/**
 * Accessible, theme-aware custom Dropdown component replacing native <select>
 * elements throughout YumAi.
 *
 * Features:
 * - Rounded modern trigger & animated floating menu
 * - Keyboard navigation (ArrowUp, ArrowDown, Enter, Space, Escape)
 * - Optional search bar for longer lists
 * - Viewport-aware placement (opens upward if space below is tight)
 * - Full Light & Dark mode contrast support
 */
function Dropdown({
  id,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  searchable = false,
  searchPlaceholder = 'Search options...',
  leadingIcon = null,
  disabled = false,
  hasError = false,
  ariaLabel,
  className = '',
  buttonClassName = '',
}) {
  const containerRef = useRef(null)
  const searchInputRef = useRef(null)
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const [openUpward, setOpenUpward] = useState(false)

  // Normalize options so callers can pass either strings or { value, label, hint? }
  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'string' || typeof opt === 'number'
          ? { value: opt, label: String(opt) }
          : opt,
      ),
    [options],
  )

  const filteredOptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!searchable || !query) return normalizedOptions
    return normalizedOptions.filter(
      (opt) =>
        String(opt.label).toLowerCase().includes(query) ||
        String(opt.hint || '').toLowerCase().includes(query),
    )
  }, [normalizedOptions, searchable, searchQuery])

  const selectedOption = normalizedOptions.find((opt) => opt.value === value) || null

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return undefined
    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
        setSearchQuery('')
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
    }
  }, [isOpen])

  // Auto-position menu upward if near viewport bottom
  useEffect(() => {
    if (!isOpen || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    setOpenUpward(spaceBelow < 240 && rect.top > 240)
    if (searchable) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20)
    }
  }, [isOpen, searchable])

  function openMenu() {
    if (disabled) return
    const idx = filteredOptions.findIndex((opt) => opt.value === value)
    setHighlightedIndex(idx >= 0 ? idx : 0)
    setIsOpen(true)
  }

  function closeMenu() {
    setIsOpen(false)
    setSearchQuery('')
  }

  function selectOption(opt) {
    onChange(opt.value)
    closeMenu()
  }

  function handleKeyDown(event) {
    if (disabled) return
    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault()
        closeMenu()
      }
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!isOpen) {
        openMenu()
      } else {
        setHighlightedIndex((prev) =>
          Math.min(filteredOptions.length - 1, prev + 1),
        )
      }
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!isOpen) {
        openMenu()
      } else {
        setHighlightedIndex((prev) => Math.max(0, prev - 1))
      }
      return
    }
    if (event.key === 'Enter' || (event.key === ' ' && !searchable)) {
      if (!isOpen) {
        event.preventDefault()
        openMenu()
      } else if (filteredOptions[highlightedIndex]) {
        event.preventDefault()
        selectOption(filteredOptions[highlightedIndex])
      }
    }
  }

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
        className={[
          'flex w-full items-center justify-between gap-2.5 rounded-2xl border px-4 py-2.5 text-left text-sm font-medium transition-all duration-150 cursor-pointer',
          'bg-[var(--color-surface)] text-ink',
          'focus:outline-none focus:ring-4 focus:ring-sage/15',
          'disabled:cursor-not-allowed disabled:opacity-55',
          hasError
            ? 'border-danger/70 focus:border-danger focus:ring-danger/15'
            : isOpen
              ? 'border-sand-strong ring-4 ring-sage-light'
              : 'border-sand hover:border-sand-strong',
          buttonClassName,
        ].join(' ')}
      >
        <span className="flex min-w-0 items-center gap-2">
          {leadingIcon && (
            <span className="shrink-0 text-ink-subtle">{leadingIcon}</span>
          )}
          <span
            className={`truncate ${selectedOption ? 'text-ink' : 'text-ink-subtle'}`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <ChevronDownIcon
          className={[
            'h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-200',
            isOpen ? 'rotate-180 text-sage' : '',
          ].join(' ')}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-labelledby={id}
          className={[
            'animate-dropdown-in absolute left-0 right-0 z-50 overflow-hidden rounded-2xl border border-sand bg-[var(--color-surface-elevated)] shadow-[var(--shadow-popover)]',
            openUpward ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]',
          ].join(' ')}
        >
          {searchable && (
            <div className="border-b border-sand/80 p-2">
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value)
                    setHighlightedIndex(0)
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-lg border border-sand bg-cream py-1.5 pr-3 pl-8 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/15"
                />
              </div>
            </div>
          )}

          <ul className="max-h-60 overflow-y-auto p-1.5">
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2.5 text-center text-xs text-ink-subtle">
                No matching options
              </li>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value
                const isHighlighted = idx === highlightedIndex
                return (
                  <li key={`${opt.value}-${idx}`} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => selectOption(opt)}
                      className={[
                        'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-sage-light font-semibold text-sage-dark'
                          : isHighlighted
                            ? 'bg-cream-dark text-ink'
                            : 'text-ink-muted hover:bg-cream-dark hover:text-ink',
                      ].join(' ')}
                    >
                      <span className="min-w-0 truncate">
                        <span className="block truncate">{opt.label}</span>
                        {opt.hint && (
                          <span className="block truncate text-[11px] font-normal text-ink-subtle">
                            {opt.hint}
                          </span>
                        )}
                      </span>
                      {isSelected && (
                        <CheckIcon className="h-4 w-4 shrink-0 text-sage" />
                      )}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}

export default Dropdown
