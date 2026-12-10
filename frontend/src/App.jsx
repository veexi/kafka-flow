import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  DsgWordmark,
  ClusterIcon,
  TopicIcon,
  GroupIcon,
  SearchIcon,
  PlusIcon,
  RefreshIcon,
  SyncIcon,
  SettingsIcon,
  TrashIcon,
  BroomIcon,
  CopyIcon,
  CheckIcon,
  SendIcon,
  PlayIcon,
  PauseIcon,
  FilterIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  CloseIcon,
  MenuIcon,
  ArrowLeftIcon,
  AlertIcon,
  InfoIcon,
  CodeIcon,
  TreeIcon,
  WrapIcon,
  DownloadIcon,
  SlidersIcon,
  ShieldIcon,
  MaximizeIcon,
  FolderIcon,
  FolderOpenIcon,
  FolderPlusIcon,
  EditIcon,
} from './components/Icons.jsx'
import { CustomSelect } from './components/CustomSelect.jsx'
import {
  tryParseJson,
  copyText,
  formatBytes,
  formatDateTime,
  formatRelativeTime,
  extractApiError,
  HighlightedText,
  JsonSyntaxView,
  JsonTreeView,
} from './components/JsonViewer.jsx'
import {
  ConfirmDialog,
  ToastViewport,
  CreateTopicModal,
  ClusterConfigModal,
  PayloadFullscreenModal,
  TopicGroupModal,
  TopicAssignGroupDialog,
} from './components/Dialogs.jsx'

const THEMES = [
  { id: 'dsg-enterprise', label: 'DSG 企业默认', dot: '#eab308' },
  { id: 'obsidian', label: '曜石暗夜', dot: '#6366f1' },
  { id: 'light-blue', label: '冰蓝晴空', dot: '#2563eb' },
  { id: 'pink-milk', label: '草莓奶霜', dot: '#db2777' },
  { id: 'classic-dark', label: '极客黑白', dot: '#171717' },
]

const LIMIT_OPTIONS = ['50', '100', '200', '500', '1000', '2000']

function parseHashState() {
  try {
    const raw = window.location.hash.replace(/^#/, '')
    if (!raw) return {}
    const params = new URLSearchParams(raw)
    return {
      cluster: params.get('cluster') || '',
      view: params.get('view') === 'groups' ? 'groups' : 'topics',
      topic: params.get('topic') || '',
      group: params.get('group') || '',
      tab: ['messages', 'partitions', 'produce'].includes(params.get('tab'))
        ? params.get('tab')
        : 'messages',
    }
  } catch {
    return {}
  }
}

function CopyIconButton({ text, label = '复制', className = '' }) {
  const [copied, setCopied] = useState(false)

  const handleClick = async (e) => {
    e.stopPropagation()
    const ok = await copyText(text)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <button
      type="button"
      className={`btn-copy ${copied ? 'is-copied' : ''} ${className}`}
      onClick={handleClick}
      title={copied ? '已复制' : label}
      aria-label={copied ? '已复制' : label}
    >
      <span className="copy-icon-swap">
        {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
      </span>
      <span>{copied ? '已复制' : label}</span>
    </button>
  )
}

function SkeletonRows({ count = 5, variant = 'list' }) {
  return (
    <div className="skeleton-stack" aria-hidden="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className={`skeleton-row is-${variant}`}>
          <span
            className="skeleton-line"
            style={{ width: `${62 + ((idx * 17) % 28)}%` }}
          />
          {variant !== 'compact' && (
            <span
              className="skeleton-line is-short"
              style={{ width: `${34 + ((idx * 13) % 24)}%` }}
            />
          )}
        </div>
      ))}
    </div>
  )
}

function getClusterStatusText(status) {
  if (status === 'CONNECTED') return '已连接'
  if (status === 'DISCONNECTED') return '未连接'
  return '待检测'
}

function getGroupStateBadgeClass(state) {
  const s = (state || '').toUpperCase()
  if (s === 'STABLE') return 'is-success'
  if (s === 'PREPARING_REBALANCE' || s === 'COMPLETING_REBALANCE') return 'is-warning'
  if (s === 'DEAD' || s === 'UNKNOWN') return 'is-error'
  return 'is-neutral'
}

