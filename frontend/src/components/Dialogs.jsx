import React, { useState, useEffect, useRef, useMemo, useId } from 'react'
import {
  CloseIcon,
  AlertIcon,
  InfoIcon,
  CheckIcon,
  PlusIcon,
  TrashIcon,
  SettingsIcon,
  UploadIcon,
  EyeIcon,
  EyeOffIcon,
  ShieldIcon,
  ClusterIcon,
  SearchIcon,
  CodeIcon,
  TreeIcon,
  WrapIcon,
  CopyIcon,
  DownloadIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  FolderIcon,
  FolderPlusIcon,
} from './Icons.jsx'
import { CustomSelect } from './CustomSelect.jsx'
import {
  extractApiError,
  tryParseJson,
  copyText,
  formatBytes,
  formatDateTime,
  formatRelativeTime,
  JsonSyntaxView,
  JsonTreeView,
  HighlightedText,
} from './JsonViewer.jsx'

export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 560,
  dialogClassName = '',
  children,
  footer,
}) {
  const dialogRef = useRef(null)
  const pointerDownOutsideRef = useRef(false)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) {
        dialog.returnValue = ''
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.returnValue = ''
      dialog.close()
    }
  }, [open])

  const handleCancel = (e) => {
    e.preventDefault()
    if (dialogRef.current) dialogRef.current.returnValue = ''
    onCloseRef.current?.()
  }

  const isOutsideDialog = (e) => {
    const dialog = dialogRef.current
    if (!dialog) return false
    const rect = dialog.getBoundingClientRect()
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
  }

  const handlePointerDown = (e) => {
    if (e.target === dialogRef.current && isOutsideDialog(e)) {
      pointerDownOutsideRef.current = true
    } else {
      pointerDownOutsideRef.current = false
    }
  }

  const handlePointerUp = (e) => {
    if (
      pointerDownOutsideRef.current &&
      e.target === dialogRef.current &&
      isOutsideDialog(e)
    ) {
      onCloseRef.current?.()
    }
    pointerDownOutsideRef.current = false
  }

  return (
    <dialog
      ref={dialogRef}
      className={`modal-dialog ${dialogClassName}`}
      style={{
        maxWidth: typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth,
      }}
      onCancel={handleCancel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      aria-labelledby={title ? titleId : undefined}
    >
      <div className="modal-shell">
        <header className="modal-header">
          <div className="modal-title-group">
            <h2 id={titleId} className="modal-title">
              {title}
            </h2>
            {subtitle && <p className="modal-subtitle">{subtitle}</p>}
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={() => onCloseRef.current?.()}
            aria-label="关闭弹窗"
            title="关闭"
          >
            <CloseIcon size={16} />
          </button>
        </header>

        <div className="modal-body">{children}</div>

        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </dialog>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  targetName,
  confirmText = '确认执行',
  danger = false,
  loading = false,
}) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={title}
      maxWidth={460}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={loading}
          >
            取消
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <span className="btn-spinner" aria-hidden="true" />}
            <span>{loading ? '处理中…' : confirmText}</span>
          </button>
        </>
      }
    >
      <div className="confirm-content">
        <div className={`confirm-icon-wrap ${danger ? 'is-danger' : 'is-warning'}`}>
          <AlertIcon size={18} />
        </div>
        <div className="confirm-text">
          <p className="confirm-desc">{description}</p>
          {targetName && (
            <div className="confirm-target">
              <code className="mono">{targetName}</code>
            </div>
          )}
        </div>
      </div>
    </ModalDialog>
  )
}

function ToastItem({ toast, onDismiss }) {
  const pausedRef = useRef(false)
  const remainingRef = useRef(toast.duration ?? 4200)
  const startRef = useRef(Date.now())
  const timerRef = useRef(null)

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const startTimer = () => {
    clearTimer()
    if (remainingRef.current <= 0) {
      onDismiss(toast.id)
      return
    }
    startRef.current = Date.now()
    timerRef.current = setTimeout(() => {
      onDismiss(toast.id)
    }, remainingRef.current)
  }

  useEffect(() => {
    startTimer()
    return clearTimer
  }, [toast.id])

  const handlePause = () => {
    if (pausedRef.current) return
    pausedRef.current = true
    remainingRef.current = Math.max(
      0,
      remainingRef.current - (Date.now() - startRef.current)
    )
    clearTimer()
  }

  const handleResume = () => {
    if (!pausedRef.current) return
    pausedRef.current = false
    startTimer()
  }

  const iconMap = {
    success: <CheckIcon size={15} />,
    error: <AlertIcon size={15} />,
    warning: <AlertIcon size={15} />,
    info: <InfoIcon size={15} />,
  }

  return (
    <div
      className={`toast-item is-${toast.type || 'info'}`}
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      onFocusCapture={handlePause}
      onBlurCapture={handleResume}
    >
      <span className="toast-icon">{iconMap[toast.type] || iconMap.info}</span>
      <div className="toast-body">
        {toast.title && <div className="toast-title">{toast.title}</div>}
        <div className="toast-message">{toast.message}</div>
      </div>
      <button
        type="button"
        className="toast-close"
        onClick={() => onDismiss(toast.id)}
        aria-label="关闭通知"
        title="关闭"
      >
        <CloseIcon size={14} />
      </button>
    </div>
  )
}

export function ToastViewport({ toasts, onDismiss }) {
  const popoverRef = useRef(null)
  const latestToast = toasts.length > 0 ? toasts[toasts.length - 1] : null
  const liveMessage = latestToast
    ? `${latestToast.title ? `${latestToast.title}：` : ''}${latestToast.message}`
    : ''

  useEffect(() => {
    const el = popoverRef.current
    if (!el || typeof el.showPopover !== 'function') return
    try {
      if (toasts.length > 0) {
        if (!el.matches(':popover-open')) {
          el.showPopover()
        }
      } else if (el.matches(':popover-open')) {
        el.hidePopover()
      }
    } catch {
      // Ignore environments where popover API is partially supported
    }
  }, [toasts.length])

  return (
    <>
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>
      <div
        ref={popoverRef}
        role="region"
        aria-label="系统通知"
        popover="manual"
        className={`toast-viewport ${toasts.length > 0 ? 'has-toasts' : ''}`}
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </div>
    </>
  )
}

