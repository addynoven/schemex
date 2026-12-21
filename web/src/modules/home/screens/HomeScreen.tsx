'use client'

import { useEffect, useState } from 'react'
import { Brain } from 'lucide-react'
import { ChatWelcomeHero, ChatMessageList, ChatComposer } from '../components'
import { useChat } from '../hooks'
import { useChatStore } from '../store'
import { DevErrorModal } from '@/core/components/DevErrorModal'
import { MemoryEnginePanel } from '@/components/MemoryEnginePanel'
import { AppLayout } from '@/components/layout/AppLayout'
import { PaintedCanvas } from '@/core/art'

export function HomeScreen({ initialSessionId }: { initialSessionId?: number | string } = {}) {
  const {
    currentSessionId,
    messages,
    streamBuffer,
    streamCitations,
    isStreaming,
    isServiceBlocked,
    serviceErrorMessage,
    userName,
    selectSession,
    sendQuery,
    resetServiceBlock,
  } = useChat(initialSessionId)

  const { isMemoryInspectorOpen, activeMemoryTrace, activePromptSnippet, openMemoryInspector, closeMemoryInspector } =
    useChatStore()
  const [input, setInput] = useState('')

  // A question typed on the landing page before sign-in waits in the composer.
  useEffect(() => {
    try {
      const pending = sessionStorage.getItem('schemex_pending_question')
      if (pending) {
        sessionStorage.removeItem('schemex_pending_question')
        setInput(pending)
      }
    } catch {}
  }, [])

  function handleSend(text?: string) {
    const query = text || input
    if (query.trim()) {
      sendQuery(query)
      setInput('')
    }
  }

  const isEmpty = messages.length === 0 && !streamBuffer
  // Only real traces from the server; no made-up fallback.
  const latestTrace = activeMemoryTrace || [...messages].reverse().find((m) => m.memory_trace)?.memory_trace || null

  const composer = (
    <ChatComposer
      input={input}
      setInput={setInput}
      onSend={handleSend}
      isStreaming={isStreaming}
      isServiceBlocked={isServiceBlocked}
      serviceErrorMessage={serviceErrorMessage}
      onResetServiceBlock={resetServiceBlock}
      autoFocus={isEmpty}
    />
  )

  return (
    <AppLayout
      currentSessionId={currentSessionId}
      onSelectSession={(id) => selectSession(id)}
      onNewSession={() => selectSession(0)}
    >
      {isEmpty ? (
        <div className="relative min-h-full flex flex-col">
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pt-6 pb-40">
            <ChatWelcomeHero userName={userName} onSelectSuggestion={(q) => handleSend(q)}>
              {composer}
            </ChatWelcomeHero>
          </div>
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[150px] [mask-image:linear-gradient(180deg,transparent,#000_60%)]"
            aria-hidden="true"
          >
            <PaintedCanvas className="w-full h-full block" seed={31} figures={false} dot={2.8} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col h-full">
          {latestTrace && (
            <div className="absolute right-4 top-2 z-10">
              <button
                type="button"
                onClick={() => openMemoryInspector(null)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[9px] bg-surface border border-line text-xs text-ink-2 hover:text-ink transition-colors"
                title="See what the advisor used to answer"
              >
                <Brain className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">How it answered</span>
              </button>
            </div>
          )}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 scrollbar-none">
            <div className="max-w-3xl mx-auto">
              <ChatMessageList
                messages={messages}
                streamBuffer={streamBuffer}
                streamCitations={streamCitations}
                isStreaming={isStreaming}
              />
            </div>
          </div>
          <div className="px-4 sm:px-6 pb-4 pt-2 shrink-0 bg-gradient-to-t from-paper via-paper to-transparent">
            <div className="max-w-3xl mx-auto">{composer}</div>
          </div>
        </div>
      )}

      <MemoryEnginePanel
        isOpen={isMemoryInspectorOpen && !!latestTrace}
        onClose={closeMemoryInspector}
        memoryTrace={latestTrace}
        activeMessageSnippet={activePromptSnippet || undefined}
      />
      <DevErrorModal />
    </AppLayout>
  )
}
