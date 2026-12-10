import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { askQuestion, listMessages, listSessions, transferToExpert } from '@/api/kgQa'
import { SimulationBadge } from '@/components/common'
import type { QaAnswer, QaMessage, QaSession } from '@/types/kgQa'

interface Props {
  mobile?: boolean
}

interface Bubble {
  id: string
  role: 'USER' | 'ASSISTANT' | 'TRANSFER'
  content: string
  answerMode?: string
  mock?: boolean
  refs?: QaMessage['refs']
  suggestions?: string[]
  /** 转专家时需要带上回答消息的 ID */
  answerMsgId?: number
  question?: string
}

/** 模拟/模板回答标识：复用 M1 的公共组件 SimulationBadge */
function AnswerModeBadge({ mode }: { mode?: string }) {
  if (mode === 'NO_MATCH') {
    return <SimulationBadge label="未命中知识库" detail="该问题超出当前知识范围" className="ml-2" />
  }
  return <SimulationBadge label="模拟模式 · 知识库检索" detail="模板回答，非大模型生成" className="ml-2" />
}

function parseSessionId(raw: string | null): number | null {
  const id = raw ? Number(raw) : NaN
  return Number.isInteger(id) && id > 0 ? id : null
}

/** 后端消息 → 聊天气泡，打开会话与深链进入共用 */
function toBubbles(messages: QaMessage[]): Bubble[] {
  const next: Bubble[] = []
  let lastQuestion = ''
  messages.forEach((m) => {
    if (m.role === 'USER') {
      lastQuestion = m.content
      next.push({ id: `h-${m.id}`, role: 'USER', content: m.content })
    } else if (m.role === 'ASSISTANT') {
      next.push({
        id: `h-${m.id}`,
        role: 'ASSISTANT',
        content: m.content,
        answerMode: m.answerMode ?? undefined,
        mock: m.mock,
        refs: m.refs,
        answerMsgId: m.id,
        question: lastQuestion,
      })
    } else {
      next.push({ id: `h-${m.id}`, role: 'TRANSFER', content: m.content })
    }
  })
  return next
}

/**
 * 知道问答页（M3）
 *
 * 回答带引用来源与模拟标识；点击“继续请教专家”弹出背景填写框。
 * 支持 /qa?sessionId= 深链进入历史会话。
 */
