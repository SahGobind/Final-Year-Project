import { useState } from 'react'
import { optimizeLinkedInHeadline } from '../services/api'

function LinkedInHeadlineOptimizer({ onDataSaved, defaultData = {} }) {
	const defaultSkills = Array.isArray(defaultData.skills)
		? defaultData.skills.join(', ')
		: String(defaultData.skills || '')

	const [formData, setFormData] = useState({
		currentHeadline: defaultData.headline || '',
		jobTitle: defaultData.jobTitle || '',
		skills: defaultSkills,
		yearsExperience: defaultData.yearsExperience || 0,
	})
	const [suggestions, setSuggestions] = useState('')
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')
	const [copiedIndex, setCopiedIndex] = useState(-1)

	const handleChange = (field) => (e) => {
		setFormData({ ...formData, [field]: e.target.value })
	}

	const handleOptimize = async () => {
		if (!formData.currentHeadline.trim()) {
			setError('Please enter your current headline')
			return
		}

		setLoading(true)
		setError('')
		setSuggestions('')

		try {
			const response = await optimizeLinkedInHeadline(
				formData.currentHeadline,
				formData.jobTitle,
				formData.skills,
				parseInt(formData.yearsExperience)
			)
			setSuggestions(response.suggestions)
			onDataSaved({ headline: formData.currentHeadline, jobTitle: formData.jobTitle })
		} catch (err) {
			setError(err?.response?.data?.detail || 'Failed to optimize headline')
		} finally {
			setLoading(false)
		}
	}

	const copyToClipboard = (text, index) => {
		navigator.clipboard.writeText(text)
		setCopiedIndex(index)
		setTimeout(() => setCopiedIndex(-1), 2000)
	}

	return (
		<div>
			<h2 className="mb-2 text-3xl font-bold text-white">⭐ Headline Optimizer</h2>
			<p className="mb-6 text-gray-300">
				Create compelling LinkedIn headlines that attract recruiters and increase visibility in search results.
			</p>

			<div className="grid gap-8 lg:grid-cols-2">
				{/* Input Section */}
				<div className="space-y-4">
					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Current Headline</span>
						<textarea
							value={formData.currentHeadline}
							onChange={handleChange('currentHeadline')}
							placeholder="e.g., Digital Marketing Manager at Tech Corp | Content Strategist"
							rows={3}
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Job Title / Role</span>
						<input
							type="text"
							value={formData.jobTitle}
							onChange={handleChange('jobTitle')}
							placeholder="e.g., Marketing Manager, Data Scientist"
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Key Skills (comma separated)</span>
						<input
							type="text"
							value={formData.skills}
							onChange={handleChange('skills')}
							placeholder="e.g., SEO, Content Marketing, Social Media"
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Years of Experience</span>
						<input
							type="number"
							value={formData.yearsExperience}
							onChange={handleChange('yearsExperience')}
							placeholder="5"
							min="0"
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					{error && (
						<div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
							{error}
						</div>
					)}

					<button
						onClick={handleOptimize}
						disabled={loading}
						className="w-full rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 px-6 py-3 font-semibold text-white transition hover:from-cyan-600 hover:to-blue-600 disabled:opacity-50"
					>
						{loading ? '✨ Generating Suggestions...' : '✨ Generate Headline Variations'}
					</button>
				</div>

				{/* Suggestions Section */}
				<div>
					{suggestions ? (
						<div className="space-y-4 rounded-lg border border-cyan-400/20 bg-cyan-500/5 p-6">
							<h3 className="text-lg font-bold text-cyan-300">📋 Suggested Headlines</h3>
							<div className="space-y-3 whitespace-pre-wrap text-sm text-gray-300">
								{suggestions.split('\n').map((line, idx) => (
									<div key={idx} className="group relative">
										{line.includes('Headline') && (
											<>
												<p className="font-semibold text-white">{line}</p>
												<button
													onClick={() => {
														const headlineText = suggestions
															.split('\n')
															.find((l, i) => i > idx && l.trim().startsWith('Headline'))
														if (headlineText) {
															copyToClipboard(headlineText, idx)
														}
													}}
													className="absolute right-0 top-0 ml-2 rounded bg-cyan-500/20 px-2 py-1 text-xs text-cyan-300 opacity-0 transition group-hover:opacity-100"
												>
													{copiedIndex === idx ? '✓ Copied' : 'Copy'}
												</button>
											</>
										)}
										{line && <p>{line}</p>}
									</div>
								))}
							</div>
						</div>
					) : (
						<div className="flex h-full items-center justify-center rounded-lg border border-white/10 bg-white/5 p-6">
							<p className="text-center text-gray-400">
								Fill in your information and click &quot;Generate Suggestions&quot; to see optimized headlines
							</p>
						</div>
					)}
				</div>
			</div>
		</div>
	)
}

export default LinkedInHeadlineOptimizer
