'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Send, Loader2 } from 'lucide-react'

// Agent Configuration
const AGENT_ID = '695ae0c36363be71980ed679'

// Types
interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

// ChatMessage Component
function ChatMessage({ message }: { message: Message }) {
  const [showTime, setShowTime] = useState(false)
  const isUser = message.role === 'user'

  const getRelativeTime = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins === 0) return 'just now'
    if (diffMins < 60) return `${diffMins}m ago`

    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours}h ago`

    const diffDays = Math.floor(diffHours / 24)
    return `${diffDays}d ago`
  }

  return (
    <div
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
      onMouseEnter={() => setShowTime(true)}
      onMouseLeave={() => setShowTime(false)}
    >
      <div
        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
          isUser
            ? 'bg-blue-500 text-white rounded-br-none'
            : 'bg-gray-200 text-gray-900 rounded-bl-none'
        }`}
      >
        <p className="text-sm md:text-base break-words">{message.content}</p>
        {showTime && (
          <p className={`text-xs mt-1 ${isUser ? 'text-blue-100' : 'text-gray-500'}`}>
            {getRelativeTime(message.timestamp)}
          </p>
        )}
      </div>
    </div>
  )
}

// TypingIndicator Component
function TypingIndicator() {
  return (
    <div className="flex justify-start mb-4">
      <div className="bg-gray-200 text-gray-900 rounded-lg rounded-bl-none px-4 py-2">
        <div className="flex space-x-2">
          <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-gray-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}

// WelcomeCard Component
function WelcomeCard({ onSampleQuestionClick }: { onSampleQuestionClick: (question: string) => void }) {
  const sampleQuestions = [
    "What are Aman's technical skills?",
    "Tell me about work experience",
    "What projects has he built?",
    "What's his educational background?"
  ]

  return (
    <div className="flex items-center justify-center h-full">
      <Card className="w-full max-w-2xl p-8 bg-white shadow-lg">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Welcome!</h2>
          <p className="text-gray-600 text-lg mb-8">
            Ask me anything about Aman's resume.
          </p>

          <div className="space-y-3">
            <p className="text-sm text-gray-500 mb-4">Try asking one of these questions:</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sampleQuestions.map((question) => (
                <button
                  key={question}
                  onClick={() => onSampleQuestionClick(question)}
                  className="p-3 text-left text-sm text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

// ChatContainer Component
function ChatContainer({ messages, isLoading }: { messages: Message[]; isLoading: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isLoading])

  return (
    <div
      ref={scrollRef}
      className="flex-1 overflow-y-auto p-4 md:p-6 bg-gray-50"
    >
      {messages.map((message) => (
        <ChatMessage key={message.id} message={message} />
      ))}
      {isLoading && <TypingIndicator />}
    </div>
  )
}

// Main Chat Page Component
export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const addMessage = (role: 'user' | 'assistant', content: string) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      role,
      content,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, newMessage])
  }

  const handleSendMessage = async () => {
    if (!input.trim()) return

    const userMessage = input.trim()
    setInput('')
    setError(null)
    addMessage('user', userMessage)
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          agent_id: AGENT_ID
        })
      })

      const data = await response.json()

      if (data.success) {
        addMessage('assistant', data.message)
      } else {
        setError(data.error || 'Failed to get response from the assistant.')
        addMessage('assistant', 'Sorry, I encountered an error. Please try again.')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Network error'
      setError(errorMessage)
      addMessage('assistant', 'Sorry, I encountered a connection error. Please try again.')
    } finally {
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleSampleQuestion = (question: string) => {
    setInput(question)
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const showWelcome = messages.length === 0

  return (
    <div className="h-screen flex flex-col bg-white">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 to-blue-500 text-white px-4 md:px-6 py-4 md:py-6 shadow-lg">
        <h1 className="text-2xl md:text-3xl font-bold">Resume Assistant</h1>
        <p className="text-blue-100 text-sm md:text-base mt-1">Ask questions about Aman Bucha's background</p>
      </header>

      {/* Chat Area */}
      {showWelcome ? (
        <WelcomeCard onSampleQuestionClick={handleSampleQuestion} />
      ) : (
        <ChatContainer messages={messages} isLoading={isLoading} />
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm mx-4 rounded-lg mb-2">
          {error}
        </div>
      )}

      {/* Input Area */}
      <div className="border-t border-gray-200 bg-white p-4 md:p-6">
        <div className="flex gap-3 max-w-4xl mx-auto">
          <Input
            ref={inputRef}
            type="text"
            placeholder="Ask about the resume..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <Button
            onClick={handleSendMessage}
            disabled={!input.trim() || isLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
