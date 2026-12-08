import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AudioLines, Database, Loader2, Play, ScanSearch, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { createIdentifyTask, getIdentifyTask, retryIdentifyTask } from '@/api/identify'
import { getFilePreviewUrl } from '@/api/file'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MediaUploader } from '@/components/common'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import type { FileMetadataVO } from '@/types/common'
import type { IdentifyTaskVO, IdentifyType } from '@/types/identify'
import { IDENTIFY_TYPE_LABELS } from '@/types/identify'
import { IdentifyHistoryPanel } from './components/IdentifyHistoryPanel'
import { SaveSampleDialog } from './components/SaveSampleDialog'
import { TaskResultPanel } from './components/TaskResultPanel'

interface IdentifyPageProps {
  mode?: 'IMAGE' | 'AUDIO'
  mobile?: boolean
}

const IMAGE_TYPES: IdentifyType[] = ['ANIMAL', 'PLANT', 'INDIVIDUAL', 'DRONE_COUNT']
const AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'aac', 'ogg'] as const

export function IdentifyPage({ mode = 'IMAGE', mobile = false }: IdentifyPageProps) {
  const navigate = useNavigate()
  const isAudio = mode === 'AUDIO'
  const [file, setFile] = useState<FileMetadataVO | null>(null)
  const [identifyType, setIdentifyType] = useState<IdentifyType>(
    isAudio ? 'AUDIO' : 'ANIMAL',
  )
  const [targetCount, setTargetCount] = useState('0')
  const [simulateFail, setSimulateFail] = useState(false)
  const [task, setTask] = useState<IdentifyTaskVO | null>(null)
  const [taskLoading, setTaskLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [savedSampleId, setSavedSampleId] = useState<number | null>(null)
  const [saveOpen, setSaveOpen] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0)
  const pollTimer = useRef<number | null>(null)

  const stopPolling = () => {
    if (pollTimer.current !== null) {
      window.clearInterval(pollTimer.current)
      pollTimer.current = null
    }
  }

  useEffect(() => stopPolling, [])

  useEffect(() => {
    if (!task) return
    const running = task.status === 'PENDING' || task.status === 'PROCESSING'
    if (!running) {
      stopPolling()
      return
    }
    stopPolling()
    pollTimer.current = window.setInterval(() => {
      void (async () => {
        try {
          const latest = await getIdentifyTask(task.id)
          setTask(latest)
          if (latest.status === 'SUCCESS' || latest.status === 'FAILED') {
            stopPolling()
            setRefreshToken((value) => value + 1)
            if (latest.status === 'FAILED') {
              toast.error(latest.errorMsg || '识别失败，可重试')
            }
          }
        } catch {
          stopPolling()
        }
      })()
    }, 1000)
    return stopPolling
  }, [task])

  const loadTask = async (taskId: number) => {
    setTaskLoading(true)
    setSavedSampleId(null)
    try {
      setTask(await getIdentifyTask(taskId))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '任务读取失败')
    } finally {
      setTaskLoading(false)
    }
  }

  const startIdentify = async () => {
    if (!file) {
      toast.error('请先上传要识别的文件')
      return
    }
    setCreating(true)
    try {
      const parsedTarget = Number(targetCount.trim() || '0')
      const taskId = await createIdentifyTask({
        fileId: file.id,
        identifyType,
        targetCount: identifyType === 'DRONE_COUNT' ? parsedTarget : undefined,
        simulateFail: simulateFail || undefined,
      })
      setSavedSampleId(null)
      await loadTask(taskId)
      setRefreshToken((value) => value + 1)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '创建识别任务失败')
    } finally {
      setCreating(false)
    }
  }

  const retry = async (taskId: number) => {
    try {
      const retried = await retryIdentifyTask(taskId)
      setTask(retried)
      setSavedSampleId(null)
      setRefreshToken((value) => value + 1)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '重试失败')
    }
  }

  const typeOptions = isAudio ? (['AUDIO'] as IdentifyType[]) : IMAGE_TYPES

  const workbench = (
    <Card>
      <CardHeader className="border-b border-border/60">
        <CardTitle className="flex items-center gap-2 text-base">
          {isAudio ? <AudioLines className="size-4" /> : <ScanSearch className="size-4" />}
          {isAudio ? '知音辨识工作台' : '识图工作台'}
          <Badge variant="outline" className="ml-1 text-[11px]">
            上传只存文件，识别不入样本库
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <MediaUploader
          value={file}
          accept={isAudio ? 'audio/*' : 'image/*'}
          allowedExtensions={isAudio ? AUDIO_EXTENSIONS : undefined}
          label={isAudio ? '上传鸟鸣/兽声录音' : '上传待识别图片'}
          hint={
            isAudio
              ? '支持 mp3 / wav / m4a / aac / ogg，单文件不超过 20 MB'
              : '支持 jpg / png / webp，单文件不超过 10 MB'
          }
          onUploaded={(uploaded) => {
            setFile(uploaded)
            setTask(null)
            setSavedSampleId(null)
          }}
          onRemove={() => {
            setFile(null)
            setTask(null)
          }}
        />

        {isAudio && file ? (
          <audio
            controls
            className="w-full"
            src={file.previewUrl || getFilePreviewUrl(file.id)}
          >
            当前浏览器不支持音频播放
          </audio>
        ) : null}

        <div className={mobile ? 'grid gap-3' : 'grid gap-3 sm:grid-cols-2'}>
          <div className="grid gap-1.5">
            <Label>识别类型</Label>
            <Select
              value={identifyType}
              onValueChange={(value) => {
                if (value) setIdentifyType(value as IdentifyType)
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue>{IDENTIFY_TYPE_LABELS[identifyType]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {typeOptions.map((item) => (
                  <SelectItem key={item} value={item}>
                    {IDENTIFY_TYPE_LABELS[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {identifyType === 'DRONE_COUNT' ? (
            <div className="grid gap-1.5">
              <Label htmlFor="target-count">目标数量（无人机计数）</Label>
              <Input
                id="target-count"
                inputMode="numeric"
                value={targetCount}
                onChange={(event) => setTargetCount(event.target.value)}
                placeholder="例如 12"
              />
            </div>
          ) : null}
        </div>

        {!isAudio ? (
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-3 py-2.5">
            <div>
              <p className="text-sm font-medium">演示失败分支</p>
              <p className="text-xs text-muted-foreground">
                仅模拟引擎生效，用于演示失败原因与“重试新建任务”
              </p>
            </div>
            <Checkbox
              checked={simulateFail}
              onCheckedChange={(checked) => setSimulateFail(Boolean(checked))}
            />
          </label>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            disabled={creating || !file}
            onClick={() => void startIdentify()}
          >
            {creating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            {creating ? '识别中…' : '开始识别'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!file}
            onClick={() => {
              setTask(null)
              setSavedSampleId(null)
            }}
          >
            清空结果
          </Button>
          <span className="text-xs text-muted-foreground">
            当前引擎：本地模拟（结果带"模拟结果"标识，可复现）
          </span>
        </div>
      </CardContent>
    </Card>
  )

  const result = (
    <TaskResultPanel
      task={task}
      loading={taskLoading}
      onRetry={task ? () => void retry(task.id) : undefined}
      onSave={
        task && task.status === 'SUCCESS' ? () => setSaveOpen(true) : undefined
      }
      savedSampleId={savedSampleId}
    />
  )

  const history = (
    <IdentifyHistoryPanel
      mode={mode}
      refreshToken={refreshToken}
      mobile={mobile}
      onView={(taskId) => void loadTask(taskId)}
      onRetry={(taskId) => void retry(taskId)}
    />
  )

  if (mobile) {
    return (
      <div className="space-y-4 pb-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-base font-semibold">
            {isAudio ? '知音辨识' : '识图识别'}
          </h1>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/m/samples')}
          >
            <Database className="size-3.5" />
            样本中心
          </Button>
        </div>
        {workbench}
        {result}
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">识别历史</h2>
          {history}
        </div>
        <SaveSampleDialog
          open={saveOpen}
          onOpenChange={setSaveOpen}
          task={task}
          onSaved={(sampleId) => {
            setSavedSampleId(sampleId)
            setRefreshToken((value) => value + 1)
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          {isAudio ? <AudioLines className="size-5" /> : <Play className="size-5" />}
          {isAudio ? '知音辨识' : '识图识别'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isAudio
            ? '上传鸟类或野生动物音频，播放试听并发起声纹辨识；结果可转存为音频样本。'
            : '支持动物、植物、个体比对与无人机计数四类识别；识别结果转存后才进入样本库。'}
        </p>
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="space-y-4">
          {workbench}
          {result}
        </div>
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">识别历史</h2>
          {history}
        </div>
      </div>

      <SaveSampleDialog
        open={saveOpen}
        onOpenChange={setSaveOpen}
        task={task}
        onSaved={(sampleId) => {
          setSavedSampleId(sampleId)
          setRefreshToken((value) => value + 1)
        }}
      />
    </div>
  )
}