export function CreateTopicModal({ open, onClose, clusterId, onCreated, onToast }) {
  const [name, setName] = useState('')
  const [partitions, setPartitions] = useState('3')
  const [replicationFactor, setReplicationFactor] = useState('1')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setName('')
      setPartitions('3')
      setReplicationFactor('1')
      setError('')
    }
  }, [open])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const cleanName = name.trim()
    const pNum = Number.parseInt(partitions, 10)
    const rfNum = Number.parseInt(replicationFactor, 10)

    if (!cleanName) {
      setError('请输入 Topic 名称。')
      return
    }
    if (!Number.isInteger(pNum) || pNum < 1) {
      setError('Partition 数量必须为大于或等于 1 的整数。')
      return
    }
    if (!Number.isInteger(rfNum) || rfNum < 1) {
      setError('副本因子必须为大于或等于 1 的整数。')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const res = await fetch(
        `/api/clusters/${encodeURIComponent(clusterId)}/topics`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            partitions: pNum,
            replicationFactor: rfNum,
          }),
        }
      )
      if (!res.ok) {
        throw new Error(await extractApiError(res, '创建 Topic 失败'))
      }
      onToast?.({
        type: 'success',
        title: '创建成功',
        message: `Topic「${cleanName}」已创建（${pNum} Partition，副本因子 ${rfNum}）。`,
      })
      onCreated?.(cleanName)
      onClose()
    } catch (err) {
      setError(err.message || '创建 Topic 失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="新建 Topic"
      subtitle="指定 Topic 名称、Partition 数量与副本因子。"
      maxWidth={480}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            取消
          </button>
          <button
            type="submit"
            form="create-topic-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting && <span className="btn-spinner" aria-hidden="true" />}
            <span>{submitting ? '正在创建…' : '创建 Topic'}</span>
          </button>
        </>
      }
    >
      <form id="create-topic-form" className="form-stack" onSubmit={handleSubmit}>
        {error && (
          <div className="inline-banner is-error" role="alert">
            <AlertIcon size={15} />
            <span>{error}</span>
          </div>
        )}

        <div className="field-group">
          <label htmlFor="create-topic-name" className="field-label">
            Topic 名称
          </label>
          <input
            id="create-topic-name"
            type="text"
            className="field-input mono"
            placeholder="例如：orders.events.v1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            required
          />
          <p className="field-hint">建议使用字母、数字、点号（.）、下划线或短横线。</p>
        </div>

        <div className="field-grid-2">
          <div className="field-group">
            <label htmlFor="create-topic-partitions" className="field-label">
              Partition 数量
            </label>
            <input
              id="create-topic-partitions"
              type="number"
              min={1}
              step={1}
              className="field-input tabular-nums"
              value={partitions}
              onChange={(e) => setPartitions(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="create-topic-rf" className="field-label">
              副本因子 (Replication Factor)
            </label>
            <input
              id="create-topic-rf"
              type="number"
              min={1}
              step={1}
              className="field-input tabular-nums"
              value={replicationFactor}
              onChange={(e) => setReplicationFactor(e.target.value)}
              required
            />
            <p className="field-hint">不可超过当前可用 Broker 节点数量。</p>
          </div>
        </div>
      </form>
    </ModalDialog>
  )
}

function PasswordInput({ id, value, onChange, placeholder }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="input-with-addon">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        className="field-input mono"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete="off"
      />
      <button
        type="button"
        className="input-addon-btn"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? '隐藏密码' : '显示密码'}
        title={visible ? '隐藏密码' : '显示密码'}
      >
        {visible ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
      </button>
    </div>
  )
}

const EMPTY_FORM = {
  id: '',
  name: '',
  brokers: '',
  schemaRegistry: '',
  hasSasl: false,
  saslMechanism: 'PLAIN',
  saslUsername: '',
  saslPassword: '',
  kerberosAuthType: 'KEYTAB',
  kerberosPrincipal: '',
  kerberosServiceName: 'kafka',
  kerberosKrb5Conf: '',
  kerberosKeytabPath: '',
  hasSsl: false,
  sslTruststoreLocation: '',
  sslTruststorePassword: '',
  sslKeystoreLocation: '',
  sslKeystorePassword: '',
  sslSkipHostnameVerification: false,
}

