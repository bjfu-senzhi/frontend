import { useRef, useState, type ChangeEvent } from 'react'
import {
  FileAudio,
  FileText,
  Image as ImageIcon,
  Loader2,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react'
import { getFilePreviewUrl, uploadFile } from '@/api/file'
import { Button } from '@/components/ui/button'
import type { FileAccessScope, FileMetadataVO } from '@/types/common'
import { cn } from '@/lib/utils'
import { hasAndroidBridge, requestNativeFilePick } from '@/utils/androidBridge'
import { formatFileSize } from '@/utils/format'
import {
  UPLOAD_ALLOWED_EXTENSIONS,
  validateUploadFile,
} from '@/utils/validation'

export interface MediaUploaderProps {
  accept?: string
  allowedExtensions?: readonly string[]
  accessScope?: FileAccessScope
  orgId?: number
  value?: FileMetadataVO | null
  onUploaded: (file: FileMetadataVO) => void
  onRemove?: () => void
  disabled?: boolean
  label?: string
  hint?: string
  className?: string
}

export function MediaUploader({
  accept = 'image/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx',
  allowedExtensions = UPLOAD_ALLOWED_EXTENSIONS,
  accessScope = 'PRIVATE',
  orgId,
  value,
  onUploaded,
  onRemove,
  disabled = false,
  label = '选择文件上传',
  hint = '支持图片、音频及常见文档，单文件不超过 20 MB',
  className,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null)
  const bridgeAvailable = hasAndroidBridge()

  const processFile = async (file: File) => {
    const validationError = validateUploadFile(file, allowedExtensions)
    if (validationError) {
      setErrorMessage(validationError)
      return
    }

    setErrorMessage(null)
    setUploading(true)
    try {
      const uploaded = await uploadFile(file, accessScope, orgId)
      onUploaded(uploaded)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : '文件上传失败，请稍后重试'
      setErrorMessage(message)
    } finally {
      setUploading(false)
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    void processFile(file)
  }

  const handleTriggerUpload = async () => {
    if (disabled || uploading) return

    if (bridgeAvailable) {
      try {
        const nativeFile = await requestNativeFilePick(accept)
        if (nativeFile) {
          await processFile(nativeFile)
          return
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : '原生文件选择失败，已降级为浏览器选择'
        setErrorMessage(message)
      }
    }

    inputRef.current?.click()
  }

  const previewUrl = value ? value.previewUrl || getFilePreviewUrl(value.id) : ''
  const showImagePreview =
    value?.mediaCategory === 'IMAGE' &&
    Boolean(previewUrl) &&
    failedPreviewUrl !== previewUrl

  return (
    <div className={cn('space-y-2', className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        disabled={disabled || uploading}
        onChange={handleFileChange}
      />

      {value ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
          <div className="flex min-w-0 items-center gap-3">
            {showImagePreview ? (
              <img
                src={previewUrl}
                alt={value.originalName}
                onError={() => setFailedPreviewUrl(previewUrl)}
                className="size-12 shrink-0 rounded-lg border border-border object-cover"
              />
            ) : (
              <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
                {value.mediaCategory === 'IMAGE' ? (
                  <ImageIcon className="size-5" />
                ) : value.mediaCategory === 'AUDIO' ? (
                  <FileAudio className="size-5" />
                ) : (
                  <FileText className="size-5" />
                )}
              </span>
            )}
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-foreground">
                {value.originalName}
              </div>
              <div className="text-xs text-muted-foreground">
                {formatFileSize(value.fileSize)} · {value.mediaCategory}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || uploading}
              onClick={() => void handleTriggerUpload()}
            >
              {uploading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Upload className="size-3.5" />
              )}
              <span>重传</span>
            </Button>
            {onRemove ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="移除文件"
                disabled={disabled || uploading}
                onClick={onRemove}
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-border bg-card/60 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
              <ImageIcon className="size-5" />
            </span>
            <div>
              <div className="text-sm font-medium text-foreground">{label}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>
              {bridgeAvailable ? (
                <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-primary">
                  <Smartphone className="size-3" />
                  <span>已启用 Android 原生相机/文件桥接</span>
                </div>
              ) : null}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || uploading}
            onClick={() => void handleTriggerUpload()}
          >
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Upload className="size-3.5" />
            )}
            <span>{uploading ? '上传中...' : '选择文件'}</span>
          </Button>
        </div>
      )}

      {errorMessage ? (
        <p className="text-xs text-destructive">{errorMessage}</p>
      ) : null}
    </div>
  )
}