export default function QaChatPage({ mobile = false }: Props) {
  const [searchParams] = useSearchParams()
  /** 会话历史页通过 ?sessionId= 深链进入，作为初始会话 */
  const [initialSessionId] = useState(() => parseSessionId(searchParams.get('sessionId')))
  const [sessions, setSessions] = useState<QaSession[]>([])
  const [sessionId, setSessionId] = useState<number | null>(initialSessionId)
  const [bubbles, setBubbles] = useState<Bubble[]>([
    {
      id: 'welcome',
      role: 'ASSISTANT',
      content:
        '你好，我是森知「知道」助手。可以问我物种特征、拍摄录音规范、观察记录怎么提交、平台怎么用。\n回答来自平台知识库（模板生成），每条都会标注来源，可转交专家进一步解答。',
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [transferFor, setTransferFor] = useState<{ msgId: number; question: string } | null>(null)
  const [background, setBackground] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const scrollBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const refreshSessions = () => {
    listSessions()
      .then(setSessions)
      .catch(() => setSessions([]))
  }

  useEffect(() => {
    refreshSessions()
  }, [])

  useEffect(scrollBottom, [bubbles])

  const appendAnswer = (res: QaAnswer, question: string) => {
    setSessionId(res.sessionId)
    setBubbles((prev) => [
      ...prev,
      {
        id: `a-${res.answerMsgId}`,
        role: 'ASSISTANT',
        content: res.answer,
        answerMode: res.answerMode,
        mock: res.mock,
        refs: res.refs,
        suggestions: res.suggestions,
        answerMsgId: res.answerMsgId,
        question,
      },
    ])
    refreshSessions()
  }

  const send = async (text?: string) => {
    const question = (text ?? input).trim()
    if (!question || sending) return
    setInput('')
    setSending(true)
    setBubbles((prev) => [...prev, { id: `u-${Date.now()}`, role: 'USER', content: question }])
    try {
      const res = await askQuestion(question, sessionId)
      appendAnswer(res, question)
    } catch (e) {
      const msg = e instanceof Error ? e.message : '请求失败'
      setBubbles((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'ASSISTANT', content: `请求失败：${msg}`, answerMode: 'NO_MATCH' },
      ])
    } finally {
      setSending(false)
    }
  }

  const loadMessages = useCallback(async (id: number) => {
    try {
      setBubbles(toBubbles(await listMessages(id)))
    } catch {
      setBubbles([])
    }
  }, [])

  const openSession = (id: number) => {
    setSessionId(id)
    void loadMessages(id)
  }

  // 深链：URL 自带 sessionId 时补拉该会话消息（sessionId 已按 URL 初始化）
  useEffect(() => {
    if (initialSessionId == null) return
    // 放进微任务，避免在 effect 体内同步 setState（react-hooks/set-state-in-effect）
    queueMicrotask(() => void loadMessages(initialSessionId))
  }, [initialSessionId, loadMessages])

  const newSession = () => {
    setSessionId(null)
    setBubbles([
      { id: 'welcome', role: 'ASSISTANT', content: '新会话已开始，请输入你的问题。' },
    ])
  }

  const submitTransfer = async () => {
    if (!transferFor) return
    if (background.trim().length < 5) {
      alert('请补充至少 5 个字的观察背景')
      return
    }
    try {
      await transferToExpert(transferFor.msgId, background.trim())
      setBubbles((prev) => [
        ...prev,
        {
          id: `t-${Date.now()}`,
          role: 'TRANSFER',
          content: `已提交专家，专家答复会在此会话中给出。\n补充背景：${background.trim()}`,
        },
      ])
      setTransferFor(null)
      setBackground('')
    } catch (e) {
      alert(e instanceof Error ? e.message : '提交失败')
    }
  }

  return (
    <div className="flex h-screen">
      {/* 会话列表 */}
      {!mobile && (
        <aside className="w-60 shrink-0 overflow-y-auto border-r border-gray-200 bg-gray-50 p-3">
          <h2 className="mb-3 text-sm font-semibold text-gray-700">我的会话</h2>
          {sessions.map((s) => (
            <button
              key={s.id}
              className={`mb-1 block w-full truncate rounded px-2 py-2 text-left text-xs ${
                s.id === sessionId ? 'bg-emerald-50 text-[#2f7d5d]' : 'text-gray-600 hover:bg-gray-100'
              }`}
              onClick={() => openSession(s.id)}
            >
              {s.title}
            </button>
          ))}
          <button
            className="mt-2 w-full rounded border border-[#2f7d5d] p-2 text-xs text-[#2f7d5d]"
            onClick={newSession}
          >
            + 新会话
          </button>
          <Link
            className="mt-2 block w-full rounded p-2 text-center text-xs text-gray-500 underline"
            to="/qa/history"
          >
            会话历史 · 批量管理
          </Link>
        </aside>
      )}

      {/* 聊天区 */}
      <div className="flex flex-1 flex-col">
        {mobile && (
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2 text-xs">
            <span className="text-gray-500">我的会话</span>
            <Link className="text-[#2f7d5d] underline" to="/m/qa/history">
              会话历史
            </Link>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-6 py-6 md:px-16">
          {bubbles.map((b) => (
            <div
              key={b.id}
              className={`mb-4 flex ${b.role === 'USER' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[70%] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm leading-7 ${
                  b.role === 'USER'
                    ? 'bg-[#2f7d5d] text-white'
                    : b.role === 'TRANSFER'
                      ? 'bg-blue-50 text-blue-800'
                      : 'bg-gray-100 text-gray-800'
                }`}
              >
                {b.content}

                {b.role === 'ASSISTANT' && b.answerMsgId != null && (
                  <>
                    <div className="mt-2 text-xs text-gray-500">
                      <AnswerModeBadge mode={b.answerMode} />
                    </div>

                    {b.refs && b.refs.length > 0 && (
                      <div className="mt-2 text-xs">
                        <span className="text-gray-500">来源：</span>
                        {b.refs.map((r) => (
                          <a
                            key={`${r.refType}-${r.refId}`}
                            className="mr-3 text-[#2f7d5d] underline"
                            href={`#${r.refUrl ?? '/'}`}
                          >
                            {r.refTitle}
                          </a>
                        ))}
                      </div>
                    )}

                    {b.suggestions && b.suggestions.length > 0 && (
                      <div className="mt-2 text-xs">
                        <span className="text-gray-500">可以试试：</span>
                        {b.suggestions.map((s) => (
                          <button
                            key={s}
                            className="mr-2 text-[#2f7d5d] underline"
                            onClick={() => send(s)}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      className="mt-2 block text-xs text-gray-500 underline"
                      onClick={() =>
                        setTransferFor({ msgId: b.answerMsgId as number, question: b.question ?? '' })
                      }
                    >
                      继续请教专家 →
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* 输入区 */}
        <div className="flex gap-2 border-t border-gray-200 px-6 py-3 md:px-16">
          <input
            className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#2f7d5d]"
            placeholder="输入你的问题，例如：如何提交有效的野外观察记录？"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') send()
            }}
          />
          <button
            className="rounded-lg bg-[#2f7d5d] px-6 text-sm text-white disabled:bg-gray-300"
            disabled={sending}
            onClick={() => send()}
          >
            {sending ? '发送中' : '发送'}
          </button>
        </div>
      </div>

      {/* 转专家弹窗 */}
      {transferFor && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40">
          <div className="w-[460px] rounded-lg bg-white p-5">
            <h3 className="mb-2 text-base font-semibold">转交专家解答</h3>
            <p className="mb-2 text-xs text-gray-500">原问题：{transferFor.question}</p>
            <textarea
              className="h-24 w-full rounded border border-gray-300 p-2 text-sm"
              placeholder="补充观察背景：时间、地点、物种形态描述、已拍摄的照片等（至少 5 个字）"
              value={background}
              onChange={(e) => setBackground(e.target.value)}
            />
            <div className="mt-3 text-right">
              <button
                className="mr-2 rounded border border-gray-300 px-4 py-2 text-sm"
                onClick={() => setTransferFor(null)}
              >
                取消
              </button>
              <button
                className="rounded bg-[#2f7d5d] px-4 py-2 text-sm text-white"
                onClick={submitTransfer}
              >
                提交给专家
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
