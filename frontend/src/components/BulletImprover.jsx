import { useState } from 'react'
import { improveBulletPoints } from '../services/api'

function BulletImprover({ bullets = [], jobDescription = '', onBulletsImproved }) {
	const [inputBullets, setInputBullets] = useState(bullets.join('\n'))
	const [improvedBullets, setImprovedBullets] = useState([])
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')

	const handleImprove = async () => {
		const bulletList = inputBullets
			.split('\n')
			.map((b) => b.replace(/^[-•]\s*/, '').trim())
			.filter((b) => b.length > 0)

		if (bulletList.length === 0) {
			setError('Please enter at least one bullet point')
			return
		}

		setLoading(true)
		setError('')

		try {
			const response = await improveBulletPoints(bulletList, jobDescription)
			setImprovedBullets(response.improved_bullets || [])
			if (onBulletsImproved) {
				onBulletsImproved(response.improved_bullets)
			}
		} catch (err) {
			setError(err?.response?.data?.detail || 'Failed to improve bullets')
		} finally {
			setLoading(false)
		}
	}

	return (
		<div className="space-y-4">
			<div>
				<label className="mb-2 block text-sm font-medium text-slate-700">
					Your Bullet Points
				</label>
				<textarea
					value={inputBullets}
					onChange={(e) => setInputBullets(e.target.value)}
					rows={6}
					placeholder="- Managed team of 5 engineers&#10;- Improved system performance"
					className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
				/>
			</div>

			<button
				onClick={handleImprove}
				disabled={loading}
				className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-70"
			>
				{loading ? '✨ Improving...' : '✨ Boost with AI'}
			</button>

			{error && <p className="text-sm text-rose-600">{error}</p>}

			{improvedBullets.length > 0 && (
				<div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
					<h4 className="mb-3 font-semibold text-emerald-900">Improved Bullets:</h4>
					<ul className="space-y-2">
						{improvedBullets.map((bullet, idx) => (
							<li key={idx} className="flex items-start gap-2 text-sm text-emerald-800">
								<span className="mt-1 text-emerald-600">•</span>
								<span>{bullet}</span>
								<button
									onClick={() => {
										navigator.clipboard.writeText(bullet)
									}}
									className="ml-auto text-xs text-emerald-600 hover:text-emerald-700"
									title="Copy to clipboard"
								>
									📋
								</button>
							</li>
						))}
					</ul>
				</div>
			)}
		</div>
	)
}

export default BulletImprover
