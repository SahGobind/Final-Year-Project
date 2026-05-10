import { useEffect, useMemo, useState } from 'react'

const INTERVIEW_CONTEXT_KEY = 'resumeai_interview_context'

const COMPANY_INTERVIEW_PLAYBOOK = {
	google: {
		focus: 'Problem-solving clarity, data-driven impact, and engineering depth.',
		mustPrepare: 'Prepare 2 STAR stories on scalability and code quality impact.',
		questionHint: 'Expect follow-ups on trade-offs and system design decisions.',
	},
	meta: {
		focus: 'Ownership, product speed, and collaboration in ambiguous environments.',
		mustPrepare: 'Prepare examples where you shipped fast with measurable outcomes.',
		questionHint: 'Highlight cross-functional communication and iteration loops.',
	},
	microsoft: {
		focus: 'Customer obsession, architecture thinking, and growth mindset.',
		mustPrepare: 'Prepare stories showing long-term maintainability and team impact.',
		questionHint: 'Be ready to explain architecture choices in simple language.',
	},
	amazon: {
		focus: 'Leadership principles with strong metrics and ownership examples.',
		mustPrepare: 'Prepare STAR answers tied to customer impact and measurable results.',
		questionHint: 'Include numbers in almost every answer where possible.',
	},
	tesla: {
		focus: 'Execution speed, technical rigor, and hands-on problem solving.',
		mustPrepare: 'Prepare examples where you solved high-pressure engineering issues.',
		questionHint: 'Show practical decision-making and fast iteration ability.',
	},
}

const interviewQuestions = [
	{
		id: 1,
		question: 'Tell me about yourself',
		category: 'General',
		difficulty: 'Easy',
		tips: 'Keep it concise (2-3 min), highlight relevant experience, show enthusiasm',
		sampleAnswer: 'I\'m a software engineer with 5 years of experience in full-stack development. I\'ve worked on building scalable applications using React and Node.js. Recently, I led a team project that improved system performance by 40%. I\'m passionate about clean code and mentoring junior developers.',
		keyPoints: ['Experience summary', 'Relevant skills', 'Recent achievements', 'Passion/motivation'],
	},
	{
		id: 2,
		question: 'Why do you want to work for our company?',
		category: 'Company Knowledge',
		difficulty: 'Medium',
		tips: 'Research the company beforehand, mention specific products or values',
		sampleAnswer: 'I\'m impressed by your company\'s innovation in AI and your commitment to solving real-world problems. I\'ve used your platform and admire the user experience. Your culture of continuous learning aligns perfectly with my career goals. I want to contribute to products that impact millions of users.',
		keyPoints: ['Company knowledge', 'Specific products/features', 'Cultural fit', 'Long-term alignment'],
	},
	{
		id: 3,
		question: 'What are your strengths?',
		category: 'Self-Assessment',
		difficulty: 'Easy',
		tips: 'Pick 3-4 relevant strengths, provide examples from past experiences',
		sampleAnswer: 'My top strengths are problem-solving, leadership, and adaptability. I\'m known for breaking down complex problems and finding efficient solutions. I\'ve led 3 cross-functional projects successfully. I adapt quickly to new technologies and thrive in fast-paced environments.',
		keyPoints: ['Relevant to job', 'Backed by examples', 'Demonstrated results', 'Professional growth'],
	},
	{
		id: 4,
		question: 'What are your weaknesses?',
		category: 'Self-Assessment',
		difficulty: 'Medium',
		tips: 'Choose a real weakness, explain how you\'re working to improve it',
		sampleAnswer: 'I tend to be a perfectionist, which sometimes slows down delivery. I\'ve learned to balance quality with speed by setting clear deadlines and getting early feedback. I now deliver quality work 20% faster by prioritizing features effectively.',
		keyPoints: ['Real but manageable weakness', 'Self-awareness', 'Concrete improvement steps', 'Positive outcome'],
	},
	{
		id: 5,
		question: 'Describe a challenging project you\'ve worked on',
		category: 'Technical',
		difficulty: 'Hard',
		tips: 'Use the STAR method: Situation, Task, Action, Result',
		sampleAnswer: 'Situation: Our API was handling 10M requests daily but experiencing 30% failures. Task: I led the optimization effort. Action: I implemented caching, load balancing, and database indexing. I coordinated with 4 team members and conducted weekly reviews. Result: We reduced failures to 2%, improved response time by 60%, and saved $50K annually.',
		keyPoints: ['STAR method', 'Leadership shown', 'Quantifiable results', 'Problem-solving approach'],
	},
	{
		id: 6,
		question: 'What are your salary expectations?',
		category: 'Compensation',
		difficulty: 'Hard',
		tips: 'Research industry standards, provide a range, be flexible',
		sampleAnswer: 'Based on my research of market rates, experience level, and the role scope, I\'m looking for $120K-$140K. However, I\'m flexible and open to discussing the full compensation package including benefits, equity, and professional development opportunities.',
		keyPoints: ['Research-backed', 'Specific range', 'Flexibility', 'Holistic view'],
	},
]

