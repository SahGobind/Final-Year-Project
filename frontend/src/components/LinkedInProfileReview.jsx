import { useState } from 'react'
import { reviewLinkedInProfile } from '../services/api'

const normalizeReviewResponse = (response) => {
	const mainScore = Number(response?.recruiter_attraction_score || response?.main_score || 0)
	const sectionScores = response?.section_scores || {
		headline: Number(response?.headline_score || 0),
		summary: Number(response?.summary_score || 0),
		skills: Number(response?.skills_score || 0),
	}

	return {
		main_score: Math.max(0, Math.min(100, mainScore)),
		section_scores: sectionScores,
		strengths: Array.isArray(response?.strengths) ? response.strengths : [],
		improvements: Array.isArray(response?.improvements) ? response.improvements : [],
		next_steps: Array.isArray(response?.next_steps)
			? response.next_steps
			: Array.isArray(response?.action_items)
			? response.action_items
			: [],
		overall_assessment: response?.overall_assessment || response?.overall_feedback || response?.feedback || '',
	}
}

function LinkedInProfileReview({ onDataSaved, defaultData = {} }) {
	const [formData, setFormData] = useState({
		headline: defaultData.headline || '',
		summary: defaultData.summary || '',
		skills: defaultData.skills || '',
		experience: defaultData.experience || '',
		targetRoles: defaultData.targetRoles || '',
	})
	const [review, setReview] = useState(null)
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')

	const handleChange = (field) => (e) => {
		setFormData({ ...formData, [field]: e.target.value })
	}

	const handleReview = async () => {
		if (!formData.headline.trim() || !formData.summary.trim()) {
			setError('Please fill in headline and summary')
			return
		}

		setLoading(true)
		setError('')
		setReview(null)

		try {
			const skillsArray = formData.skills
				.split(',')
				.map((s) => s.trim())
				.filter((s) => s)

			const response = await reviewLinkedInProfile({
				headline: formData.headline,
				summary: formData.summary,
				skills: skillsArray,
				experience: formData.experience,
				target_roles: formData.targetRoles,
			})
			setReview(normalizeReviewResponse(response))
			onDataSaved(formData)
		} catch (err) {
			setError(err?.response?.data?.detail || 'Failed to review profile')
		} finally {
			setLoading(false)
		}
	}

	const getScoreColor = (score) => {
		if (score >= 8) return 'text-green-400'
		if (score >= 6) return 'text-blue-400'
		if (score >= 4) return 'text-yellow-400'
		return 'text-orange-400'
	}

	const getScoreBarColor = (score) => {
		if (score >= 8) return 'bg-gradient-to-r from-green-400 to-emerald-500'
		if (score >= 6) return 'bg-gradient-to-r from-blue-400 to-cyan-500'
		if (score >= 4) return 'bg-gradient-to-r from-yellow-400 to-orange-500'
		return 'bg-gradient-to-r from-orange-400 to-red-500'
	}

	return (
		<div>
			<h2 className="mb-2 text-3xl font-bold text-white">🔍 Profile Review</h2>
			<p className="mb-6 text-gray-300">
				Get a comprehensive analysis of your LinkedIn profile with actionable recommendations to attract recruiters.
			</p>

			<div className="grid gap-8 lg:grid-cols-2">
				{/* Input Section */}
				<div className="space-y-4">
					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Headline</span>
						<input
							type="text"
							value={formData.headline}
							onChange={handleChange('headline')}
							placeholder="Your LinkedIn headline"
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Summary / About</span>
						<textarea
							value={formData.summary}
							onChange={handleChange('summary')}
							placeholder="Your LinkedIn summary..."
							rows={5}
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Skills (comma-separated)</span>
						<input
							type="text"
							value={formData.skills}
							onChange={handleChange('skills')}
							placeholder="React, Python, Node.js..."
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">
							Experience / Background (brief)
						</span>
						<textarea
							value={formData.experience}
							onChange={handleChange('experience')}
							placeholder="Your professional background..."
							rows={3}
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Target Roles</span>
						<input
							type="text"
							value={formData.targetRoles}
							onChange={handleChange('targetRoles')}
							placeholder="e.g., Senior Engineer, Product Manager"
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					{error && (
						<div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
							{error}
						</div>
					)}

					<button
						onClick={handleReview}
						disabled={loading}
						className="w-full rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 px-6 py-3 font-semibold text-white transition hover:from-blue-600 hover:to-purple-600 disabled:opacity-50"
					>
						{loading ? '🔄 Reviewing Profile...' : '🔄 Get Full Profile Review'}
					</button>
				</div>

				{/* Output Section */}
				<div className="space-y-4">
					{review ? (
						<>
							{/* Main Score */}
							<div className="rounded-lg border border-cyan-400/20 bg-gradient-to-br from-cyan-500/10 via-blue-500/5 to-purple-500/10 p-6">
								<div className="mb-2 flex items-end justify-between">
									<h3 className="text-lg font-bold text-cyan-300">🎯 Recruiter Attraction Score</h3>
									<span className={`text-4xl font-bold ${getScoreColor(review.main_score / 10)}`}>
										{Math.round(review.main_score)}/100
									</span>
								</div>
								<div className="h-3 w-full rounded-full bg-white/10">
									<div
										className={`h-full rounded-full ${getScoreBarColor(review.main_score / 10)}`}
										style={{ width: `${review.main_score}%` }}
									/>
								</div>
								<p className="mt-3 text-xs text-gray-300">{review.overall_assessment || ''}</p>
							</div>

							{/* Section Scores */}
							<div className="space-y-3 rounded-lg border border-white/10 bg-white/5 p-4">
								<h4 className="font-bold text-gray-200">Section Scores</h4>
								{review.section_scores && (
									<div className="grid grid-cols-2 gap-2">
										{Object.entries(review.section_scores).map(([section, score]) => (
											<div key={section} className="rounded bg-white/5 p-3">
												<div className="mb-1 flex items-center justify-between">
													<span className="text-xs font-semibold text-gray-300 capitalize">
														{section.replace(/_/g, ' ')}
													</span>
													<span className={`text-sm font-bold ${getScoreColor(score)}`}>{score}/10</span>
												</div>
												<div className="h-2 w-full rounded-full bg-white/10">
													<div
														className={`h-full rounded-full ${getScoreBarColor(score)}`}
														style={{ width: `${(score / 10) * 100}%` }}
													/>
												</div>
											</div>
										))}
									</div>
								)}
							</div>

							{/* Strengths */}
							{review.strengths && review.strengths.length > 0 && (
								<div className="rounded-lg border border-green-400/20 bg-green-500/5 p-4">
									<h4 className="mb-2 font-bold text-green-300">✅ Strengths</h4>
									<ul className="space-y-1 text-sm text-gray-300">
										{review.strengths.map((strength, idx) => (
											<li key={idx} className="flex items-start gap-2">
												<span className="mt-0.5 text-green-400">•</span>
												<span>{strength}</span>
											</li>
										))}
									</ul>
								</div>
							)}

							{/* Improvements */}
							{review.improvements && review.improvements.length > 0 && (
								<div className="rounded-lg border border-orange-400/20 bg-orange-500/5 p-4">
									<h4 className="mb-2 font-bold text-orange-300">📈 Areas to Improve</h4>
									<ul className="space-y-1 text-sm text-gray-300">
										{review.improvements.map((improvement, idx) => (
											<li key={idx} className="flex items-start gap-2">
												<span className="mt-0.5 text-orange-400">•</span>
												<span>{improvement}</span>
											</li>
										))}
									</ul>
								</div>
							)}

							{/* Next Steps */}
							{review.next_steps && review.next_steps.length > 0 && (
								<div className="rounded-lg border border-blue-400/20 bg-blue-500/5 p-4">
									<h4 className="mb-2 font-bold text-blue-300">🚀 Action Items</h4>
									<ol className="space-y-2 text-sm text-gray-300">
										{review.next_steps.map((step, idx) => (
											<li key={idx} className="flex gap-2">
												<span className="flex-shrink-0 rounded-full bg-blue-500/30 w-5 h-5 flex items-center justify-center text-xs text-blue-300">
													{idx + 1}
												</span>
												<span>{step}</span>
											</li>
										))}
									</ol>
								</div>
							)}
						</>
					) : (
						<div className="flex h-full min-h-96 items-center justify-center rounded-lg border border-white/10 bg-white/5 p-6">
							<p className="text-center text-gray-400">
								Your profile review will appear here. Fill in all fields and click "Get Full Profile Review".
							</p>
						</div>
					)}
				</div>
			</div>
		</div>
	)
}

export default LinkedInProfileReview
