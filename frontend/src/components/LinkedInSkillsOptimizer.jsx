import { useState } from 'react'
import { optimizeLinkedInSkills } from '../services/api'

function LinkedInSkillsOptimizer({ onDataSaved, defaultData = {} }) {
	const defaultSkillsArray = Array.isArray(defaultData.skills)
		? defaultData.skills
		: String(defaultData.skills || '')
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean)

	const [formData, setFormData] = useState({
		currentSkills: defaultSkillsArray.join(', '),
		jobTitle: defaultData.jobTitle || '',
		targetRoles: '',
	})
	const [analysis, setAnalysis] = useState(null)
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')
	const [skillsArray, setSkillsArray] = useState(defaultSkillsArray)

	const handleChange = (field) => (e) => {
		const value = e.target.value
		setFormData({ ...formData, [field]: value })

		if (field === 'currentSkills') {
			setSkillsArray(
				value
					.split(',')
					.map((skill) => skill.trim())
					.filter(Boolean),
			)
		}
	}

	const handleAddSkill = (skill) => {
		if (skill && !skillsArray.includes(skill)) {
			const updated = [...skillsArray, skill]
			setSkillsArray(updated)
			setFormData({ ...formData, currentSkills: updated.join(', ') })
		}
	}

	const handleRemoveSkill = (index) => {
		const updated = skillsArray.filter((_, i) => i !== index)
		setSkillsArray(updated)
		setFormData({ ...formData, currentSkills: updated.join(', ') })
	}

	const handleOptimize = async () => {
		if (skillsArray.length === 0) {
			setError('Please enter at least one skill')
			return
		}

		setLoading(true)
		setError('')
		setAnalysis(null)

		try {
			const response = await optimizeLinkedInSkills(
				skillsArray,
				formData.jobTitle,
				formData.targetRoles
			)
			setAnalysis(response.analysis || response)
			onDataSaved({ skills: skillsArray })
		} catch (err) {
			setError(err?.response?.data?.detail || 'Failed to optimize skills')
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
			<h2 className="mb-2 text-3xl font-bold text-white">🎯 Skills Optimizer</h2>
			<p className="mb-6 text-gray-300">
				Strategically arrange your skills to match recruiter searches. Prioritize skills that matter most for your target roles.
			</p>

			<div className="grid gap-8 lg:grid-cols-2">
				{/* Input Section */}
				<div className="space-y-4">
					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Current Skills</span>
						<textarea
							value={formData.currentSkills}
							onChange={handleChange('currentSkills')}
							placeholder="Enter skills separated by commas (e.g., React, Python, Node.js)"
							rows={6}
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					{/* Skills List Display */}
					{skillsArray.length > 0 && (
						<div className="space-y-2">
							<span className="text-xs font-semibold text-gray-400">Your Skills:</span>
							<div className="flex flex-wrap gap-2">
								{skillsArray.map((skill, idx) => (
									<span
										key={idx}
										className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-500/20 to-purple-500/20 px-3 py-1 text-sm text-blue-300 border border-blue-500/30"
									>
										{skill}
										<button
											onClick={() => handleRemoveSkill(idx)}
											className="hover:text-red-400"
										>
											✕
										</button>
									</span>
								))}
							</div>
						</div>
					)}

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Target Job Titles</span>
						<input
							type="text"
							value={formData.jobTitle}
							onChange={handleChange('jobTitle')}
							placeholder="e.g., Senior Full Stack Developer"
							className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white outline-none ring-cyan-400/20 transition focus:border-cyan-400 focus:bg-white/10 focus:ring-2"
						/>
					</label>

					<label className="block">
						<span className="mb-2 block text-sm font-semibold text-gray-300">Target Roles / Industries</span>
						<input
							type="text"
							value={formData.targetRoles}
							onChange={handleChange('targetRoles')}
							placeholder="e.g., Startup, Tech, SaaS"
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
						{loading ? '🔄 Analyzing Skills...' : '🔄 Optimize My Skills'}
					</button>
				</div>

				{/* Output Section */}
				<div>
					{analysis ? (
						<div className="space-y-4">
							{/* Prioritized Skills */}
							<div className="rounded-lg border border-green-400/20 bg-green-500/5 p-4">
								<div className="mb-3 flex items-center justify-between">
									<h3 className="font-bold text-green-300">✅ Prioritized Skills</h3>
									<button
										onClick={() =>
											copyToClipboard(
												analysis.prioritized_skills ? analysis.prioritized_skills.join(', ') : ''
											)
										}
										className="rounded bg-green-500/20 px-2 py-1 text-xs text-green-300 hover:bg-green-500/30"
									>
										Copy
									</button>
								</div>
								<div className="flex flex-wrap gap-2">
									{analysis.prioritized_skills && analysis.prioritized_skills.length > 0 ? (
										analysis.prioritized_skills.slice(0, 8).map((skill, idx) => (
											<span
												key={idx}
												className="rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-300 border border-green-500/30"
											>
												#{idx + 1} {skill}
											</span>
										))
									) : (
										<p className="text-sm text-gray-400">No prioritized skills</p>
									)}
								</div>
							</div>

							{/* Skills to Add */}
							{analysis.skills_to_add && analysis.skills_to_add.length > 0 && (
								<div className="rounded-lg border border-blue-400/20 bg-blue-500/5 p-4">
									<h3 className="mb-3 font-bold text-blue-300">➕ Skills to Add</h3>
									<div className="flex flex-wrap gap-2">
										{analysis.skills_to_add.slice(0, 5).map((skill, idx) => (
											<span
												key={idx}
												onClick={() => handleAddSkill(skill)}
												className="cursor-pointer rounded-full bg-blue-500/20 px-3 py-1 text-xs text-blue-300 border border-blue-500/30 hover:bg-blue-500/30 transition"
											>
												+{skill}
											</span>
										))}
									</div>
									<p className="mt-2 text-xs text-gray-400">Click to add a skill</p>
								</div>
							)}

							{/* Skills to Remove */}
							{analysis.skills_to_remove && analysis.skills_to_remove.length > 0 && (
								<div className="rounded-lg border border-orange-400/20 bg-orange-500/5 p-4">
									<h3 className="mb-3 font-bold text-orange-300">🗑️ Skills to Remove</h3>
									<div className="flex flex-wrap gap-2">
										{analysis.skills_to_remove.map((skill, idx) => (
											<span
												key={idx}
												className="rounded-full bg-orange-500/20 px-3 py-1 text-xs text-orange-300 border border-orange-500/30"
											>
												{skill}
											</span>
										))}
									</div>
								</div>
							)}

							{/* Recommendations */}
							{analysis.recommendations && (
								<div className="rounded-lg border border-purple-400/20 bg-purple-500/5 p-4">
									<h3 className="mb-2 font-bold text-purple-300">💡 Recommendations</h3>
									<p className="text-xs leading-relaxed text-gray-300">{analysis.recommendations}</p>
								</div>
							)}
						</div>
					) : (
						<div className="flex h-full items-center justify-center rounded-lg border border-white/10 bg-white/5 p-6">
							<p className="text-center text-gray-400">
								Skills analysis will appear here. Enter your skills to get personalized recommendations.
							</p>
						</div>
					)}
				</div>
			</div>
		</div>
	)
}

export default LinkedInSkillsOptimizer
