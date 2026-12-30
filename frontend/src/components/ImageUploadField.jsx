import { useRef, useState } from 'react'
import { ALLOWED_IMAGE_LABEL, MAX_IMAGE_SIZE_BYTES } from '../utilities/ingredientConstants'
import { compressImageToThumbnail, validateImageFile } from '../utilities/ingredientHelpers'
import Button from './Button'
import { ImageIcon, TrashIcon, UploadIcon } from './Icons'

/**
 * Frontend-only image upload field with drag-and-drop support,
 * format/size validation, live preview, replace, and remove actions.
 */
function ImageUploadField({
  imageDataUrl,
  imageName,
  onChange,
  label = 'Ingredient photo',
}) {
  const inputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState('')
  const [isReading, setIsReading] = useState(false)

  const maxSizeMb = (MAX_IMAGE_SIZE_BYTES / (1024 * 1024)).toFixed(0)

  async function processFile(file) {
    if (!file) return
    const check = validateImageFile(file)
    if (!check.valid) {
      setError(check.error)
      return
    }

    setError('')
    setIsReading(true)
    try {
      const dataUrl = await compressImageToThumbnail(file, 480, 0.78)
      onChange({ imageDataUrl: dataUrl, imageName: file.name })
    } catch {
      setError('Could not load image preview. Please try another file.')
    } finally {
      setIsReading(false)
      if (inputRef.current) {
        inputRef.current.value = ''
      }
    }
  }

  function handleInputChange(event) {
    const file = event.target.files?.[0]
    processFile(file)
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    processFile(file)
  }

  function handleRemove() {
    setError('')
    onChange({ imageDataUrl: null, imageName: null })
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  function openFilePicker() {
    inputRef.current?.click()
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-medium text-ink">
          {label}{' '}
          <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <span className="text-[11px] font-medium text-ink-subtle">
          Auto-compressed preview
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        className="sr-only"
        aria-label="Upload ingredient image"
      />

      {imageDataUrl ? (
        <div className="overflow-hidden rounded-2xl border border-sand bg-cream/60">
          <div className="relative h-44 w-full bg-cream-dark">
            <img
              src={imageDataUrl}
              alt={imageName || 'Selected ingredient preview'}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand/80 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2 text-xs text-ink-muted">
              <ImageIcon className="h-4 w-4 shrink-0 text-sage" />
              <span className="truncate font-medium">
                {imageName || 'Selected image'}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button variant="outline" size="sm" onClick={openFilePicker}>
                Replace
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRemove}
                aria-label="Remove selected image"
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
          onClick={openFilePicker}
          onDragOver={(event) => {
            event.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          disabled={isReading}
          className={[
            'flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-6 text-center transition-colors cursor-pointer',
            'focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/25',
            isDragging
              ? 'border-sage bg-sage-light/70'
              : 'border-sand-strong bg-cream/60 hover:border-sage/60 hover:bg-cream-dark/50',
          ].join(' ')}
        >
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-sage shadow-xs border border-sand/70">
            <UploadIcon className="h-5 w-5" />
          </span>
          <span className="mt-3 text-sm font-medium text-ink">
            {isReading
              ? 'Loading image preview...'
              : 'Click to upload or drag & drop an image'}
          </span>
          <span className="mt-1 text-xs text-ink-subtle">
            {ALLOWED_IMAGE_LABEL} · Up to {maxSizeMb} MB
          </span>
        </button>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

export default ImageUploadField
