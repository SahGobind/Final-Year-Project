import { useState } from 'react'
import { optimizeLinkedInSummary } from '../services/api'

function LinkedInSummaryOptimizer({ onDataSaved, defaultData = {} }) {
	const [formData, setFormData] = useState({
		currentSummary: defaultData.summary || '',
		jobTitle: defaultData.jobTitle || '',
		specialties: '',
	})
	const [optimizedSummary, setOptimizedSummary] = useState('')
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')

	const handleChange = (field) => (e) => {
		setFormData({ ...formData, [field]: e.target.value })
	}

	const handleOptimize = async () => {
		if (!formData.currentSummary.trim()) {
			setError('Please enter your current summary')
			return
		}

		setLoading(true)
		setError('')
		setOptimizedSummary('')

		try {
			const response = await optimizeLinkedInSummary(
				formData.currentSummary,
				formData.jobTitle,
				formData.specialties
			)
			setOptimizedSummary(response.optimized_summary)
			onDataSaved({ summary: formData.currentSummary })
		} catch (err) {
			setError(err?.response?.data?.detail || 'Failed to optimize summary')
		} finally {
			setLoading(false)
		}
	}

	const copyToClipboard = (text) => {
		navigator.clipboard.writeText(text)
		alert('Copied to clipboard!')
	}

	return (
		<div>
			<h2 className="mb-2 text-3xl font-bold text-white">📝 Summary Optimizer</h2>
			<p className="mb-6 text-gray-300">
				Transform your about section into a compelling narrative that highlights your value proposition and attracts recruiters.
			</p>

			<div className="grid gap-8 lg:grid-cols-2">
				{/* Input Section */}
				<div className="space-y-4">
					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Current Summary / About</span>
						<textarea
							value={formData.currentSummary}
							onChange={handleChange('currentSummary')}
							placeholder="Paste your current LinkedIn summary here..."
							rows={8}
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Current Job Title</span>
						<input
							type="text"
							value={formData.jobTitle}
							onChange={handleChange('jobTitle')}
							placeholder="e.g., Senior Software Engineer"
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Specialties / Niches</span>
						<input
							type="text"
							value={formData.specialties}
							onChange={handleChange('specialties')}
							placeholder="e.g., Fintech, SaaS, Mobile Development"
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
						className="w-full rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 px-6 py-3 font-semibold text-white transition hover:from-blue-600 hover:to-purple-600 disabled:opacity-50"
					>
						{loading ? '✨ Optimizing Summary...' : '✨ Optimize My Summary'}
					</button>
				</div>

				{/* Output Section */}
				<div>
					{optimizedSummary ? (
						<div className="space-y-4 rounded-lg border border-cyan-400/20 bg-cyan-500/5 p-6">
							<div className="flex items-center justify-between">
								<h3 className="text-lg font-bold text-cyan-300">✨ Optimized Summary</h3>
								<button
									onClick={() => copyToClipboard(optimizedSummary)}
									className="rounded bg-cyan-500/20 px-3 py-1 text-sm text-cyan-300 hover:bg-cyan-500/30"
								>
									📋 Copy
								</button>
							</div>
							<div className="space-y-3 text-sm text-gray-300">
								<p className="border-l-2 border-cyan-400 pl-4 text-gray-200 leading-relaxed">
									{optimizedSummary}
								</p>
								<p className="text-xs text-gray-400">
									Character count: {optimizedSummary.length} / 2000
								</p>
								<div className="h-2 w-full rounded-full bg-white/10">
									<div
										className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
										style={{ width: `${Math.min((optimizedSummary.length / 2000) * 100, 100)}%` }}
									/>
								</div>
							</div>

							{/* Comparison */}
							<div className="rounded-lg bg-white/5 p-4">
								<p className="mb-3 text-xs font-semibold uppercase text-gray-400">Before vs After</p>
								<div className="space-y-2 text-xs">
									<div>
										<p className="text-red-300">Before ({formData.currentSummary.length} chars):</p>
										<p className="mt-1 line-clamp-2 text-gray-400">{formData.currentSummary}</p>
									</div>
									<div>
										<p className="text-green-300">After ({optimizedSummary.length} chars):</p>
										<p className="mt-1 line-clamp-2 text-gray-400">{optimizedSummary}</p>
									</div>
								</div>
							</div>
						</div>
					) : (
						<div className="flex h-full items-center justify-center rounded-lg border border-white/10 bg-white/5 p-6">
							<p className="text-center text-gray-400">
								Your optimized summary will appear here. Start by pasting your current summary.
							</p>
						</div>
					)}
				</div>
			</div>
		</div>
	)
}

export default LinkedInSummaryOptimizer