const COMPANY_QUESTION_BANK = {
	google: [
		{
			id: 101,
			question: 'Walk me through a system you designed for high traffic and how you handled scaling decisions.',
			category: 'Company Specific',
			difficulty: 'Hard',
			tips: 'Explain trade-offs, latency constraints, and observability decisions.',
			sampleAnswer: 'I designed a service-oriented architecture for a high-traffic platform by separating read/write paths and adding caching at critical points. I measured p95 latency and used load tests to tune indexes and queue consumers. This reduced API latency by 42% and improved uptime.',
			keyPoints: ['Scalability strategy', 'Trade-offs', 'Performance metrics', 'Monitoring approach'],
		},
	],
	meta: [
		{
			id: 201,
			question: 'Describe a time you shipped quickly under ambiguity and still delivered measurable impact.',
			category: 'Company Specific',
			difficulty: 'Medium',
			tips: 'Focus on execution speed, iteration cycle, and impact metric.',
			sampleAnswer: 'I led a rapid rollout for a feature request with unclear specs by splitting delivery into 2 milestones. We shipped MVP in 2 weeks, collected user feedback, and improved adoption by 28% in the next sprint.',
			keyPoints: ['Ownership', 'Fast iteration', 'Cross-functional alignment', 'Outcome metric'],
		},
	],
	microsoft: [
		{
			id: 301,
			question: 'How do you balance technical quality with business timelines on long-term products?',
			category: 'Company Specific',
			difficulty: 'Medium',
			tips: 'Show customer focus, architecture quality, and roadmap prioritization.',
			sampleAnswer: 'I define minimum quality gates before release and separate urgent fixes from long-term refactors. I align with stakeholders using risk-based planning and report customer-facing impact. This helped us cut regressions by 35% while maintaining release cadence.',
			keyPoints: ['Quality gates', 'Stakeholder alignment', 'Risk management', 'Customer impact'],
		},
	],
	amazon: [
		{
			id: 401,
			question: 'Tell me about a time you disagreed with a decision and still committed fully to execution.',
			category: 'Company Specific',
			difficulty: 'Hard',
			tips: 'Use Leadership Principles style answer with strong STAR structure and metrics.',
			sampleAnswer: 'I disagreed with a migration timeline due to testing risk. I raised concerns with data, proposed mitigation, and once final decision was made I led execution with additional automated checks. We shipped on time and reduced post-release incidents to near zero.',
			keyPoints: ['Have backbone', 'Disagree and commit', 'Ownership', 'Measured result'],
		},
	],
	tesla: [
		{
			id: 501,
			question: 'Describe a high-pressure technical problem where you had to deliver quickly with limited resources.',
			category: 'Company Specific',
			difficulty: 'Hard',
			tips: 'Show urgency, practical engineering choices, and execution discipline.',
			sampleAnswer: 'A production issue affected core workflow before a launch window. I isolated the bottleneck, built a temporary safe patch in hours, and followed with a permanent fix after validation. We avoided downtime and kept launch intact.',
			keyPoints: ['Urgency handling', 'Technical rigor', 'Execution speed', 'Stability outcome'],
		},
	],
}

