import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useId,
  useCallback,
} from 'react'
import { createPortal } from 'react-dom'
import { ChevronDownIcon, CheckIcon } from './Icons.jsx'

export function CustomSelect({
  id,
  value,
  onChange,
  options = [],
  placeholder = '请选择',
  disabled = false,
  size = 'md',
  className = '',
  ariaLabel,
  minMenuWidth,
  renderValue,
  renderOption,
}) {
  const autoId = useId()
  const triggerId = id || `cs-${autoId}`
  const listboxId = `${triggerId}-listbox`

  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const closeTimerRef = useRef(null)
  const rafRef = useRef(null)
  const resolvedMinMenuWidth = minMenuWidth ?? (size === 'sm' ? 116 : 180)

  const [mounted, setMounted] = useState(false)
  const [phase, setPhase] = useState('closed') // 'closed' | 'entering' | 'open' | 'closing'
  const [placement, setPlacement] = useState('bottom') // 'bottom' | 'top'
  const [menuStyle, setMenuStyle] = useState({})
  const [activeIndex, setActiveIndex] = useState(-1)

  const selectedIndex = options.findIndex((o) => String(o.value) === String(value))
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null
  const isOpen = phase === 'entering' || phase === 'open'

  const clearTimers = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  const computePosition = useCallback(
    (measuredHeight = null, measuredWidth = null) => {
      const trigger = triggerRef.current
      if (!trigger) return
      const rect = trigger.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const margin = 8
      const gap = 6
      const maxCap = 310

      const estHeight =
        measuredHeight || Math.min(options.length * (size === 'sm' ? 32 : 40) + 12, maxCap)
      const spaceBelow = vh - rect.bottom - margin
      const spaceAbove = rect.top - margin

      const shouldFlipUp = spaceBelow < estHeight && spaceAbove > spaceBelow
      const nextPlacement = shouldFlipUp ? 'top' : 'bottom'

      const capWidth = Math.min(360, vw - margin * 2)
      const minW = Math.min(
        Math.max(rect.width, resolvedMinMenuWidth),
        capWidth
      )
      const effectiveWidth = measuredWidth
        ? Math.min(Math.max(measuredWidth, minW), capWidth)
        : minW

      let left = rect.left
      if (left + effectiveWidth > vw - margin) {
        left = Math.max(margin, vw - effectiveWidth - margin)
      }

      const maxHeight = Math.max(
        120,
        Math.min(maxCap, (shouldFlipUp ? spaceAbove : spaceBelow) - gap)
      )

      const nextStyle = {
        left: `${Math.round(left)}px`,
        minWidth: `${Math.round(minW)}px`,
        width: 'max-content',
        maxWidth: 'min(360px, calc(100vw - 16px))',
        maxHeight: `${Math.round(maxHeight)}px`,
      }

      if (shouldFlipUp) {
        nextStyle.bottom = `${Math.round(vh - rect.top + gap)}px`
        nextStyle.top = 'auto'
      } else {
        nextStyle.top = `${Math.round(rect.bottom + gap)}px`
        nextStyle.bottom = 'auto'
      }

      setPlacement(nextPlacement)
      setMenuStyle(nextStyle)
    },
    [options.length, size, resolvedMinMenuWidth]
  )

  const openMenu = useCallback(() => {
    if (disabled || options.length === 0) return
    clearTimers()
    computePosition()
    setMounted(true)
    setPhase('entering')

    const initialIdx =
      selectedIndex >= 0 && !options[selectedIndex]?.disabled
        ? selectedIndex
        : options.findIndex((o) => !o.disabled)
    setActiveIndex(initialIdx)

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = requestAnimationFrame(() => {
        setPhase('open')
      })
    })
  }, [disabled, options, clearTimers, computePosition, selectedIndex])

  const closeMenu = useCallback(
    (restoreFocus = false) => {
      if (!mounted && phase === 'closed') return
      clearTimers()
      setPhase('closing')
      closeTimerRef.current = setTimeout(() => {
        const menuEl = menuRef.current
        if (menuEl && typeof menuEl.hidePopover === 'function') {
          try {
            if (menuEl.matches(':popover-open')) {
              menuEl.hidePopover()
            }
          } catch {
            // Ignore popover state errors
          }
        }
        setMounted(false)
        setPhase('closed')
      }, 160)

      if (restoreFocus) {
        triggerRef.current?.focus()
      }
    },
    [mounted, phase, clearTimers]
  )

  // Promote menu to browser top layer if supported so it renders above <dialog>
  useLayoutEffect(() => {
    if (!mounted) return
    const menuEl = menuRef.current
    if (!menuEl) return
    if (typeof menuEl.showPopover === 'function') {
      try {
        if (!menuEl.matches(':popover-open')) {
          menuEl.showPopover()
        }
      } catch {
        // Fallback to z-index fixed positioning
      }
    }
    computePosition(menuEl.offsetHeight, menuEl.offsetWidth)
    const clampRaf = requestAnimationFrame(() => {
      if (menuRef.current) {
        computePosition(menuRef.current.offsetHeight, menuRef.current.offsetWidth)
      }
    })
    return () => cancelAnimationFrame(clampRaf)
  }, [mounted, computePosition])

  // Scroll active option inside the menu only (never scroll ancestor containers like <dialog>)
  useEffect(() => {
    if (!isOpen || activeIndex < 0 || !menuRef.current) return
    const menu = menuRef.current
    const optEl = menu.querySelector(`[data-option-index="${activeIndex}"]`)
    if (optEl) {
      const top = optEl.offsetTop
      const bottom = top + optEl.offsetHeight
      if (top < menu.scrollTop) {
        menu.scrollTop = top
      } else if (bottom > menu.scrollTop + menu.clientHeight) {
        menu.scrollTop = bottom - menu.clientHeight
      }
    }
  }, [isOpen, activeIndex])

  // Outside click, resize, and outside-menu scroll listeners
  useEffect(() => {
    if (!mounted || phase === 'closing') return

    const handlePointerDown = (e) => {
      const target = e.target
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return
      }
      closeMenu(false)
    }

    const handleResize = () => closeMenu(false)

    const handleScroll = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) {
        return
      }
      closeMenu(false)
    }

    document.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('resize', handleResize)
    window.addEventListener('scroll', handleScroll, true)
    const portalTarget =
    (typeof document !== 'undefined' &&
      triggerRef.current?.closest('dialog')) ||
    (typeof document !== 'undefined' ? document.body : null)

  return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [mounted, phase, closeMenu])

  useEffect(() => clearTimers, [clearTimers])

  const findNextEnabledIndex = (startIdx, direction) => {
    if (options.length === 0) return -1
    let idx = startIdx
    for (let i = 0; i < options.length; i += 1) {
      idx = (idx + direction + options.length) % options.length
      if (!options[idx]?.disabled) return idx
    }
    return -1
  }

  const handleSelectOption = (opt) => {
    if (!opt || opt.disabled) return
    if (String(opt.value) !== String(value)) {
      onChange?.(opt.value)
    }
    closeMenu(true)
  }

  const handleTriggerKeyDown = (e) => {
    if (disabled) return

    if (!isOpen) {
      if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowUp' ||
        e.key === 'Enter' ||
        e.key === ' '
      ) {
        e.preventDefault()
        openMenu()
      }
      return
    }

    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      closeMenu(true)
      return
    }

    if (e.key === 'Tab') {
      closeMenu(false)
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const base = activeIndex >= 0 ? activeIndex : -1
      setActiveIndex(findNextEnabledIndex(base, 1))
      return
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const base = activeIndex >= 0 ? activeIndex : 0
      setActiveIndex(findNextEnabledIndex(base, -1))
      return
    }

    if (e.key === 'Home') {
      e.preventDefault()
      setActiveIndex(options.findIndex((o) => !o.disabled))
      return
    }

    if (e.key === 'End') {
      e.preventDefault()
      for (let i = options.length - 1; i >= 0; i -= 1) {
        if (!options[i]?.disabled) {
          setActiveIndex(i)
          break
        }
      }
      return
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (activeIndex >= 0 && options[activeIndex]) {
        handleSelectOption(options[activeIndex])
      }
    }
  }

  const activeDescendantId =
    isOpen && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined

  const menuStateClass =
    phase === 'open'
      ? 'is-open'
      : phase === 'closing'
        ? 'is-closing'
        : 'is-entering'

  const portalTarget =
    (typeof document !== 'undefined' &&
      triggerRef.current?.closest('dialog')) ||
    (typeof document !== 'undefined' ? document.body : null)

  return (
    <div
      className={`custom-select ${size === 'sm' ? 'is-sm' : ''} ${isOpen ? 'is-open' : ''} ${className}`}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={mounted ? listboxId : undefined}
        aria-activedescendant={activeDescendantId}
        aria-label={ariaLabel}
        disabled={disabled}
        className="custom-select-trigger"
        onClick={() => {
          if (isOpen) {
            closeMenu(false)
          } else {
            openMenu()
          }
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="custom-select-value">
          {selectedOption ? (
            renderValue ? (
              renderValue(selectedOption)
            ) : (
              <span className="custom-select-value-text">{selectedOption.label}</span>
            )
          ) : (
            <span className="custom-select-placeholder">{placeholder}</span>
          )}
        </span>
        <ChevronDownIcon size={14} className="custom-select-chevron" />
      </button>

      {mounted &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            popover="manual"
            aria-label={ariaLabel || placeholder}
            style={menuStyle}
            className={`custom-select-menu placement-${placement} ${size === 'sm' ? 'is-sm' : ''} ${menuStateClass}`}
            onMouseDown={(e) => {
              // Keep keyboard focus on trigger while interacting with options
              e.preventDefault()
            }}
          >
            {options.map((opt, idx) => {
              const isSelected = String(opt.value) === String(value)
              const isFocused = idx === activeIndex
              const portalTarget =
    (typeof document !== 'undefined' &&
      triggerRef.current?.closest('dialog')) ||
    (typeof document !== 'undefined' ? document.body : null)

  return (
                <button
                  key={String(opt.value)}
                  id={`${listboxId}-opt-${idx}`}
                  data-option-index={idx}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={Boolean(opt.disabled)}
                  disabled={Boolean(opt.disabled)}
                  className={`custom-select-option ${isSelected ? 'is-selected' : ''} ${isFocused ? 'is-focused' : ''}`}
                  onMouseEnter={() => {
                    if (!opt.disabled) setActiveIndex(idx)
                  }}
                  onClick={() => handleSelectOption(opt)}
                >
                  <span className="custom-select-option-main">
                    {renderOption ? (
                      renderOption(opt, { isSelected, isFocused })
                    ) : (
                      <span className="custom-select-option-label">
                        {opt.label}
                      </span>
                    )}
                  </span>
                  <span className="custom-select-check" aria-hidden="true">
                    {isSelected && <CheckIcon size={14} />}
                  </span>
                </button>
              )
            })}
          </div>,
          portalTarget
        )}
    </div>
  )
}
