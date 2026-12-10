import React from 'react'

function Svg({ size = 16, className = '', children, viewBox = '0 0 24 24' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function DsgWordmark({ height = 20, showSubtitle = false, className = '' }) {
  if (showSubtitle) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={86}
        height={33}
        viewBox="0 0 116 46"
        fill="none"
        stroke="none"
        className={className}
        aria-hidden="true"
      >
        <g fill="currentColor" transform="translate(0.5 0) scale(1.36 1.15)">
          {/* D: wide industrial rounded-rectangle block letter */}
          <path
            fillRule="evenodd"
            d="M2.5 2H18a8 8 0 0 1 8 8v6a8 8 0 0 1-8 8H2.5A1.5 1.5 0 0 1 1 22.5v-19A1.5 1.5 0 0 1 2.5 2Zm4 4.5v13h10.5a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-3.5-3.5H6.5Z"
          />
          {/* S: wide industrial rounded-rectangle block letter */}
          <path d="M35.5 2H53a1.5 1.5 0 0 1 1.5 1.5V5A1.5 1.5 0 0 1 53 6.5H35.5a.5.5 0 0 0-.5.5v3.25a.5.5 0 0 0 .5.5h13a6 6 0 0 1 6 6V18a6 6 0 0 1-6 6H31a1.5 1.5 0 0 1-1.5-1.5V21a1.5 1.5 0 0 1 1.5-1.5h17.5a.5.5 0 0 0 .5-.5v-3.25a.5.5 0 0 0-.5-.5h-13a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6Z" />
          {/* G: wide industrial rounded-rectangle block letter */}
          <path d="M64 2h17.5A1.5 1.5 0 0 1 83 3.5V5a1.5 1.5 0 0 1-1.5 1.5H64a.5.5 0 0 0-.5.5v12a.5.5 0 0 0 .5.5h13a.5.5 0 0 0 .5-.5v-3.25a.5.5 0 0 0-.5-.5h-6a1.5 1.5 0 0 1-1.5-1.5v-1.5a1.5 1.5 0 0 1 1.5-1.5h10.5A1.5 1.5 0 0 1 83 12.25V18a6 6 0 0 1-6 6H64a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6Z" />
        </g>
        <text
          x="58"
          y="40.5"
          textAnchor="middle"
          textLength="112"
          lengthAdjust="spacingAndGlyphs"
          fill="var(--brand-subtitle-color, var(--text-secondary))"
          fontFamily="Georgia, 'Times New Roman', Times, serif"
          fontSize="8.6"
          fontWeight="400"
        >
          information management expert®
        </text>
      </svg>
    )
  }

  const width = Math.round((height * 84) / 26)
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 84 26"
      fill="currentColor"
      stroke="none"
      className={className}
      aria-hidden="true"
    >
      {/* D: wide industrial rounded-rectangle block letter */}
      <path
        fillRule="evenodd"
        d="M2.5 2H18a8 8 0 0 1 8 8v6a8 8 0 0 1-8 8H2.5A1.5 1.5 0 0 1 1 22.5v-19A1.5 1.5 0 0 1 2.5 2Zm4 4.5v13h10.5a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-3.5-3.5H6.5Z"
      />
      {/* S: wide industrial rounded-rectangle block letter */}
      <path d="M35.5 2H53a1.5 1.5 0 0 1 1.5 1.5V5A1.5 1.5 0 0 1 53 6.5H35.5a.5.5 0 0 0-.5.5v3.25a.5.5 0 0 0 .5.5h13a6 6 0 0 1 6 6V18a6 6 0 0 1-6 6H31a1.5 1.5 0 0 1-1.5-1.5V21a1.5 1.5 0 0 1 1.5-1.5h17.5a.5.5 0 0 0 .5-.5v-3.25a.5.5 0 0 0-.5-.5h-13a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6Z" />
      {/* G: wide industrial rounded-rectangle block letter */}
      <path d="M64 2h17.5A1.5 1.5 0 0 1 83 3.5V5a1.5 1.5 0 0 1-1.5 1.5H64a.5.5 0 0 0-.5.5v12a.5.5 0 0 0 .5.5h13a.5.5 0 0 0 .5-.5v-3.25a.5.5 0 0 0-.5-.5h-6a1.5 1.5 0 0 1-1.5-1.5v-1.5a1.5 1.5 0 0 1 1.5-1.5h10.5A1.5 1.5 0 0 1 83 12.25V18a6 6 0 0 1-6 6H64a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6Z" />
    </svg>
  )
}

export function LogoIcon({ size = 18, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" />
      <path d="M12 22V12" />
      <path d="M21 7l-9 5-9-5" />
    </Svg>
  )
}

export function ClusterIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <rect x="3" y="4" width="18" height="6" rx="1.5" />
      <rect x="3" y="14" width="18" height="6" rx="1.5" />
      <circle cx="7" cy="7" r="0.75" fill="currentColor" stroke="none" />
      <circle cx="7" cy="17" r="0.75" fill="currentColor" stroke="none" />
      <path d="M11 7h6" />
      <path d="M11 17h6" />
    </Svg>
  )
}

export function TopicIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h10" />
      <circle cx="18" cy="18" r="2" />
    </Svg>
  )
}

