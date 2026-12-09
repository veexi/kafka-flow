import React, { useState, useEffect, useMemo } from 'react'
import { ChevronDownIcon, ChevronRightIcon, CopyIcon, CheckIcon } from './Icons.jsx'

export function tryParseJson(raw) {
  if (typeof raw !== 'string') {
    return { isJson: false, parsed: null, pretty: '' }
  }
  const trimmed = raw.trim()
  if (!trimmed || (!trimmed.startsWith('{') && !trimmed.startsWith('['))) {
    return { isJson: false, parsed: null, pretty: raw }
  }
  try {
    const parsed = JSON.parse(trimmed)
    return {
      isJson: true,
      parsed,
      pretty: JSON.stringify(parsed, null, 2),
    }
  } catch {
    return { isJson: false, parsed: null, pretty: raw }
  }
}

export async function copyText(text) {
  if (text === null || text === undefined) return false
  const str = typeof text === 'string' ? text : String(text)
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(str)
      return true
    } catch {
      // Fallback below for non-HTTPS intranet environments
    }
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = str
    ta.style.position = 'fixed'
    ta.style.top = '0'
    ta.style.left = '0'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export function formatBytes(bytes) {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return '0 B'
  if (bytes === 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatDateTime(ts) {
  if (ts === null || ts === undefined || ts < 0) return '—'
  const date = new Date(ts)
  if (Number.isNaN(date.getTime())) return '—'
  const pad = (n, len = 2) => String(n).padStart(len, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`
}

export function formatRelativeTime(ts) {
  if (ts === null || ts === undefined || ts < 0) return ''
  const diffSec = Math.floor((Date.now() - ts) / 1000)
  if (diffSec < 0) return '刚刚'
  if (diffSec < 5) return '刚刚'
  if (diffSec < 60) return `${diffSec} 秒前`
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} 分钟前`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} 小时前`
  const diffDay = Math.floor(diffHour / 24)
  return `${diffDay} 天前`
}

export async function extractApiError(res, fallback = '请求失败') {
  try {
    const text = await res.text()
    if (!text) return `${fallback} (HTTP ${res.status})`
    try {
      const json = JSON.parse(text)
      const detail = json.message || json.error || json.detail
      if (detail) return String(detail)
    } catch {
      // Plain text error body
    }
    return text.length > 320 ? `${text.slice(0, 320)}…` : text
  } catch {
    return fallback
  }
}

export function HighlightedText({ text, keyword }) {
  if (text === null || text === undefined) return null
  const str = String(text)
  const trimmed = keyword ? keyword.trim() : ''
  if (!trimmed) return <>{str}</>

  const lowerStr = str.toLowerCase()
  const lowerKey = trimmed.toLowerCase()
  const keyLen = trimmed.length
  const parts = []
  let cursor = 0
  let matchIdx = lowerStr.indexOf(lowerKey, cursor)
  let seq = 0

  while (matchIdx !== -1) {
    if (matchIdx > cursor) {
      parts.push(str.slice(cursor, matchIdx))
    }
    parts.push(
      <mark key={seq++} className="search-mark">
        {str.slice(matchIdx, matchIdx + keyLen)}
      </mark>
    )
    cursor = matchIdx + keyLen
    matchIdx = lowerStr.indexOf(lowerKey, cursor)
  }

  if (cursor < str.length) {
    parts.push(str.slice(cursor))
  }

  return <>{parts}</>
}

// Tokenize pretty JSON string into typed segments for safe React rendering
function tokenizeJsonLines(prettyJson) {
  const tokenRegex =
    /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?|[{}\[\],:]|\s+)/g
  const tokens = []
  let lastIndex = 0
  let match

  while ((match = tokenRegex.exec(prettyJson)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'plain', text: prettyJson.slice(lastIndex, match.index) })
    }
    const raw = match[0]
    let type = 'plain'
    if (/^\s+$/.test(raw)) {
      type = 'ws'
    } else if (raw.startsWith('"')) {
      if (raw.endsWith(':')) {
        // Split string key and colon
        const colonIdx = raw.lastIndexOf(':')
        tokens.push({ type: 'key', text: raw.slice(0, colonIdx) })
        tokens.push({ type: 'punct', text: raw.slice(colonIdx) })
        lastIndex = tokenRegex.lastIndex
        continue
      }
      type = 'string'
    } else if (raw === 'true' || raw === 'false') {
      type = 'bool'
    } else if (raw === 'null') {
      type = 'null'
    } else if (/^[{}\[\],:]$/.test(raw)) {
      type = 'punct'
    } else {
      type = 'number'
    }
    tokens.push({ type, text: raw })
    lastIndex = tokenRegex.lastIndex
  }

  if (lastIndex < prettyJson.length) {
    tokens.push({ type: 'plain', text: prettyJson.slice(lastIndex) })
  }

  return tokens
}

export function JsonSyntaxView({ value, keyword = '', wrap = true }) {
  const jsonInfo = useMemo(() => tryParseJson(value), [value])
  const tokens = useMemo(() => {
    if (!jsonInfo.isJson) return null
    return tokenizeJsonLines(jsonInfo.pretty)
  }, [jsonInfo])

  if (value === null || value === undefined) {
    return (
      <pre className={`code-block ${wrap ? 'is-wrapped' : ''}`}>
        <span className="code-null">null (Tombstone / 空消息体)</span>
      </pre>
    )
  }

  if (!jsonInfo.isJson || !tokens) {
    return (
      <pre className={`code-block ${wrap ? 'is-wrapped' : ''}`}>
        <HighlightedText text={value} keyword={keyword} />
      </pre>
    )
  }

  const classMap = {
    key: 'code-key',
    string: 'code-string',
    number: 'code-number',
    bool: 'code-bool',
    null: 'code-null',
    punct: 'code-punct',
  }

  return (
    <pre className={`code-block ${wrap ? 'is-wrapped' : ''}`}>
      {tokens.map((tok, i) => {
        if (tok.type === 'ws' || tok.type === 'plain') {
          return <React.Fragment key={i}>{tok.text}</React.Fragment>
        }
        return (
          <span key={i} className={classMap[tok.type] || ''}>
            <HighlightedText text={tok.text} keyword={keyword} />
          </span>
        )
      })}
    </pre>
  )
}

function NodeCopyButton({ value }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async (e) => {
    e.stopPropagation()
    const serialized =
      typeof value === 'string' ? value : JSON.stringify(value, null, 2)
    const ok = await copyText(serialized)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  return (
    <button
      type="button"
      className="tree-copy-btn"
      onClick={handleCopy}
      title="复制节点值"
      aria-label="复制节点值"
    >
      {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
    </button>
  )
}

function JsonTreeNode({
  name,
  value,
  depth,
  keyword,
  defaultExpandDepth,
  expandSignal,
  isLast,
}) {
  const isArray = Array.isArray(value)
  const isObject = value !== null && typeof value === 'object' && !isArray
  const isBranch = isArray || isObject

  const entries = useMemo(() => {
    if (!isBranch) return []
    return isArray ? value.map((v, idx) => [String(idx), v]) : Object.entries(value)
  }, [isBranch, isArray, value])

  const [expanded, setExpanded] = useState(() => depth < defaultExpandDepth)

  useEffect(() => {
    if (!expandSignal || !expandSignal.seq) return
    setExpanded(expandSignal.mode === 'expand')
  }, [expandSignal])

  const renderPrimitive = (val) => {
    if (val === null) return <span className="code-null">null</span>
    if (typeof val === 'boolean') return <span className="code-bool">{String(val)}</span>
    if (typeof val === 'number') return <span className="code-number">{String(val)}</span>
    return (
      <span className="code-string">
        &quot;<HighlightedText text={String(val)} keyword={keyword} />&quot;
      </span>
    )
  }

  if (!isBranch) {
    return (
      <div className="tree-row" style={{ paddingLeft: `${depth * 16}px` }}>
        <span className="tree-caret-spacer" />
        {name !== null && (
          <>
            <span className="code-key">
              &quot;<HighlightedText text={name} keyword={keyword} />&quot;
            </span>
            <span className="code-punct">: </span>
          </>
        )}
        {renderPrimitive(value)}
        {!isLast && <span className="code-punct">,</span>}
        <NodeCopyButton value={value} />
      </div>
    )
  }

  const openBracket = isArray ? '[' : '{'
  const closeBracket = isArray ? ']' : '}'
  const countLabel = isArray ? `${entries.length} items` : `${entries.length} keys`

  return (
    <div className="tree-branch">
      <div
        className="tree-row is-branch"
        style={{ paddingLeft: `${depth * 16}px` }}
      >
        <button
          type="button"
          className="tree-toggle-btn"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-label={expanded ? '折叠节点' : '展开节点'}
        >
          {expanded ? <ChevronDownIcon size={13} /> : <ChevronRightIcon size={13} />}
        </button>
        {name !== null && (
          <>
            <span className="code-key">
              &quot;<HighlightedText text={name} keyword={keyword} />&quot;
            </span>
            <span className="code-punct">: </span>
          </>
        )}
        <span className="code-punct">{openBracket}</span>
        {!expanded && (
          <>
            <span className="tree-count-badge">{countLabel}</span>
            <span className="code-punct">
              {closeBracket}
              {!isLast ? ',' : ''}
            </span>
          </>
        )}
        {expanded && entries.length === 0 && (
          <span className="code-punct">
            {closeBracket}
            {!isLast ? ',' : ''}
          </span>
        )}
        {expanded && entries.length > 0 && (
          <span className="tree-count-badge is-subtle">{countLabel}</span>
        )}
        <NodeCopyButton value={value} />
      </div>

      {expanded && entries.length > 0 && (
        <div className="tree-children">
          {entries.map(([childKey, childVal], idx) => (
            <JsonTreeNode
              key={childKey}
              name={isArray ? null : childKey}
              value={childVal}
              depth={depth + 1}
              keyword={keyword}
              defaultExpandDepth={defaultExpandDepth}
              expandSignal={expandSignal}
              isLast={idx === entries.length - 1}
            />
          ))}
          <div className="tree-row" style={{ paddingLeft: `${depth * 16}px` }}>
            <span className="tree-caret-spacer" />
            <span className="code-punct">
              {closeBracket}
              {!isLast ? ',' : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

export function JsonTreeView({
  data,
  keyword = '',
  defaultExpandDepth = 2,
  expandSignal,
}) {
  return (
    <div className="json-tree" role="tree" aria-label="JSON 树形结构">
      <JsonTreeNode
        name={null}
        value={data}
        depth={0}
        keyword={keyword}
        defaultExpandDepth={defaultExpandDepth}
        expandSignal={expandSignal}
        isLast={true}
      />
    </div>
  )
}