const preparationChecklist = [
	{ title: 'Research Company', desc: 'Know mission, values, recent news, products', tips: 'Spend 30 min on LinkedIn, website, Glassdoor' },
	{ title: 'Know Your Resume', desc: 'Be ready to discuss every project', tips: 'Practice 2-3 min elevator pitch' },
	{ title: 'Prepare Stories', desc: 'Have 5-7 STAR method stories ready', tips: 'Write them down, practice out loud' },
	{ title: 'Technical Prep', desc: 'Study relevant skills and technologies', tips: 'Review last 2-3 projects in detail' },
	{ title: 'Logistics', desc: 'Test tech, know location/time, dress code', tips: 'Do a practice setup 15 min early' },
	{ title: 'Questions Ready', desc: 'Have 5-7 insightful questions to ask', tips: 'Ask about culture, role specifics, growth' },
]

const aiTips = [
	{ emoji: '🎯', title: 'Stay Focused', content: 'Answer the question asked, don\'t ramble. Use the 2-minute rule.' },
	{ emoji: '📊', title: 'Use Numbers', content: 'Quantify your impact (20% improvement, $50K saved, 3 awards).' },
	{ emoji: '🗣️', title: 'Tell Stories', content: 'Use STAR method for behavioral questions - be specific and concrete.' },
	{ emoji: '❓', title: 'Ask Questions', content: 'Show genuine interest by asking thoughtful questions about role/culture.' },
	{ emoji: '🎬', title: 'Body Language', content: 'Smile, maintain eye contact, speak clearly, sit upright.' },
	{ emoji: '⏱️', title: 'Manage Time', content: 'Practice with timer. Leave pauses for interviewer to respond.' },
]