export function GroupIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <circle cx="16.5" cy="9" r="2.25" />
      <path d="M16 14.2a4.5 4.5 0 0 1 4.5 4.3" />
    </Svg>
  )
}

export function SearchIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </Svg>
  )
}

export function PlusIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Svg>
  )
}

export function RefreshIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </Svg>
  )
}

export function SyncIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M3 12a9 9 0 0 1 14.85-6.85L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-14.85 6.85L3 16" />
      <path d="M3 21v-5h5" />
    </Svg>
  )
}

export function SettingsIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </Svg>
  )
}

export function TrashIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </Svg>
  )
}

export function BroomIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="m14 4 6 6" />
      <path d="m17 7-7 7" />
      <path d="M5 14l5 5" />
      <path d="M3 20c1.5-2.5 3-3.5 5-5l4 4c-1.5 1-3.5 2-6 2-1.2 0-2.2-.4-3-1z" />
    </Svg>
  )
}

export function CopyIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </Svg>
  )
}

export function CheckIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M20 6 9 17l-5-5" />
    </Svg>
  )
}

export function SendIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M22 2 11 13" />
      <path d="m22 2-7 20-4-9-9-4 20-7z" />
    </Svg>
  )
}

export function PlayIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <polygon points="6 4 20 12 6 20 6 4" />
    </Svg>
  )
}

export function PauseIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </Svg>
  )
}

export function FilterIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M3 5h18l-7 8v5l-4 2v-7L3 5z" />
    </Svg>
  )
}

export function ChevronLeftIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="m15 6-6 6 6 6" />
    </Svg>
  )
}

export function ChevronRightIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="m9 6 6 6-6 6" />
    </Svg>
  )
}

export function ChevronDownIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  )
}

export function CloseIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Svg>
  )
}

export function AlertIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <path d="M12 9v4" />
      <circle cx="12" cy="17" r="0.75" fill="currentColor" stroke="none" />
    </Svg>
  )
}

export function InfoIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <circle cx="12" cy="8" r="0.75" fill="currentColor" stroke="none" />
    </Svg>
  )
}

export function UploadIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m17 8-5-5-5 5" />
      <path d="M12 3v12" />
    </Svg>
  )
}

export function CodeIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="m8 7-5 5 5 5" />
      <path d="m16 7 5 5-5 5" />
      <path d="m14 4-4 16" />
    </Svg>
  )
}

export function TreeIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <rect x="3" y="3" width="6" height="4" rx="1" />
      <rect x="13" y="9" width="8" height="4" rx="1" />
      <rect x="13" y="17" width="8" height="4" rx="1" />
      <path d="M6 7v12h7" />
      <path d="M6 11h7" />
    </Svg>
  )
}

export function WrapIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M3 6h18" />
      <path d="M3 12h13a3 3 0 0 1 0 6h-4" />
      <path d="m14 16-2 2 2 2" />
      <path d="M3 18h5" />
    </Svg>
  )
}

export function DownloadIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <path d="M12 15V3" />
    </Svg>
  )
}

export function SlidersIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
      <circle cx="9" cy="6" r="2" fill="var(--bg-surface, currentColor)" />
      <circle cx="15" cy="12" r="2" fill="var(--bg-surface, currentColor)" />
      <circle cx="10" cy="18" r="2" fill="var(--bg-surface, currentColor)" />
    </Svg>
  )
}

export function EyeIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" />
      <circle cx="12" cy="12" r="3" />
    </Svg>
  )
}

export function EyeOffIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <path d="M2 2l20 20" />
    </Svg>
  )
}

export function ExternalIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M14 3h7v7" />
      <path d="M10 14 21 3" />
      <path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
    </Svg>
  )
}

export function ShieldIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </Svg>
  )
}

export function MenuIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </Svg>
  )
}

export function ArrowLeftIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </Svg>
  )
}

export function MaximizeIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M15 3h6v6" />
      <path d="M9 21H3v-6" />
      <path d="M21 3l-7 7" />
      <path d="M3 21l7-7" />
    </Svg>
  )
}

export function FolderIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M3 6a2 2 0 0 1 2-2h4.2a2 2 0 0 1 1.6.8l1.2 1.6a1 1 0 0 0 .8.4H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z" />
    </Svg>
  )
}

export function FolderOpenIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M3 18V6a2 2 0 0 1 2-2h4l1.6 2H18a2 2 0 0 1 2 2v2" />
      <path d="M3.2 18.4 5.6 11a1.5 1.5 0 0 1 1.4-1h13a1.2 1.2 0 0 1 1.1 1.6l-2.1 6.4a1.5 1.5 0 0 1-1.4 1H4.4a1.2 1.2 0 0 1-1.2-1.6z" />
    </Svg>
  )
}

export function FolderPlusIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M3 6a2 2 0 0 1 2-2h4.2a2 2 0 0 1 1.6.8l1.2 1.6a1 1 0 0 0 .8.4H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z" />
      <path d="M12 10.5v5" />
      <path d="M9.5 13h5" />
    </Svg>
  )
}

export function EditIcon({ size = 16, className = '' }) {
  return (
    <Svg size={size} className={className}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </Svg>
  )
}
