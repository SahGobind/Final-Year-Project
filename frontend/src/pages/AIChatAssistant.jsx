import { useMemo, useState, useEffect } from 'react'
import {
	chatWithAIAssistant,
	createChatConversation,
	listChatConversations,
	getChatConversation,
	updateChatConversation,
	deleteChatConversation,
	addChatMessage,
} from '../services/api'
import { getCurrentUser } from '../services/auth'

function AIChatAssistant({ onNavigate }) {
	const currentUser = getCurrentUser()
	const [conversations, setConversations] = useState([])
	const [selectedConversationId, setSelectedConversationId] = useState(null)
	const [messages, setMessages] = useState([
		{
			role: 'assistant',
			content: 'Hi, I am your AI career assistant. Ask about resumes, interviews, job search, or growth planning.',
		},
	])
	const [input, setInput] = useState('')
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')
	const [showSidebar, setShowSidebar] = useState(true)
	const [editingTitle, setEditingTitle] = useState(null)
	const [newTitle, setNewTitle] = useState('')

	const normalizeAssistantReply = (text) => {
		return (text || '')
			.replace(/\*\*/g, '')
			.replace(/__/g, '')
			.trim()
	}

	const canSend = useMemo(() => input.trim().length > 0 && !loading, [input, loading])

	useEffect(() => {
		loadConversations()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	const loadConversations = async () => {
		try {
			const result = await listChatConversations(currentUser?.id)
			setConversations(result?.conversations || [])
		} catch {
			console.warn('Failed to load conversations')
		}
	}

	const loadConversation = async (conversationId) => {
		try {
			const conversation = await getChatConversation(conversationId)
			setSelectedConversationId(conversationId)
			const loadedMessages = (conversation?.messages || []).map((msg) => ({
				role: msg.role,
				content: msg.content,
			}))
			if (loadedMessages.length === 0) {
				loadedMessages.push({
					role: 'assistant',
					content: 'Conversation loaded. How can I help you today?',
				})
			}
			setMessages(loadedMessages)
			setError('')
		} catch {
			setError('Failed to load conversation')
		}
	}

	const handleNewConversation = async () => {
		try {
			const newConversation = await createChatConversation('New Chat', currentUser?.id)
			setConversations((prev) => [newConversation, ...prev])
			setSelectedConversationId(newConversation.id)
			setMessages([
				{
					role: 'assistant',
					content: 'Hi, I am your AI career assistant. Ask about resumes, interviews, job search, or growth planning.',
				},
			])
			setError('')
		} catch {
			setError('Failed to create new conversation')
		}
	}

	const handleDeleteConversation = async (conversationId) => {
		try {
			await deleteChatConversation(conversationId)
			setConversations((prev) => prev.filter((c) => c.id !== conversationId))
			if (selectedConversationId === conversationId) {
				setSelectedConversationId(null)
				setMessages([
					{
						role: 'assistant',
						content: 'Hi, I am your AI career assistant. Ask about resumes, interviews, job search, or growth planning.',
					},
				])
			}
		} catch {
			setError('Failed to delete conversation')
		}
	}

	const handleRenameConversation = async (conversationId) => {
		if (!newTitle.trim()) return

		try {
			const updated = await updateChatConversation(conversationId, newTitle)
			setConversations((prev) =>
				prev.map((c) => (c.id === conversationId ? { ...c, title: updated.title } : c))
			)
			setEditingTitle(null)
			setNewTitle('')
		} catch {
			setError('Failed to rename conversation')
		}
	}

	const handleSend = async () => {
		const userMessage = input.trim()
		if (!userMessage || loading) {
			return
		}

		setError('')
		setInput('')
		const nextMessages = [...messages, { role: 'user', content: userMessage }]
		setMessages(nextMessages)
		setLoading(true)

		try {
			// Try to save message to backend if conversation exists
			if (selectedConversationId) {
				try {
					await addChatMessage(selectedConversationId, 'user', userMessage)
				} catch {
					console.warn('Failed to save user message to backend')
				}
			}

			const result = await chatWithAIAssistant(userMessage, nextMessages)
			const reply = normalizeAssistantReply((result?.reply || '').trim())
			const assistantMessage = {
				role: 'assistant',
				content: reply || 'I could not generate a response right now. Please try again.',
			}
			setMessages((prev) => [...prev, assistantMessage])

			// Save assistant message to backend if conversation exists
			if (selectedConversationId) {
				try {
					await addChatMessage(selectedConversationId, 'assistant', assistantMessage.content)
				} catch {
					console.warn('Failed to save assistant message to backend')
				}
			}
		} catch (requestError) {
			const detail = requestError?.response?.data?.detail || 'Unable to reach AI chat service right now.'
			setError(detail)
			setMessages((prev) => [
				...prev,
				{
					role: 'assistant',
					content: 'I am temporarily unavailable. Please try again in a moment.',
				},
			])
		} finally {
			setLoading(false)
		}
	}

	return (
		<main className="flex h-screen bg-[radial-gradient(circle_at_10%_10%,_#ecfeff_0%,_#f8fafc_45%,_#fff7ed_100%)]">
			{/* Sidebar */}
			<aside
				className={`flex flex-col border-r border-slate-200 bg-white transition-all ${
					showSidebar ? 'w-64' : 'w-0'
				} overflow-hidden shadow-sm`}
			>
				<div className="border-b border-slate-200 p-4">
					<button
						type="button"
						onClick={handleNewConversation}
						className="w-full rounded-lg bg-gradient-to-r from-cyan-600 to-teal-500 px-3 py-2 text-sm font-semibold text-white transition hover:brightness-105"
					>
						+ New Chat
					</button>
				</div>

				<div className="flex-1 overflow-y-auto p-2">
					{conversations.map((conv) => (
						<div
							key={conv.id}
							className={`rounded-lg p-3 mb-2 cursor-pointer transition ${
								selectedConversationId === conv.id
									? 'bg-cyan-100 border border-cyan-300'
									: 'hover:bg-slate-100 border border-transparent'
							}`}
							onClick={() => loadConversation(conv.id)}
						>
							{editingTitle === conv.id ? (
								<input
									type="text"
									value={newTitle}
									onChange={(e) => setNewTitle(e.target.value)}
									onBlur={() => handleRenameConversation(conv.id)}
									onKeyDown={(e) => {
										if (e.key === 'Enter') handleRenameConversation(conv.id)
										if (e.key === 'Escape') setEditingTitle(null)
									}}
									autoFocus
									className="w-full rounded px-2 py-1 text-sm border border-slate-300"
								/>
							) : (
								<div className="flex items-start justify-between gap-2">
									<p className="flex-1 truncate text-sm font-medium text-slate-900">{conv.title}</p>
									<div className="flex gap-1 opacity-0 group-hover:opacity-100">
										<button
											type="button"
											onClick={(e) => {
												e.stopPropagation()
												setEditingTitle(conv.id)
												setNewTitle(conv.title)
											}}
											className="rounded px-1 py-0.5 text-xs text-slate-600 hover:bg-slate-200"
										>
											✎
										</button>
										<button
											type="button"
											onClick={(e) => {
												e.stopPropagation()
												handleDeleteConversation(conv.id)
											}}
											className="rounded px-1 py-0.5 text-xs text-rose-600 hover:bg-rose-100"
										>
											✕
										</button>
									</div>
								</div>
							)}
							<p className="text-xs text-slate-500 mt-1">
								{new Date(conv.updated_at).toLocaleDateString()}
							</p>
						</div>
					))}
				</div>
			</aside>

			{/* Main Chat Area */}
			<div className="flex-1 flex flex-col">
				<header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
					<div className="flex items-center gap-4">
						<button
							type="button"
							onClick={() => setShowSidebar(!showSidebar)}
							className="rounded-lg p-2 hover:bg-slate-100"
						>
							{showSidebar ? '◀' : '▶'}
						</button>
						<div>
							<p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">AI Assistant</p>
							<h1 className="text-2xl font-semibold text-slate-900">Career Chat</h1>
						</div>
					</div>
					<button
						type="button"
						onClick={() => onNavigate?.('all-tools')}
						className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
					>
						Back
					</button>
				</header>

				<section className="flex-1 flex flex-col px-4 py-6 sm:px-8">
					<div className="max-h-full flex-1 space-y-3 overflow-y-auto rounded-2xl bg-slate-50 p-4">
						{messages.map((msg, idx) => (
							<div
								key={`${msg.role}-${idx}`}
								className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
									msg.role === 'user'
										? 'ml-auto bg-gradient-to-r from-cyan-600 to-teal-500 text-white'
										: 'mr-auto border border-slate-200 bg-white text-slate-800 whitespace-pre-wrap'
								}`}
							>
								{msg.content}
							</div>
						))}
						{loading ? (
							<div className="mr-auto inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
								<span className="h-2 w-2 animate-pulse rounded-full bg-cyan-500" />
								Thinking...
							</div>
						) : null}
					</div>

					{error ? <p className="mt-3 text-sm font-medium text-rose-600">{error}</p> : null}

					<div className="mt-4 flex flex-col gap-3 sm:flex-row">
						<textarea
							value={input}
							onChange={(event) => setInput(event.target.value)}
							onKeyDown={(event) => {
								if (event.key === 'Enter' && !event.shiftKey) {
									event.preventDefault()
									if (canSend) {
										handleSend()
									}
								}
							}}
							rows={3}
							placeholder="Ask anything like: Improve this resume bullet for product manager role..."
							className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none ring-cyan-200 transition focus:border-cyan-500 focus:bg-white focus:ring-4"
						/>
						<button
							type="button"
							onClick={handleSend}
							disabled={!canSend}
							className="rounded-2xl bg-gradient-to-r from-cyan-600 to-teal-500 px-6 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
						>
							Send
						</button>
					</div>
				</section>
			</div>
		</main>
	)
}

export default AIChatAssistant

