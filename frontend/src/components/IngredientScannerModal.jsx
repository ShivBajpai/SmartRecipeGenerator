import { useCallback, useEffect, useRef, useState } from 'react'
import { extractApiErrorMessage, isBackendConfigured } from '../services/apiClient'
import {
  fetchIngredientImageByName,
  IMAGE_PROVIDER_NAME,
  normalizeDisplayName,
  suggestIngredientCategory,
} from '../services/ingredientImageService'
import {
  identifyIngredientsImageApi,
  isIngredientsApiConfigured,
} from '../services/ingredientService'
import {
  ALLOWED_IMAGE_LABEL,
  INGREDIENT_CATEGORIES,
  INGREDIENT_UNITS,
  MAX_IMAGE_SIZE_BYTES,
} from '../utilities/ingredientConstants'
import {
  findDuplicateIngredient,
  validateImageFile,
} from '../utilities/ingredientHelpers'
import Button from './Button'
import Dropdown from './Dropdown'
import {
  AlertCircleIcon,
  CameraIcon,
  CheckCircleIcon,
  CheckIcon,
  RefreshIcon,
  ScanIcon,
  SparklesIcon,
  TrashIcon,
  UploadIcon,
} from './Icons'
import IngredientThumbnail from './IngredientThumbnail'
import Modal from './Modal'

const INPUT_CLASS =
  'w-full rounded-xl border border-sand bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage-light'

