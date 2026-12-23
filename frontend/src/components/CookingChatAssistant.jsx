import { useEffect, useRef, useState } from 'react'
import {
  askCookingAssistant,
  isChatApiConfigured,
} from '../services/cookingAssistantService'
import Button from './Button'
import {
  AlertCircleIcon,
  AssistantIcon,
  SendIcon,
  SparklesIcon,
  TrashIcon,
} from './Icons'

const SUGGESTED_QUESTIONS_WITH_RECIPE = [
  'How do I know when this step is complete?',
  'What ingredients am I missing for this recipe?',
  'Can I make this recipe less spicy?',
  'How can I adjust the recipe for more people?',
]

const SUGGESTED_QUESTIONS_PANTRY = [
  'What can I cook with what I have?',
  'Suggest something using potatoes and cheese.',
  'Can I make something without onions?',
  'What can I prepare in 20 minutes?',
]

function createWelcomeMessage(recipeTitle, pantryCount, apiConfigured) {
  if (apiConfigured) {
    return {
      id: `msg_welcome_${recipeTitle || 'pantry'}`,
      role: 'assistant',
      source: 'api',
      text: recipeTitle
        ? `Hi! I’m ready to help while you cook ${recipeTitle} (with ${pantryCount} pantry items in view).`
        : `Hi! I can help you decide what to cook using the ${pantryCount} ingredients currently in your pantry.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
  }
  return {
    id: `msg_welcome_${recipeTitle || 'pantry'}`,
    role: 'assistant',
    source: 'demo',
    text: recipeTitle
      ? `Demo mode active. While you cook ${recipeTitle}, I have ${pantryCount} pantry items in context. Ask about step completion, missing items, spice level, or substitutions.`
      : `Demo mode active. I can see ${pantryCount} items in your YumAi pantry—ask "What can I cook with what I have?" or tap a quick prompt below.`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  }
}

/**
 * "Ask Your Cooking Assistant" pantry-aware conversational panel.
 */
function CookingChatAssistant({
  recipe = null,
  currentStepIndex = 0,
  servings = 2,
  scaledIngredients = [],
  pantryIngredients = [],
  preferences = {},
}) {
  const apiConfigured = isChatApiConfigured()
  const [messages, setMessages] = useState(() => [
    createWelcomeMessage(recipe?.title || '', pantryIngredients.length, apiConfigured),
  ])
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, isSending])

  async function submitQuestion(text) {
    const trimmed = String(text || '').trim()
    if (!trimmed || isSending) return

    setError('')
    const userMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsSending(true)

    try {
      const response = await askCookingAssistant({
        message: trimmed,
        recipe,
        currentStepIndex,
        servings,
        scaledIngredients,
        pantryIngredients,
        preferences,
      })

      setMessages((prev) => [
        ...prev,
        {
          id: `asst_${Date.now()}`,
          role: 'assistant',
          source: response.source || 'demo',
          text: response.reply,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ])
    } catch (err) {
      setError(
        err?.message || 'Unable to get a response right now. Please try again.',
      )
    } finally {
      setIsSending(false)
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault()
    submitQuestion(input)
  }

  function handleClearChat() {
    setError('')
    setMessages([
      createWelcomeMessage(recipe?.title || '', pantryIngredients.length, apiConfigured),
    ])
  }

  const suggestedQuestions = recipe
    ? SUGGESTED_QUESTIONS_WITH_RECIPE
    : SUGGESTED_QUESTIONS_PANTRY

  return (
    <section
      aria-labelledby="cooking-chat-heading"
      className="flex flex-col rounded-3xl border border-sand bg-white p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand/70 pb-4">
        <div>
          <h2
            id="cooking-chat-heading"
            className="inline-flex items-center gap-2 text-lg font-bold text-ink"
          >
            <AssistantIcon className="h-5 w-5 text-sage" />
            <span>Ask Your Cooking Assistant</span>
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {recipe ? (
              <>
                Cooking <span className="font-semibold text-ink">{recipe.title}</span> ·{' '}
              </>
            ) : null}
            Using <span className="font-semibold text-ink">{pantryIngredients.length}</span>{' '}
            pantry items as context.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!apiConfigured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-apricot/25 bg-apricot-light px-2.5 py-0.5 text-[10.5px] font-semibold text-apricot-dark">
              <SparklesIcon className="h-3 w-3" />
              Demo Mode · Sample Replies
            </span>
          )}
          <button
            type="button"
            onClick={handleClearChat}
            aria-label="Clear chat history"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-ink-subtle transition-colors hover:bg-cream-dark hover:text-ink cursor-pointer"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Starter prompt chips */}
      <div className="mt-3.5 flex flex-wrap gap-1.5">
        {suggestedQuestions.map((question) => (
          <button
            key={question}
            type="button"
            disabled={isSending}
            onClick={() => submitQuestion(question)}
            className="rounded-full border border-sand bg-cream/65 px-3 py-1.5 text-left text-[11.5px] font-medium text-ink-muted transition-colors hover:border-sage/50 hover:bg-sage-light/45 hover:text-sage-dark disabled:opacity-50 cursor-pointer"
          >
            {question}
          </button>
        ))}
      </div>

      {/* Message thread */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Cooking assistant conversation"
        className="mt-4 max-h-80 min-h-[200px] space-y-3 overflow-y-auto rounded-2xl border border-sand/70 bg-cream/45 p-4"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user'
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={[
                  'max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs sm:max-w-[82%]',
                  isUser
                    ? 'rounded-br-md bg-sage text-white'
                    : 'rounded-bl-md border border-sand/80 bg-white text-ink',
                ].join(' ')}
              >
                <p>{msg.text}</p>
              </div>
              <span className="mt-1 px-1 text-[10px] font-medium text-ink-subtle">
                {isUser
                  ? `You · ${msg.timestamp}`
                  : `${msg.source === 'api' ? 'AI Assistant' : 'Sample Assistant'} · ${msg.timestamp}`}
              </span>
            </div>
          )
        })}

        {isSending && (
          <div className="flex items-start">
            <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-sand/80 bg-white px-4 py-3 shadow-xs">
              <span className="h-2 w-2 rounded-full bg-sage/60 animate-bounce" />
              <span
                className="h-2 w-2 rounded-full bg-sage/60 animate-bounce"
                style={{ animationDelay: '120ms' }}
              />
              <span
                className="h-2 w-2 rounded-full bg-sage/60 animate-bounce"
                style={{ animationDelay: '240ms' }}
              />
              <span className="ml-1.5 text-xs text-ink-subtle">Thinking...</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="mt-3 flex items-center gap-2 rounded-xl border border-danger/25 bg-danger-light px-3.5 py-2.5 text-xs font-medium text-danger"
        >
          <AlertCircleIcon className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleFormSubmit} className="mt-3.5 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about timing, swaps, spice level, or servings..."
          aria-label="Ask your cooking assistant a question"
          className="min-w-0 flex-1 rounded-xl border border-sand bg-cream/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15"
        />
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={!input.trim() || isSending}
        >
          <SendIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </Button>
      </form>

      {!apiConfigured && (
        <p className="mt-2.5 text-[11px] text-ink-subtle">
          Responses above are pre-written demonstration hints—not live AI output—until
          the Flask chatbot endpoint is integrated.
        </p>
      )}
    </section>
  )
}

export default CookingChatAssistant