function InterviewPractice({ onNavigate }) {
	const [selectedQuestion, setSelectedQuestion] = useState(null)
	const [filter, setFilter] = useState('all')
	const [userAnswer, setUserAnswer] = useState('')
	const [showSampleAnswer, setShowSampleAnswer] = useState(false)
	const [aiFeedback, setAIFeedback] = useState(null)
	const [activeTab, setActiveTab] = useState('practice')
	const [checkedItems, setCheckedItems] = useState({})
	const [interviewContext] = useState(() => {
		try {
			const raw = localStorage.getItem(INTERVIEW_CONTEXT_KEY)
			if (!raw) {
				return null
			}
			const parsed = JSON.parse(raw)
			return parsed?.company || parsed?.position ? parsed : null
		} catch {
			return null
		}
	})

	const scopedQuestions = useMemo(() => {
		const companyKey = interviewContext?.company?.toLowerCase()
		const companyQuestions = companyKey ? COMPANY_QUESTION_BANK[companyKey] || [] : []
		return [...interviewQuestions, ...companyQuestions]
	}, [interviewContext?.company])

	const filteredQuestions = filter === 'all' ? scopedQuestions : scopedQuestions.filter((q) => q.category === filter)
	const categories = ['all', ...new Set(scopedQuestions.map((q) => q.category))]
	const companyPlaybook = useMemo(() => {
		const companyKey = interviewContext?.company?.toLowerCase()
		return companyKey ? COMPANY_INTERVIEW_PLAYBOOK[companyKey] || null : null
	}, [interviewContext?.company])
	const companySpecificCount = Math.max(0, scopedQuestions.length - interviewQuestions.length)

	useEffect(() => {
		if (selectedQuestion && !scopedQuestions.some((question) => question.id === selectedQuestion.id)) {
			// eslint-disable-next-line react-hooks/set-state-in-effect
			setSelectedQuestion(null)
		}
	}, [scopedQuestions, selectedQuestion])

	const getDifficultyColor = (difficulty) => {
		const colors = {
			Easy: 'bg-green-100 text-green-700',
			Medium: 'bg-yellow-100 text-yellow-700',
			Hard: 'bg-red-100 text-red-700',
		}
		return colors[difficulty] || 'bg-slate-100 text-slate-700'
	}

	const generateAIFeedback = () => {
		if (!userAnswer.trim()) {
			alert('Please provide an answer first')
			return
		}

		const wordCount = userAnswer.split(' ').length
		const hasNumbers = /\d+/.test(userAnswer)
		const hasExamples = /example|i |we |project|team/i.test(userAnswer)
		
		const score = Math.min(95, 50 + (wordCount > 50 ? 15 : 0) + (hasNumbers ? 15 : 0) + (hasExamples ? 15 : 0))

		setAIFeedback({
			score,
			strengths: [
				hasExamples ? '✓ Good use of specific examples' : null,
				hasNumbers ? '✓ Includes quantifiable metrics' : null,
				wordCount > 100 ? '✓ Comprehensive answer' : null,
			].filter(Boolean),
			improvements: [
				!hasNumbers ? 'Add specific numbers/metrics to strengthen claims' : null,
				!hasExamples ? 'Include real examples or stories' : null,
				wordCount < 50 ? 'Provide more detail and context' : null,
				!userAnswer.includes('I') ? 'Use personal examples and experiences' : null,
			].filter(Boolean),
		})
	}

	const toggleChecklist = (index) => {
		setCheckedItems({ ...checkedItems, [index]: !checkedItems[index] })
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
					<h1 className="text-2xl font-bold text-slate-800">🎤 Interview Practice with AI</h1>
				</div>
				<p className="text-sm text-slate-600">Master interview skills with AI-powered sample answers, feedback, and preparation guides</p>
			</header>

			<div className="mx-auto max-w-6xl p-5 sm:p-8">
				{interviewContext ? (
					<div className="mb-6 rounded-2xl border border-violet-200 bg-violet-50 p-4">
						<p className="text-xs font-semibold uppercase tracking-[0.12em] text-violet-700">Interview Context</p>
						<p className="mt-1 text-lg font-bold text-violet-900">
							{interviewContext.company || 'Target Company'} - {interviewContext.position || 'Target Role'}
						</p>
						<p className="mt-1 text-sm text-violet-800">{companyPlaybook?.focus || 'Focus on role relevance, quantified impact, and clear communication.'}</p>
						<p className="mt-2 text-xs text-violet-700">{companyPlaybook?.mustPrepare || 'Prepare at least 3 STAR stories and role-specific examples.'}</p>
						{companySpecificCount > 0 ? (
							<p className="mt-1 text-xs font-semibold text-violet-800">{companySpecificCount} company-specific questions added to your practice set.</p>
						) : null}
					</div>
				) : null}

				{/* Tab Navigation */}
				<div className="mb-6 flex gap-2 border-b border-slate-200 overflow-x-auto">
					{[
						{ id: 'practice', label: '🎯 Practice Questions' },
						{ id: 'answers', label: '💡 AI Sample Answers' },
						{ id: 'prep', label: '✅ Prep Checklist' },
						{ id: 'coach', label: '🤖 AI Coach Tips' },
					].map((tab) => (
						<button
							key={tab.id}
							onClick={() => setActiveTab(tab.id)}
							className={`whitespace-nowrap px-4 py-2 font-semibold transition-all ${
								activeTab === tab.id
									? 'border-b-2 border-violet-600 text-violet-600'
									: 'text-slate-600 hover:text-slate-900'
							}`}
						>
							{tab.label}
						</button>
					))}
				</div>

				{/* Practice Tab */}
				{activeTab === 'practice' && (
					<div className="grid gap-6 lg:grid-cols-[350px_1fr]">
						{/* Sidebar */}
						<div className="rounded-2xl border border-slate-200 bg-white p-5">
							<div className="mb-4 flex items-center justify-between">
								<h2 className="font-bold text-slate-900">Questions</h2>
								<span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
									{filteredQuestions.length}
								</span>
							</div>

							<div className="mb-4 space-y-2">
								{categories.map((cat) => (
									<button
										key={cat}
										onClick={() => setFilter(cat)}
										className={`block w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
											filter === cat
												? 'bg-violet-100 text-violet-700'
												: 'text-slate-600 hover:bg-slate-50'
										}`}
									>
										{cat.charAt(0).toUpperCase() + cat.slice(1)}
									</button>
								))}
							</div>

							<div className="space-y-2">
								{filteredQuestions.map((q) => (
									<button
										key={q.id}
										onClick={() => {
											setSelectedQuestion(q)
											setUserAnswer('')
											setShowSampleAnswer(false)
											setAIFeedback(null)
										}}
										className={`w-full rounded-lg border-2 p-3 text-left transition ${
											selectedQuestion?.id === q.id
												? 'border-violet-500 bg-violet-50'
												: 'border-slate-150 hover:border-slate-200'
										}`}
									>
										<p className="text-xs font-medium text-slate-600">{q.category}</p>
										<p className="mt-1 line-clamp-2 text-sm font-medium text-slate-900">{q.question}</p>
										<div className="mt-2">
											<span className={`inline-block rounded px-2 py-1 text-[10px] font-bold uppercase ${getDifficultyColor(q.difficulty)}`}>
												{q.difficulty}
											</span>
										</div>
									</button>
								))}
							</div>
						</div>

						{/* Main Area */}
						{selectedQuestion ? (
							<div className="space-y-4">
								{/* Question Card */}
								<div className="rounded-2xl border border-slate-200 bg-white p-6">
									<div className="mb-4 flex items-start justify-between">
										<div>
											<p className="text-xs font-semibold text-slate-600 uppercase">{selectedQuestion.category}</p>
											<h2 className="mt-2 text-3xl font-bold text-slate-900">{selectedQuestion.question}</h2>
										</div>
										<span className={`inline-block rounded-lg px-3 py-1 font-bold text-sm ${getDifficultyColor(selectedQuestion.difficulty)}`}>
											{selectedQuestion.difficulty}
										</span>
									</div>
								</div>

								{/* Tips Section */}
								<div className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
									<h3 className="mb-3 font-bold text-blue-900">💡 Interview Tips</h3>
									<p className="text-sm text-blue-800">{selectedQuestion.tips}</p>
									{companyPlaybook ? (
										<p className="mt-3 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-medium text-blue-800">
											Company Focus: {companyPlaybook.questionHint}
										</p>
									) : null}
									<div className="mt-4 pt-4 border-t border-blue-200">
										<p className="text-xs font-semibold text-blue-700 uppercase mb-2">Key Points to Cover:</p>
										<ul className="space-y-1">
											{selectedQuestion.keyPoints.map((point, idx) => (
												<li key={idx} className="text-sm text-blue-800 flex gap-2">
													<span>✓</span> {point}
												</li>
											))}
										</ul>
									</div>
								</div>

								{/* Practice Answer Section */}
								<div className="rounded-2xl border border-slate-200 bg-white p-6">
									<h3 className="mb-4 font-bold text-slate-900">📝 Your Practice Answer</h3>
									<textarea
										value={userAnswer}
										onChange={(e) => setUserAnswer(e.target.value)}
										placeholder="Type your answer here... Focus on clarity and specific examples."
										className="mb-4 w-full rounded-lg border border-slate-200 px-4 py-3 outline-none placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
										rows={6}
									/>

									<div className="flex flex-wrap gap-3">
										<button
											onClick={generateAIFeedback}
											className="flex-1 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-3 font-semibold text-white transition hover:from-violet-700 hover:to-purple-700"
										>
											🤖 Get AI Feedback
										</button>
										<button
											onClick={() => setShowSampleAnswer(!showSampleAnswer)}
											className="flex-1 rounded-lg border-2 border-violet-200 px-4 py-3 font-semibold text-violet-600 transition hover:bg-violet-50"
										>
											{showSampleAnswer ? '🙈 Hide Sample' : '👀 View Sample'}
										</button>
									</div>
								</div>

								{/* Sample Answer */}
								{showSampleAnswer && (
									<div className="rounded-2xl border-2 border-green-200 bg-green-50 p-6">
										<h3 className="mb-3 font-bold text-green-900">✨ AI Sample Answer</h3>
										<p className="text-sm text-green-800 mb-4">{selectedQuestion.sampleAnswer}</p>
										<div className="text-xs font-semibold text-green-700 uppercase mb-2">Why This Works:</div>
										<ul className="space-y-1">
											{selectedQuestion.keyPoints.map((point, idx) => (
												<li key={idx} className="text-sm text-green-800 flex gap-2">
													<span>✓</span> {point}
												</li>
											))}
										</ul>
									</div>
								)}

								{/* AI Feedback */}
								{aiFeedback && (
									<div className="rounded-2xl border-2 border-orange-200 bg-orange-50 p-6">
										<div className="flex items-start justify-between mb-4">
											<h3 className="font-bold text-orange-900">🎯 AI Analysis</h3>
											<div className="text-center">
												<div className="text-3xl font-bold text-orange-600">{aiFeedback.score}%</div>
												<p className="text-xs text-orange-700">Quality Score</p>
											</div>
										</div>

										{aiFeedback.strengths.length > 0 && (
											<div className="mb-4">
												<p className="text-sm font-semibold text-green-700 mb-2">✓ Strengths:</p>
												<ul className="space-y-1">
													{aiFeedback.strengths.map((strength, idx) => (
														<li key={idx} className="text-sm text-green-800">{strength}</li>
													))}
												</ul>
											</div>
										)}

										{aiFeedback.improvements.length > 0 && (
											<div>
												<p className="text-sm font-semibold text-orange-700 mb-2">💡 Improvements:</p>
												<ul className="space-y-1">
													{aiFeedback.improvements.map((improvement, idx) => (
														<li key={idx} className="text-sm text-orange-800">• {improvement}</li>
													))}
												</ul>
											</div>
										)}
									</div>
								)}
							</div>
						) : (
							<div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-8">
								<div className="text-5xl mb-3">🎯</div>
								<p className="text-lg font-semibold text-slate-900">Select a question to get started</p>
								<p className="mt-2 text-sm text-slate-600">Choose from {scopedQuestions.length} interview questions</p>
							</div>
						)}
					</div>
				)}

				{/* AI Sample Answers Tab */}
				{activeTab === 'answers' && (
					<div className="space-y-4">
						<div className="rounded-2xl border border-slate-200 bg-white p-6">
							<h2 className="text-2xl font-bold text-slate-900 mb-6">💡 AI Sample Answers Repository</h2>
							<div className="grid gap-4 md:grid-cols-2">
								{scopedQuestions.map((q) => (
									<div key={q.id} className="rounded-xl border border-slate-200 p-4 hover:shadow-lg transition cursor-pointer" onClick={() => {
										setActiveTab('practice')
										setSelectedQuestion(q)
										setShowSampleAnswer(true)
									}}>
										<div className="flex items-start justify-between gap-3 mb-3">
											<h3 className="font-semibold text-slate-900 flex-1">{q.question}</h3>
											<span className={`inline-block rounded px-2 py-1 text-xs font-bold whitespace-nowrap ${getDifficultyColor(q.difficulty)}`}>
												{q.difficulty}
											</span>
										</div>
										<p className="text-sm text-slate-600 line-clamp-2 mb-3">{q.sampleAnswer}</p>
										<button className="text-sm font-semibold text-violet-600 hover:text-violet-700">View & Learn →</button>
									</div>
								))}
							</div>
						</div>
					</div>
				)}

				{/* Prep Checklist Tab */}
				{activeTab === 'prep' && (
					<div className="max-w-2xl mx-auto">
						<div className="rounded-2xl border border-slate-200 bg-white p-6">
							<h2 className="text-2xl font-bold text-slate-900 mb-6">✅ Interview Preparation Checklist</h2>
							<div className="space-y-3">
								{preparationChecklist.map((item, idx) => (
									<div key={idx} className="rounded-xl border border-slate-200 p-4 hover:shadow-lg transition cursor-pointer" onClick={() => toggleChecklist(idx)}>
										<div className="flex items-start gap-3">
											<input
												type="checkbox"
												checked={checkedItems[idx] || false}
												onChange={() => toggleChecklist(idx)}
												className="mt-1 h-5 w-5 cursor-pointer"
											/>
											<div className="flex-1">
												<div className="flex items-center gap-2">
													<h3 className={`font-bold ${checkedItems[idx] ? 'line-through text-slate-500' : 'text-slate-900'}`}>
														{item.title}
													</h3>
													{checkedItems[idx] && <span className="text-green-600">✓</span>}
												</div>
												<p className={`text-sm mt-1 ${checkedItems[idx] ? 'text-slate-400' : 'text-slate-600'}`}>{item.desc}</p>
												<p className="text-xs text-blue-600 mt-2 font-semibold">💡 {item.tips}</p>
											</div>
										</div>
									</div>
								))}
							</div>

							{/* Progress */}
							<div className="mt-6 pt-6 border-t border-slate-200">
								<p className="text-sm font-semibold text-slate-700 mb-2">Preparation Progress</p>
								<div className="h-3 bg-slate-100 rounded-full overflow-hidden">
									<div
										className="h-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all"
										style={{ width: `${(Object.values(checkedItems).filter(Boolean).length / preparationChecklist.length) * 100}%` }}
									/>
								</div>
								<p className="text-xs text-slate-600 mt-2">{Object.values(checkedItems).filter(Boolean).length} of {preparationChecklist.length} completed</p>
							</div>
						</div>
					</div>
				)}

				{/* AI Coach Tips Tab */}
				{activeTab === 'coach' && (
					<div className="space-y-4">
						<div className="rounded-2xl border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-violet-50 p-6 mb-6">
							<h2 className="text-2xl font-bold text-purple-900">🤖 AI Coach Tips & Strategies</h2>
							<p className="text-purple-700 mt-2">Master these key strategies to ace any interview</p>
						</div>

						<div className="grid gap-4 md:grid-cols-2">
							{aiTips.map((tip, idx) => (
								<div key={idx} className="rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-lg transition">
									<div className="text-4xl mb-3">{tip.emoji}</div>
									<h3 className="font-bold text-slate-900 mb-2">{tip.title}</h3>
									<p className="text-sm text-slate-600 leading-relaxed">{tip.content}</p>
								</div>
							))}
						</div>

						{/* Pro Tips */}
						<div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-6 mt-6">
							<h3 className="mb-4 font-bold text-amber-900">🏆 Pro Tips from Successful Candidates</h3>
							<ul className="space-y-3">
								<li className="flex gap-3 text-sm text-amber-900">
									<span>1.</span>
									<span><strong>Practice the night before:</strong> Do a full mock interview with a friend or use a mirror.</span>
								</li>
								<li className="flex gap-3 text-sm text-amber-900">
									<span>2.</span>
									<span><strong>Sleep well:</strong> Get 8 hours. You'll think clearer and be more confident.</span>
								</li>
								<li className="flex gap-3 text-sm text-amber-900">
									<span>3.</span>
									<span><strong>Arrive early:</strong> For virtual interviews, test your setup 15 minutes before. Shows respect.</span>
								</li>
								<li className="flex gap-3 text-sm text-amber-900">
									<span>4.</span>
									<span><strong>Pause before answering:</strong> Take 2-3 seconds to think. Quality {`>`} speed.</span>
								</li>
								<li className="flex gap-3 text-sm text-amber-900">
									<span>5.</span>
									<span><strong>Follow up:</strong> Send a thank-you email within 2 hours of the interview.</span>
								</li>
							</ul>
						</div>
					</div>
				)}
			</div>
		</main>
	)
}

export default InterviewPractice