function DetectedItemCard({
  item,
  existingIngredients,
  onPatch,
  onRemove,
}) {
  const [imageLoading, setImageLoading] = useState(false)
  const duplicate = findDuplicateIngredient(existingIngredients, item.name)
  const debounceRef = useRef(null)
  const requestIdRef = useRef(0)

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current)
    }
  }, [])

  function handleNameChange(nextName) {
    const suggested = suggestIngredientCategory(nextName)
    onPatch({
      name: nextName,
      category: item.categoryManuallySet ? item.category : suggested || item.category,
      categorySuggested: !item.categoryManuallySet && Boolean(suggested),
    })

    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    const reqId = ++requestIdRef.current
    if (nextName.trim().length < 2) {
      setImageLoading(false)
      onPatch({ imageUrl: null, imageSource: 'none' })
      return
    }

    setImageLoading(true)
    debounceRef.current = window.setTimeout(async () => {
      const match = await fetchIngredientImageByName(nextName, suggested || item.category)
      if (reqId !== requestIdRef.current) return
      setImageLoading(false)
      onPatch({
        imageUrl: match?.imageUrl || null,
        imageSource: match ? 'auto' : 'none',
      })
    }, 450)
  }

  return (
    <article
      className={[
        'rounded-2xl border p-4 transition-all',
        item.selected
          ? 'border-sage bg-soft-blue/50 shadow-[var(--shadow-card)]'
          : 'border-sand bg-white opacity-75',
      ].join(' ')}
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        {/* Matched ingredient image */}
        <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-2xl border border-sand sm:h-28 sm:w-28">
          <IngredientThumbnail
            name={item.name}
            category={item.category}
            imageUrl={item.imageUrl}
            autoFetch={false}
            className="h-full w-full"
            iconSizeClass="h-6 w-6"
          />
          {imageLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-[1px]">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-sage border-t-transparent" />
            </div>
          )}
        </div>

        {/* Editable fields */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={item.selected}
                onChange={(e) => onPatch({ selected: e.target.checked })}
                className="h-4 w-4 rounded border-sand-strong accent-navy cursor-pointer"
              />
              <span>{item.selected ? 'Include in pantry' : 'Excluded'}</span>
            </label>

            <div className="flex items-center gap-2">
              {typeof item.confidence === 'number' && (
                <span className="rounded-full bg-sage-light px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                  {Math.round(item.confidence <= 1 ? item.confidence * 100 : item.confidence)}% match
                </span>
              )}
              <button
                type="button"
                onClick={onRemove}
                aria-label={`Remove detected ${item.name}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-danger-light hover:text-danger cursor-pointer"
              >
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                Ingredient name
              </label>
              <input
                type="text"
                value={item.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Normalized name"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                Category{' '}
                {item.categorySuggested && (
                  <span className="text-ink-subtle">(suggested)</span>
                )}
              </label>
              <Dropdown
                id={`scan-cat-${item.tempId}`}
                value={item.category}
                onChange={(val) =>
                  onPatch({ category: val, categoryManuallySet: true, categorySuggested: false })
                }
                options={INGREDIENT_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
                ariaLabel={`Category for ${item.name}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                Quantity
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                value={item.quantity}
                onChange={(e) => onPatch({ quantity: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                Unit
              </label>
              <Dropdown
                id={`scan-unit-${item.tempId}`}
                value={item.unit}
                onChange={(val) => onPatch({ unit: val })}
                options={INGREDIENT_UNITS}
                ariaLabel={`Unit for ${item.name}`}
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1 block text-[11px] font-medium text-ink-muted">
                Expiry (optional)
              </label>
              <input
                type="date"
                value={item.expiryDate}
                onChange={(e) => onPatch({ expiryDate: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {item.description && (
            <p className="text-xs text-ink-muted">
              <span className="font-medium text-ink">AI saw:</span> {item.description}
            </p>
          )}

          {duplicate && (
            <p
              role="status"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber/25 bg-amber-light px-2.5 py-1 text-[11px] font-medium text-amber"
            >
              <AlertCircleIcon className="h-3.5 w-3.5 shrink-0" />
              <span>
                Already in pantry ({duplicate.quantity} {duplicate.unit}). Uncheck to skip duplicate.
              </span>
            </p>
          )}
        </div>
      </div>
    </article>
  )
}

function ScannerModalBody({ existingIngredients, onConfirmAdd, onClose, onAddManually }) {
  const apiReady = isIngredientsApiConfigured()
  const backendConfigured = isBackendConfigured()
  const fileInputRef = useRef(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  // 'capture' | 'scanning' | 'confirm'
  const [stage, setStage] = useState('capture')
  const [mode, setMode] = useState('upload') // 'upload' | 'camera'
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [scanError, setScanError] = useState('')
  const [detectedItems, setDetectedItems] = useState([])
  const [isSaving, setIsSaving] = useState(false)
  const [emptyResult, setEmptyResult] = useState(false)

  const maxSizeMb = (MAX_IMAGE_SIZE_BYTES / (1024 * 1024)).toFixed(0)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraActive(false)
  }, [])

  // Cleanup camera stream and object URL on unmount
  useEffect(() => {
    return () => {
      stopCamera()
    }
  }, [stopCamera])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function applySelectedFile(file) {
    const check = validateImageFile(file)
    if (!check.valid) {
      setScanError(check.error)
      return
    }
    setScanError('')
    setEmptyResult(false)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  function handleRemoveImage() {
    setScanError('')
    setEmptyResult(false)
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setSelectedFile(null)
    setPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function startCamera() {
    setCameraError('')
    setScanError('')
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera capture is not supported in this browser or requires HTTPS. Please upload a photo instead.',
      )
      return
    }
    try {
      stopCamera()
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      streamRef.current = stream
      setCameraActive(true)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    } catch {
      setCameraError(
        'Could not access your camera. Check browser camera permissions or upload an image file instead.',
      )
    }
  }

  function handleCaptureSnapshot() {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('Camera preview is not ready yet. Please wait a second and try again.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Could not capture photo from camera. Please try again.')
          return
        }
        const capturedFile = new File([blob], `camera-scan-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        })
        stopCamera()
        setMode('upload')
        applySelectedFile(capturedFile)
      },
      'image/jpeg',
      0.88,
    )
  }

  function handleSwitchMode(nextMode) {
    setMode(nextMode)
    setCameraError('')
    setScanError('')
    if (nextMode === 'camera') {
      startCamera()
    } else {
      stopCamera()
    }
  }

  async function handleAnalyzeImage() {
    if (!selectedFile) {
      setScanError('Please upload or capture an ingredient photo first.')
      return
    }

    if (!apiReady) {
      setScanError(
        backendConfigured
          ? 'Authentication header is missing. Configure VITE_DEV_USER_ID (or sign in with Firebase Auth) to call POST /api/ingredients/identify.'
          : 'Live AI image recognition requires the Flask backend running POST /api/ingredients/identify (powered by Gemini Vision). Set VITE_API_BASE_URL and VITE_DEV_USER_ID in frontend/.env — YumAi does not simulate fake AI scan results.',
      )
      return
    }

    setScanError('')
    setEmptyResult(false)
    setStage('scanning')

    try {
      const rawResults = await identifyIngredientsImageApi(selectedFile)
      if (!rawResults || rawResults.length === 0) {
        setEmptyResult(true)
        setStage('capture')
        return
      }

      // Enrich each real AI result with suggested category + auto-fetched ingredient photo
      const enriched = await Promise.all(
        rawResults.map(async (entry, idx) => {
          const displayName = normalizeDisplayName(entry.name)
          const suggestedCategory = suggestIngredientCategory(displayName)
          const category = suggestedCategory || 'Others'
          const imgMatch = await fetchIngredientImageByName(displayName, category)
          const isDup = Boolean(findDuplicateIngredient(existingIngredients, displayName))

          return {
            tempId: `scan_${Date.now()}_${idx}`,
            name: displayName,
            description: entry.description || '',
            confidence: entry.confidence,
            category,
            categorySuggested: Boolean(suggestedCategory),
            categoryManuallySet: false,
            quantity: '1',
            unit: 'pieces',
            expiryDate: '',
            imageUrl: imgMatch?.imageUrl || null,
            imageSource: imgMatch ? 'auto' : 'none',
            selected: !isDup,
          }
        }),
      )

      setDetectedItems(enriched)
      setStage('confirm')
    } catch (error) {
      setStage('capture')
      setScanError(
        extractApiErrorMessage(
          error,
          'Could not analyze this image. Verify the Flask backend and Gemini API key are configured.',
        ),
      )
    }
  }

  function handleScanAgain() {
    setDetectedItems([])
    setEmptyResult(false)
    setScanError('')
    setStage('capture')
  }

  function handlePatchDetected(tempId, patch) {
    setDetectedItems((prev) =>
      prev.map((entry) => (entry.tempId === tempId ? { ...entry, ...patch } : entry)),
    )
  }

  function handleRemoveDetected(tempId) {
    setDetectedItems((prev) => prev.filter((entry) => entry.tempId !== tempId))
  }

  async function handleConfirmAdd() {
    const selected = detectedItems.filter(
      (item) => item.selected && item.name.trim().length >= 2 && Number(item.quantity) > 0,
    )
    if (selected.length === 0) {
      setScanError('Select at least one valid ingredient with a quantity greater than 0.')
      return
    }
    setIsSaving(true)
    setScanError('')
    try {
      await onConfirmAdd(
        selected.map((item) => ({
          name: item.name.trim(),
          category: item.category,
          quantity: Number(item.quantity),
          unit: item.unit,
          expiryDate: item.expiryDate || '',
          imageUrl: item.imageUrl || null,
          imageDataUrl: null,
          imageName: null,
          imageSource: item.imageUrl ? 'auto' : 'ai-scan',
        })),
      )
      onClose()
    } catch (error) {
      setScanError(extractApiErrorMessage(error, 'Could not add selected ingredients.'))
    } finally {
      setIsSaving(false)
    }
  }

  const selectedCount = detectedItems.filter((item) => item.selected).length

  if (stage === 'scanning') {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="relative h-24 w-24 overflow-hidden rounded-3xl border border-sand-strong bg-soft-blue shadow-[var(--shadow-card)]">
          {previewUrl && (
            <img src={previewUrl} alt="Scanning preview" className="h-full w-full object-cover opacity-80" />
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-navy/35 backdrop-blur-[1px]">
            <ScanIcon className="h-9 w-9 animate-pulse text-white" />
          </div>
        </div>
        <h3 className="mt-5 font-display text-2xl font-bold text-ink">
          Analyzing your photo…
        </h3>
        <p className="mt-1.5 max-w-sm text-sm text-ink-muted">
          Sending your image to YumAi&apos;s Gemini Vision endpoint to detect visible ingredients.
        </p>
      </div>
    )
  }

  if (stage === 'confirm') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sand bg-soft-blue px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium text-ink">
            <CheckCircleIcon className="h-4 w-4 shrink-0 text-navy" />
            <span>
              Detected <strong>{detectedItems.length}</strong>{' '}
              {detectedItems.length === 1 ? 'ingredient' : 'ingredients'}. Review before adding.
            </span>
          </div>
          <span className="text-[11px] text-ink-muted">
            Photos matched via {IMAGE_PROVIDER_NAME}
          </span>
        </div>

        {scanError && (
          <div role="alert" className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger-light px-3.5 py-2.5 text-xs font-medium text-danger">
            <AlertCircleIcon className="h-4 w-4 shrink-0" />
            <span>{scanError}</span>
          </div>
        )}

        {detectedItems.length > 0 ? (
          <div className="space-y-3">
            {detectedItems.map((item) => (
              <DetectedItemCard
                key={item.tempId}
                item={item}
                existingIngredients={existingIngredients}
                onPatch={(patch) => handlePatchDetected(item.tempId, patch)}
                onRemove={() => handleRemoveDetected(item.tempId)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-sand-strong bg-soft-blue/40 p-6 text-center text-sm text-ink-muted">
            All detected items were removed. Scan another photo or cancel.
          </div>
        )}

        <div className="flex flex-col-reverse gap-2.5 border-t border-sand pt-4 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="ghost" onClick={handleScanAgain} disabled={isSaving}>
            <RefreshIcon className="h-4 w-4" />
            <span>Scan Again</span>
          </Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmAdd}
              disabled={isSaving || selectedCount === 0}
            >
              <CheckIcon className="h-4 w-4" />
              <span>
                {isSaving
                  ? 'Adding…'
                  : `Confirm & Add (${selectedCount})`}
              </span>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Honest backend status banner */}
      {!apiReady && (
        <div
          role="note"
          className="rounded-2xl border border-sand-strong/70 bg-soft-blue p-4 text-xs leading-relaxed text-ink"
        >
          <p className="flex items-center gap-2 font-semibold text-ink">
            <AlertCircleIcon className="h-4 w-4 shrink-0 text-apricot" />
            <span>Backend AI Vision Not Connected in This Environment</span>
          </p>
          <p className="mt-1.5 text-ink-muted">
            Real ingredient scanning sends your image to{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-ink">
              POST /api/ingredients/identify
            </code>{' '}
            (Gemini Vision, implemented on branch <code className="font-mono text-[11px]">origin/main</code>).
            Configure <code className="font-mono text-[11px]">VITE_API_BASE_URL</code> and{' '}
            <code className="font-mono text-[11px]">VITE_DEV_USER_ID</code> in{' '}
            <code className="font-mono text-[11px]">frontend/.env</code> to enable live detection.
          </p>
        </div>
      )}

      {/* Upload / Camera mode toggle */}
      <div
        role="tablist"
        aria-label="Scan input method"
        className="grid grid-cols-2 gap-2 rounded-2xl border border-sand bg-soft-blue p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'upload'}
          onClick={() => handleSwitchMode('upload')}
          className={[
            'inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer',
            mode === 'upload'
              ? 'bg-white text-ink shadow-xs'
              : 'text-ink-muted hover:text-ink',
          ].join(' ')}
        >
          <UploadIcon className="h-4 w-4" />
          <span>Upload Photo</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'camera'}
          onClick={() => handleSwitchMode('camera')}
          className={[
            'inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer',
            mode === 'camera'
              ? 'bg-white text-ink shadow-xs'
              : 'text-ink-muted hover:text-ink',
          ].join(' ')}
        >
          <CameraIcon className="h-4 w-4" />
          <span>Use Camera</span>
        </button>
      </div>

      {/* File input shared by Upload, Replace */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) applySelectedFile(file)
          e.target.value = ''
        }}
        className="sr-only"
        aria-label="Choose ingredient image to scan"
      />

      {mode === 'camera' ? (
        <div className="space-y-3">
          <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-3xl border border-sand bg-navy-deep/90">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={cameraActive ? 'h-full w-full object-cover' : 'hidden'}
            />
            {!cameraActive && (
              <div className="px-6 text-center text-white/90">
                <CameraIcon className="mx-auto h-10 w-10 text-powder" />
                <p className="mt-3 text-sm font-medium">
                  {cameraError || 'Starting your camera viewfinder…'}
                </p>
                {cameraError && (
                  <Button
                    variant="soft"
                    size="sm"
                    className="mt-4"
                    onClick={() => handleSwitchMode('upload')}
                  >
                    Switch to Upload Photo
                  </Button>
                )}
              </div>
            )}
          </div>
          {cameraActive && (
            <div className="flex justify-center gap-3">
              <Button variant="primary" onClick={handleCaptureSnapshot}>
                <CameraIcon className="h-4 w-4" />
                <span>Capture Photo</span>
              </Button>
              <Button variant="outline" onClick={() => handleSwitchMode('upload')}>
                Cancel Camera
              </Button>
            </div>
          )}
        </div>
      ) : previewUrl ? (
        <div className="overflow-hidden rounded-3xl border border-sand bg-soft-blue">
          <div className="relative flex h-64 w-full items-center justify-center bg-cream-dark">
            <img
              src={previewUrl}
              alt="Ingredient to scan"
              className="h-full w-full object-contain p-2"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand bg-white px-4 py-3">
            <span className="truncate text-xs font-medium text-ink-muted">
              {selectedFile?.name || 'Captured image'} ·{' '}
              {selectedFile ? `${(selectedFile.size / 1024).toFixed(0)} KB` : ''}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Replace
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRemoveImage}
                className="text-danger hover:bg-danger-light hover:text-danger"
              >
                <TrashIcon className="h-4 w-4" />
                <span>Remove</span>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragging(false)
            const file = e.dataTransfer.files?.[0]
            if (file) applySelectedFile(file)
          }}
          className={[
            'flex w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-12 text-center transition-all cursor-pointer',
            'focus:outline-none focus-visible:ring-4 focus-visible:ring-sage-light',
            isDragging
              ? 'border-sage bg-sage-light/70'
              : 'border-sand-strong bg-soft-blue/60 hover:border-sage hover:bg-soft-blue',
          ].join(' ')}
        >
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-sand bg-white text-ink shadow-xs">
            <ScanIcon className="h-7 w-7" />
          </span>
          <span className="mt-4 font-display text-xl font-bold text-ink">
            Drop an ingredient photo here
          </span>
          <span className="mt-1 text-sm text-ink-muted">
            or click to browse from your device
          </span>
          <span className="mt-3 rounded-full bg-white px-3 py-1 text-xs font-medium text-ink-subtle border border-sand">
            {ALLOWED_IMAGE_LABEL} · Up to {maxSizeMb} MB
          </span>
        </button>
      )}

      {emptyResult && (
        <div role="status" className="flex items-start gap-2.5 rounded-2xl border border-amber/25 bg-amber-light px-4 py-3 text-xs font-medium text-amber">
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            No food ingredients were clearly detected in this image. Try a brighter, closer photo or add the ingredient manually.
          </span>
        </div>
      )}

      {scanError && (
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-danger/25 bg-danger-light px-4 py-3 text-xs font-medium text-danger">
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{scanError}</span>
        </div>
      )}

      <div className="flex flex-col-reverse gap-2.5 border-t border-sand pt-4 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="ghost" size="sm" onClick={onAddManually}>
          Add Manually Instead
        </Button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleAnalyzeImage}
            disabled={!selectedFile}
          >
            <SparklesIcon className="h-4 w-4" />
            <span>Identify Ingredients</span>
          </Button>
        </div>
      </div>
    </div>
  )
}

function IngredientScannerModal({
  isOpen,
  onClose,
  existingIngredients,
  onConfirmAdd,
  onAddManually,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Scan Ingredients with AI"
      subtitle="Upload or photograph ingredients for instant identification before saving to your pantry."
      size="lg"
    >
      {isOpen && (
        <ScannerModalBody
          existingIngredients={existingIngredients}
          onConfirmAdd={onConfirmAdd}
          onClose={onClose}
          onAddManually={onAddManually}
        />
      )}
    </Modal>
  )
}

export default IngredientScannerModal