export function ClusterConfigModal({
  open,
  onClose,
  clusters,
  initialMode = 'list',
  initialEditId = '',
  onSaved,
  onDeleted,
  onToast,
}) {
  const [mode, setMode] = useState('list') // 'list' | 'form'
  const [form, setForm] = useState(EMPTY_FORM)
  const [loadingConfig, setLoadingConfig] = useState(false)
  const [loadingEditId, setLoadingEditId] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [uploadingKeytab, setUploadingKeytab] = useState(false)
  const [uploadingSslField, setUploadingSslField] = useState('')
  const [keytabFile, setKeytabFile] = useState(null)
  const [formError, setFormError] = useState('')
  const [testBanner, setTestBanner] = useState(null) // { success, message }
  const [deleteTarget, setDeleteTarget] = useState(null) // { id, name }
  const [deleting, setDeleting] = useState(false)
  const fetchSeqRef = useRef(0)

  useEffect(() => {
    if (!open) {
      fetchSeqRef.current += 1
      setLoadingConfig(false)
      setLoadingEditId('')
      return
    }
    setFormError('')
    setTestBanner(null)
    setKeytabFile(null)
    if (initialMode === 'add') {
      setForm(EMPTY_FORM)
      setMode('form')
    } else if (initialMode === 'edit' && initialEditId) {
      const existing = clusters.find((c) => c.id === initialEditId)
      setForm({
        ...EMPTY_FORM,
        id: initialEditId,
        name: existing?.name || '',
        brokers: Array.isArray(existing?.brokers) ? existing.brokers.join(', ') : '',
      })
      loadClusterConfig(initialEditId, false)
    } else {
      setMode('list')
    }
  }, [open, initialMode, initialEditId])

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const loadClusterConfig = async (clusterId, stayInListWhileLoading = true) => {
    const seq = ++fetchSeqRef.current
    setFormError('')
    setTestBanner(null)
    if (stayInListWhileLoading) {
      setLoadingEditId(clusterId)
    } else {
      setLoadingConfig(true)
      setMode('form')
    }
    try {
      const res = await fetch(
        `/api/clusters/${encodeURIComponent(clusterId)}/config`
      )
      if (!res.ok) {
        throw new Error(await extractApiError(res, '获取集群配置失败'))
      }
      const data = await res.json()
      if (seq !== fetchSeqRef.current) return
      setForm({
        id: clusterId,
        name: data.name || '',
        brokers: Array.isArray(data.brokers) ? data.brokers.join(', ') : '',
        schemaRegistry: data.schemaRegistry || '',
        hasSasl: Boolean(data.sasl),
        saslMechanism: data.sasl?.mechanism || 'PLAIN',
        saslUsername: data.sasl?.username || '',
        saslPassword: data.sasl?.password || '',
        kerberosAuthType: data.sasl?.kerberosAuthType || 'KEYTAB',
        kerberosPrincipal: data.sasl?.kerberosPrincipal || '',
        kerberosServiceName: data.sasl?.kerberosServiceName || 'kafka',
        kerberosKrb5Conf: data.sasl?.kerberosKrb5Conf || '',
        kerberosKeytabPath: data.sasl?.kerberosKeytabPath || '',
        hasSsl: Boolean(data.ssl),
        sslTruststoreLocation: data.ssl?.truststoreLocation || '',
        sslTruststorePassword: data.ssl?.truststorePassword || '',
        sslKeystoreLocation: data.ssl?.keystoreLocation || '',
        sslKeystorePassword: data.ssl?.keystorePassword || '',
        sslSkipHostnameVerification: Boolean(
          data.ssl?.skipHostnameVerification
        ),
      })
      setMode('form')
    } catch (err) {
      if (seq !== fetchSeqRef.current) return
      setFormError(err.message || '无法加载集群配置')
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoadingConfig(false)
        setLoadingEditId('')
      }
    }
  }

  const buildSaslPayload = () => {
    const base = { mechanism: form.saslMechanism }
    if (form.saslMechanism === 'GSSAPI') {
      return {
        ...base,
        kerberosAuthType: form.kerberosAuthType,
        kerberosPrincipal: form.kerberosPrincipal,
        kerberosServiceName: form.kerberosServiceName || 'kafka',
        kerberosKrb5Conf: form.kerberosKrb5Conf || null,
        kerberosKeytabPath:
          form.kerberosAuthType === 'KEYTAB' ? form.kerberosKeytabPath : null,
        password:
          form.kerberosAuthType === 'PASSWORD' ? form.saslPassword : null,
        username: null,
      }
    }
    return {
      ...base,
      username: form.saslUsername,
      password: form.saslPassword,
    }
  }

  const buildClusterRequestBody = (overrideId) => {
    const brokersArray = form.brokers
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean)

    return {
      id: overrideId !== undefined ? overrideId : form.id || null,
      name: form.name.trim(),
      brokers: brokersArray,
      schemaRegistry: form.schemaRegistry.trim() || null,
      sasl: form.hasSasl ? buildSaslPayload() : null,
      ssl: form.hasSsl
        ? {
            truststoreLocation: form.sslTruststoreLocation.trim(),
            truststorePassword: form.sslTruststorePassword,
            keystoreLocation: form.sslKeystoreLocation.trim() || null,
            keystorePassword: form.sslKeystorePassword || null,
            skipHostnameVerification: form.sslSkipHostnameVerification,
          }
        : null,
    }
  }

  const handleUploadSslFile = async (e, type) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)
    setUploadingSslField(type)
    setFormError('')
    try {
      const res = await fetch('/api/clusters/upload-ssl-file', {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) {
        throw new Error(await extractApiError(res, '上传证书文件失败'))
      }
      const data = await res.json()
      if (!data.success || !data.serverFilePath) {
        throw new Error(data.message || '上传证书文件失败')
      }
      if (type === 'truststore') {
        updateField('sslTruststoreLocation', data.serverFilePath)
      } else if (type === 'keystore') {
        updateField('sslKeystoreLocation', data.serverFilePath)
      } else if (type === 'krb5') {
        updateField('kerberosKrb5Conf', data.serverFilePath)
      }
      onToast?.({
        type: 'success',
        title: '文件已上传',
        message: `${data.fileName || file.name} 已保存至服务端路径。`,
      })
    } catch (err) {
      setFormError(`文件上传失败：${err.message}`)
    } finally {
      setUploadingSslField('')
    }
  }

  const handleUploadKeytab = async (fileArg) => {
    const file = fileArg || keytabFile
    if (!file) {
      setFormError('请先选择 .keytab 文件。')
      return
    }
    setUploadingKeytab(true)
    setFormError('')
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/keytab/upload', {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) {
        throw new Error(await extractApiError(res, 'Keytab 上传失败'))
      }
      const data = await res.json()
      updateField('kerberosKeytabPath', data.path || '')
      setKeytabFile(null)
      onToast?.({
        type: 'success',
        title: 'Keytab 已上传',
        message: `${data.filename || file.name} 已保存至服务端。`,
      })
    } catch (err) {
      setFormError(`Keytab 上传失败：${err.message}`)
    } finally {
      setUploadingKeytab(false)
    }
  }

  const handleTestConnection = async () => {
    if (!form.brokers.trim()) {
      setFormError('请先填写 Broker 连接地址，再测试连通性。')
      return
    }
    setTesting(true)
    setFormError('')
    setTestBanner(null)
    try {
      const body = buildClusterRequestBody(form.id || 'temp-test-connection')
      if (!body.name) body.name = '连通性测试'
      const res = await fetch('/api/clusters/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        throw new Error(await extractApiError(res, '连通性测试接口返回异常'))
      }
      const data = await res.json()
      setTestBanner({
        success: Boolean(data.success),
        message:
          data.message ||
          (data.success ? '连接成功，Broker 响应正常。' : '连接失败'),
      })
    } catch (err) {
      setTestBanner({
        success: false,
        message: err.message || '连通性测试失败',
      })
    } finally {
      setTesting(false)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.brokers.trim()) {
      setFormError('集群名称与 Broker 地址为必填项。')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      const body = buildClusterRequestBody()
      if (body.brokers.length === 0) {
        setFormError('请至少填写一个有效的 Broker 地址。')
        setSaving(false)
        return
      }
      const res = await fetch('/api/clusters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        throw new Error(await extractApiError(res, '保存集群配置失败'))
      }
      const data = await res.json()
      onToast?.({
        type: 'success',
        title: form.id ? '集群配置已更新' : '集群已添加',
        message: `集群「${body.name}」配置已保存，正在校验连通性。`,
      })
      onSaved?.(data.clusterId)
      onClose()
    } catch (err) {
      setFormError(err.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const confirmDeleteCluster = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setFormError('')
    try {
      const res = await fetch(
        `/api/clusters/${encodeURIComponent(deleteTarget.id)}`,
        { method: 'DELETE' }
      )
      if (!res.ok) {
        throw new Error(await extractApiError(res, '删除集群失败'))
      }
      const deletedName = deleteTarget.name
      const deletedId = deleteTarget.id
      setDeleteTarget(null)
      onToast?.({
        type: 'success',
        title: '集群已删除',
        message: `集群「${deletedName}」配置已移除。`,
      })
      onDeleted?.(deletedId)
    } catch (err) {
      setFormError(err.message || '删除集群失败')
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const modalTitle =
    mode === 'list'
      ? '集群配置管理'
      : form.id
        ? `编辑集群：${form.name || form.id}`
        : '新增 Kafka 集群'

  const modalSubtitle =
    mode === 'list'
      ? '管理已保存的 Kafka 集群连接、SASL 认证、Kerberos 与 SSL/TLS 证书。'
      : '配置 Bootstrap Brokers 及安全认证参数，建议保存前先执行连通性测试。'

  return (
    <>
      <ModalDialog
        open={open}
        onClose={onClose}
        title={modalTitle}
        subtitle={modalSubtitle}
        maxWidth={680}
        footer={
          mode === 'list' ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                关闭
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setForm(EMPTY_FORM)
                  setFormError('')
                  setTestBanner(null)
                  setMode('form')
                }}
              >
                <PlusIcon size={15} />
                <span>新增集群</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setFormError('')
                  setTestBanner(null)
                  setMode('list')
                }}
                disabled={saving || testing}
              >
                返回列表
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleTestConnection}
                disabled={saving || testing || loadingConfig}
              >
                {testing && <span className="btn-spinner" aria-hidden="true" />}
                <span>{testing ? '测试中…' : '测试连通性'}</span>
              </button>
              <button
                type="submit"
                form="cluster-config-form"
                className="btn btn-primary"
                disabled={saving || testing || loadingConfig}
              >
                {saving && <span className="btn-spinner" aria-hidden="true" />}
                <span>{saving ? '保存中…' : '保存配置'}</span>
              </button>
            </>
          )
        }
      >
        {formError && (
          <div className="inline-banner is-error" role="alert">
            <AlertIcon size={15} />
            <span>{formError}</span>
          </div>
        )}

        {testBanner && (
          <div
            className={`inline-banner ${testBanner.success ? 'is-success' : 'is-error'}`}
            role="status"
          >
            {testBanner.success ? <CheckIcon size={15} /> : <AlertIcon size={15} />}
            <span>{testBanner.message}</span>
          </div>
        )}

        {mode === 'list' ? (
          <div className="cluster-manage-list" role="list">
            {clusters.length === 0 ? (
              <div className="empty-inline">
                <ClusterIcon size={24} />
                <p>暂无已配置的 Kafka 集群，点击下方「新增集群」开始配置。</p>
              </div>
            ) : (
              clusters.map((cluster) => (
                <div
                  key={cluster.id}
                  className="cluster-manage-row"
                  role="listitem"
                >
                  <div className="cluster-manage-info">
                    <div className="cluster-manage-title-row">
                      <span
                        className={`status-dot is-${(cluster.status || 'UNKNOWN').toLowerCase()}`}
                        aria-hidden="true"
                      />
                      <span className="cluster-manage-name">{cluster.name}</span>
                      {cluster.hasSasl && (
                        <span className="tag-pill">SASL</span>
                      )}
                      {cluster.hasSsl && (
                        <span className="tag-pill">SSL/TLS</span>
                      )}
                      {cluster.hasSchemaRegistry && (
                        <span className="tag-pill">Schema Registry</span>
                      )}
                    </div>
                    <div className="cluster-manage-brokers mono">
                      {(cluster.brokers || []).join(', ')}
                    </div>
                  </div>
                  <div className="cluster-manage-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={Boolean(loadingEditId)}
                      onClick={() => loadClusterConfig(cluster.id, true)}
                    >
                      {loadingEditId === cluster.id ? (
                        <span className="btn-spinner" aria-hidden="true" />
                      ) : (
                        <SettingsIcon size={14} />
                      )}
                      <span>{loadingEditId === cluster.id ? '读取中…' : '编辑'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      disabled={Boolean(loadingEditId)}
                      onClick={() =>
                        setDeleteTarget({ id: cluster.id, name: cluster.name })
                      }
                      aria-label={`删除集群 ${cluster.name}`}
                    >
                      <TrashIcon size={14} />
                      <span>删除</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : loadingConfig ? (
          <div className="loading-inline">正在读取集群配置…</div>
        ) : (
          <form
            id="cluster-config-form"
            className="form-stack"
            onSubmit={handleSave}
          >
            <div className="field-grid-2">
              <div className="field-group">
                <label htmlFor="cluster-name" className="field-label">
                  集群名称
                </label>
                <input
                  id="cluster-name"
                  type="text"
                  className="field-input"
                  placeholder="例如：生产主集群"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  required
                />
              </div>

              <div className="field-group">
                <label htmlFor="cluster-sr" className="field-label">
                  Schema Registry 地址（可选）
                </label>
                <input
                  id="cluster-sr"
                  type="text"
                  className="field-input mono"
                  placeholder="http://localhost:8081"
                  value={form.schemaRegistry}
                  onChange={(e) => updateField('schemaRegistry', e.target.value)}
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="cluster-brokers" className="field-label">
                Bootstrap Brokers（多个地址以英文逗号分隔）
              </label>
              <input
                id="cluster-brokers"
                type="text"
                className="field-input mono"
                placeholder="192.168.1.10:9092, 192.168.1.11:9092"
                value={form.brokers}
                onChange={(e) => updateField('brokers', e.target.value)}
                required
              />
            </div>

            {/* SASL Section */}
            <section className="config-section">
              <div className="config-section-header">
                <label className="checkbox-row" htmlFor="cluster-has-sasl">
                  <input
                    id="cluster-has-sasl"
                    type="checkbox"
                    checked={form.hasSasl}
                    onChange={(e) => updateField('hasSasl', e.target.checked)}
                  />
                  <span className="config-section-title">
                    <ShieldIcon size={15} />
                    <span>启用 SASL 身份认证</span>
                  </span>
                </label>
                {form.hasSasl && (
                  <span className="tag-pill">{form.saslMechanism}</span>
                )}
              </div>

              <div
                className="accordion-collapse"
                data-open={form.hasSasl ? 'true' : 'false'}
                aria-hidden={!form.hasSasl}
              >
                <div className="accordion-inner">
                  <div className="config-section-body form-stack">
                    <div className="field-group">
                      <label htmlFor="sasl-mechanism" className="field-label">
                        SASL 认证机制
                      </label>
                      <CustomSelect
                        id="sasl-mechanism"
                        ariaLabel="SASL 认证机制"
                        value={form.saslMechanism}
                        onChange={(val) => updateField('saslMechanism', val)}
                        options={[
                          { value: 'PLAIN', label: 'PLAIN' },
                          { value: 'SCRAM-SHA-256', label: 'SCRAM-SHA-256' },
                          { value: 'SCRAM-SHA-512', label: 'SCRAM-SHA-512' },
                          { value: 'GSSAPI', label: 'GSSAPI (Kerberos)' },
                        ]}
                      />
                    </div>

                    {form.saslMechanism === 'GSSAPI' ? (
                      <>
                        <div className="field-grid-2">
                          <div className="field-group">
                            <label htmlFor="krb-auth-type" className="field-label">
                              Kerberos 认证方式
                            </label>
                            <CustomSelect
                              id="krb-auth-type"
                              ariaLabel="Kerberos 认证方式"
                              value={form.kerberosAuthType}
                              onChange={(val) =>
                                updateField('kerberosAuthType', val)
                              }
                              options={[
                                { value: 'KEYTAB', label: 'Keytab 密钥文件' },
                                {
                                  value: 'TICKET_CACHE',
                                  label: 'Ticket Cache 凭证缓存',
                                },
                                { value: 'PASSWORD', label: 'Principal 与密码' },
                              ]}
                            />
                          </div>

                          <div className="field-group">
                            <label htmlFor="krb-service" className="field-label">
                              Service Name
                            </label>
                            <input
                              id="krb-service"
                              type="text"
                              className="field-input mono"
                              placeholder="kafka"
                              value={form.kerberosServiceName}
                              onChange={(e) =>
                                updateField('kerberosServiceName', e.target.value)
                              }
                            />
                          </div>
                        </div>

                        <div className="field-group">
                          <label htmlFor="krb-principal" className="field-label">
                            Principal
                          </label>
                          <input
                            id="krb-principal"
                            type="text"
                            className="field-input mono"
                            placeholder="kafka/client@EXAMPLE.COM"
                            value={form.kerberosPrincipal}
                            onChange={(e) =>
                              updateField('kerberosPrincipal', e.target.value)
                            }
                          />
                        </div>

                        {form.kerberosAuthType === 'KEYTAB' && (
                          <div className="field-group">
                            <label htmlFor="krb-keytab" className="field-label">
                              Keytab 服务端路径
                            </label>
                            <div className="input-with-actions">
                              <input
                                id="krb-keytab"
                                type="text"
                                className="field-input mono"
                                placeholder="/path/to/client.keytab"
                                value={form.kerberosKeytabPath}
                                onChange={(e) =>
                                  updateField('kerberosKeytabPath', e.target.value)
                                }
                              />
                              <label className="btn btn-secondary btn-sm file-btn">
                                <UploadIcon size={14} />
                                <span>
                                  {uploadingKeytab ? '上传中…' : '上传 Keytab'}
                                </span>
                                <input
                                  type="file"
                                  accept=".keytab"
                                  className="visually-hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0]
                                    e.target.value = ''
                                    if (f) {
                                      setKeytabFile(f)
                                      handleUploadKeytab(f)
                                    }
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        )}

                        {form.kerberosAuthType === 'PASSWORD' && (
                          <div className="field-group">
                            <label htmlFor="krb-password" className="field-label">
                              Kerberos 密码
                            </label>
                            <PasswordInput
                              id="krb-password"
                              value={form.saslPassword}
                              onChange={(e) =>
                                updateField('saslPassword', e.target.value)
                              }
                              placeholder="输入 Kerberos 密码"
                            />
                          </div>
                        )}

                        <div className="field-group">
                          <label htmlFor="krb-conf" className="field-label">
                            krb5.conf 路径（可选）
                          </label>
                          <div className="input-with-actions">
                            <input
                              id="krb-conf"
                              type="text"
                              className="field-input mono"
                              placeholder="/etc/krb5.conf"
                              value={form.kerberosKrb5Conf}
                              onChange={(e) =>
                                updateField('kerberosKrb5Conf', e.target.value)
                              }
                            />
                            <label className="btn btn-secondary btn-sm file-btn">
                              <UploadIcon size={14} />
                              <span>
                                {uploadingSslField === 'krb5'
                                  ? '上传中…'
                                  : '上传文件'}
                              </span>
                              <input
                                type="file"
                                className="visually-hidden"
                                onChange={(e) => handleUploadSslFile(e, 'krb5')}
                              />
                            </label>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="field-grid-2">
                        <div className="field-group">
                          <label htmlFor="sasl-username" className="field-label">
                            用户名
                          </label>
                          <input
                            id="sasl-username"
                            type="text"
                            className="field-input mono"
                            value={form.saslUsername}
                            onChange={(e) =>
                              updateField('saslUsername', e.target.value)
                            }
                            placeholder="输入 SASL 用户名"
                            autoComplete="off"
                          />
                        </div>

                        <div className="field-group">
                          <label htmlFor="sasl-password" className="field-label">
                            密码
                          </label>
                          <PasswordInput
                            id="sasl-password"
                            value={form.saslPassword}
                            onChange={(e) =>
                              updateField('saslPassword', e.target.value)
                            }
                            placeholder="输入 SASL 密码"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* SSL/TLS Section */}
            <section className="config-section">
              <div className="config-section-header">
                <label className="checkbox-row" htmlFor="cluster-has-ssl">
                  <input
                    id="cluster-has-ssl"
                    type="checkbox"
                    checked={form.hasSsl}
                    onChange={(e) => updateField('hasSsl', e.target.checked)}
                  />
                  <span className="config-section-title">
                    <ShieldIcon size={15} />
                    <span>启用 SSL/TLS 加密传输</span>
                  </span>
                </label>
                {form.hasSsl && <span className="tag-pill">TLS</span>}
              </div>

              <div
                className="accordion-collapse"
                data-open={form.hasSsl ? 'true' : 'false'}
                aria-hidden={!form.hasSsl}
              >
                <div className="accordion-inner">
                  <div className="config-section-body form-stack">
                    <div className="field-grid-2">
                      <div className="field-group">
                        <label htmlFor="ssl-truststore" className="field-label">
                          Truststore 路径
                        </label>
                        <div className="input-with-actions">
                          <input
                            id="ssl-truststore"
                            type="text"
                            className="field-input mono"
                            placeholder="ssl-certs/truststore.jks"
                            value={form.sslTruststoreLocation}
                            onChange={(e) =>
                              updateField('sslTruststoreLocation', e.target.value)
                            }
                          />
                          <label className="btn btn-secondary btn-sm file-btn">
                            <UploadIcon size={14} />
                            <span>
                              {uploadingSslField === 'truststore'
                                ? '上传中…'
                                : '上传'}
                            </span>
                            <input
                              type="file"
                              className="visually-hidden"
                              onChange={(e) => handleUploadSslFile(e, 'truststore')}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="field-group">
                        <label htmlFor="ssl-truststore-pw" className="field-label">
                          Truststore 密码
                        </label>
                        <PasswordInput
                          id="ssl-truststore-pw"
                          value={form.sslTruststorePassword}
                          onChange={(e) =>
                            updateField('sslTruststorePassword', e.target.value)
                          }
                          placeholder="Truststore 密码"
                        />
                      </div>
                    </div>

                    <div className="field-grid-2">
                      <div className="field-group">
                        <label htmlFor="ssl-keystore" className="field-label">
                          Keystore 路径（mTLS 双向认证可选）
                        </label>
                        <div className="input-with-actions">
                          <input
                            id="ssl-keystore"
                            type="text"
                            className="field-input mono"
                            placeholder="ssl-certs/keystore.jks"
                            value={form.sslKeystoreLocation}
                            onChange={(e) =>
                              updateField('sslKeystoreLocation', e.target.value)
                            }
                          />
                          <label className="btn btn-secondary btn-sm file-btn">
                            <UploadIcon size={14} />
                            <span>
                              {uploadingSslField === 'keystore'
                                ? '上传中…'
                                : '上传'}
                            </span>
                            <input
                              type="file"
                              className="visually-hidden"
                              onChange={(e) => handleUploadSslFile(e, 'keystore')}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="field-group">
                        <label htmlFor="ssl-keystore-pw" className="field-label">
                          Keystore 密码（可选）
                        </label>
                        <PasswordInput
                          id="ssl-keystore-pw"
                          value={form.sslKeystorePassword}
                          onChange={(e) =>
                            updateField('sslKeystorePassword', e.target.value)
                          }
                          placeholder="Keystore 密码"
                        />
                      </div>
                    </div>

                    <label className="checkbox-row" htmlFor="ssl-skip-hostname">
                      <input
                        id="ssl-skip-hostname"
                        type="checkbox"
                        checked={form.sslSkipHostnameVerification}
                        onChange={(e) =>
                          updateField(
                            'sslSkipHostnameVerification',
                            e.target.checked
                          )
                        }
                      />
                      <span>跳过 SSL 主机名校验（仅限内网自签证书场景）</span>
                    </label>
                  </div>
                </div>
              </div>
            </section>
          </form>
        )}
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteCluster}
        title="删除集群配置"
        description="确认移除该 Kafka 集群的连接配置吗？此操作仅从 KafkaFlow 配置中删除连接信息，不会影响远端 Kafka 集群本身的数据。"
        targetName={deleteTarget?.name}
        confirmText="确认删除"
        danger={true}
        loading={deleting}
      />
    </>
  )
}

export function PayloadFullscreenModal({
  open,
  onClose,
  topicName,
  message,
  initialViewMode = 'formatted',
  initialWrap = true,
  initialKeyword = '',
  onExportJson,
}) {
  const [viewMode, setViewMode] = useState(initialViewMode)
  const [wrap, setWrap] = useState(initialWrap)
  const [searchQuery, setSearchQuery] = useState(initialKeyword)
  const [expandSignal, setExpandSignal] = useState({ mode: 'expand', seq: 0 })
  const [treeExpanded, setTreeExpanded] = useState(true)
  const [copied, setCopied] = useState(false)
  const [kvExpanded, setKvExpanded] = useState(false)
  const [copiedKvField, setCopiedKvField] = useState('')

  const jsonInfo = useMemo(() => tryParseJson(message?.value), [message])
  const headerEntries = useMemo(
    () => Object.entries(message?.headers || {}),
    [message]
  )
  const hasKey =
    message?.key !== null &&
    message?.key !== undefined &&
    String(message.key) !== ''
  const hasKvDetails = hasKey || headerEntries.length > 0

  useEffect(() => {
    if (open) {
      setViewMode(
        initialViewMode === 'tree' && !jsonInfo.isJson
          ? 'formatted'
          : initialViewMode
      )
      setWrap(initialWrap)
      setSearchQuery(initialKeyword || '')
      setTreeExpanded(true)
      setCopied(false)
      setKvExpanded(false)
      setCopiedKvField('')
    }
  }, [open, message, initialViewMode, initialWrap, initialKeyword, jsonInfo.isJson])

  const handleCopyKv = async (field, text) => {
    const ok = await copyText(text)
    if (ok) {
      setCopiedKvField(field)
      setTimeout(() => setCopiedKvField(''), 1800)
    }
  }

  const handleCopy = async () => {
    if (!message) return
    const text =
      viewMode === 'formatted' && jsonInfo.isJson
        ? jsonInfo.pretty
        : message.value ?? ''
    const ok = await copyText(text)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  const subtitle = message
    ? `Topic: ${topicName || '—'} · Partition P${message.partition} · Offset #${message.offset} · ${formatDateTime(message.timestamp)} (${formatRelativeTime(message.timestamp)}) · Value ${formatBytes(message.valueSize)}`
    : ''

  return (
    <ModalDialog
      open={open && Boolean(message)}
      onClose={onClose}
      title="Payload 全屏检视"
      subtitle={subtitle}
      maxWidth="min(1320px, 94vw)"
      dialogClassName="payload-fullscreen-dialog"
    >
      {message && (
        <div className="payload-fullscreen-content">
          <div className="payload-fullscreen-toolbar">
            <div className="search-input-wrap payload-fullscreen-search">
              <SearchIcon size={14} className="search-icon" />
              <input
                type="search"
                className="search-input"
                aria-label="在 Payload 中搜索"
                placeholder="在 Payload 中搜索关键词..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="payload-toolbar">
              <div
                className="segmented-control payload-mode-group"
                role="group"
                aria-label="全屏 Payload 显示模式"
              >
                <button
                  type="button"
                  className={`seg-btn ${viewMode === 'formatted' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('formatted')}
                >
                  <CodeIcon size={13} />
                  <span>格式化</span>
                </button>
                <button
                  type="button"
                  className={`seg-btn ${viewMode === 'tree' ? 'is-active' : ''}`}
                  disabled={!jsonInfo.isJson}
                  title={
                    jsonInfo.isJson ? '树形结构视图' : '仅 JSON 载荷支持树形视图'
                  }
                  onClick={() => setViewMode('tree')}
                >
                  <TreeIcon size={13} />
                  <span>树形</span>
                </button>
                <button
                  type="button"
                  className={`seg-btn ${viewMode === 'raw' ? 'is-active' : ''}`}
                  onClick={() => setViewMode('raw')}
                >
                  <span>原始</span>
                </button>
              </div>

              {viewMode === 'tree' && jsonInfo.isJson ? (
                <button
                  type="button"
                  className="btn-tool btn-tool-slot"
                  onClick={() => {
                    const next = !treeExpanded
                    setTreeExpanded(next)
                    setExpandSignal((s) => ({
                      mode: next ? 'expand' : 'collapse',
                      seq: s.seq + 1,
                    }))
                  }}
                >
                  <TreeIcon size={13} />
                  <span>{treeExpanded ? '全部折叠' : '全部展开'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  className={`btn-tool btn-tool-slot ${wrap ? 'is-active' : ''}`}
                  onClick={() => setWrap((v) => !v)}
                  title="切换自动换行"
                >
                  <WrapIcon size={13} />
                  <span>自动换行</span>
                </button>
              )}

              <button
                type="button"
                className={`btn-copy ${copied ? 'is-copied' : ''}`}
                onClick={handleCopy}
              >
                <span className="copy-icon-swap">
                  {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                </span>
                <span>{copied ? '已复制' : '复制'}</span>
              </button>

              {onExportJson && (
                <button
                  type="button"
                  className="btn-tool"
                  onClick={onExportJson}
                  title="导出当前消息为 JSON 文件"
                >
                  <DownloadIcon size={13} />
                  <span>导出 JSON</span>
                </button>
              )}
            </div>
          </div>

          {hasKvDetails && (
            <div className="fullscreen-kv-bar">
              <button
                type="button"
                className="fullscreen-kv-toggle"
                aria-expanded={kvExpanded}
                onClick={() => setKvExpanded((v) => !v)}
              >
                {kvExpanded ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
                <span>Key / Headers</span>
                {hasKey && <span className="kv-pill mono">Key</span>}
                {headerEntries.length > 0 && (
                  <span className="kv-pill tabular-nums">
                    Headers {headerEntries.length}
                  </span>
                )}
              </button>

              {kvExpanded && (
                <div className="fullscreen-kv-panel">
                  {hasKey && (
                    <div className="fullscreen-kv-key-row">
                      <span className="inspector-key-label">Key</span>
                      <code className="fullscreen-kv-key-val mono">
                        <HighlightedText text={message.key} keyword={searchQuery} />
                      </code>
                      <button
                        type="button"
                        className={`btn-copy ${copiedKvField === 'key' ? 'is-copied' : ''}`}
                        onClick={() => handleCopyKv('key', message.key)}
                      >
                        <span className="copy-icon-swap">
                          {copiedKvField === 'key' ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                        </span>
                        <span>{copiedKvField === 'key' ? '已复制' : '复制 Key'}</span>
                      </button>
                    </div>
                  )}

                  {headerEntries.length > 0 && (
                    <div className="fullscreen-kv-headers">
                      <div className="fullscreen-kv-headers-head">
                        <span className="inspector-key-label">
                          Headers ({headerEntries.length})
                        </span>
                        <button
                          type="button"
                          className={`btn-copy ${copiedKvField === 'headers' ? 'is-copied' : ''}`}
                          onClick={() =>
                            handleCopyKv(
                              'headers',
                              JSON.stringify(message.headers || {}, null, 2)
                            )
                          }
                        >
                          <span className="copy-icon-swap">
                            {copiedKvField === 'headers' ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                          </span>
                          <span>{copiedKvField === 'headers' ? '已复制' : '复制 Headers'}</span>
                        </button>
                      </div>
                      <div className="table-wrapper">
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
                                  <HighlightedText text={hk} keyword={searchQuery} />
                                </td>
                                <td className="mono break-all">
                                  <HighlightedText text={hv} keyword={searchQuery} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="inspector-code-wrap payload-fullscreen-body">
            {viewMode === 'tree' && jsonInfo.isJson ? (
              <JsonTreeView
                data={jsonInfo.parsed}
                keyword={searchQuery}
                expandSignal={expandSignal}
                defaultExpandDepth={3}
              />
            ) : viewMode === 'raw' ? (
              <pre className={`code-block ${wrap ? 'is-wrapped' : ''}`}>
                {message.value === null || message.value === undefined ? (
                  <span className="code-null">null (Tombstone / 空消息体)</span>
                ) : (
                  <HighlightedText text={message.value} keyword={searchQuery} />
                )}
              </pre>
            ) : (
              <JsonSyntaxView
                value={message.value}
                keyword={searchQuery}
                wrap={wrap}
              />
            )}
          </div>
        </div>
      )}
    </ModalDialog>
  )
}

export function TopicGroupModal({
  open,
  onClose,
  clusterId,
  topics = [],
  editingGroup = null,
  initialSelectedTopics = [],
  onSaved,
  onToast,
}) {
  const [name, setName] = useState('')
  const [filterText, setFilterText] = useState('')
  const [selectedList, setSelectedList] = useState([])
  const [onlySelected, setOnlySelected] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const nameInputRef = useRef(null)

  useEffect(() => {
    if (!open) return
    if (editingGroup) {
      setName(editingGroup.name || '')
      setSelectedList(Array.isArray(editingGroup.topics) ? [...editingGroup.topics] : [])
    } else {
      setName('')
      setSelectedList(Array.isArray(initialSelectedTopics) ? [...initialSelectedTopics] : [])
    }
    setFilterText('')
    setOnlySelected(false)
    setError('')
    const timer = setTimeout(() => nameInputRef.current?.focus(), 40)
    return () => clearTimeout(timer)
  }, [open, editingGroup, initialSelectedTopics])

  const selectedSet = useMemo(() => new Set(selectedList), [selectedList])

  const topicLookup = useMemo(() => {
    const map = new Map()
    topics.forEach((t) => map.set(t.name, t))
    return map
  }, [topics])

  const combinedItems = useMemo(() => {
    const missingItems = selectedList
      .filter((tName) => !topicLookup.has(tName))
      .map((tName) => ({
        name: tName,
        partitionCount: 0,
        replicationFactor: 0,
        isInternal: false,
        isMissing: true,
      }))
    return [...missingItems, ...topics]
  }, [topics, selectedList, topicLookup])

  const filteredItems = useMemo(() => {
    const q = filterText.trim().toLowerCase()
    return combinedItems.filter((item) => {
      if (onlySelected && !selectedSet.has(item.name)) return false
      if (q && !item.name.toLowerCase().includes(q)) return false
      return true
    })
  }, [combinedItems, filterText, onlySelected, selectedSet])

  const toggleTopic = (topicName) => {
    setSelectedList((prev) =>
      prev.includes(topicName)
        ? prev.filter((item) => item !== topicName)
        : [...prev, topicName]
    )
  }

  const handleSelectAllFiltered = () => {
    setSelectedList((prev) => {
      const next = new Set(prev)
      filteredItems.forEach((item) => next.add(item.name))
      return Array.from(next)
    })
  }

  const handleDeselectFiltered = () => {
    const visibleNames = new Set(filteredItems.map((item) => item.name))
    setSelectedList((prev) => prev.filter((item) => !visibleNames.has(item)))
  }

  const handleClearAll = () => {
    setSelectedList([])
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) {
      setError('分组名称不能为空。')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch(
        `/api/clusters/${encodeURIComponent(clusterId)}/topic-groups`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingGroup?.id || null,
            name: cleanName,
            topics: selectedList,
          }),
        }
      )
      if (!res.ok) {
        throw new Error(await extractApiError(res, '保存分组失败'))
      }
      const data = await res.json()
      onToast?.({
        type: 'success',
        title: editingGroup ? '分组已更新' : '分组已创建',
        message: `分组「${cleanName}」已保存（共 ${selectedList.length} 个 Topic）。`,
      })
      onSaved?.(data.group, data.groups)
      onClose()
    } catch (err) {
      setError(err.message || '保存分组失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingGroup ? '编辑分组' : '新建 Topic 分组'}
      subtitle="将业务相关的 Topic 归类管理，支持按关键词快速筛选与批量勾选。"
      maxWidth={560}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            取消
          </button>
          <button
            type="submit"
            form="topic-group-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting && <span className="btn-spinner" aria-hidden="true" />}
            <span>{submitting ? '保存中…' : '保存分组'}</span>
          </button>
        </>
      }
    >
      <form id="topic-group-form" className="form-stack" onSubmit={handleSubmit}>
        {error && (
          <div className="inline-banner is-error" role="alert">
            <AlertIcon size={15} />
            <span>{error}</span>
          </div>
        )}

        <div className="field-group">
          <label htmlFor="topic-group-name-input" className="field-label">
            分组名称
          </label>
          <input
            ref={nameInputRef}
            id="topic-group-name-input"
            type="text"
            className="field-input"
            placeholder="例如：订单业务表、核心同步链路"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            required
          />
        </div>

        <div className="field-group">
          <div className="tg-modal-section-head">
            <label htmlFor="topic-group-filter-input" className="field-label">
              选择 Topic
            </label>
            <span className="tg-selected-summary tabular-nums">
              已选择 <strong>{selectedList.length}</strong> 个 Topic
            </span>
          </div>

          <div className="tg-filter-toolbar">
            <div className="search-input-wrap">
              <SearchIcon size={14} className="search-icon" />
              <input
                id="topic-group-filter-input"
                type="search"
                className="search-input"
                placeholder="按表名 / Topic 关键词筛选..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
              />
            </div>
            <div className="tg-batch-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleSelectAllFiltered}
                disabled={filteredItems.length === 0}
              >
                全选当前筛选
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleDeselectFiltered}
                disabled={filteredItems.length === 0}
              >
                取消当前筛选
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleClearAll}
                disabled={selectedList.length === 0}
              >
                清空已选
              </button>
              <label className="tg-only-selected-toggle" htmlFor="tg-only-selected">
                <input
                  id="tg-only-selected"
                  type="checkbox"
                  checked={onlySelected}
                  onChange={(e) => setOnlySelected(e.target.checked)}
                />
                <span>仅看已选</span>
              </label>
            </div>
          </div>

          {selectedList.length > 0 && (
            <div className="tg-selected-chips" aria-label="已选 Topic 预览">
              {selectedList.map((topicName) => (
                <span key={topicName} className="tg-selected-chip mono">
                  <span className="tg-chip-text">{topicName}</span>
                  <button
                    type="button"
                    className="tg-chip-remove"
                    aria-label={`移除 ${topicName}`}
                    onClick={() => toggleTopic(topicName)}
                  >
                    <CloseIcon size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="tg-checklist" role="group" aria-label="Topic 勾选列表">
            {filteredItems.length === 0 ? (
              <div className="tg-checklist-empty">
                {topics.length === 0 && selectedList.length === 0
                  ? '当前集群暂无可选 Topic。'
                  : '没有匹配的 Topic。'}
              </div>
            ) : (
              filteredItems.map((item) => {
                const checked = selectedSet.has(item.name)
                return (
                  <label
                    key={item.name}
                    className={`tg-checklist-row ${checked ? 'is-checked' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTopic(item.name)}
                    />
                    <span className="tg-checklist-name mono">
                      <HighlightedText text={item.name} keyword={filterText} />
                    </span>
                    <span className="tg-checklist-badges tabular-nums">
                      {item.isMissing ? (
                        <span className="sys-badge">已移除</span>
                      ) : (
                        <>
                          {item.isInternal && <span className="sys-badge">系统</span>}
                          <span className="tg-checklist-meta">
                            P{item.partitionCount} R{item.replicationFactor}
                          </span>
                        </>
                      )}
                    </span>
                  </label>
                )
              })
            )}
          </div>
        </div>
      </form>
    </ModalDialog>
  )
}

export function TopicAssignGroupDialog({
  open,
  onClose,
  clusterId,
  topicName,
  groups = [],
  onSavedGroups,
  onCreateNewForTopic,
  onToast,
}) {
  const [checkedGroupIds, setCheckedGroupIds] = useState(new Set())
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !topicName) return
    const next = new Set()
    groups.forEach((g) => {
      if (Array.isArray(g.topics) && g.topics.includes(topicName)) {
        next.add(g.id)
      }
    })
    setCheckedGroupIds(next)
    setError('')
  }, [open, topicName, groups])

  const toggleGroup = (groupId) => {
    setCheckedGroupIds((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) {
        next.delete(groupId)
      } else {
        next.add(groupId)
      }
      return next
    })
  }

  const handleSave = async () => {
    if (!clusterId || !topicName) return
    const changed = groups.filter((g) => {
      const wasIn = Array.isArray(g.topics) && g.topics.includes(topicName)
      const nowIn = checkedGroupIds.has(g.id)
      return wasIn !== nowIn
    })

    if (changed.length === 0) {
      onClose()
      return
    }

    setSubmitting(true)
    setError('')
    try {
      let latestGroups = groups
      for (const group of changed) {
        const currentTopics = Array.isArray(group.topics) ? group.topics : []
        const nextTopics = checkedGroupIds.has(group.id)
          ? [...currentTopics, topicName]
          : currentTopics.filter((t) => t !== topicName)
        const res = await fetch(
          `/api/clusters/${encodeURIComponent(clusterId)}/topic-groups`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: group.id,
              name: group.name,
              topics: nextTopics,
            }),
          }
        )
        if (!res.ok) {
          throw new Error(await extractApiError(res, '更新分组失败'))
        }
        const data = await res.json()
        if (Array.isArray(data.groups)) {
          latestGroups = data.groups
        }
      }
      onSavedGroups?.(latestGroups)
      onToast?.({
        type: 'success',
        title: '分组已更新',
        message: `已更新 Topic「${topicName}」的所属分组。`,
      })
      onClose()
    } catch (err) {
      setError(err.message || '更新分组失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="管理所属分组"
      subtitle={topicName ? `Topic：${topicName}` : ''}
      maxWidth={440}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            取消
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={submitting}
          >
            {submitting && <span className="btn-spinner" aria-hidden="true" />}
            <span>{submitting ? '保存中…' : '保存'}</span>
          </button>
        </>
      }
    >
      <div className="form-stack">
        {error && (
          <div className="inline-banner is-error" role="alert">
            <AlertIcon size={15} />
            <span>{error}</span>
          </div>
        )}

        <div className="tg-assign-list" role="group" aria-label="所属分组列表">
          {groups.map((g) => {
            const checked = checkedGroupIds.has(g.id)
            return (
              <label
                key={g.id}
                className={`tg-checklist-row ${checked ? 'is-checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleGroup(g.id)}
                />
                <FolderIcon size={14} className="tg-assign-folder-icon" />
                <span className="tg-checklist-name">{g.name}</span>
                <span className="tg-checklist-meta tabular-nums">
                  {Array.isArray(g.topics) ? g.topics.length : 0}
                </span>
              </label>
            )
          })}
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm tg-create-and-add-btn"
          onClick={() => {
            onClose()
            onCreateNewForTopic?.(topicName)
          }}
        >
          <FolderPlusIcon size={14} />
          <span>新建分组并加入</span>
        </button>
      </div>
    </ModalDialog>
  )
}
