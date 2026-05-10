import { useState } from 'react'

const interviewSessions = [
	{
		id: 1,
		company: 'Google',
		role: 'Software Engineer',
		date: '2024-01-15',
		duration: '45 min',
		score: 82,
		feedback: 'Strong technical foundation. Work on explaining your thought process more clearly.',
	},
	{
		id: 2,
		company: 'Microsoft',
		role: 'Product Manager',
		date: '2024-01-18',
		duration: '60 min',
		score: 75,
		feedback: 'Good product thinking. Need more concrete examples from past projects.',
	},
	{
		id: 3,
		company: 'Amazon',
		role: 'Software Engineer',
		date: '2024-01-22',
		duration: '50 min',
		score: 88,
		feedback: 'Excellent system design skills. Great communication and collaboration.',
	},
]

const mockAIResponse = `Based on your answer, here's my feedback:

**Strengths:**
• You clearly structured your approach
• Good use of technical terminology
• Demonstrated problem-solving skills

**Areas for Improvement:**
• Consider discussing trade-offs earlier
• Add more specific examples from your experience
• Elaborate on your decision-making process

**Tips for Next Time:**
• Take time to think before answering
• Ask clarifying questions if needed
• Think out loud so the interviewer follows your logic

Score: 7.5/10`

function AIInterviewAgent({ onNavigate }) {
	const [activeTab, setActiveTab] = useState('practice') // practice or results
	const [isInterviewing, setIsInterviewing] = useState(false)
	const [currentQuestion, setCurrentQuestion] = useState(0)
	const [userAnswer, setUserAnswer] = useState('')
	const [aiResponse, setAiResponse] = useState('')
	const [selectedSession, setSelectedSession] = useState(null)

	const interviewQuestions = [
		{ id: 1, question: 'Tell me about your most challenging project and how you overcame the obstacles.', category: 'Experience' },
		{ id: 2, question: 'How do you approach solving a complex system design problem?', category: 'Technical' },
		{ id: 3, question: 'Describe a time when you had to work with a difficult team member.', category: 'Behavioral' },
		{ id: 4, question: 'What are your career goals for the next 5 years?', category: 'Career' },
		{ id: 5, question: 'How do you stay updated with the latest technologies and industry trends?', category: 'Growth' },
	]

	const startInterview = () => {
		setIsInterviewing(true)
		setCurrentQuestion(0)
		setUserAnswer('')
		setAiResponse('')
	}

	const submitAnswer = () => {
		setAiResponse(mockAIResponse)
		setTimeout(() => {
			alert('Feedback recorded! Moving to next question...')
			if (currentQuestion < interviewQuestions.length - 1) {
				setCurrentQuestion(currentQuestion + 1)
				setUserAnswer('')
				setAiResponse('')
			} else {
				setIsInterviewing(false)
				setActiveTab('results')
			}
		}, 2000)
	}

	return (
		<main className="min-h-screen bg-[#eceff4]">
			<header className="border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
				<div className="mb-4 flex items-center gap-3">
					<button
						type="button"
						onClick={() => onNavigate?.('all-tools')}
						className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white"
					>
						&lt;
					</button>
					<h1 className="text-2xl font-bold text-slate-800">🤖 AI Interview Agent</h1>
				</div>
				<p className="text-sm text-slate-600">Practice interviews with real-time AI feedback</p>
			</header>

			<div className="mx-auto max-w-5xl p-5 sm:p-8">
				{/* Tabs */}
				<div className="mb-6 flex gap-2 border-b border-slate-200">
					<button
						onClick={() => setActiveTab('practice')}
						className={`px-4 py-2 font-semibold transition-all ${
							activeTab === 'practice'
								? 'border-b-2 border-violet-600 text-violet-600'
								: 'text-slate-600 hover:text-slate-900'
						}`}
					>
						Practice Interview
					</button>
					<button
						onClick={() => setActiveTab('results')}
						className={`px-4 py-2 font-semibold transition-all ${
							activeTab === 'results'
								? 'border-b-2 border-violet-600 text-violet-600'
								: 'text-slate-600 hover:text-slate-900'
						}`}
					>
						Past Sessions
					</button>
				</div>

				{/* Practice Tab */}
				{activeTab === 'practice' && (
					<div className="space-y-6">
						{!isInterviewing ? (
							<>
								{/* Start Interview Panel */}
								<div className="rounded-2xl border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 p-8 text-center">
									<h2 className="mb-2 text-2xl font-bold text-green-900">Ready for Your Interview?</h2>
									<p className="mb-6 text-green-700">Get instant AI-powered feedback on your answers</p>
									<button
										onClick={startInterview}
										className="rounded-lg bg-gradient-to-r from-green-600 to-emerald-600 px-8 py-3 font-semibold text-white hover:shadow-lg transition-shadow"
									>
										Start Interview
									</button>
								</div>

								{/* Interview Tips */}
								<div className="rounded-2xl border border-slate-200 bg-white p-6">
									<h3 className="mb-4 font-bold text-slate-900">Interview Tips</h3>
									<div className="grid gap-4 sm:grid-cols-2">
										{[
											{ title: 'Prepare Stories', desc: 'Have 3-5 project stories ready' },
											{ title: 'Practice Calmly', desc: 'Take deep breaths between questions' },
											{ title: 'Ask Clarifications', desc: 'Request clarifications if needed' },
											{ title: 'Give Examples', desc: 'Use specific examples from your work' },
										].map((tip, idx) => (
											<div key={idx} className="rounded-lg border border-slate-200 p-4">
												<p className="font-semibold text-slate-900">{tip.title}</p>
												<p className="mt-1 text-sm text-slate-600">{tip.desc}</p>
											</div>
										))}
									</div>
								</div>
							</>
						) : (
							<>
								{/* Question Counter */}
								<div className="flex items-center justify-between rounded-lg bg-slate-100 px-4 py-3">
									<span className="text-sm font-semibold text-slate-700">
										Question {currentQuestion + 1} of {interviewQuestions.length}
									</span>
									<div className="h-2 w-48 rounded-full bg-slate-300">
										<div
											className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-600"
											style={{ width: `${((currentQuestion + 1) / interviewQuestions.length) * 100}%` }}
										/>
									</div>
								</div>

								{/* Question Card */}
								<div className="rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
									<p className="text-sm font-semibold text-blue-700 uppercase">Interview Question</p>
									<p className="mt-3 text-2xl font-bold text-blue-900">{interviewQuestions[currentQuestion].question}</p>
									<p className="mt-2 text-sm text-blue-700">Category: {interviewQuestions[currentQuestion].category}</p>
								</div>

								{/* Answer Textarea */}
								<div>
									<label className="mb-2 block font-semibold text-slate-900">Your Answer</label>
									<textarea
										value={userAnswer}
										onChange={(e) => setUserAnswer(e.target.value)}
										placeholder="Type your answer here... Take your time to provide a thoughtful response."
										className="h-40 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
									/>
									<p className="mt-1 text-xs text-slate-600">{userAnswer.length} characters</p>
								</div>

								{/* AI Response */}
								{aiResponse && (
									<div className="rounded-2xl border border-green-200 bg-green-50 p-6">
										<p className="text-sm font-semibold text-green-700 uppercase">AI Feedback</p>
										<div className="mt-3 space-y-2 whitespace-pre-wrap text-sm text-green-900">
											{aiResponse}
										</div>
									</div>
								)}

								{/* Action Buttons */}
								<div className="flex gap-3">
									{!aiResponse ? (
										<>
											<button
												onClick={submitAnswer}
												disabled={!userAnswer.trim()}
												className="flex-1 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 px-6 py-3 font-semibold text-white disabled:opacity-50 hover:shadow-lg transition-shadow"
											>
												Submit Answer
											</button>
											<button
												onClick={() => setIsInterviewing(false)}
												className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
											>
												Exit
											</button>
										</>
									) : (
										<button
											onClick={() => {
												if (currentQuestion < interviewQuestions.length - 1) {
													setCurrentQuestion(currentQuestion + 1)
													setUserAnswer('')
													setAiResponse('')
												} else {
													setIsInterviewing(false)
													setActiveTab('results')
												}
											}}
											className="flex-1 rounded-lg bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-3 font-semibold text-white hover:shadow-lg transition-shadow"
										>
											{currentQuestion < interviewQuestions.length - 1 ? 'Next Question' : 'Finish Interview'}
										</button>
									)}
								</div>
							</>
						)}
					</div>
				)}

				{/* Results Tab */}
				{activeTab === 'results' && (
					<div className="space-y-4">
						{interviewSessions.length > 0 ? (
							<>
								{interviewSessions.map((session) => (
									<button
										key={session.id}
										onClick={() => setSelectedSession(session)}
										className="w-full rounded-lg border border-slate-200 bg-white p-4 text-left hover:shadow-lg transition-shadow"
									>
										<div className="flex items-center justify-between gap-4">
											<div>
												<p className="font-semibold text-slate-900">{session.company} - {session.role}</p>
												<p className="text-sm text-slate-600">{session.date} • {session.duration}</p>
											</div>
											<div className="text-right">
												<div className={`inline-block rounded-full px-4 py-2 font-bold ${
													session.score >= 85 ? 'bg-green-100 text-green-700' :
													session.score >= 75 ? 'bg-blue-100 text-blue-700' :
													'bg-orange-100 text-orange-700'
												}`}>
													{session.score}%
												</div>
											</div>
										</div>
									</button>
								))}

								{/* Session Details */}
								{selectedSession && (
									<div className="rounded-2xl border border-slate-200 bg-white p-6 mt-6">
										<h3 className="mb-4 font-bold text-slate-900">Session Details</h3>
										<div className="space-y-4">
											<div>
												<p className="text-sm font-semibold text-slate-700">Company & Role</p>
												<p className="mt-1 text-slate-900">{selectedSession.company} - {selectedSession.role}</p>
											</div>
											<div>
												<p className="text-sm font-semibold text-slate-700">Performance Score</p>
												<div className="mt-2 flex items-center gap-4">
													<div className={`inline-block rounded-full px-6 py-2 text-2xl font-bold ${
														selectedSession.score >= 85 ? 'bg-green-100 text-green-700' :
														selectedSession.score >= 75 ? 'bg-blue-100 text-blue-700' :
														'bg-orange-100 text-orange-700'
													}`}>
														{selectedSession.score}%
													</div>
													<div className="flex-1 h-3 bg-slate-100 rounded-full">
														<div
															className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-600"
															style={{ width: `${selectedSession.score}%` }}
														/>
													</div>
												</div>
											</div>
											<div>
												<p className="text-sm font-semibold text-slate-700">AI Feedback</p>
												<p className="mt-1 text-slate-700">{selectedSession.feedback}</p>
											</div>
										</div>
									</div>
								)}
							</>
						) : (
							<div className="rounded-lg border-2 border-dashed border-slate-300 p-8 text-center">
								<p className="text-slate-600">No interview sessions yet. Start practicing to see your results!</p>
							</div>
						)}
					</div>
				)}
			</div>
		</main>
	)
}

export default AIInterviewAgent