function formatDateTimeLocalInput(epochMs) {
  const d = new Date(epochMs)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function App() {
  const initialHashRef = useRef(parseHashState())
  const hashBootstrappedRef = useRef(false)
  const sidebarSearchRef = useRef(null)
  const messagesReqSeqRef = useRef(0)
  const messagesAbortRef = useRef(null)
  const themeTransitionTimerRef = useRef(null)

  // Theme
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('kafkaflow-theme-v2')
      return THEMES.some((t) => t.id === saved) ? saved : 'dsg-enterprise'
    } catch {
      return 'dsg-enterprise'
    }
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.body.setAttribute('data-theme', theme)
    try {
      localStorage.setItem('kafkaflow-theme-v2', theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme])

  useEffect(() => {
    return () => {
      if (themeTransitionTimerRef.current) {
        clearTimeout(themeTransitionTimerRef.current)
      }
      document.documentElement.classList.remove('theme-transitioning')
    }
  }, [])

  const applyThemeSmooth = useCallback(
    (nextTheme) => {
      if (!nextTheme || nextTheme === theme) return
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

      if (!prefersReduced) {
        if (themeTransitionTimerRef.current) {
          clearTimeout(themeTransitionTimerRef.current)
        }
        document.documentElement.classList.add('theme-transitioning')
        themeTransitionTimerRef.current = setTimeout(() => {
          document.documentElement.classList.remove('theme-transitioning')
          themeTransitionTimerRef.current = null
        }, 280)
      }
      document.documentElement.setAttribute('data-theme', nextTheme)
      document.body.setAttribute('data-theme', nextTheme)
      setTheme(nextTheme)
    },
    [theme]
  )

  // Toasts
  const [toasts, setToasts] = useState([])
  const pushToast = useCallback((toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev.slice(-3), { id, ...toast }])
  }, [])
  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Cluster & Sidebar Navigation State
  const [clusters, setClusters] = useState([])
  const [selectedClusterId, setSelectedClusterId] = useState('')
  const [activeSidebarView, setActiveSidebarView] = useState(
    initialHashRef.current.view || 'topics'
  )
  const [topicSearchQuery, setTopicSearchQuery] = useState('')
  const [groupSearchQuery, setGroupSearchQuery] = useState('')
  const [showInternalTopics, setShowInternalTopics] = useState(false)

  // Metadata Lists
  const [topics, setTopics] = useState([])
  const [consumerGroups, setConsumerGroups] = useState([])
  const [topicGroups, setTopicGroups] = useState([])
  const [expandedGroupsByCluster, setExpandedGroupsByCluster] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('kafkaflow-expanded-groups') || '{}')
      return saved && typeof saved === 'object' ? saved : {}
    } catch {
      return {}
    }
  })
  const [allTopicsExpanded, setAllTopicsExpanded] = useState(true)

  // Selection & Detail State
  const [selectedTopicName, setSelectedTopicName] = useState('')
  const [selectedTopicDetail, setSelectedTopicDetail] = useState(null)
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [selectedGroupDetail, setSelectedGroupDetail] = useState(null)
  const [activeTab, setActiveTab] = useState(
    initialHashRef.current.tab || 'messages'
  )
  const activeTabRef = useRef(activeTab)
  activeTabRef.current = activeTab

  // Loading & Error States
  const [loadingClusters, setLoadingClusters] = useState(false)
  const [loadingMetadata, setLoadingMetadata] = useState(false)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [pageError, setPageError] = useState('')

  // Browse Messages State
  const [messages, setMessages] = useState([])
  const [selectedMessage, setSelectedMessage] = useState(null)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [lastQueryDurationMs, setLastQueryDurationMs] = useState(null)
  const [hasQueriedMessages, setHasQueriedMessages] = useState(false)
  const [liveTail, setLiveTail] = useState(false)
  const [showAdvancedQuery, setShowAdvancedQuery] = useState(false)

  // Message Query Parameters
  const [msgPartition, setMsgPartition] = useState('')
  const [msgSeekType, setMsgSeekType] = useState('NEWEST')
  const [msgOffset, setMsgOffset] = useState('')
  const [msgNthDirection, setMsgNthDirection] = useState('NTH_FROM_START')
  const [msgNthIndex, setMsgNthIndex] = useState('')
  const [msgTimestamp, setMsgTimestamp] = useState('')
  const [msgEndTimestamp, setMsgEndTimestamp] = useState('')
  const [msgLimit, setMsgLimit] = useState('100')
  const [msgKeyDeserializer, setMsgKeyDeserializer] = useState('AUTO')
  const [msgValueDeserializer, setMsgValueDeserializer] = useState('AUTO')
  const [msgServerKeyword, setMsgServerKeyword] = useState('')
  const [showCustomSchema, setShowCustomSchema] = useState(false)
  const [customSchemaText, setCustomSchemaText] = useState('')

  // Message Inspector View State
  const [msgFilterQuery, setMsgFilterQuery] = useState('')
  const [msgSortField, setMsgSortField] = useState('timestamp_desc')
  const [payloadViewMode, setPayloadViewMode] = useState('formatted') // 'formatted' | 'tree' | 'raw'
  const [payloadWrap, setPayloadWrap] = useState(true)
  const [headersExpanded, setHeadersExpanded] = useState(false)
  const [keyExpanded, setKeyExpanded] = useState(false)
  const [treeExpandSignal, setTreeExpandSignal] = useState({ mode: 'expand', seq: 0 })
  const [payloadTreeExpanded, setPayloadTreeExpanded] = useState(true)
  const [showFullscreenPayload, setShowFullscreenPayload] = useState(false)
  const [splitLeftPct, setSplitLeftPct] = useState(() => {
    try {
      const saved = Number.parseFloat(localStorage.getItem('kafkaflow-split-left'))
      if (!Number.isNaN(saved) && saved >= 24 && saved <= 62) return saved
    } catch {
      // Ignore storage errors
    }
    return 38
  })
  const [isResizingSplit, setIsResizingSplit] = useState(false)
  const splitContainerRef = useRef(null)

  // Mobile Responsive Drawer & Master-Detail State
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false)
  const mobileMenuBtnRef = useRef(null)

  // Produce Message State
  const [prodPartition, setProdPartition] = useState('')
  const [prodKey, setProdKey] = useState('')
  const [prodValue, setProdValue] = useState('')
  const [prodHeaders, setProdHeaders] = useState([{ key: '', value: '' }])
  const [producingMessage, setProducingMessage] = useState(false)
  const [produceResult, setProduceResult] = useState(null)

  // Modals & Confirm Dialogs
  const [showCreateTopicModal, setShowCreateTopicModal] = useState(false)
  const [clusterModalState, setClusterModalState] = useState({
    open: false,
    mode: 'list',
    editId: '',
  })
  const [topicConfirmAction, setTopicConfirmAction] = useState(null) // 'purge' | 'delete'
  const [executingTopicAction, setExecutingTopicAction] = useState(false)
  const [topicGroupModalState, setTopicGroupModalState] = useState({
    open: false,
    editingGroup: null,
    initialTopics: [],
  })
  const [deleteTopicGroupTarget, setDeleteTopicGroupTarget] = useState(null)
  const [deletingTopicGroup, setDeletingTopicGroup] = useState(false)
  const [assignTopicName, setAssignTopicName] = useState('')

  const selectedCluster = useMemo(
    () => clusters.find((c) => c.id === selectedClusterId) || null,
    [clusters, selectedClusterId]
  )

  // --- API FUNCTIONS ---

  const fetchClusters = useCallback(
    async (checkStatus = false, preserveExisting = true) => {
      setLoadingClusters(true)
      try {
        const res = await fetch(`/api/clusters?checkStatus=${checkStatus}`)
        if (!res.ok) {
          throw new Error(await extractApiError(res, '加载集群列表失败'))
        }
        const data = await res.json()
        setClusters((prev) => {
          if (!preserveExisting || checkStatus) return data
          const prevMap = new Map(prev.map((c) => [c.id, c]))
          return data.map((c) => {
            const existing = prevMap.get(c.id)
            if (existing && c.status === 'UNKNOWN' && existing.status !== 'UNKNOWN') {
              return { ...c, status: existing.status, error: existing.error }
            }
            return c
          })
        })
        return data
      } catch (err) {
        setPageError(err.message || '加载集群列表失败')
        return []
      } finally {
        setLoadingClusters(false)
      }
    },
    []
  )

  const fetchMetadata = useCallback(async (clusterId) => {
    if (!clusterId) return
    setLoadingMetadata(true)
    setPageError('')
    try {
      const encodedId = encodeURIComponent(clusterId)
      const [topicsRes, groupsRes] = await Promise.all([
        fetch(`/api/clusters/${encodedId}/topics`),
        fetch(`/api/clusters/${encodedId}/groups`),
      ])

      if (!topicsRes.ok) {
        throw new Error(await extractApiError(topicsRes, '加载 Topic 列表失败'))
      }
      if (!groupsRes.ok) {
        throw new Error(
          await extractApiError(groupsRes, '加载 Consumer Group 列表失败')
        )
      }

      const [topicsData, groupsData] = await Promise.all([
        topicsRes.json(),
        groupsRes.json(),
      ])

      setTopics(topicsData)
      setConsumerGroups(groupsData)
      setClusters((prev) =>
        prev.map((c) =>
          c.id === clusterId ? { ...c, status: 'CONNECTED', error: null } : c
        )
      )
    } catch (err) {
      const msg = err.message || '集群连接失败'
      setPageError(msg)
      setClusters((prev) =>
        prev.map((c) =>
          c.id === clusterId ? { ...c, status: 'DISCONNECTED', error: msg } : c
        )
      )
    } finally {
      setLoadingMetadata(false)
    }
  }, [])

  const fetchTopicGroups = useCallback(async (clusterId) => {
    if (!clusterId) {
      setTopicGroups([])
      return
    }
    try {
      const res = await fetch(
        `/api/clusters/${encodeURIComponent(clusterId)}/topic-groups`
      )
      if (!res.ok) {
        setTopicGroups([])
        return
      }
      const data = await res.json()
      setTopicGroups(Array.isArray(data) ? data : [])
    } catch {
      setTopicGroups([])
    }
  }, [])

  const fetchTopicDetails = useCallback(async (clusterId, topicName) => {
    if (!clusterId || !topicName) return
    setLoadingDetail(true)
    setPageError('')
    try {
      const res = await fetch(
        `/api/clusters/${encodeURIComponent(clusterId)}/topics/${encodeURIComponent(topicName)}`
      )
      if (!res.ok) {
        throw new Error(await extractApiError(res, '加载 Topic 详情失败'))
      }
      const data = await res.json()
      setSelectedTopicDetail(data)
    } catch (err) {
      setPageError(err.message || '加载 Topic 详情失败')
    } finally {
      setLoadingDetail(false)
    }
  }, [])

  const fetchGroupDetails = useCallback(async (clusterId, groupId) => {
    if (!clusterId || !groupId) return
    setLoadingDetail(true)
    setPageError('')
    try {
      const res = await fetch(
        `/api/clusters/${encodeURIComponent(clusterId)}/groups/${encodeURIComponent(groupId)}`
      )
      if (!res.ok) {
        throw new Error(
          await extractApiError(res, '加载 Consumer Group 详情失败')
        )
      }
      const data = await res.json()
      setSelectedGroupDetail(data)
    } catch (err) {
      setPageError(err.message || '加载 Consumer Group 详情失败')
    } finally {
      setLoadingDetail(false)
    }
  }, [])

  const handleReloadConfig = async () => {
    setLoadingClusters(true)
    setPageError('')
    try {
      const res = await fetch('/api/clusters/reload', { method: 'POST' })
      if (!res.ok) {
        throw new Error(await extractApiError(res, '重载配置失败'))
      }
      await fetchClusters(true, false)
      if (selectedClusterId) {
        await Promise.all([
          fetchMetadata(selectedClusterId),
          fetchTopicGroups(selectedClusterId),
        ])
      }
      pushToast({
        type: 'success',
        title: '配置已重载',
        message: '已重新加载集群配置并刷新连接状态。',
      })
    } catch (err) {
      pushToast({
        type: 'error',
        title: '重载失败',
        message: err.message || '重载配置失败',
      })
    } finally {
      setLoadingClusters(false)
    }
  }

  // Initial Boot + Hash Restoration
  useEffect(() => {
    let active = true
    ;(async () => {
      const loaded = await fetchClusters(false, false)
      if (!active) return
      const hash = initialHashRef.current
      let targetClusterId = ''
      if (hash.cluster && loaded.some((c) => c.id === hash.cluster)) {
        targetClusterId = hash.cluster
      } else if (loaded.length > 0) {
        targetClusterId = loaded[0].id
      }

      if (targetClusterId) {
        setSelectedClusterId(targetClusterId)
        if (hash.view === 'groups' && hash.group) {
          setActiveSidebarView('groups')
          setSelectedGroupId(hash.group)
        } else if (hash.topic) {
          setActiveSidebarView(hash.view || 'topics')
          setSelectedTopicName(hash.topic)
          if (hash.tab) setActiveTab(hash.tab)
        }
      }
      hashBootstrappedRef.current = true
    })()
    return () => {
      active = false
    }
  }, [fetchClusters])

  // Load cluster metadata when selectedClusterId changes
  useEffect(() => {
    if (!selectedClusterId) return
    setLiveTail(false)
    setMessages([])
    setSelectedMessage(null)
    setMobileInspectorOpen(false)
    setHasQueriedMessages(false)
    setProduceResult(null)
    fetchMetadata(selectedClusterId)
    fetchTopicGroups(selectedClusterId)
  }, [selectedClusterId, fetchMetadata, fetchTopicGroups])

  // Load topic detail (and auto-fetch messages once when activeTab is 'messages')
  useEffect(() => {
    messagesReqSeqRef.current += 1
    if (messagesAbortRef.current) {
      messagesAbortRef.current.abort()
      messagesAbortRef.current = null
    }
    if (!selectedClusterId || !selectedTopicName) {
      setLoadingMessages(false)
      return
    }
    setLiveTail(false)
    setMsgFilterQuery('')
    setMsgServerKeyword('')
    setMsgPartition('')
    setMsgSeekType('NEWEST')
    setMsgEndTimestamp('')
    setMsgNthDirection('NTH_FROM_START')
    setMsgNthIndex('')
    setMessages([])
    setSelectedMessage(null)
    setMobileInspectorOpen(false)
    setHasQueriedMessages(false)
    setLastQueryDurationMs(null)
    setProduceResult(null)
    fetchTopicDetails(selectedClusterId, selectedTopicName)
    if (activeTabRef.current === 'messages') {
      loadMessagesRef.current({
        clusterIdOverride: selectedClusterId,
        topicNameOverride: selectedTopicName,
        partitionOverride: '',
        seekTypeOverride: 'NEWEST',
        serverKeywordOverride: '',
      })
    } else {
      setLoadingMessages(false)
    }
    return () => {
      messagesReqSeqRef.current += 1
      if (messagesAbortRef.current) {
        messagesAbortRef.current.abort()
        messagesAbortRef.current = null
      }
    }
  }, [selectedClusterId, selectedTopicName, fetchTopicDetails])

  // Load group detail when selectedGroupId changes
  useEffect(() => {
    if (!selectedClusterId || !selectedGroupId) return
    fetchGroupDetails(selectedClusterId, selectedGroupId)
  }, [selectedClusterId, selectedGroupId, fetchGroupDetails])

  // Stop Live Tail when leaving messages tab
  useEffect(() => {
    setMobileInspectorOpen(false)
    if (activeTab !== 'messages') {
      setLiveTail(false)
    }
    if (activeTab !== 'produce') {
      setProduceResult(null)
    }
  }, [activeTab])

  // Automatically close mobile drawer when resizing above 900px
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(min-width: 901px)')
    const handleChange = (e) => {
      if (e.matches) {
        setMobileNavOpen(false)
      }
    }
    if (mq.matches) {
      setMobileNavOpen(false)
    }
    mq.addEventListener('change', handleChange)
    return () => mq.removeEventListener('change', handleChange)
  }, [])

  // Sync URL Hash State
  useEffect(() => {
    if (!hashBootstrappedRef.current) return
    const params = new URLSearchParams()
    if (selectedClusterId) params.set('cluster', selectedClusterId)
    if (activeSidebarView) params.set('view', activeSidebarView)
    if (selectedTopicName) {
      params.set('topic', selectedTopicName)
      params.set('tab', activeTab)
    } else if (selectedGroupId) {
      params.set('group', selectedGroupId)
    }
    const nextHash = `#${params.toString()}`
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash)
    }
  }, [
    selectedClusterId,
    activeSidebarView,
    selectedTopicName,
    selectedGroupId,
    activeTab,
  ])

  // Load Messages
  const loadMessages = useCallback(
    async (overrides = {}) => {
      const targetClusterId = overrides.clusterIdOverride ?? selectedClusterId
      const targetTopicName = overrides.topicNameOverride ?? selectedTopicName
      if (!targetClusterId || !targetTopicName) return
      const targetPartition =
        overrides.partitionOverride !== undefined
          ? overrides.partitionOverride
          : msgPartition
      const targetSeekType = overrides.seekTypeOverride || msgSeekType
      const targetOffsetRaw =
        overrides.offsetOverride !== undefined ? overrides.offsetOverride : msgOffset
      const targetEndOffset =
        overrides.endOffsetOverride !== undefined ? overrides.endOffsetOverride : null
      const targetNthDirection = overrides.nthDirectionOverride || msgNthDirection
      const targetIndexRaw =
        overrides.indexOverride !== undefined ? overrides.indexOverride : msgNthIndex
      const targetTimestampRaw =
        overrides.timestampOverride !== undefined
          ? overrides.timestampOverride
          : msgTimestamp
      const targetEndTimestampRaw =
        overrides.endTimestampOverride !== undefined
          ? overrides.endTimestampOverride
          : msgEndTimestamp
      const targetServerKeyword =
        overrides.serverKeywordOverride !== undefined
          ? overrides.serverKeywordOverride
          : msgServerKeyword
      const silent = Boolean(overrides.silent)

      if (targetSeekType === 'OFFSET') {
        const parsedOffset = Number(targetOffsetRaw)
        if (targetOffsetRaw === '' || targetOffsetRaw === null || Number.isNaN(parsedOffset) || parsedOffset < 0) {
          if (!silent) {
            pushToast({
              type: 'warning',
              title: '参数校验',
              message: '指定 Offset 模式下请输入有效的非负整数 Offset。',
            })
          }
          return
        }
      }

      if (targetSeekType === 'NTH') {
        const parsedNth = Number.parseInt(targetIndexRaw, 10)
        if (targetIndexRaw === '' || !Number.isInteger(parsedNth) || parsedNth < 1) {
          if (!silent) {
            pushToast({
              type: 'warning',
              title: '参数校验',
              message: '按第 N 条定位时请输入大于 0 的整数 N。',
            })
          }
          return
        }
      }

      if (targetSeekType === 'TIMESTAMP') {
        if (!targetTimestampRaw && !targetEndTimestampRaw) {
          if (!silent) {
            pushToast({
              type: 'warning',
              title: '参数校验',
              message: '按时间区间检索时请至少选择开始时间或结束时间。',
            })
          }
          return
        }
        const startMs = targetTimestampRaw ? new Date(targetTimestampRaw).getTime() : null
        const endMs = targetEndTimestampRaw ? new Date(targetEndTimestampRaw).getTime() : null
        if ((startMs !== null && Number.isNaN(startMs)) || (endMs !== null && Number.isNaN(endMs))) {
          if (!silent) {
            pushToast({
              type: 'warning',
              title: '参数校验',
              message: '时间格式无效，请重新选择时间区间。',
            })
          }
          return
        }
        if (startMs !== null && endMs !== null && endMs < startMs) {
          if (!silent) {
            pushToast({
              type: 'warning',
              title: '参数校验',
              message: '结束时间不能早于开始时间。',
            })
          }
          return
        }
      }

      const effectiveSeekType =
        targetSeekType === 'NTH' ? targetNthDirection : targetSeekType

      const reqSeq = ++messagesReqSeqRef.current
      if (messagesAbortRef.current) {
        messagesAbortRef.current.abort()
      }
      const controller = new AbortController()
      messagesAbortRef.current = controller

      if (!silent) {
        setLoadingMessages(true)
        setMobileInspectorOpen(false)
      }
      setPageError('')

      const t0 = performance.now()
      try {
        const params = new URLSearchParams({
          seekType: effectiveSeekType,
          limit: msgLimit || '100',
          keyDeserializer: msgKeyDeserializer,
          valueDeserializer: msgValueDeserializer,
        })

        if (targetPartition !== '') params.append('partition', targetPartition)
        if (targetSeekType === 'OFFSET') {
          params.append('offset', String(Math.floor(Number(targetOffsetRaw))))
          if (targetEndOffset !== null && targetEndOffset !== undefined) {
            params.append('endOffset', String(Math.floor(Number(targetEndOffset))))
          }
        }
        if (targetSeekType === 'NTH') {
          params.append('index', String(Number.parseInt(targetIndexRaw, 10)))
        }
        if (targetSeekType === 'TIMESTAMP') {
          if (targetTimestampRaw) {
            params.append('timestamp', String(new Date(targetTimestampRaw).getTime()))
          }
          if (targetEndTimestampRaw) {
            params.append('endTimestamp', String(new Date(targetEndTimestampRaw).getTime()))
          }
        }
        if (targetServerKeyword.trim()) {
          params.append('searchKeyword', targetServerKeyword.trim())
        }
        if (showCustomSchema && customSchemaText.trim()) {
          params.append('customSchema', customSchemaText.trim())
        }

        const res = await fetch(
          `/api/clusters/${encodeURIComponent(targetClusterId)}/topics/${encodeURIComponent(targetTopicName)}/messages?${params.toString()}`,
          { signal: controller.signal }
        )
        if (!res.ok) {
          const errMsg = await extractApiError(res, '拉取消息失败')
          if (reqSeq !== messagesReqSeqRef.current) return
          throw new Error(errMsg)
        }
        const data = await res.json()
        if (reqSeq !== messagesReqSeqRef.current) return

        const elapsed = Math.round(performance.now() - t0)
        setLastQueryDurationMs(elapsed)
        setHasQueriedMessages(true)
        setMessages(data)

        setSelectedMessage((prev) => {
          if (data.length === 0) return null
          if (prev) {
            const match = data.find(
              (m) => m.partition === prev.partition && m.offset === prev.offset
            )
            if (match) return match
          }
          return data[0]
        })
      } catch (err) {
        if (err?.name === 'AbortError' || reqSeq !== messagesReqSeqRef.current) {
          return
        }
        if (!silent) {
          setPageError(err.message || '拉取消息失败')
        }
      } finally {
        if (reqSeq === messagesReqSeqRef.current) {
          setLoadingMessages(false)
        }
      }
    },
    [
      selectedClusterId,
      selectedTopicName,
      msgPartition,
      msgSeekType,
      msgOffset,
      msgNthDirection,
      msgNthIndex,
      msgTimestamp,
      msgEndTimestamp,
      msgLimit,
      msgKeyDeserializer,
      msgValueDeserializer,
      msgServerKeyword,
      showCustomSchema,
      customSchemaText,
      pushToast,
    ]
  )
  const loadMessagesRef = useRef(loadMessages)
  loadMessagesRef.current = loadMessages

  // Live Tail Polling Effect
  useEffect(() => {
    if (!liveTail || activeTab !== 'messages' || !selectedClusterId || !selectedTopicName) {
      return
    }
    loadMessages({ seekTypeOverride: 'NEWEST', silent: true })
    const timer = setInterval(() => {
      loadMessages({ seekTypeOverride: 'NEWEST', silent: true })
    }, 3000)
    return () => clearInterval(timer)
  }, [liveTail, activeTab, selectedClusterId, selectedTopicName, loadMessages])

  // Computed Topics & Groups Lists
  const internalTopicCount = useMemo(
    () => topics.filter((t) => t.isInternal).length,
    [topics]
  )

  const filteredTopics = useMemo(() => {
    const q = topicSearchQuery.trim().toLowerCase()
    return topics.filter((t) => {
      const matchesQuery = !q || t.name.toLowerCase().includes(q)
      const visible = showInternalTopics || !t.isInternal || Boolean(q)
      return matchesQuery && visible
    })
  }, [topics, topicSearchQuery, showInternalTopics])

  const topicMap = useMemo(() => {
    const map = new Map()
    topics.forEach((t) => map.set(t.name, t))
    return map
  }, [topics])

  const expandedGroupIds = useMemo(() => {
    const list = expandedGroupsByCluster[selectedClusterId]
    return Array.isArray(list) ? list : []
  }, [expandedGroupsByCluster, selectedClusterId])

  const setClusterExpandedGroups = useCallback((clusterId, updater) => {
    if (!clusterId) return
    setExpandedGroupsByCluster((prev) => {
      const current = Array.isArray(prev[clusterId]) ? prev[clusterId] : []
      const nextList = typeof updater === 'function' ? updater(current) : updater
      const next = { ...prev, [clusterId]: nextList }
      try {
        localStorage.setItem('kafkaflow-expanded-groups', JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  const toggleTopicGroupExpanded = useCallback(
    (groupId) => {
      setClusterExpandedGroups(selectedClusterId, (current) =>
        current.includes(groupId)
          ? current.filter((id) => id !== groupId)
          : [...current, groupId]
      )
    },
    [selectedClusterId, setClusterExpandedGroups]
  )

  const filteredTopicGroups = useMemo(() => {
    const q = topicSearchQuery.trim().toLowerCase()
    return topicGroups
      .map((group) => {
        const groupTopics = Array.isArray(group.topics) ? group.topics : []
        if (!q) {
          return { group, visibleTopics: groupTopics }
        }
        const nameMatches = (group.name || '').toLowerCase().includes(q)
        const matchingTopics = groupTopics.filter((t) =>
          t.toLowerCase().includes(q)
        )
        if (!nameMatches && matchingTopics.length === 0) {
          return null
        }
        return {
          group,
          visibleTopics: matchingTopics.length > 0 ? matchingTopics : groupTopics,
        }
      })
      .filter(Boolean)
  }, [topicGroups, topicSearchQuery])

  const filteredGroups = useMemo(() => {
    const q = groupSearchQuery.trim().toLowerCase()
    return consumerGroups.filter(
      (g) => !q || g.groupId.toLowerCase().includes(q)
    )
  }, [consumerGroups, groupSearchQuery])

  // Filtered & Sorted Messages
  const displayedMessages = useMemo(() => {
    const q = msgFilterQuery.trim().toLowerCase()
    const filtered = q
      ? messages.filter((m) => {
          if (m.key && m.key.toLowerCase().includes(q)) return true
          if (m.value && m.value.toLowerCase().includes(q)) return true
          if (m.headers) {
            return Object.entries(m.headers).some(
              ([k, v]) =>
                k.toLowerCase().includes(q) ||
                (v && String(v).toLowerCase().includes(q))
            )
          }
          return false
        })
      : [...messages]

    filtered.sort((a, b) => {
      if (msgSortField === 'timestamp_asc') return a.timestamp - b.timestamp
      if (msgSortField === 'offset_desc') {
        return b.offset - a.offset || b.partition - a.partition
      }
      if (msgSortField === 'offset_asc') {
        return a.offset - b.offset || a.partition - b.partition
      }
      return b.timestamp - a.timestamp
    })
    return filtered
  }, [messages, msgFilterQuery, msgSortField])

  const activeHighlightKeyword = msgFilterQuery.trim() || msgServerKeyword.trim()

  // Global Keyboard Shortcuts: '/' to focus search, ArrowUp/ArrowDown for message list
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase()
      const isEditing =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        e.target?.isContentEditable ||
        e.target?.getAttribute?.('role') === 'combobox'
      const hasOpenModal = Boolean(document.querySelector('dialog[open]'))

      if (e.key === 'Escape' && !hasOpenModal && mobileNavOpen) {
        e.preventDefault()
        setMobileNavOpen(false)
        mobileMenuBtnRef.current?.focus()
        return
      }

      if (e.key === '/' && !isEditing && !hasOpenModal) {
        e.preventDefault()
        sidebarSearchRef.current?.focus()
        return
      }

      if (
        (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
        !isEditing &&
        !hasOpenModal &&
        selectedTopicName &&
        activeTab === 'messages' &&
        displayedMessages.length > 0
      ) {
        e.preventDefault()
        const idx = selectedMessage
          ? displayedMessages.findIndex(
              (m) =>
                m.partition === selectedMessage.partition &&
                m.offset === selectedMessage.offset
            )
          : -1
        let nextIdx = 0
        if (e.key === 'ArrowDown') {
          nextIdx = idx < displayedMessages.length - 1 ? idx + 1 : 0
        } else {
          nextIdx = idx > 0 ? idx - 1 : displayedMessages.length - 1
        }
        setSelectedMessage(displayedMessages[nextIdx])
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedTopicName, activeTab, displayedMessages, selectedMessage, mobileNavOpen])

  // Select JSON or formatted mode safely when message changes
  const selectedPayloadJson = useMemo(
    () => tryParseJson(selectedMessage?.value),
    [selectedMessage]
  )

  useEffect(() => {
    if (payloadViewMode === 'tree' && !selectedPayloadJson.isJson) {
      setPayloadViewMode('formatted')
    }
  }, [selectedPayloadJson, payloadViewMode])

  useEffect(() => {
    setHeadersExpanded(false)
    setKeyExpanded(false)
  }, [selectedMessage?.partition, selectedMessage?.offset])

  const updateSplitLeftPct = useCallback((nextPct) => {
    const clamped = Math.min(62, Math.max(24, Math.round(nextPct * 10) / 10))
    setSplitLeftPct(clamped)
    try {
      localStorage.setItem('kafkaflow-split-left', String(clamped))
    } catch {
      // Ignore storage errors
    }
  }, [])

  const handleSplitPointerDown = useCallback(
    (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const container = splitContainerRef.current
      if (!container) return
      e.preventDefault()
      setIsResizingSplit(true)

      const onPointerMove = (moveEvent) => {
        const rect = container.getBoundingClientRect()
        if (rect.width <= 0) return
        const pct = ((moveEvent.clientX - rect.left) / rect.width) * 100
        updateSplitLeftPct(pct)
      }

      const onPointerUp = () => {
        setIsResizingSplit(false)
        window.removeEventListener('pointermove', onPointerMove)
        window.removeEventListener('pointerup', onPointerUp)
        window.removeEventListener('pointercancel', onPointerUp)
      }

      window.addEventListener('pointermove', onPointerMove)
      window.addEventListener('pointerup', onPointerUp)
      window.addEventListener('pointercancel', onPointerUp)
    },
    [updateSplitLeftPct]
  )

  // Topic Group Delete Handler
  const handleConfirmDeleteTopicGroup = async () => {
    if (!selectedClusterId || !deleteTopicGroupTarget) return
    setDeletingTopicGroup(true)
    try {
      const res = await fetch(
        `/api/clusters/${encodeURIComponent(selectedClusterId)}/topic-groups/${encodeURIComponent(deleteTopicGroupTarget.id)}`,
        { method: 'DELETE' }
      )
      if (!res.ok) {
        throw new Error(await extractApiError(res, '删除分组失败'))
      }
      const data = await res.json()
      const deletedName = deleteTopicGroupTarget.name
      const deletedId = deleteTopicGroupTarget.id
      setTopicGroups(Array.isArray(data.groups) ? data.groups : [])
      setClusterExpandedGroups(selectedClusterId, (curr) =>
        curr.filter((id) => id !== deletedId)
      )
      setDeleteTopicGroupTarget(null)
      pushToast({
        type: 'success',
        title: '分组已删除',
        message: `分组「${deletedName}」已被移除。`,
      })
    } catch (err) {
      pushToast({
        type: 'error',
        title: '删除失败',
        message: err.message || '删除分组失败',
      })
    } finally {
      setDeletingTopicGroup(false)
    }
  }

  // Topic Purge & Delete Handlers
  const handleConfirmTopicAction = async () => {
    if (!selectedClusterId || !selectedTopicName || !topicConfirmAction) return
    setExecutingTopicAction(true)
    try {
      const encodedCluster = encodeURIComponent(selectedClusterId)
      const encodedTopic = encodeURIComponent(selectedTopicName)
      if (topicConfirmAction === 'delete') {
        const res = await fetch(
          `/api/clusters/${encodedCluster}/topics/${encodedTopic}`,
          { method: 'DELETE' }
        )
        if (!res.ok) {
          throw new Error(await extractApiError(res, '删除 Topic 失败'))
        }
        const deleted = selectedTopicName
        setTopicConfirmAction(null)
        setSelectedTopicName('')
        setSelectedTopicDetail(null)
        setMessages([])
        setSelectedMessage(null)
        await fetchMetadata(selectedClusterId)
        pushToast({
          type: 'success',
          title: 'Topic 已删除',
          message: `Topic「${deleted}」及其数据已被永久移除。`,
        })
      } else if (topicConfirmAction === 'purge') {
        const res = await fetch(
          `/api/clusters/${encodedCluster}/topics/${encodedTopic}/purge`,
          { method: 'POST' }
        )
        if (!res.ok) {
          throw new Error(await extractApiError(res, '清空数据失败'))
        }
        setTopicConfirmAction(null)
        setMessages([])
        setSelectedMessage(null)
        await fetchTopicDetails(selectedClusterId, selectedTopicName)
        pushToast({
          type: 'success',
          title: '数据已清空',
          message: `Topic「${selectedTopicName}」的历史消息已清理完成。`,
        })
      }
    } catch (err) {
      setTopicConfirmAction(null)
      pushToast({
        type: 'error',
        title: '操作失败',
        message: err.message || '执行操作失败',
      })
    } finally {
      setExecutingTopicAction(false)
    }
  }

  // Produce Message Handler
  const handleProduceSubmit = async (e) => {
    e?.preventDefault()
    if (!selectedClusterId || !selectedTopicName || producingMessage) return
    setProducingMessage(true)
    setProduceResult(null)
    try {
      const headersMap = {}
      prodHeaders.forEach((h) => {
        if (h.key.trim()) headersMap[h.key.trim()] = h.value
      })

      const requestBody = {
        key: prodKey.trim() ? prodKey : null,
        value: prodValue === '' ? null : prodValue,
        partition: prodPartition === '' ? null : Number.parseInt(prodPartition, 10),
        headers: Object.keys(headersMap).length > 0 ? headersMap : null,
      }

      const res = await fetch(
        `/api/clusters/${encodeURIComponent(selectedClusterId)}/topics/${encodeURIComponent(selectedTopicName)}/produce`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        }
      )
      if (!res.ok) {
        throw new Error(await extractApiError(res, '发送消息失败'))
      }
      const data = await res.json()
      setProduceResult(data)
      if (data.success) {
        pushToast({
          type: 'success',
          title: '消息已投递',
          message: `已写入 Partition ${data.partition}，Offset #${data.offset}。`,
        })
        fetchTopicDetails(selectedClusterId, selectedTopicName)
      } else {
        pushToast({
          type: 'error',
          title: '投递失败',
          message: data.error || '发送消息失败',
        })
      }
    } catch (err) {
      setProduceResult({
        success: false,
        error: err.message || '发送消息失败',
      })
    } finally {
      setProducingMessage(false)
    }
  }

  const handleFormatProduceJson = () => {
    const info = tryParseJson(prodValue)
    if (info.isJson) {
      setProdValue(info.pretty)
    } else {
      pushToast({
        type: 'warning',
        title: '无法格式化',
        message: '当前 Payload 不是合法的 JSON 对象或数组。',
      })
    }
  }

  const handleExportSelectedJson = () => {
    if (!selectedMessage) return
    const payload = {
      topic: selectedTopicName,
      partition: selectedMessage.partition,
      offset: selectedMessage.offset,
      timestamp: selectedMessage.timestamp,
      timestampType: selectedMessage.timestampType,
      key: selectedMessage.key,
      headers: selectedMessage.headers || {},
      value: selectedPayloadJson.isJson
        ? selectedPayloadJson.parsed
        : selectedMessage.value,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${selectedTopicName}-p${selectedMessage.partition}-offset${selectedMessage.offset}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const hasNonDefaultAdvancedQuery =
    msgKeyDeserializer !== 'AUTO' ||
    msgValueDeserializer !== 'AUTO' ||
    msgServerKeyword.trim() !== '' ||
    showCustomSchema

  const totalPartitionMessages = selectedTopicDetail?.totalMessages ?? 0
  const maxPartitionMessages = useMemo(() => {
    if (!selectedTopicDetail?.partitions?.length) return 1
    return Math.max(
      1,
      ...selectedTopicDetail.partitions.map((p) => p.messageCount || 0)
    )
  }, [selectedTopicDetail])

  const maxGroupLag = useMemo(() => {
    if (!selectedGroupDetail?.partitionLags?.length) return 1
    return Math.max(
      1,
      ...selectedGroupDetail.partitionLags.map((p) => p.lag || 0)
    )
  }, [selectedGroupDetail])

  const selectTopic = (topicName) => {
    setMobileNavOpen(false)
    setMobileInspectorOpen(false)
    setActiveSidebarView('topics')
    setSelectedGroupId('')
    setSelectedGroupDetail(null)
    setActiveTab('messages')
    setSelectedTopicName(topicName)
    if (topicName === selectedTopicName && !loadingMessages && !hasQueriedMessages) {
      loadMessages({
        clusterIdOverride: selectedClusterId,
        topicNameOverride: topicName,
        partitionOverride: '',
        seekTypeOverride: 'NEWEST',
        serverKeywordOverride: '',
      })
    }
  }

  const selectGroup = (groupId) => {
    setMobileNavOpen(false)
    setMobileInspectorOpen(false)
    setActiveSidebarView('groups')
    setSelectedTopicName('')
    setSelectedTopicDetail(null)
    setSelectedGroupId(groupId)
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="visually-hidden skip-link">
        跳转到主内容
      </a>

      <div
        className={`mobile-drawer-backdrop ${mobileNavOpen ? 'is-open' : ''}`}
        onClick={() => setMobileNavOpen(false)}
        aria-hidden="true"
      />

      {/* Left Sidebar */}
      <aside
        id="sidebar-drawer"
        className={`sidebar ${mobileNavOpen ? 'is-mobile-open' : ''}`}
        aria-label="集群与资源导航"
      >
        <div className="sidebar-brand logo-section">
          <button
            type="button"
            className="brand-home-btn"
            onClick={() => {
              setMobileNavOpen(false)
              setMobileInspectorOpen(false)
              setSelectedTopicName('')
              setSelectedTopicDetail(null)
              setSelectedGroupId('')
              setSelectedGroupDetail(null)
            }}
            title="返回集群概览"
          >
            <DsgWordmark showSubtitle className="dsg-brand-mark" />
            <span className="brand-sep" aria-hidden="true" />
            <span className="logo-text">KafkaFlow</span>
          </button>
          <button
            type="button"
            className="mobile-drawer-close"
            aria-label="关闭导航菜单"
            onClick={() => setMobileNavOpen(false)}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Cluster Switcher */}
        <div className="sidebar-cluster-box">
          <div className="cluster-select-row">
            <CustomSelect
              id="sidebar-cluster-select"
              className="cluster-select"
              ariaLabel="选择 Kafka 集群"
              placeholder="暂无已配置集群"
              minMenuWidth={280}
              value={selectedClusterId}
              disabled={loadingClusters && clusters.length === 0}
              onChange={(nextId) => {
                setMobileNavOpen(false)
                setMobileInspectorOpen(false)
                setSelectedTopicName('')
                setSelectedGroupId('')
                setSelectedClusterId(nextId)
              }}
              options={clusters.map((c) => ({
                value: c.id,
                label: c.name,
                status: c.status || 'UNKNOWN',
                bootstrapServers: c.bootstrapServers || '',
                hasSasl: Boolean(c.hasSasl),
                hasSsl: Boolean(c.hasSsl),
              }))}
              renderValue={(opt) => (
                <span className="cluster-opt-line">
                  <span
                    className={`status-dot is-${(opt.status || 'UNKNOWN').toLowerCase()}`}
                    aria-hidden="true"
                  />
                  <span className="cluster-opt-name">{opt.label}</span>
                  {opt.hasSasl && <span className="mini-sec-badge">SASL</span>}
                  {opt.hasSsl && <span className="mini-sec-badge">SSL</span>}
                </span>
              )}
              renderOption={(opt) => (
                <div className="cluster-opt-rich">
                  <div className="cluster-opt-line">
                    <span
                      className={`status-dot is-${(opt.status || 'UNKNOWN').toLowerCase()}`}
                      aria-hidden="true"
                    />
                    <span className="cluster-opt-name">{opt.label}</span>
                    {opt.hasSasl && <span className="mini-sec-badge">SASL</span>}
                    {opt.hasSsl && <span className="mini-sec-badge">SSL</span>}
                  </div>
                  {opt.bootstrapServers && (
                    <div className="cluster-opt-host mono">
                      {opt.bootstrapServers}
                    </div>
                  )}
                </div>
              )}
            />

            <div className="cluster-tool-buttons">
              <button
                type="button"
                className="btn-icon"
                title="管理集群配置"
                aria-label="管理集群配置"
                onClick={() => {
                  setMobileNavOpen(false)
                  setClusterModalState({ open: true, mode: 'list', editId: '' })
                }}
              >
                <SettingsIcon size={15} />
              </button>
              <button
                type="button"
                className="btn-icon"
                title="从磁盘重载配置"
                aria-label="从磁盘重载配置"
                onClick={handleReloadConfig}
                disabled={loadingClusters}
              >
                <SyncIcon size={15} className={loadingClusters ? 'spin' : ''} />
              </button>
              <button
                type="button"
                className="btn-icon"
                title="刷新全部集群连通状态"
                aria-label="刷新全部集群连通状态"
                onClick={() => {
                  fetchClusters(true, false)
                  if (selectedClusterId) {
                    fetchMetadata(selectedClusterId)
                    fetchTopicGroups(selectedClusterId)
                  }
                }}
                disabled={loadingClusters || loadingMetadata}
              >
                <RefreshIcon
                  size={15}
                  className={loadingMetadata ? 'spin' : ''}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Navigation View Switcher */}
        <div className="sidebar-view-tabs" role="tablist" aria-label="资源视图切换">
          <button
            type="button"
            role="tab"
            aria-selected={activeSidebarView === 'topics'}
            className={`sidebar-tab-btn ${activeSidebarView === 'topics' ? 'is-active' : ''}`}
            onClick={() => setActiveSidebarView('topics')}
          >
            <TopicIcon size={14} />
            <span>Topic</span>
            <span className="count-badge tabular-nums">{topics.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSidebarView === 'groups'}
            className={`sidebar-tab-btn ${activeSidebarView === 'groups' ? 'is-active' : ''}`}
            onClick={() => setActiveSidebarView('groups')}
          >
            <GroupIcon size={14} />
            <span>Consumer Group</span>
            <span className="count-badge tabular-nums">
              {consumerGroups.length}
            </span>
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="sidebar-search-area">
          <div className="search-row">
            <div className="search-input-wrap">
              <SearchIcon size={14} className="search-icon" />
              <input
                ref={sidebarSearchRef}
                type="search"
                className={`search-input ${!(activeSidebarView === 'topics' ? topicSearchQuery : groupSearchQuery) ? 'has-kbd' : ''}`}
                aria-label={
                  activeSidebarView === 'topics'
                    ? '搜索 Topic 名称'
                    : '搜索 Consumer Group 名称'
                }
                placeholder={
                  activeSidebarView === 'topics'
                    ? '搜索 Topic...'
                    : '搜索 Group...'
                }
                value={
                  activeSidebarView === 'topics'
                    ? topicSearchQuery
                    : groupSearchQuery
                }
                onChange={(e) => {
                  if (activeSidebarView === 'topics') {
                    setTopicSearchQuery(e.target.value)
                  } else {
                    setGroupSearchQuery(e.target.value)
                  }
                }}
              />
              {!(activeSidebarView === 'topics'
                ? topicSearchQuery
                : groupSearchQuery) && (
                <kbd className="search-kbd" aria-hidden="true">
                  /
                </kbd>
              )}
            </div>

            {activeSidebarView === 'topics' && (
              <button
                type="button"
                className="btn btn-primary btn-sm shrink-0"
                disabled={!selectedClusterId}
                onClick={() => setShowCreateTopicModal(true)}
                title="新建 Topic"
              >
                <PlusIcon size={14} />
                <span>新建</span>
              </button>
            )}
          </div>

          {activeSidebarView === 'topics' && (
            <div className="sidebar-topic-toolbar">
              <label className="internal-toggle" htmlFor="toggle-internal-topics">
                <input
                  id="toggle-internal-topics"
                  type="checkbox"
                  checked={showInternalTopics}
                  onChange={(e) => setShowInternalTopics(e.target.checked)}
                />
                <span>显示内部 Topic</span>
                {!showInternalTopics && internalTopicCount > 0 && !topicSearchQuery && (
                  <span className="internal-hidden-count tabular-nums">
                    已隐藏 {internalTopicCount}
                  </span>
                )}
              </label>

              <button
                type="button"
                className="btn-create-group"
                disabled={!selectedClusterId}
                onClick={() =>
                  setTopicGroupModalState({
                    open: true,
                    editingGroup: null,
                    initialTopics: [],
                  })
                }
                title="新建 Topic 分组"
              >
                <FolderPlusIcon size={13} />
                <span>新建分组</span>
              </button>
            </div>
          )}
        </div>

        {/* Resource List */}
        <nav className="sidebar-list" aria-label="资源列表">
          {loadingMetadata && topics.length === 0 && consumerGroups.length === 0 ? (
            <SkeletonRows count={7} variant="compact" />
          ) : activeSidebarView === 'topics' ? (
            topicGroups.length > 0 ? (
              <div className={`sidebar-grouped-topics ${loadingMetadata ? 'is-revalidating' : ''}`}>
                <div className="sidebar-section-block">
                  <div className="sidebar-section-label">
                    <span>我的分组</span>
                    <span className="sidebar-section-count tabular-nums">
                      {filteredTopicGroups.length}
                    </span>
                  </div>

                  {filteredTopicGroups.length === 0 ? (
                    <div className="sidebar-empty-inline">
                      未找到匹配的分组或组内 Topic。
                    </div>
                  ) : (
                    <div className="topic-groups-list">
                      {filteredTopicGroups.map(({ group, visibleTopics }) => {
                        const hasSearch = Boolean(topicSearchQuery.trim())
                        const isExpanded = hasSearch
                          ? true
                          : expandedGroupIds.includes(group.id)
                        const totalInGroup = Array.isArray(group.topics)
                          ? group.topics.length
                          : 0
                        return (
                          <div key={group.id} className="topic-group-card">
                            <div className="topic-group-header">
                              <button
                                type="button"
                                className="topic-group-toggle"
                                aria-expanded={isExpanded}
                                onClick={() => toggleTopicGroupExpanded(group.id)}
                                title={group.name}
                              >
                                <span className="topic-group-chevron" aria-hidden="true">
                                  {isExpanded ? (
                                    <ChevronDownIcon size={13} />
                                  ) : (
                                    <ChevronRightIcon size={13} />
                                  )}
                                </span>
                                <span className="topic-group-folder-icon" aria-hidden="true">
                                  {isExpanded ? (
                                    <FolderOpenIcon size={14} />
                                  ) : (
                                    <FolderIcon size={14} />
                                  )}
                                </span>
                                <span className="topic-group-name">
                                  <HighlightedText
                                    text={group.name}
                                    keyword={topicSearchQuery}
                                  />
                                </span>
                                <span className="count-badge tabular-nums">
                                  {totalInGroup}
                                </span>
                              </button>

                              <div className="topic-group-actions">
                                <button
                                  type="button"
                                  className="btn-icon topic-group-action-btn"
                                  aria-label={`编辑分组 ${group.name}`}
                                  title="编辑分组"
                                  onClick={() =>
                                    setTopicGroupModalState({
                                      open: true,
                                      editingGroup: group,
                                      initialTopics: [],
                                    })
                                  }
                                >
                                  <EditIcon size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="btn-icon topic-group-action-btn is-danger"
                                  aria-label={`删除分组 ${group.name}`}
                                  title="删除分组"
                                  onClick={() => setDeleteTopicGroupTarget(group)}
                                >
                                  <TrashIcon size={13} />
                                </button>
                              </div>
                            </div>

                            <div
                              className="accordion-collapse"
                              data-open={isExpanded ? 'true' : 'false'}
                            >
                              <div className="accordion-inner">
                                {visibleTopics.length === 0 ? (
                                  <div className="topic-group-empty">
                                    分组内暂无 Topic
                                  </div>
                                ) : (
                                  <ul className="resource-ul topic-group-items">
                                    {visibleTopics.map((tName) => {
                                      const tInfo = topicMap.get(tName)
                                      const isActive = selectedTopicName === tName
                                      return (
                                        <li key={`${group.id}-${tName}`}>
                                          <button
                                            type="button"
                                            className={`resource-item is-grouped ${isActive ? 'is-selected' : ''}`}
                                            onClick={() => selectTopic(tName)}
                                            title={tName}
                                          >
                                            <div className="resource-item-main">
                                              <span className="resource-name mono">
                                                <HighlightedText
                                                  text={tName}
                                                  keyword={topicSearchQuery}
                                                />
                                              </span>
                                              {tInfo?.isInternal && (
                                                <span className="sys-badge">系统</span>
                                              )}
                                            </div>
                                            <div className="resource-meta tabular-nums">
                                              {tInfo ? (
                                                <>
                                                  <span>P{tInfo.partitionCount}</span>
                                                  <span>R{tInfo.replicationFactor}</span>
                                                </>
                                              ) : (
                                                <span className="sys-badge">缺失</span>
                                              )}
                                            </div>
                                          </button>
                                        </li>
                                      )
                                    })}
                                  </ul>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div className="sidebar-section-block">
                  <button
                    type="button"
                    className="sidebar-section-toggle"
                    aria-expanded={Boolean(topicSearchQuery.trim()) || allTopicsExpanded}
                    onClick={() => setAllTopicsExpanded((v) => !v)}
                  >
                    <span className="topic-group-chevron" aria-hidden="true">
                      {Boolean(topicSearchQuery.trim()) || allTopicsExpanded ? (
                        <ChevronDownIcon size={13} />
                      ) : (
                        <ChevronRightIcon size={13} />
                      )}
                    </span>
                    <span>全部 Topic</span>
                    <span className="count-badge tabular-nums">
                      {filteredTopics.length}
                    </span>
                  </button>

                  <div
                    className="accordion-collapse"
                    data-open={
                      Boolean(topicSearchQuery.trim()) || allTopicsExpanded
                        ? 'true'
                        : 'false'
                    }
                  >
                    <div className="accordion-inner">
                      {filteredTopics.length === 0 ? (
                        <div className="sidebar-empty">
                          {topics.length === 0
                            ? '当前集群暂无 Topic。'
                            : '未找到匹配的 Topic。'}
                        </div>
                      ) : (
                        <ul className="resource-ul">
                          {filteredTopics.map((topic) => {
                            const isActive = selectedTopicName === topic.name
                            return (
                              <li
                                key={topic.name}
                                className={`resource-item-row ${isActive ? 'is-selected' : ''}`}
                              >
                                <button
                                  type="button"
                                  className={`resource-item ${isActive ? 'is-selected' : ''}`}
                                  onClick={() => selectTopic(topic.name)}
                                  title={topic.name}
                                >
                                  <div className="resource-item-main">
                                    <span className="resource-name mono">
                                      <HighlightedText
                                        text={topic.name}
                                        keyword={topicSearchQuery}
                                      />
                                    </span>
                                    {topic.isInternal && (
                                      <span className="sys-badge">系统</span>
                                    )}
                                  </div>
                                  <div className="resource-meta tabular-nums">
                                    <span>P{topic.partitionCount}</span>
                                    <span>R{topic.replicationFactor}</span>
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  className="resource-item-assign-btn"
                                  aria-label={`管理 ${topic.name} 所属分组`}
                                  title="管理所属分组"
                                  onClick={() => setAssignTopicName(topic.name)}
                                >
                                  <FolderPlusIcon size={13} />
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : filteredTopics.length === 0 ? (
              <div className="sidebar-empty">
                {topics.length === 0
                  ? '当前集群暂无 Topic。'
                  : '未找到匹配的 Topic。'}
              </div>
            ) : (
              <ul className={`resource-ul ${loadingMetadata ? 'is-revalidating' : ''}`}>
                {filteredTopics.map((topic) => {
                  const isActive = selectedTopicName === topic.name
                  return (
                    <li key={topic.name}>
                      <button
                        type="button"
                        className={`resource-item ${isActive ? 'is-selected' : ''}`}
                        onClick={() => selectTopic(topic.name)}
                        title={topic.name}
                      >
                        <div className="resource-item-main">
                          <span className="resource-name mono">
                            <HighlightedText
                              text={topic.name}
                              keyword={topicSearchQuery}
                            />
                          </span>
                          {topic.isInternal && (
                            <span className="sys-badge">系统</span>
                          )}
                        </div>
                        <div className="resource-meta tabular-nums">
                          <span>P{topic.partitionCount}</span>
                          <span>R{topic.replicationFactor}</span>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )
          ) : filteredGroups.length === 0 ? (
            <div className="sidebar-empty">
              {consumerGroups.length === 0
                ? '当前集群暂无 Consumer Group。'
                : '未找到匹配的 Consumer Group。'}
            </div>
          ) : (
            <ul className={`resource-ul ${loadingMetadata ? 'is-revalidating' : ''}`}>
              {filteredGroups.map((group) => {
                const isActive = selectedGroupId === group.groupId
                return (
                  <li key={group.groupId}>
                    <button
                      type="button"
                      className={`resource-item ${isActive ? 'is-selected' : ''}`}
                      onClick={() => selectGroup(group.groupId)}
                      title={group.groupId}
                    >
                      <div className="resource-item-main">
                        <span
                          className={`group-state-dot ${getGroupStateBadgeClass(group.state)}`}
                          aria-hidden="true"
                        />
                        <span className="resource-name mono">
                          <HighlightedText
                            text={group.groupId}
                            keyword={groupSearchQuery}
                          />
                        </span>
                      </div>
                      <div className="resource-meta tabular-nums">
                        <span>{group.membersCount} 成员</span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </nav>

        {/* Footer Theme Switcher */}
        <div className="sidebar-footer">
          <label htmlFor="theme-select" className="theme-label">
            界面主题
          </label>
          <CustomSelect
            id="theme-select"
            className="theme-select"
            ariaLabel="界面主题"
            value={theme}
            onChange={applyThemeSmooth}
            options={THEMES.map((t) => ({
              value: t.id,
              label: t.label,
              dot: t.dot,
            }))}
            renderValue={(opt) => (
              <span className="theme-opt-row">
                <span
                  className="theme-dot"
                  style={{ backgroundColor: opt.dot }}
                  aria-hidden="true"
                />
                <span>{opt.label}</span>
              </span>
            )}
            renderOption={(opt) => (
              <span className="theme-opt-row">
                <span
                  className="theme-dot"
                  style={{ backgroundColor: opt.dot }}
                  aria-hidden="true"
                />
                <span>{opt.label}</span>
              </span>
            )}
          />
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="workspace-column">
        <div
          className={`top-loading-bar ${
            loadingClusters || loadingMetadata || loadingDetail || loadingMessages
              ? 'is-active'
              : ''
          }`}
          aria-hidden="true"
        />
        <header className="top-bar">
          <div className="top-bar-left">
            <button
              ref={mobileMenuBtnRef}
              type="button"
              className="mobile-menu-btn"
              aria-label="打开导航菜单"
              aria-expanded={mobileNavOpen}
              aria-controls="sidebar-drawer"
              onClick={() => setMobileNavOpen(true)}
            >
              <MenuIcon size={20} />
            </button>
            <span className="mobile-top-brand" aria-hidden="true">
              <DsgWordmark height={18} />
            </span>
            {selectedCluster ? (
              <>
                <span className="top-cluster-name">{selectedCluster.name}</span>
                {selectedCluster.status === 'UNKNOWN' ? (
                  <button
                    type="button"
                    className="status-badge is-unknown is-clickable"
                    onClick={() => fetchMetadata(selectedCluster.id)}
                    title="点击检测当前集群连通性"
                  >
                    <span className="status-dot is-unknown" />
                    <span>待检测</span>
                  </button>
                ) : (
                  <span
                    className={`status-badge is-${selectedCluster.status.toLowerCase()}`}
                  >
                    <span
                      className={`status-dot is-${selectedCluster.status.toLowerCase()}`}
                    />
                    <span>{getClusterStatusText(selectedCluster.status)}</span>
                  </span>
                )}

                <div className="broker-pills" aria-label="Broker 节点列表">
                  {(selectedCluster.brokers || []).slice(0, 3).map((broker) => (
                    <button
                      key={broker}
                      type="button"
                      className="broker-pill mono"
                      onClick={async () => {
                        const ok = await copyText(broker)
                        if (ok) {
                          pushToast({
                            type: 'info',
                            message: `已复制 Broker 地址：${broker}`,
                          })
                        }
                      }}
                      title={`点击复制 ${broker}`}
                    >
                      {broker}
                    </button>
                  ))}
                  {(selectedCluster.brokers || []).length > 3 && (
                    <span className="broker-more-pill tabular-nums">
                      +{selectedCluster.brokers.length - 3}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <span className="top-cluster-name">未选择集群</span>
            )}
          </div>

          <div className="top-bar-right">
            <span className="shortcut-hint" title="在非输入状态下按 / 聚焦搜索框">
              <kbd>/</kbd>
              <span>搜索</span>
            </span>
          </div>
        </header>

        <main id="main-content" className="main-content">
          {pageError && (
            <div className="inline-banner is-error page-alert" role="alert">
              <AlertIcon size={16} />
              <span>{pageError}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm push-right"
                onClick={() => setPageError('')}
              >
                收起
              </button>
            </div>
          )}

          {!selectedCluster ? (
            <section className="empty-workspace-card">
              <ClusterIcon size={28} />
              <h1>KafkaFlow 控制台</h1>
              <p>当前尚未配置 Kafka 集群，请先添加集群连接信息。</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  setClusterModalState({ open: true, mode: 'add', editId: '' })
                }
              >
                <PlusIcon size={15} />
                <span>新增集群</span>
              </button>
            </section>
          ) : selectedTopicName ? (
            /* VIEW B: TOPIC DETAIL */
            <section className="detail-view panel-enter" key={`topic-${selectedTopicName}`}>
              <div className="detail-header">
                <div className="detail-title-wrap">
                  <div className="detail-title-row">
                    <h1 className="detail-title mono">{selectedTopicName}</h1>
                    <CopyIconButton text={selectedTopicName} label="复制名称" />
                    {selectedTopicDetail?.isInternal && (
                      <span className="sys-badge">系统 Topic</span>
                    )}
                  </div>
                  <div className="detail-summary-pills tabular-nums">
                    <span className="summary-pill">
                      总消息数：
                      <strong>
                        {selectedTopicDetail
                          ? selectedTopicDetail.totalMessages.toLocaleString('zh-CN')
                          : '—'}
                      </strong>
                    </span>
                    <span className="summary-pill">
                      Partition：
                      <strong>
                        {selectedTopicDetail
                          ? selectedTopicDetail.partitions.length
                          : '—'}
                      </strong>
                    </span>
                    <span className="summary-pill">
                      副本因子：
                      <strong>
                        {selectedTopicDetail?.partitions?.[0]?.replicas?.length ??
                          '—'}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="detail-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      fetchTopicDetails(selectedClusterId, selectedTopicName)
                    }
                    disabled={loadingDetail}
                  >
                    <RefreshIcon
                      size={14}
                      className={loadingDetail ? 'spin' : ''}
                    />
                    <span>刷新</span>
                  </button>

                  {!selectedTopicDetail?.isInternal && (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setTopicConfirmAction('purge')}
                      >
                        <BroomIcon size={14} />
                        <span>清空数据</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost btn-sm"
                        onClick={() => setTopicConfirmAction('delete')}
                      >
                        <TrashIcon size={14} />
                        <span>删除 Topic</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Topic Tabs */}
              <div className="workspace-tabs" role="tablist" aria-label="Topic 功能标签">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'messages'}
                  className={`workspace-tab ${activeTab === 'messages' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('messages')}
                >
                  消息浏览
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'partitions'}
                  className={`workspace-tab ${activeTab === 'partitions' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('partitions')}
                >
                  Partition 分布
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'produce'}
                  className={`workspace-tab ${activeTab === 'produce' ? 'is-active' : ''}`}
                  onClick={() => setActiveTab('produce')}
                >
                  发送消息
                </button>
              </div>

              {/* TAB 1: PARTITIONS */}
              {activeTab === 'partitions' && (
                <div
                  className={`panel-card panel-enter ${loadingDetail && selectedTopicDetail ? 'is-revalidating' : ''}`}
                  key={`tab-partitions-${selectedTopicName}`}
                >
                  <div className="panel-card-header">
                    <h2 className="panel-title">Partition 分布与水位线</h2>
                    <span className="panel-hint">
                      点击任意 Partition 行可直接跳转至消息浏览
                    </span>
                  </div>

                  <div
                    className="table-wrapper"
                    tabIndex={0}
                    role="region"
                    aria-label="Partition 分布表"
                  >
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th scope="col">Partition</th>
                          <th scope="col">Leader</th>
                          <th scope="col">Replicas</th>
                          <th scope="col">ISR</th>
                          <th scope="col" className="num-col">
                            Start Offset
                          </th>
                          <th scope="col" className="num-col">
                            End Offset
                          </th>
                          <th scope="col" className="num-col">
                            消息数
                          </th>
                          <th scope="col">数据分布占比</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loadingDetail && !selectedTopicDetail ? (
                          <tr>
                            <td colSpan={8} className="table-skeleton-cell">
                              <SkeletonRows count={4} variant="compact" />
                            </td>
                          </tr>
                        ) : !selectedTopicDetail ||
                          selectedTopicDetail.partitions.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="table-empty">
                              暂无 Partition 数据。
                            </td>
                          </tr>
                        ) : (
                          selectedTopicDetail.partitions.map((p) => {
                            const underReplicated =
                              (p.isr?.length || 0) < (p.replicas?.length || 0)
                            const sharePct =
                              totalPartitionMessages > 0
                                ? Math.round(
                                    (p.messageCount / totalPartitionMessages) * 100
                                  )
                                : 0
                            const barPct =
                              p.messageCount > 0
                                ? Math.max(
                                    4,
                                    Math.round(
                                      (p.messageCount / maxPartitionMessages) * 100
                                    )
                                  )
                                : 0
                            return (
                              <tr
                                key={p.partition}
                                className="clickable-row"
                                onClick={() => {
                                  const pStr = String(p.partition)
                                  setMsgPartition(pStr)
                                  setMsgSeekType('NEWEST')
                                  setActiveTab('messages')
                                  loadMessages({
                                    partitionOverride: pStr,
                                    seekTypeOverride: 'NEWEST',
                                  })
                                }}
                              >
                                <td className="mono tabular-nums font-strong">
                                  P{p.partition}
                                </td>
                                <td className="mono tabular-nums">
                                  {p.leaderId >= 0 ? `Broker ${p.leaderId}` : '无 Leader'}
                                </td>
                                <td className="mono tabular-nums">
                                  [{(p.replicas || []).join(', ')}]
                                </td>
                                <td className="mono tabular-nums">
                                  <span
                                    className={
                                      underReplicated ? 'isr-warning-pill' : ''
                                    }
                                  >
                                    [{(p.isr || []).join(', ')}]
                                  </span>
                                </td>
                                <td className="mono tabular-nums num-col">
                                  {p.startOffset.toLocaleString('zh-CN')}
                                </td>
                                <td className="mono tabular-nums num-col">
                                  {p.endOffset.toLocaleString('zh-CN')}
                                </td>
                                <td className="mono tabular-nums num-col font-strong">
                                  {p.messageCount.toLocaleString('zh-CN')}
                                </td>
                                <td className="bar-cell">
                                  <div className="skew-bar-wrap">
                                    <div className="skew-bar-track">
                                      <div
                                        className="skew-bar-fill"
                                        style={{ width: `${barPct}%` }}
                                      />
                                    </div>
                                    <span className="skew-pct tabular-nums">
                                      {sharePct}%
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            )
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 2: BROWSE MESSAGES */}
              {activeTab === 'messages' && (
                <div className="messages-workspace panel-enter" key={`tab-messages-${selectedTopicName}`}>
                  {/* Primary Query Bar */}
                  <div className="query-toolbar">
                    <div className="query-row-primary query-bar-main">
                      <div className="control-inline">
                        <label htmlFor="msg-partition-select" className="control-label">
                          Partition
                        </label>
                        <CustomSelect
                          id="msg-partition-select"
                          size="sm"
                          ariaLabel="选择 Partition"
                          minMenuWidth={170}
                          value={msgPartition}
                          onChange={setMsgPartition}
                          options={[
                            { value: '', label: '全部 Partition' },
                            ...(selectedTopicDetail?.partitions || []).map((p) => ({
                              value: String(p.partition),
                              label: `P${p.partition} (${p.messageCount} 条)`,
                            })),
                          ]}
                        />
                      </div>

                      <div className="control-inline">
                        <span className="control-label">拉取策略</span>
                        <div className="segmented-control" role="group" aria-label="拉取策略">
                          {[
                            { id: 'NEWEST', label: '最新消息' },
                            { id: 'OLDEST', label: '最早消息' },
                            { id: 'OFFSET', label: '指定 Offset' },
                            { id: 'NTH', label: '按第 N 条' },
                            { id: 'TIMESTAMP', label: '按时间区间' },
                          ].map((opt) => {
                            const activeSeek = (liveTail ? 'NEWEST' : msgSeekType) === opt.id
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={liveTail}
                                className={`seg-btn ${activeSeek ? 'is-active' : ''}`}
                                onClick={() => setMsgSeekType(opt.id)}
                              >
                                {opt.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div className="control-inline">
                        <label htmlFor="msg-limit-select" className="control-label">
                          条数上限
                        </label>
                        <CustomSelect
                          id="msg-limit-select"
                          size="sm"
                          className="tabular-nums"
                          ariaLabel="条数上限"
                          value={msgLimit}
                          onChange={setMsgLimit}
                          options={LIMIT_OPTIONS.map((v) => ({ value: v, label: v }))}
                        />
                      </div>

                      <div className="query-actions-right">
                        <button
                          type="button"
                          className={`btn btn-sm ${showAdvancedQuery ? 'btn-secondary is-active' : 'btn-secondary'}`}
                          onClick={() => setShowAdvancedQuery((v) => !v)}
                        >
                          <SlidersIcon size={14} />
                          <span>高级选项</span>
                          {hasNonDefaultAdvancedQuery && (
                            <span className="indicator-dot" aria-hidden="true" />
                          )}
                        </button>

                        <button
                          type="button"
                          className={`btn btn-sm ${liveTail ? 'btn-live-active' : 'btn-secondary'}`}
                          onClick={() => {
                            if (!liveTail) setMsgSeekType('NEWEST')
                            setLiveTail((v) => !v)
                          }}
                          title="每 3 秒自动拉取最新消息"
                        >
                          {liveTail ? (
                            <>
                              <PauseIcon size={14} />
                              <span className="live-pulse-dot" aria-hidden="true" />
                              <span>Live Tail 运行中</span>
                            </>
                          ) : (
                            <>
                              <PlayIcon size={14} />
                              <span>Live Tail</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => loadMessages()}
                          disabled={loadingMessages}
                        >
                          {loadingMessages ? (
                            <span className="btn-spinner" aria-hidden="true" />
                          ) : (
                            <RefreshIcon size={14} />
                          )}
                          <span>{loadingMessages ? '拉取中…' : '拉取消息'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Collapsible Seek Parameter Sub-bar (Offset / Nth / Timestamp) */}
                    <div
                      className="seek-param-accordion"
                      data-open={
                        !liveTail &&
                        (msgSeekType === 'OFFSET' ||
                          msgSeekType === 'NTH' ||
                          msgSeekType === 'TIMESTAMP')
                          ? 'true'
                          : 'false'
                      }
                      aria-hidden={
                        liveTail ||
                        (msgSeekType !== 'OFFSET' &&
                          msgSeekType !== 'NTH' &&
                          msgSeekType !== 'TIMESTAMP')
                      }
                    >
                      <div className="accordion-inner">
                        <div className="query-row-seek">
                          {msgSeekType === 'OFFSET' ? (
                            <>
                              <div className="control-inline">
                                <label htmlFor="msg-offset-input" className="control-label">
                                  起始 Offset
                                </label>
                                <input
                                  id="msg-offset-input"
                                  type="number"
                                  min={0}
                                  step={1}
                                  className="field-input compact tabular-nums mono"
                                  placeholder="输入非负整数 Offset"
                                  value={msgOffset}
                                  onChange={(e) => setMsgOffset(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') loadMessages()
                                  }}
                                />
                              </div>
                              <div className="seek-quick-chips" role="group" aria-label="Offset 快捷选项">
                                <button
                                  type="button"
                                  className={`seek-chip ${msgOffset === '0' ? 'is-active' : ''}`}
                                  onClick={() => setMsgOffset('0')}
                                >
                                  从 0 开始
                                </button>
                              </div>
                            </>
                          ) : msgSeekType === 'NTH' ? (
                            (() => {
                              const selectedPartitionDetail =
                                msgPartition !== ''
                                  ? selectedTopicDetail?.partitions?.find(
                                      (p) => String(p.partition) === msgPartition
                                    )
                                  : null
                              const nthNum = Number.parseInt(msgNthIndex, 10)
                              const hasValidNth = Number.isInteger(nthNum) && nthNum >= 1
                              let nthHint = ''
                              if (selectedPartitionDetail) {
                                const start = selectedPartitionDetail.startOffset
                                const end = selectedPartitionDetail.endOffset
                                const total = Math.max(0, end - start)
                                if (hasValidNth) {
                                  const est =
                                    msgNthDirection === 'NTH_FROM_END'
                                      ? Math.max(start, Math.min(end, end - nthNum))
                                      : Math.max(start, Math.min(end, start + (nthNum - 1)))
                                  nthHint = `预计定位 Offset: ${est.toLocaleString('zh-CN')}（范围 ${start.toLocaleString('zh-CN')} ~ ${end.toLocaleString('zh-CN')}，共 ${total.toLocaleString('zh-CN')} 条）`
                                } else {
                                  nthHint = `范围 ${start.toLocaleString('zh-CN')} ~ ${end.toLocaleString('zh-CN')}，共 ${total.toLocaleString('zh-CN')} 条`
                                }
                              } else if ((selectedTopicDetail?.partitions?.length || 0) > 1) {
                                nthHint =
                                  '多分区将按各分区消息占比估算定位，选定单个 Partition 可精确到单条'
                              }

                              return (
                                <>
                                  <div
                                    className="segmented-control"
                                    role="group"
                                    aria-label="第 N 条定位方向"
                                  >
                                    <button
                                      type="button"
                                      className={`seg-btn ${msgNthDirection === 'NTH_FROM_START' ? 'is-active' : ''}`}
                                      onClick={() => setMsgNthDirection('NTH_FROM_START')}
                                    >
                                      从头第 N 条
                                    </button>
                                    <button
                                      type="button"
                                      className={`seg-btn ${msgNthDirection === 'NTH_FROM_END' ? 'is-active' : ''}`}
                                      onClick={() => setMsgNthDirection('NTH_FROM_END')}
                                    >
                                      倒数第 N 条
                                    </button>
                                  </div>

                                  <div className="control-inline">
                                    <label htmlFor="msg-nth-input" className="control-label">
                                      序号 N
                                    </label>
                                    <input
                                      id="msg-nth-input"
                                      type="number"
                                      min={1}
                                      step={1}
                                      className="field-input compact tabular-nums mono"
                                      placeholder="例如 10000"
                                      value={msgNthIndex}
                                      onChange={(e) => setMsgNthIndex(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') loadMessages()
                                      }}
                                    />
                                  </div>

                                  <div
                                    className="seek-quick-chips"
                                    role="group"
                                    aria-label="第 N 条快捷选项"
                                  >
                                    {[
                                      { label: '1,000', val: '1000' },
                                      { label: '10,000', val: '10000' },
                                      { label: '50,000', val: '50000' },
                                    ].map((preset) => (
                                      <button
                                        key={preset.val}
                                        type="button"
                                        className={`seek-chip tabular-nums ${msgNthIndex === preset.val ? 'is-active' : ''}`}
                                        onClick={() => setMsgNthIndex(preset.val)}
                                      >
                                        {preset.label}
                                      </button>
                                    ))}
                                  </div>

                                  {nthHint && (
                                    <span className="seek-live-hint tabular-nums">
                                      {nthHint}
                                    </span>
                                  )}
                                </>
                              )
                            })()
                          ) : (
                            <>
                              <div className="control-inline">
                                <label htmlFor="msg-ts-input" className="control-label">
                                  开始时间
                                </label>
                                <input
                                  id="msg-ts-input"
                                  type="datetime-local"
                                  className="field-input compact tabular-nums"
                                  value={msgTimestamp}
                                  onChange={(e) => setMsgTimestamp(e.target.value)}
                                />
                              </div>
                              <span className="seek-range-sep" aria-hidden="true">
                                ~
                              </span>
                              <div className="control-inline">
                                <label htmlFor="msg-end-ts-input" className="control-label">
                                  结束时间（可选）
                                </label>
                                <input
                                  id="msg-end-ts-input"
                                  type="datetime-local"
                                  className="field-input compact tabular-nums"
                                  title="留空表示截至当前"
                                  value={msgEndTimestamp}
                                  onChange={(e) => setMsgEndTimestamp(e.target.value)}
                                />
                              </div>
                              <div
                                className="seek-quick-chips"
                                role="group"
                                aria-label="时间区间快捷选项"
                              >
                                <button
                                  type="button"
                                  className="seek-chip"
                                  onClick={() => {
                                    setMsgTimestamp(
                                      formatDateTimeLocalInput(Date.now() - 15 * 60 * 1000)
                                    )
                                    setMsgEndTimestamp('')
                                  }}
                                >
                                  最近 15 分钟
                                </button>
                                <button
                                  type="button"
                                  className="seek-chip"
                                  onClick={() => {
                                    setMsgTimestamp(
                                      formatDateTimeLocalInput(Date.now() - 60 * 60 * 1000)
                                    )
                                    setMsgEndTimestamp('')
                                  }}
                                >
                                  最近 1 小时
                                </button>
                                <button
                                  type="button"
                                  className="seek-chip"
                                  onClick={() => {
                                    const start = new Date()
                                    start.setHours(0, 0, 0, 0)
                                    setMsgTimestamp(formatDateTimeLocalInput(start.getTime()))
                                    setMsgEndTimestamp('')
                                  }}
                                >
                                  今天
                                </button>
                                <button
                                  type="button"
                                  className="seek-chip"
                                  onClick={() => {
                                    const start = new Date()
                                    start.setDate(start.getDate() - 1)
                                    start.setHours(0, 0, 0, 0)
                                    const end = new Date(start)
                                    end.setHours(23, 59, 0, 0)
                                    setMsgTimestamp(formatDateTimeLocalInput(start.getTime()))
                                    setMsgEndTimestamp(formatDateTimeLocalInput(end.getTime()))
                                  }}
                                >
                                  昨天
                                </button>
                                {msgEndTimestamp !== '' && (
                                  <button
                                    type="button"
                                    className="seek-chip"
                                    onClick={() => setMsgEndTimestamp('')}
                                  >
                                    清空结束
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Collapsible Advanced Query Bar */}
                    <div
                      className="accordion-collapse"
                      data-open={showAdvancedQuery ? 'true' : 'false'}
                      aria-hidden={!showAdvancedQuery}
                    >
                      <div className="accordion-inner">
                        <div className="query-row-advanced">
                          <div className="control-inline">
                            <label htmlFor="msg-key-decoder" className="control-label">
                              Key 解码
                            </label>
                            <CustomSelect
                              id="msg-key-decoder"
                              size="sm"
                              ariaLabel="Key 解码"
                              minMenuWidth={165}
                              value={msgKeyDeserializer}
                              onChange={setMsgKeyDeserializer}
                              options={[
                                { value: 'AUTO', label: '自动识别 (AUTO)' },
                                { value: 'STRING', label: 'UTF-8 文本' },
                                { value: 'HEX', label: '十六进制 (HEX)' },
                                { value: 'AVRO', label: 'Avro' },
                              ]}
                            />
                          </div>

                          <div className="control-inline">
                            <label htmlFor="msg-val-decoder" className="control-label">
                              Value 解码
                            </label>
                            <CustomSelect
                              id="msg-val-decoder"
                              size="sm"
                              ariaLabel="Value 解码"
                              minMenuWidth={165}
                              value={msgValueDeserializer}
                              onChange={setMsgValueDeserializer}
                              options={[
                                { value: 'AUTO', label: '自动识别 (AUTO)' },
                                { value: 'STRING', label: 'UTF-8 文本' },
                                { value: 'HEX', label: '十六进制 (HEX)' },
                                { value: 'AVRO', label: 'Avro' },
                              ]}
                            />
                          </div>

                          <div className="control-inline grow-control">
                            <label htmlFor="msg-server-keyword" className="control-label">
                              服务端关键词搜索
                            </label>
                            <input
                              id="msg-server-keyword"
                              type="text"
                              className="field-input compact"
                              placeholder="在 Key / Value / Headers 中搜索"
                              value={msgServerKeyword}
                              onChange={(e) => setMsgServerKeyword(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') loadMessages()
                              }}
                            />
                          </div>

                          <label
                            className="checkbox-row compact-check"
                            htmlFor="toggle-custom-schema"
                          >
                            <input
                              id="toggle-custom-schema"
                              type="checkbox"
                              checked={showCustomSchema}
                              onChange={(e) => setShowCustomSchema(e.target.checked)}
                            />
                            <span>自定义 Avro Schema</span>
                          </label>

                          {showCustomSchema && (
                            <div className="custom-schema-box">
                              <label
                                htmlFor="custom-schema-textarea"
                                className="field-label"
                              >
                                Avro Schema (JSON)
                              </label>
                              <textarea
                                id="custom-schema-textarea"
                                className="field-textarea mono"
                                rows={3}
                                placeholder='{"type":"record","name":"Event","fields":[...]}'
                                value={customSchemaText}
                                onChange={(e) => setCustomSchemaText(e.target.value)}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Query Status Summary Bar */}
                  <div className="query-status-bar tabular-nums">
                    <div className="query-status-metrics">
                      <span>
                        已返回 <strong>{messages.length}</strong> 条消息
                      </span>
                      {msgFilterQuery.trim() !== '' && (
                        <span>
                          本地过滤匹配{' '}
                          <strong>{displayedMessages.length}</strong> 条
                        </span>
                      )}
                      {lastQueryDurationMs !== null && (
                        <span>耗时 {lastQueryDurationMs} ms</span>
                      )}
                    </div>
                    {hasQueriedMessages &&
                      msgServerKeyword.trim() !== '' &&
                      (messages.length === 0 ||
                        messages.length >= Number(msgLimit)) && (
                        <div className="query-limit-hint">
                          <InfoIcon size={14} />
                          <span>
                            提示：服务端单次最多扫描 30,000 条消息或最长等待 6
                            秒，若无结果可缩小 Partition 范围或调整起始 Offset。
                          </span>
                        </div>
                      )}
                  </div>

                  {/* Split Master-Detail Inspector */}
                  <div
                    ref={splitContainerRef}
                    className={`messages-split ${isResizingSplit ? 'is-resizing' : ''} ${mobileInspectorOpen && selectedMessage ? 'is-mobile-inspector' : ''}`}
                    style={{ '--split-left': `${splitLeftPct}%` }}
                  >
                    {/* Left Master List */}
                    <div className="messages-list-pane">
                      <div className="list-pane-toolbar">
                        <div className="search-input-wrap">
                          <FilterIcon size={13} className="search-icon" />
                          <input
                            type="search"
                            className="search-input"
                            aria-label="在当前结果中本地过滤"
                            placeholder="过滤当前消息..."
                            value={msgFilterQuery}
                            onChange={(e) => setMsgFilterQuery(e.target.value)}
                          />
                        </div>

                        <CustomSelect
                          size="sm"
                          ariaLabel="消息排序方式"
                          minMenuWidth={130}
                          value={msgSortField}
                          onChange={setMsgSortField}
                          options={[
                            { value: 'timestamp_desc', label: '时间降序' },
                            { value: 'timestamp_asc', label: '时间升序' },
                            { value: 'offset_desc', label: 'Offset 降序' },
                            { value: 'offset_asc', label: 'Offset 升序' },
                          ]}
                        />
                      </div>

                      <div
                        className={`message-rows ${loadingMessages && messages.length > 0 ? 'is-revalidating' : ''}`}
                        role="list"
                      >
                        {loadingMessages && messages.length === 0 ? (
                          <SkeletonRows count={6} variant="message" />
                        ) : !hasQueriedMessages && !loadingMessages ? (
                          <div className="pane-empty">
                            <p>点击上方「拉取消息」或开启「Live Tail」查看数据。</p>
                          </div>
                        ) : displayedMessages.length === 0 ? (
                          <div className="pane-empty">
                            <p>当前条件下未检索到消息。</p>
                          </div>
                        ) : (
                          displayedMessages.map((msg) => {
                            const isSelected =
                              selectedMessage &&
                              selectedMessage.partition === msg.partition &&
                              selectedMessage.offset === msg.offset
                            const keySnippet =
                              msg.key !== null && msg.key !== undefined
                                ? msg.key
                                : ''
                            const valSnippet =
                              msg.value !== null && msg.value !== undefined
                                ? msg.value
                                : 'Tombstone (空值)'
                            return (
                              <button
                                key={`${msg.partition}-${msg.offset}`}
                                type="button"
                                role="listitem"
                                className={`message-row-item ${isSelected ? 'is-selected' : ''}`}
                                onClick={() => {
                                  setSelectedMessage(msg)
                                  setMobileInspectorOpen(true)
                                }}
                              >
                                <div className="msg-row-top tabular-nums">
                                  <span className="msg-coord mono">
                                    P{msg.partition} #{msg.offset}
                                  </span>
                                  <span
                                    className="msg-time"
                                    title={formatDateTime(msg.timestamp)}
                                  >
                                    {formatDateTime(msg.timestamp)}
                                  </span>
                                  <span className="msg-size-pill">
                                    {formatBytes(
                                      (msg.keySize || 0) + (msg.valueSize || 0)
                                    )}
                                  </span>
                                </div>
                                {keySnippet && (
                                  <div className="msg-row-key mono">
                                    <span className="msg-label-inline">Key:</span>
                                    <HighlightedText
                                      text={keySnippet.slice(0, 120)}
                                      keyword={activeHighlightKeyword}
                                    />
                                  </div>
                                )}
                                <div className="msg-row-val mono">
                                  <HighlightedText
                                    text={valSnippet.slice(0, 180)}
                                    keyword={activeHighlightKeyword}
                                  />
                                </div>
                              </button>
                            )
                          })
                        )}
                      </div>

                      {messages.length > 0 && !liveTail && (() => {
                        const partitions = selectedTopicDetail?.partitions || []
                        const singlePart =
                          msgPartition !== ''
                            ? partitions.find((p) => String(p.partition) === msgPartition)
                            : partitions.length === 1
                              ? partitions[0]
                              : null
                        let minOffset = Infinity
                        let maxOffset = -Infinity
                        for (const m of messages) {
                          if (m.offset < minOffset) minOffset = m.offset
                          if (m.offset > maxOffset) maxOffset = m.offset
                        }
                        const limitNum = Number.parseInt(msgLimit, 10) || 100
                        const partStart = singlePart ? singlePart.startOffset : 0
                        const partEnd = singlePart ? singlePart.endOffset : null
                        const partCount = Math.max(1, partitions.length)
                        const olderOffset = singlePart
                          ? Math.max(partStart, minOffset - limitNum)
                          : Math.max(0, minOffset - Math.ceil(limitNum / partCount))
                        const olderDisabled = loadingMessages || minOffset <= partStart
                        const newerDisabled =
                          loadingMessages || (partEnd !== null && maxOffset + 1 >= partEnd)

                        return (
                          <div className="message-list-footer tabular-nums">
                            <span className="list-footer-span mono">
                              {singlePart
                                ? `Offset ${minOffset} ~ ${maxOffset}`
                                : `已载入 ${messages.length} 条`}
                            </span>
                            <div className="list-footer-actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={olderDisabled}
                                onClick={() =>
                                  loadMessages({
                                    seekTypeOverride: 'OFFSET',
                                    offsetOverride: olderOffset,
                                    endOffsetOverride: minOffset,
                                  })
                                }
                              >
                                ← 加载更早
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={newerDisabled}
                                onClick={() =>
                                  loadMessages({
                                    seekTypeOverride: 'OFFSET',
                                    offsetOverride: maxOffset + 1,
                                    endOffsetOverride: null,
                                  })
                                }
                              >
                                加载更新 →
                              </button>
                            </div>
                          </div>
                        )
                      })()}
                    </div>

                    {/* Draggable Vertical Splitter */}
                    <div
                      className={`split-resizer ${isResizingSplit ? 'is-dragging' : ''}`}
                      role="separator"
                      aria-orientation="vertical"
                      aria-label="拖动调整消息列表与详情面板比例（双击重置为 38%）"
                      aria-valuemin={24}
                      aria-valuemax={62}
                      aria-valuenow={Math.round(splitLeftPct)}
                      tabIndex={0}
                      title="拖动调整宽度（双击重置为 38%）"
                      onPointerDown={handleSplitPointerDown}
                      onDoubleClick={() => updateSplitLeftPct(38)}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowLeft') {
                          e.preventDefault()
                          updateSplitLeftPct(splitLeftPct - 2)
                        } else if (e.key === 'ArrowRight') {
                          e.preventDefault()
                          updateSplitLeftPct(splitLeftPct + 2)
                        } else if (e.key === 'Home') {
                          e.preventDefault()
                          updateSplitLeftPct(38)
                        }
                      }}
                    >
                      <span className="split-resizer-grip" aria-hidden="true" />
                    </div>

                    {/* Right Detail Inspector */}
                    <div className="message-inspector-pane">
                      {!selectedMessage ? (
                        <div className="pane-empty">
                          <p>从左侧选择一条消息以查看完整 Payload 与元数据。</p>
                        </div>
                      ) : (() => {
                        const headerEntries = Object.entries(
                          selectedMessage.headers || {}
                        )
                        const headerCount = headerEntries.length
                        const hasKey =
                          selectedMessage.key !== null &&
                          selectedMessage.key !== undefined &&
                          String(selectedMessage.key) !== ''
                        const currentMsgIndex = displayedMessages.findIndex(
                          (m) =>
                            m.partition === selectedMessage.partition &&
                            m.offset === selectedMessage.offset
                        )

                        return (
                          <div className="inspector-content">
                            <div className="mobile-inspector-nav">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm mobile-back-btn"
                                onClick={() => setMobileInspectorOpen(false)}
                              >
                                <ArrowLeftIcon size={14} />
                                <span>返回列表</span>
                              </button>
                              <div className="mobile-inspector-pager tabular-nums">
                                <span className="mobile-inspector-index">
                                  {currentMsgIndex >= 0
                                    ? `${currentMsgIndex + 1} / ${displayedMessages.length}`
                                    : '—'}
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={currentMsgIndex <= 0}
                                  onClick={() => {
                                    if (currentMsgIndex > 0) {
                                      setSelectedMessage(
                                        displayedMessages[currentMsgIndex - 1]
                                      )
                                    }
                                  }}
                                >
                                  <ChevronLeftIcon size={14} />
                                  <span>上一条</span>
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  disabled={
                                    currentMsgIndex < 0 ||
                                    currentMsgIndex >= displayedMessages.length - 1
                                  }
                                  onClick={() => {
                                    if (
                                      currentMsgIndex >= 0 &&
                                      currentMsgIndex < displayedMessages.length - 1
                                    ) {
                                      setSelectedMessage(
                                        displayedMessages[currentMsgIndex + 1]
                                      )
                                    }
                                  }}
                                >
                                  <span>下一条</span>
                                  <ChevronRightIcon size={14} />
                                </button>
                              </div>
                            </div>

                            {/* Compact 1-Line Metadata Header Bar */}
                            <div className="inspector-meta-bar tabular-nums">
                              <span className="meta-chip">
                                <span className="meta-label">Partition</span>
                                <span className="meta-value mono">
                                  P{selectedMessage.partition}
                                </span>
                              </span>
                              <span className="meta-chip">
                                <span className="meta-label">Offset</span>
                                <span className="meta-value mono">
                                  {selectedMessage.offset}
                                </span>
                              </span>
                              <span className="meta-chip">
                                <span className="meta-label">时间</span>
                                <span className="meta-value mono">
                                  {formatDateTime(selectedMessage.timestamp)}
                                  <span className="meta-sub">
                                    ({formatRelativeTime(selectedMessage.timestamp)})
                                  </span>
                                </span>
                              </span>
                              <span className="meta-chip">
                                <span className="meta-label">大小</span>
                                <span className="meta-value mono">
                                  K {formatBytes(selectedMessage.keySize)} / V{' '}
                                  {formatBytes(selectedMessage.valueSize)}
                                </span>
                              </span>
                              <span className="meta-chip">
                                <span className="meta-label">类型</span>
                                <span className="meta-value mono">
                                  {selectedMessage.timestampType || '—'}
                                </span>
                              </span>
                            </div>

                            {/* Smart Compact Key & Headers Row */}
                            {(!hasKey || headerCount > 0) && (
                              <div className="inspector-kv-compact">
                                {!hasKey && headerCount === 0 && (
                                  <div className="inspector-kv-pills">
                                    <span className="kv-pill mono">
                                      Key:{' '}
                                      {selectedMessage.key === '' ? '""' : 'null'}
                                    </span>
                                    <span className="kv-pill tabular-nums">
                                      Headers: 0
                                    </span>
                                  </div>
                                )}

                                {!hasKey && headerCount > 0 && (
                                  <div className="inspector-kv-pills">
                                    <span className="kv-pill mono">
                                      Key:{' '}
                                      {selectedMessage.key === '' ? '""' : 'null'}
                                    </span>
                                  </div>
                                )}

                                {headerCount > 0 && (
                                  <section className="inspector-section inspector-headers-section">
                                    <button
                                      type="button"
                                      className="inspector-section-toggle"
                                      onClick={() =>
                                        setHeadersExpanded((v) => !v)
                                      }
                                      aria-expanded={headersExpanded}
                                    >
                                      {headersExpanded ? (
                                        <ChevronDownIcon size={14} />
                                      ) : (
                                        <ChevronRightIcon size={14} />
                                      )}
                                      <span>Headers</span>
                                      <span className="count-badge tabular-nums">
                                        {headerCount}
                                      </span>
                                    </button>

                                    <div
                                      className="accordion-collapse"
                                      data-open={headersExpanded ? 'true' : 'false'}
                                      aria-hidden={!headersExpanded}
                                    >
                                      <div className="accordion-inner">
                                        <div className="inspector-section-body">
                                          <div
                                            className="table-wrapper"
                                            tabIndex={0}
                                            role="region"
                                            aria-label="消息 Headers 列表"
                                          >
                                            <table className="data-table compact-table headers-table">
                                              <thead>
                                                <tr>
                                                  <th scope="col">Header Key</th>
                                                  <th scope="col">Header Value</th>
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {headerEntries.map(([hk, hv]) => (
                                                  <tr key={hk}>
                                                    <td className="mono font-strong break-all">
                                                      <HighlightedText
                                                        text={hk}
                                                        keyword={
                                                          activeHighlightKeyword
                                                        }
                                                      />
                                                    </td>
                                                    <td className="mono break-all">
                                                      <HighlightedText
                                                        text={hv}
                                                        keyword={
                                                          activeHighlightKeyword
                                                        }
                                                      />
                                                    </td>
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </section>
                                )}
                              </div>
                            )}

                            {hasKey && (() => {
                              const keyStr = String(selectedMessage.key)
                              const isLongKey = keyStr.length > 48 || keyStr.includes('\n')
                              return (
                                <div className={`inspector-key-strip ${keyExpanded ? 'is-expanded' : ''}`}>
                                  <span className="inspector-key-label">Key</span>
                                  <code
                                    className={`inspector-key-val mono ${keyExpanded ? 'is-expanded' : ''} ${isLongKey ? 'is-clickable' : ''}`}
                                    onClick={() => {
                                      if (isLongKey) setKeyExpanded((v) => !v)
                                    }}
                                    title={isLongKey ? (keyExpanded ? '点击收起 Key' : '点击展开完整 Key') : undefined}
                                  >
                                    <HighlightedText
                                      text={selectedMessage.key}
                                      keyword={activeHighlightKeyword}
                                    />
                                  </code>
                                  <div className="inspector-key-actions">
                                    {isLongKey && (
                                      <button
                                        type="button"
                                        className="btn-tool key-expand-btn"
                                        aria-expanded={keyExpanded}
                                        onClick={() => setKeyExpanded((v) => !v)}
                                      >
                                        {keyExpanded ? '收起' : '展开'}
                                      </button>
                                    )}
                                    <CopyIconButton
                                      text={selectedMessage.key}
                                      label="复制 Key"
                                    />
                                    {headerCount === 0 && (
                                      <span className="kv-pill tabular-nums">
                                        Headers: 0
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )
                            })()}

                            {/* Value / Payload Panel (fills remaining height) */}
                            <section className="inspector-section grow-section">
                              <div className="inspector-section-head payload-head">
                                <div className="payload-head-left">
                                  <span className="inspector-section-title">
                                    Value / Payload
                                  </span>

                                  <div
                                    className="segmented-control payload-mode-group"
                                    role="group"
                                    aria-label="Payload 显示模式"
                                  >
                                    <button
                                      type="button"
                                      className={`seg-btn ${payloadViewMode === 'formatted' ? 'is-active' : ''}`}
                                      onClick={() => setPayloadViewMode('formatted')}
                                    >
                                      <CodeIcon size={13} />
                                      <span>格式化</span>
                                    </button>
                                    <button
                                      type="button"
                                      className={`seg-btn ${payloadViewMode === 'tree' ? 'is-active' : ''}`}
                                      disabled={!selectedPayloadJson.isJson}
                                      title={
                                        selectedPayloadJson.isJson
                                          ? '树形结构视图'
                                          : '仅 JSON 载荷支持树形视图'
                                      }
                                      onClick={() => setPayloadViewMode('tree')}
                                    >
                                      <TreeIcon size={13} />
                                      <span>树形</span>
                                    </button>
                                    <button
                                      type="button"
                                      className={`seg-btn ${payloadViewMode === 'raw' ? 'is-active' : ''}`}
                                      onClick={() => setPayloadViewMode('raw')}
                                    >
                                      <span>原始</span>
                                    </button>
                                  </div>
                                </div>

                                <div className="payload-toolbar">
                                  {payloadViewMode === 'tree' &&
                                  selectedPayloadJson.isJson ? (
                                    <button
                                      type="button"
                                      className="btn-tool btn-tool-slot"
                                      onClick={() => {
                                        const next = !payloadTreeExpanded
                                        setPayloadTreeExpanded(next)
                                        setTreeExpandSignal((s) => ({
                                          mode: next ? 'expand' : 'collapse',
                                          seq: s.seq + 1,
                                        }))
                                      }}
                                    >
                                      <TreeIcon size={13} />
                                      <span>
                                        {payloadTreeExpanded ? '全部折叠' : '全部展开'}
                                      </span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className={`btn-tool btn-tool-slot ${payloadWrap ? 'is-active' : ''}`}
                                      onClick={() => setPayloadWrap((v) => !v)}
                                      title="切换自动换行"
                                    >
                                      <WrapIcon size={13} />
                                      <span>自动换行</span>
                                    </button>
                                  )}

                                  <CopyIconButton
                                    text={
                                      payloadViewMode === 'formatted' &&
                                      selectedPayloadJson.isJson
                                        ? selectedPayloadJson.pretty
                                        : selectedMessage.value ?? ''
                                    }
                                    label="复制"
                                  />

                                  <button
                                    type="button"
                                    className="btn-tool"
                                    onClick={handleExportSelectedJson}
                                    title="导出当前消息为 JSON 文件"
                                  >
                                    <DownloadIcon size={13} />
                                    <span>导出 JSON</span>
                                  </button>

                                  <button
                                    type="button"
                                    className="btn-tool"
                                    onClick={() => setShowFullscreenPayload(true)}
                                    title="全屏检视 Payload"
                                  >
                                    <MaximizeIcon size={13} />
                                    <span>全屏查看</span>
                                  </button>
                                </div>
                              </div>

                              <div className="inspector-code-wrap payload-box">
                                {payloadViewMode === 'tree' &&
                                selectedPayloadJson.isJson ? (
                                  <JsonTreeView
                                    data={selectedPayloadJson.parsed}
                                    keyword={activeHighlightKeyword}
                                    expandSignal={treeExpandSignal}
                                  />
                                ) : payloadViewMode === 'raw' ? (
                                  <pre
                                    className={`code-block ${payloadWrap ? 'is-wrapped' : ''}`}
                                  >
                                    {selectedMessage.value === null ||
                                    selectedMessage.value === undefined ? (
                                      <span className="code-null">
                                        null (Tombstone / 空消息体)
                                      </span>
                                    ) : (
                                      <HighlightedText
                                        text={selectedMessage.value}
                                        keyword={activeHighlightKeyword}
                                      />
                                    )}
                                  </pre>
                                ) : (
                                  <JsonSyntaxView
                                    value={selectedMessage.value}
                                    keyword={activeHighlightKeyword}
                                    wrap={payloadWrap}
                                  />
                                )}
                              </div>
                            </section>
                          </div>
                        )
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: PRODUCE MESSAGE */}
              {activeTab === 'produce' && (
                <div className="produce-layout panel-enter" key={`tab-produce-${selectedTopicName}`}>
                  <form className="panel-card form-stack" onSubmit={handleProduceSubmit}>
                    <div className="panel-card-header">
                      <h2 className="panel-title">发送测试消息</h2>
                      <span className="panel-hint">
                        快捷键 <kbd>Ctrl</kbd>+<kbd>Enter</kbd> 快速发送
                      </span>
                    </div>

                    <div className="field-grid-2">
                      <div className="field-group">
                        <label htmlFor="prod-partition" className="field-label">
                          目标 Partition
                        </label>
                        <CustomSelect
                          id="prod-partition"
                          ariaLabel="目标 Partition"
                          value={prodPartition}
                          onChange={setProdPartition}
                          options={[
                            {
                              value: '',
                              label: '自动分配 (Default Partitioner)',
                            },
                            ...(selectedTopicDetail?.partitions || []).map((p) => ({
                              value: String(p.partition),
                              label: `Partition ${p.partition} (Leader: Broker ${p.leaderId})`,
                            })),
                          ]}
                        />
                      </div>

                      <div className="field-group">
                        <label htmlFor="prod-key" className="field-label">
                          Message Key（可选）
                        </label>
                        <input
                          id="prod-key"
                          type="text"
                          className="field-input mono"
                          placeholder="留空则 Key 为 null"
                          value={prodKey}
                          onChange={(e) => setProdKey(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="field-group">
                      <div className="field-label-row">
                        <label htmlFor="prod-value" className="field-label">
                          Message Value / Payload
                        </label>
                        <button
                          type="button"
                          className="btn-tool"
                          onClick={handleFormatProduceJson}
                        >
                          <CodeIcon size={13} />
                          <span>格式化 JSON</span>
                        </button>
                      </div>
                      <textarea
                        id="prod-value"
                        className="field-textarea mono"
                        rows={9}
                        placeholder='{"eventId": "evt_001", "status": "CREATED"}'
                        value={prodValue}
                        onChange={(e) => setProdValue(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                            e.preventDefault()
                            handleProduceSubmit()
                          }
                        }}
                      />
                      <p className="field-hint">
                        留空将发送空值消息 (Tombstone)。
                      </p>
                    </div>

                    {/* Dynamic Headers */}
                    <div className="field-group">
                      <div className="field-label-row">
                        <span className="field-label">Headers（可选）</span>
                        <button
                          type="button"
                          className="btn-tool"
                          onClick={() =>
                            setProdHeaders((prev) => [
                              ...prev,
                              { key: '', value: '' },
                            ])
                          }
                        >
                          <PlusIcon size={13} />
                          <span>添加 Header</span>
                        </button>
                      </div>

                      <div className="headers-editor">
                        {prodHeaders.map((h, idx) => (
                          <div key={idx} className="header-kv-row">
                            <input
                              type="text"
                              className="field-input mono"
                              aria-label={`Header Key ${idx + 1}`}
                              placeholder="Header Key"
                              value={h.key}
                              onChange={(e) => {
                                const val = e.target.value
                                setProdHeaders((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, key: val } : item
                                  )
                                )
                              }}
                            />
                            <input
                              type="text"
                              className="field-input mono"
                              aria-label={`Header Value ${idx + 1}`}
                              placeholder="Header Value"
                              value={h.value}
                              onChange={(e) => {
                                const val = e.target.value
                                setProdHeaders((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, value: val } : item
                                  )
                                )
                              }}
                            />
                            <button
                              type="button"
                              className="btn-icon"
                              aria-label="删除该 Header"
                              onClick={() => {
                                setProdHeaders((prev) =>
                                  prev.length <= 1
                                    ? [{ key: '', value: '' }]
                                    : prev.filter((_, i) => i !== idx)
                                )
                              }}
                            >
                              <TrashIcon size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="produce-footer">
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={producingMessage}
                      >
                        {producingMessage ? (
                          <span className="btn-spinner" aria-hidden="true" />
                        ) : (
                          <SendIcon size={15} />
                        )}
                        <span>{producingMessage ? '正在发送…' : '发送消息'}</span>
                      </button>
                    </div>
                  </form>

                  {/* Produce Receipt */}
                  {produceResult && (
                    <div
                      className={`panel-card receipt-card ${produceResult.success ? 'is-success' : 'is-error'}`}
                      role="status"
                    >
                      {produceResult.success ? (
                        <>
                          <div className="receipt-header">
                            <CheckIcon size={16} />
                            <span>消息发送回执</span>
                          </div>
                          <div className="receipt-grid tabular-nums">
                            <div>
                              <span className="meta-label">Partition</span>
                              <strong className="mono">
                                P{produceResult.partition}
                              </strong>
                            </div>
                            <div>
                              <span className="meta-label">Offset</span>
                              <strong className="mono">
                                #{produceResult.offset}
                              </strong>
                            </div>
                            <div>
                              <span className="meta-label">时间戳</span>
                              <strong className="mono">
                                {formatDateTime(produceResult.timestamp)}
                              </strong>
                            </div>
                          </div>
                          <div className="receipt-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                const pStr = String(produceResult.partition)
                                setMsgPartition(pStr)
                                setMsgSeekType('NEWEST')
                                setActiveTab('messages')
                                loadMessages({
                                  partitionOverride: pStr,
                                  seekTypeOverride: 'NEWEST',
                                })
                              }}
                            >
                              去消息浏览查看该 Partition
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="inline-banner is-error">
                          <AlertIcon size={15} />
                          <span>{produceResult.error || '发送失败'}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          ) : selectedGroupId ? (
            /* VIEW C: CONSUMER GROUP DETAIL */
            <section
              className={`detail-view panel-enter ${loadingDetail && selectedGroupDetail ? 'is-revalidating' : ''}`}
              key={`group-${selectedGroupId}`}
            >
              <div className="detail-header">
                <div className="detail-title-wrap">
                  <div className="detail-title-row">
                    <h1 className="detail-title mono">{selectedGroupId}</h1>
                    <CopyIconButton text={selectedGroupId} label="复制 ID" />
                    {selectedGroupDetail && (
                      <span
                        className={`group-state-pill ${getGroupStateBadgeClass(selectedGroupDetail.state)}`}
                      >
                        {selectedGroupDetail.state}
                      </span>
                    )}
                  </div>
                  <div className="detail-summary-pills tabular-nums">
                    <span className="summary-pill">
                      Protocol：
                      <strong className="mono">
                        {selectedGroupDetail?.protocolType || '—'}
                      </strong>
                    </span>
                    <span className="summary-pill">
                      Coordinator：
                      <strong className="mono">
                        {selectedGroupDetail?.coordinatorHost || '—'}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="detail-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      fetchGroupDetails(selectedClusterId, selectedGroupId)
                    }
                    disabled={loadingDetail}
                  >
                    <RefreshIcon
                      size={14}
                      className={loadingDetail ? 'spin' : ''}
                    />
                    <span>刷新</span>
                  </button>
                </div>
              </div>

              {/* Group Summary Strip */}
              <div className="metrics-strip">
                <div className="metric-card">
                  <span className="metric-label">总积压量 (Total Lag)</span>
                  <strong
                    className={`metric-value tabular-nums ${(selectedGroupDetail?.totalLag || 0) > 1000 ? 'is-warning' : ''}`}
                  >
                    {selectedGroupDetail
                      ? selectedGroupDetail.totalLag.toLocaleString('zh-CN')
                      : '—'}
                  </strong>
                  <span className="metric-sub">
                    {(selectedGroupDetail?.totalLag || 0) === 0
                      ? '当前无消息积压'
                      : '存在未消费消息积压'}
                  </span>
                </div>

                <div className="metric-card">
                  <span className="metric-label">活跃成员数</span>
                  <strong className="metric-value tabular-nums">
                    {selectedGroupDetail
                      ? selectedGroupDetail.members.length
                      : '—'}
                  </strong>
                  <span className="metric-sub">
                    当前状态：{selectedGroupDetail?.state || '—'}
                  </span>
                </div>

                <div className="metric-card">
                  <span className="metric-label">消费 Partition 数</span>
                  <strong className="metric-value tabular-nums">
                    {selectedGroupDetail
                      ? selectedGroupDetail.partitionLags.length
                      : '—'}
                  </strong>
                  <span className="metric-sub">已提交或已分配的分区</span>
                </div>
              </div>

              {/* Lag Table */}
              <div className="panel-card">
                <div className="panel-card-header">
                  <h2 className="panel-title">Partition 消费进度与 Lag</h2>
                  <span className="panel-hint">点击 Topic 名称可直接跳转</span>
                </div>
                <div
                  className="table-wrapper"
                  tabIndex={0}
                  role="region"
                  aria-label="Partition 消费进度与 Lag 表"
                >
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Topic</th>
                        <th scope="col">Partition</th>
                        <th scope="col" className="num-col">
                          Committed Offset
                        </th>
                        <th scope="col" className="num-col">
                          Log End Offset
                        </th>
                        <th scope="col" className="num-col">
                          Lag
                        </th>
                        <th scope="col">积压可视化</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingDetail && !selectedGroupDetail ? (
                        <tr>
                          <td colSpan={6} className="table-skeleton-cell">
                            <SkeletonRows count={4} variant="compact" />
                          </td>
                        </tr>
                      ) : !selectedGroupDetail ||
                        selectedGroupDetail.partitionLags.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="table-empty">
                            暂无消费进度记录。
                          </td>
                        </tr>
                      ) : (
                        selectedGroupDetail.partitionLags.map((item) => {
                          const isHighLag = item.lag >= 1000
                          const barPct =
                            item.lag > 0
                              ? Math.max(
                                  4,
                                  Math.round((item.lag / maxGroupLag) * 100)
                                )
                              : 0
                          return (
                            <tr key={`${item.topic}-${item.partition}`}>
                              <td>
                                <button
                                  type="button"
                                  className="link-btn mono"
                                  onClick={() => selectTopic(item.topic)}
                                >
                                  {item.topic}
                                </button>
                              </td>
                              <td className="mono tabular-nums">
                                P{item.partition}
                              </td>
                              <td className="mono tabular-nums num-col">
                                {item.currentOffset >= 0
                                  ? item.currentOffset.toLocaleString('zh-CN')
                                  : '未提交'}
                              </td>
                              <td className="mono tabular-nums num-col">
                                {item.logEndOffset.toLocaleString('zh-CN')}
                              </td>
                              <td
                                className={`mono tabular-nums num-col font-strong ${isHighLag ? 'text-warning' : ''}`}
                              >
                                {item.lag.toLocaleString('zh-CN')}
                              </td>
                              <td className="bar-cell">
                                <div className="skew-bar-wrap">
                                  <div className="skew-bar-track">
                                    <div
                                      className={`skew-bar-fill ${isHighLag ? 'is-warning' : ''}`}
                                      style={{ width: `${barPct}%` }}
                                    />
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Active Members Table */}
              <div className="panel-card">
                <div className="panel-card-header">
                  <h2 className="panel-title">活跃成员列表</h2>
                </div>
                <div
                  className="table-wrapper"
                  tabIndex={0}
                  role="region"
                  aria-label="活跃成员列表"
                >
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Client ID</th>
                        <th scope="col">Member ID</th>
                        <th scope="col">Host</th>
                        <th scope="col">已分配 Partition</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!selectedGroupDetail ||
                      selectedGroupDetail.members.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="table-empty">
                            当前无活跃消费者成员。
                          </td>
                        </tr>
                      ) : (
                        selectedGroupDetail.members.map((m) => (
                          <tr key={m.memberId}>
                            <td className="mono font-strong">{m.clientId}</td>
                            <td className="mono break-all">{m.memberId}</td>
                            <td className="mono tabular-nums">{m.host}</td>
                            <td>
                              <div className="assignment-tags">
                                {(m.assignments || []).length === 0 ? (
                                  <span className="muted-note">未分配</span>
                                ) : (
                                  m.assignments.map((a) => (
                                    <span
                                      key={`${a.topic}:${a.partition}`}
                                      className="tag-pill mono"
                                    >
                                      {a.topic}:P{a.partition}
                                    </span>
                                  ))
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          ) : (
            /* VIEW A: CLUSTER OVERVIEW DASHBOARD */
            <section className="overview-view panel-enter" key={`overview-${selectedCluster.id}`}>
              <div className="detail-header">
                <div className="detail-title-wrap">
                  <h1 className="detail-title">{selectedCluster.name}</h1>
                  <p className="detail-subtitle">
                    集群概览、Broker 连接节点与快捷入口
                  </p>
                </div>

                <div className="detail-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setClusterModalState({
                        open: true,
                        mode: 'edit',
                        editId: selectedCluster.id,
                      })
                    }
                  >
                    <SettingsIcon size={14} />
                    <span>编辑集群</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setShowCreateTopicModal(true)}
                  >
                    <PlusIcon size={14} />
                    <span>新建 Topic</span>
                  </button>
                </div>
              </div>

              {/* Accurate Connection Status Card */}
              <div className="panel-card status-overview-card">
                <div className="status-card-left">
                  <div className="status-card-heading">
                    <span
                      className={`status-dot is-${(selectedCluster.status || 'UNKNOWN').toLowerCase()}`}
                    />
                    <h2 className="panel-title">
                      {selectedCluster.status === 'CONNECTED'
                        ? '集群连接正常'
                        : selectedCluster.status === 'DISCONNECTED'
                          ? '集群连接异常'
                          : '尚未检测连通性'}
                    </h2>
                  </div>
                  <p className="status-card-desc">
                    {selectedCluster.status === 'CONNECTED'
                      ? '已成功拉取集群元数据，可浏览 Topic 消息与 Consumer Group 消费进度。'
                      : selectedCluster.status === 'DISCONNECTED'
                        ? selectedCluster.error ||
                          '无法连接至目标 Broker，请检查网络、SASL 或 SSL 配置。'
                        : '当前集群处于待检测状态，点击右侧按钮立即校验 Broker 连通性。'}
                  </p>
                </div>
                <div className="status-card-right">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fetchMetadata(selectedCluster.id)}
                    disabled={loadingMetadata}
                  >
                    <RefreshIcon
                      size={14}
                      className={loadingMetadata ? 'spin' : ''}
                    />
                    <span>
                      {selectedCluster.status === 'UNKNOWN'
                        ? '检测连通性'
                        : '重新检测'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Metrics Strip */}
              <div className="metrics-strip">
                <div className="metric-card">
                  <span className="metric-label">Topic 总数</span>
                  <strong className="metric-value tabular-nums">
                    {topics.length}
                  </strong>
                  <span className="metric-sub tabular-nums">
                    业务 {topics.length - internalTopicCount} / 系统{' '}
                    {internalTopicCount}
                  </span>
                </div>

                <div className="metric-card">
                  <span className="metric-label">Consumer Group 数</span>
                  <strong className="metric-value tabular-nums">
                    {consumerGroups.length}
                  </strong>
                  <span className="metric-sub">
                    点击左侧 Consumer Group 查看 Lag
                  </span>
                </div>

                <div className="metric-card">
                  <span className="metric-label">安全与组件能力</span>
                  <div className="capability-pills">
                    <span
                      className={`tag-pill ${selectedCluster.hasSasl ? 'is-enabled' : ''}`}
                    >
                      <ShieldIcon size={12} />
                      <span>
                        SASL {selectedCluster.hasSasl ? '已启用' : '未启用'}
                      </span>
                    </span>
                    <span
                      className={`tag-pill ${selectedCluster.hasSsl ? 'is-enabled' : ''}`}
                    >
                      <span>
                        SSL/TLS {selectedCluster.hasSsl ? '已启用' : '未启用'}
                      </span>
                    </span>
                    <span
                      className={`tag-pill ${selectedCluster.hasSchemaRegistry ? 'is-enabled' : ''}`}
                    >
                      <span>
                        Schema Registry{' '}
                        {selectedCluster.hasSchemaRegistry ? '已配置' : '未配置'}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Overview Two-Column Cards */}
              <div className="overview-grid">
                <div className="panel-card">
                  <div className="panel-card-header">
                    <h2 className="panel-title">Broker 连接节点</h2>
                    <CopyIconButton
                      text={(selectedCluster.brokers || []).join(', ')}
                      label="复制全部"
                    />
                  </div>
                  <ul className="broker-list" role="list">
                    {(selectedCluster.brokers || []).map((broker) => (
                      <li key={broker} className="broker-list-row">
                        <span className="mono">{broker}</span>
                        <CopyIconButton text={broker} label="复制" />
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="panel-card">
                  <div className="panel-card-header">
                    <h2 className="panel-title">快捷 Topic 入口</h2>
                    <span className="panel-hint">展示前 6 个非内部 Topic</span>
                  </div>
                  {topics.filter((t) => !t.isInternal).length === 0 ? (
                    <div className="empty-inline">
                      <TopicIcon size={20} />
                      <p>当前集群暂无业务 Topic。</p>
                    </div>
                  ) : (
                    <ul className="quick-topic-list" role="list">
                      {topics
                        .filter((t) => !t.isInternal)
                        .slice(0, 6)
                        .map((t) => (
                          <li key={t.name}>
                            <button
                              type="button"
                              className="quick-topic-btn"
                              onClick={() => selectTopic(t.name)}
                            >
                              <span className="mono">{t.name}</span>
                              <span className="resource-meta tabular-nums">
                                <span>P{t.partitionCount}</span>
                                <span>R{t.replicationFactor}</span>
                                <ChevronRightIcon size={14} />
                              </span>
                            </button>
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Modals & Toasts */}
      <CreateTopicModal
        open={showCreateTopicModal}
        onClose={() => setShowCreateTopicModal(false)}
        clusterId={selectedClusterId}
        onCreated={async (createdName) => {
          await fetchMetadata(selectedClusterId)
          selectTopic(createdName)
        }}
        onToast={pushToast}
      />

      <ClusterConfigModal
        open={clusterModalState.open}
        onClose={() =>
          setClusterModalState((prev) => ({ ...prev, open: false }))
        }
        clusters={clusters}
        initialMode={clusterModalState.mode}
        initialEditId={clusterModalState.editId}
        onSaved={async (savedId) => {
          await fetchClusters(false, true)
          if (savedId) {
            if (savedId === selectedClusterId) {
              await fetchMetadata(savedId)
            } else {
              setSelectedTopicName('')
              setSelectedGroupId('')
              setSelectedClusterId(savedId)
            }
          }
        }}
        onDeleted={async (deletedId) => {
          const remaining = await fetchClusters(false, true)
          if (deletedId === selectedClusterId) {
            setSelectedTopicName('')
            setSelectedGroupId('')
            setSelectedClusterId(remaining[0]?.id || '')
          }
        }}
        onToast={pushToast}
      />

      <ConfirmDialog
        open={Boolean(topicConfirmAction)}
        onClose={() => setTopicConfirmAction(null)}
        onConfirm={handleConfirmTopicAction}
        title={
          topicConfirmAction === 'delete' ? '确认删除 Topic' : '确认清空 Topic 数据'
        }
        description={
          topicConfirmAction === 'delete'
            ? '此操作将永久删除该 Topic 的所有配置与历史消息，且不可恢复。请确认是否继续？'
            : '此操作将清理该 Topic 当前 Offset 之前的全部历史消息（Delete Records），且不可撤销。'
        }
        targetName={selectedTopicName}
        confirmText={
          topicConfirmAction === 'delete' ? '永久删除' : '确认清空'
        }
        danger={topicConfirmAction === 'delete'}
        loading={executingTopicAction}
      />

      <PayloadFullscreenModal
        open={showFullscreenPayload}
        onClose={() => setShowFullscreenPayload(false)}
        topicName={selectedTopicName}
        message={selectedMessage}
        initialViewMode={payloadViewMode}
        initialWrap={payloadWrap}
        initialKeyword={activeHighlightKeyword}
        onExportJson={handleExportSelectedJson}
      />

      <TopicGroupModal
        open={topicGroupModalState.open}
        onClose={() =>
          setTopicGroupModalState({
            open: false,
            editingGroup: null,
            initialTopics: [],
          })
        }
        clusterId={selectedClusterId}
        topics={topics}
        editingGroup={topicGroupModalState.editingGroup}
        initialSelectedTopics={topicGroupModalState.initialTopics}
        onSaved={(savedGroup, allGroups) => {
          if (Array.isArray(allGroups)) {
            setTopicGroups(allGroups)
          }
          if (savedGroup?.id && selectedClusterId) {
            setClusterExpandedGroups(selectedClusterId, (curr) =>
              curr.includes(savedGroup.id) ? curr : [...curr, savedGroup.id]
            )
          }
        }}
        onToast={pushToast}
      />

      <TopicAssignGroupDialog
        open={Boolean(assignTopicName)}
        onClose={() => setAssignTopicName('')}
        clusterId={selectedClusterId}
        topicName={assignTopicName}
        groups={topicGroups}
        onSavedGroups={(allGroups) => {
          if (Array.isArray(allGroups)) {
            setTopicGroups(allGroups)
          }
        }}
        onCreateNewForTopic={(tName) => {
          setTopicGroupModalState({
            open: true,
            editingGroup: null,
            initialTopics: tName ? [tName] : [],
          })
        }}
        onToast={pushToast}
      />

      <ConfirmDialog
        open={Boolean(deleteTopicGroupTarget)}
        onClose={() => setDeleteTopicGroupTarget(null)}
        onConfirm={handleConfirmDeleteTopicGroup}
        title="确认删除分组"
        description="删除自定义分组仅移除分组归类，不会影响 Kafka 中的实际 Topic 数据。"
        targetName={deleteTopicGroupTarget?.name}
        confirmText="确认删除"
        danger={true}
        loading={deletingTopicGroup}
      />

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
