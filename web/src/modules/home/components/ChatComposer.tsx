'use client'

import React, { useRef, useEffect } from 'react'
import {
  ArrowUp,
  Loader2,
  Mic,
  MicOff,
  Plus,
  AlertTriangle,
  RotateCcw,
  Terminal,
} from 'lucide-react'
import { useDevErrorStore } from '@/core/errors/devErrorStore'

interface ChatComposerProps {
  input: string
  setInput: (val: string | ((prev: string) => string)) => void
  onSend: (text?: string) => void
  isStreaming: boolean
  isDictating?: boolean
  isServiceBlocked?: boolean
  serviceErrorMessage?: string | null
  onResetServiceBlock?: () => void
  onToggleDictation?: () => void
  placeholder?: string
  citizenState?: string
  autoFocus?: boolean
  className?: string
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  input,
  setInput,
  onSend,
  isStreaming,
  isDictating = false,
  isServiceBlocked = false,
  serviceErrorMessage,
  onResetServiceBlock,
  onToggleDictation,
  placeholder = 'Ask anything, in English or Hindi…',
  citizenState = 'India',
  autoFocus = false,
  className = '',
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { openDevError } = useDevErrorStore()

  // Native Browser Web Speech API (Client-side STT)
  const [isSpeechSupported, setIsSpeechSupported] = React.useState(false)
  const [isListening, setIsListening] = React.useState(false)
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      if (SpeechRecognition) {
        setIsSpeechSupported(true)
        try {
          const recognition = new SpeechRecognition()
          recognition.continuous = true
          recognition.interimResults = true
          recognition.lang = 'hi-IN'

          recognition.onresult = (event: any) => {
            let transcript = ''
            for (let i = event.resultIndex; i < event.results.length; i++) {
              transcript += event.results[i][0].transcript
            }
            if (transcript.trim()) {
              setInput(transcript.trim())
            }
          }

          recognition.onerror = (event: any) => {
            console.warn('Speech recognition error:', event.error)
            setIsListening(false)
          }

          recognition.onend = () => {
            setIsListening(false)
          }

          recognitionRef.current = recognition
        } catch (err) {
          console.warn('Speech recognition initialization failed:', err)
          setIsSpeechSupported(false)
        }
      }
    }
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {
          // ignore
        }
      }
    }
  }, [setInput])

  const handleToggleDictation = () => {
    if (onToggleDictation) {
      onToggleDictation()
      return
    }
    if (!recognitionRef.current) return
    if (isListening) {
      try {
        recognitionRef.current.stop()
      } catch {
        // ignore
      }
      setIsListening(false)
    } else {
      try {
        recognitionRef.current.start()
        setIsListening(true)
      } catch (err) {
        console.warn('Could not start speech recognition:', err)
      }
    }
  }

  const activeDictating = isDictating || isListening

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`
    }
  }, [input])

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [autoFocus])

  const handleSendAction = () => {
    if (isServiceBlocked && onResetServiceBlock) {
      onResetServiceBlock()
    }
    onSend()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (input.trim() && !isStreaming) {
        handleSendAction()
      }
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (isServiceBlocked && onResetServiceBlock) {
      onResetServiceBlock()
    }
    setInput(e.target.value)
  }

  const hasContent = Boolean(input && input.trim().length > 0)
  const canSend = hasContent && !isStreaming

  return (
    <div className={`w-full ${className} font-sans`}>
      {/* Service Block / Rate Limit Alert Banner */}
      {isServiceBlocked && (
        <div role="alert" className="mb-2 p-2.5 rounded-xl bg-sari/[0.07] border border-sari/20 text-sari text-xs flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span className="font-medium">
              {serviceErrorMessage || 'The advisor is busy right now. Please try again in a moment.'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {process.env.NODE_ENV !== 'production' && <button
              type="button"
              onClick={() =>
                openDevError({
                  title: 'AI Service Rate Limit (HTTP 429)',
                  errorCode: 'AI_RATE_LIMIT_EXCEEDED',
                  httpStatus: 429,
                  origin: 'Backend API',
                  endpoint: '/chat/sessions/messages',
                  message: serviceErrorMessage || 'Upstream LLM Provider quota exhausted.',
                  solution: 'Set LLM_PROVIDER=agy in backend/.env to use local CLI without external rate limits.',
                  timestamp: new Date().toISOString(),
                })
              }
              className="px-2 py-0.5 rounded-lg bg-sari/10 hover:bg-sari/25 text-sari text-[11px] font-semibold flex items-center gap-1 border border-sari/25 transition-colors cursor-pointer"
            >
              <Terminal className="h-3 w-3" />
              <span>Diagnostics</span>
            </button>}
            {onResetServiceBlock && (
              <button
                type="button"
                onClick={onResetServiceBlock}
                className="px-2 py-0.5 rounded-lg bg-paper-3 hover:bg-paper-2 text-ink text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                title="Reset lock and try sending again"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Retry</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="rounded-[14px] bg-surface border border-line px-3.5 pt-3.5 pb-3 shadow-[0_12px_30px_-18px_rgb(31_38_34/0.25)] transition-[border-color,box-shadow] duration-150 focus-within:border-ink/20 focus-within:shadow-[0_0_0_4px_rgb(233_169_68/0.14),0_12px_30px_-18px_rgb(31_38_34/0.25)]">
        <textarea
          ref={textareaRef}
          rows={2}
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={isStreaming}
          aria-label="Ask the advisor"
          className="w-full min-h-[52px] max-h-40 bg-transparent border-0 resize-none text-[14.5px] leading-relaxed text-ink placeholder:text-ink-3 outline-none disabled:opacity-60"
        />
        <div className="flex items-center gap-1.5 mt-1">
          <a
            href="/vault"
            className="h-8 w-8 grid place-items-center rounded-[9px] border border-line text-ink-2 hover:text-ink hover:bg-paper-2 transition-colors"
            title="Add a document to your vault"
            aria-label="Add a document to your vault"
          >
            <Plus className="h-4 w-4" />
          </a>
          <span className="flex-1" />
          {(isSpeechSupported || onToggleDictation) && (
            <button
              type="button"
              onClick={handleToggleDictation}
              aria-pressed={activeDictating}
              className={`h-8 w-8 grid place-items-center rounded-[9px] border transition-colors ${
                activeDictating ? 'bg-sari text-white border-sari animate-pulse' : 'border-line text-ink-2 hover:text-ink hover:bg-paper-2'
              }`}
              title={activeDictating ? 'Stop listening' : 'Speak (Hindi or English)'}
              aria-label={activeDictating ? 'Stop listening' : 'Speak your question'}
            >
              {activeDictating ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={handleSendAction}
            disabled={!canSend}
            className="h-8 w-8 grid place-items-center rounded-[9px] bg-deep text-white transition-[transform,opacity] active:scale-95 disabled:opacity-40"
            title={canSend ? 'Send' : 'Type a question to send'}
            aria-label="Send"
          >
            {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  )
}
