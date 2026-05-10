import { useEffect, useState } from 'react'
import { chatWithAIAssistant } from '../services/api'

const quickPrompts = [
	'How to improve ATS score?',
	'How to use Resume Studio?',
	'Best workflow for job apply?',
]

function AIButton({ onNavigate }) {
	const [open, setOpen] = useState(false)
	const [loading, setLoading] = useState(false)
	const [messages, setMessages] = useState([
		{ role: 'assistant', content: 'Hi! Welcome. I will assist you here today.' },
		{ role: 'assistant', content: 'How can I help you today?' },
	])
	const [input, setInput] = useState('')

	useEffect(() => {
		if (!open) {
			return
		}

		let timeoutId
		const inactivityMs = 30000
		const activityEvents = ['mousedown', 'keydown', 'touchstart']

		const resetInactivityTimer = () => {
			clearTimeout(timeoutId)
			timeoutId = setTimeout(() => {
				setOpen(false)
			}, inactivityMs)
		}

		resetInactivityTimer()
		activityEvents.forEach((eventName) => {
			window.addEventListener(eventName, resetInactivityTimer)
		})

		return () => {
			clearTimeout(timeoutId)
			activityEvents.forEach((eventName) => {
				window.removeEventListener(eventName, resetInactivityTimer)
			})
		}
	}, [open])

	const sendMessage = async (rawText) => {
		const text = (rawText || '').trim()
		if (!text || loading) {
			return
		}

		const history = [...messages, { role: 'user', content: text }]
		setMessages(history)
		setInput('')
		setLoading(true)

		try {
			const result = await chatWithAIAssistant(text, history)
			setMessages((prev) => [
				...prev,
				{ role: 'assistant', content: result?.reply || 'Please try again in a moment.' },
			])
		} catch {
			setMessages((prev) => [
				...prev,
				{ role: 'assistant', content: 'Assistant is unavailable right now. Please try again.' },
			])
		} finally {
			setLoading(false)
		}
	}

	if (!open) {
		return (
			<button
				type="button"
				onClick={() => setOpen(true)}
				className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 text-2xl text-white shadow-[0_16px_28px_-12px_rgba(37,99,235,0.65)]"
				aria-label="Open AI chat assistant"
			>
				💬
			</button>
		)
	}

	return (
		<div className="fixed bottom-5 right-5 z-40 w-[330px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_42px_-22px_rgba(15,23,42,0.55)]">
			<div className="flex items-center justify-between bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3 text-white">
				<div className="flex items-center gap-2">
					<span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-sm">🤖</span>
					<p className="text-sm font-semibold">AI Assistant</p>
				</div>
				<button
					type="button"
					onClick={() => setOpen(false)}
					className="rounded p-1 text-white/90 transition hover:bg-white/10"
					aria-label="Close chat assistant"
				>
					x
				</button>
			</div>

			<div className="h-[260px] space-y-2 overflow-y-auto bg-slate-50 px-3 py-3">
				{messages.map((msg, idx) => (
					<div
						key={`${msg.role}-${idx}`}
						className={`max-w-[86%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
							msg.role === 'user'
								? 'ml-auto bg-blue-600 text-white'
								: 'bg-white text-slate-700'
						}`}
					>
						{msg.content}
					</div>
				))}
				{loading ? <p className="text-xs text-slate-500">Thinking...</p> : null}
			</div>

			<div className="border-t border-slate-200 bg-white px-3 py-3">
				<div className="mb-2 flex flex-wrap gap-2">
					{quickPrompts.map((prompt) => (
						<button
							key={prompt}
							type="button"
							onClick={() => sendMessage(prompt)}
							className="rounded-full border border-blue-200 px-2.5 py-1 text-[11px] font-medium text-blue-700 transition hover:bg-blue-50"
						>
							{prompt}
						</button>
					))}
					<button
						type="button"
						onClick={() => onNavigate?.('ai-chat-assistant')}
						className="rounded-full border border-cyan-300 px-2.5 py-1 text-[11px] font-semibold text-cyan-700 transition hover:bg-cyan-50"
					>
						Open full chat
					</button>
				</div>

				<div className="flex items-center gap-2">
					<input
						type="text"
						value={input}
						onChange={(event) => setInput(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === 'Enter') {
								sendMessage(input)
							}
						}}
						placeholder="Type your question..."
						className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700 outline-none focus:border-blue-500"
					/>
					<button
						type="button"
						onClick={() => sendMessage(input)}
						disabled={!input.trim() || loading}
						className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
					>
						Send
					</button>
				</div>
			</div>
		</div>
	)
}

export default AIButton
