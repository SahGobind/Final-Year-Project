import { useState } from 'react'

function SkillGapAnalyzer({ onNavigate }) {
	const [jobTitle, setJobTitle] = useState('')
	const [currentSkills, setCurrentSkills] = useState('')
	const [loading, setLoading] = useState(false)
	const [result, setResult] = useState(null)

	const sampleJobSkills = {
		'Senior Software Engineer': ['Python', 'Go', 'Cloud Computing', 'System Design', 'Kubernetes', 'Microservices'],
		'Product Manager': ['Product Strategy', 'Analytics', 'Leadership', 'SQL', 'Figma', 'User Research'],
		'Data Scientist': ['Python', 'Machine Learning', 'SQL', 'TensorFlow', 'Data Visualization', 'Statistics'],
		'UX Designer': ['UI/UX Design', 'Figma', 'User Research', 'Prototyping', 'CSS', 'React'],
		'DevOps Engineer': ['Kubernetes', 'Docker', 'AWS', 'Infrastructure', 'Terraform', 'CI/CD'],
	}

	const handleAnalyze = () => {
		if (!jobTitle.trim() || !currentSkills.trim()) {
			alert('Please fill in job title and current skills')
			return
		}

		setLoading(true)

		// Simulate API call
		setTimeout(() => {
			const requiredSkills = sampleJobSkills[jobTitle] || [
				'Leadership',
				'Problem Solving',
				'Communication',
				'Technical Skills',
			]
			const currentSkillsArray = currentSkills
				.split(',')
				.map((s) => s.trim())
				.filter((s) => s)

			const skillsToLearn = requiredSkills.filter((skill) => !currentSkillsArray.some((s) => s.toLowerCase().includes(skill.toLowerCase())))

			setResult({
				jobTitle,
				requiredSkills,
				currentSkills: currentSkillsArray,
				skillsToLearn,
				matchPercentage: Math.round(((requiredSkills.length - skillsToLearn.length) / requiredSkills.length) * 100),
			})
			setLoading(false)
		}, 1000)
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
					<h1 className="text-2xl font-bold text-slate-800">Skill Gap Analyzer</h1>
				</div>
				<p className="text-sm text-slate-600">Identify the skills you need to land your dream role</p>
			</header>

			<div className="mx-auto max-w-4xl p-5 sm:p-8">
				<div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
					<div className="grid gap-6 md:grid-cols-2">
						{/* Input Section */}
						<div className="space-y-4">
							<div>
								<label className="mb-2 block text-sm font-semibold text-slate-900">Target Job Title</label>
								<select
									value={jobTitle}
									onChange={(e) => setJobTitle(e.target.value)}
									className="w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
								>
									<option value="">Select a job title</option>
									{Object.keys(sampleJobSkills).map((job) => (
										<option key={job} value={job}>
											{job}
										</option>
									))}
								</select>
							</div>

							<div>
								<label className="mb-2 block text-sm font-semibold text-slate-900">Your Current Skills</label>
								<textarea
									value={currentSkills}
									onChange={(e) => setCurrentSkills(e.target.value)}
									placeholder="e.g., Python, React, SQL, AWS"
									rows={4}
									className="w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
								/>
								<p className="mt-1 text-xs text-slate-600">Separate skills with commas</p>
							</div>

							<button
								onClick={handleAnalyze}
								disabled={loading}
								className="w-full rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-3 font-semibold text-white transition hover:from-violet-700 hover:to-purple-700 disabled:opacity-50"
							>
								{loading ? 'Analyzing...' : 'Analyze Gap'}
							</button>
						</div>

						{/* Result Section */}
						{result ? (
							<div className="space-y-4">
								{/* Match Score */}
								<div className="rounded-lg border-2 border-violet-200 bg-violet-50 p-4">
									<p className="text-sm font-semibold text-violet-700">Match Score</p>
									<p className="mt-2 text-4xl font-bold text-violet-600">{result.matchPercentage}%</p>
									<div className="mt-3 h-2 w-full rounded-full bg-violet-100">
										<div
											className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500"
											style={{ width: `${result.matchPercentage}%` }}
										/>
									</div>
								</div>

								{/* Skills to Learn */}
								<div>
									<p className="mb-2 text-sm font-semibold text-slate-900">Skills to Learn ({result.skillsToLearn.length})</p>
									<div className="flex flex-wrap gap-2">
										{result.skillsToLearn.map((skill) => (
											<span key={skill} className="inline-flex items-center rounded-full bg-orange-100 px-3 py-1 text-xs font-medium text-orange-700">
												⭐ {skill}
											</span>
										))}
									</div>
								</div>

								{/* Mastered Skills */}
								<div>
									<p className="mb-2 text-sm font-semibold text-slate-900">Skills You Have</p>
									<div className="flex flex-wrap gap-2">
										{result.currentSkills.slice(0, 5).map((skill) => (
											<span key={skill} className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
												✓ {skill}
											</span>
										))}
										{result.currentSkills.length > 5 && (
											<span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
												+{result.currentSkills.length - 5} more
											</span>
										)}
									</div>
								</div>
							</div>
						) : (
							<div className="flex items-center justify-center rounded-lg border-2 border-dashed border-slate-200 p-8">
								<p className="text-center text-slate-500">
									Select a job title and enter your skills to see your skill gap analysis
								</p>
							</div>
						)}
					</div>

					{/* Learning Resources */}
					{result && result.skillsToLearn.length > 0 && (
						<div className="mt-8 rounded-lg border border-blue-200 bg-blue-50 p-5">
							<h3 className="mb-3 font-semibold text-blue-900">📚 Recommended Learning Path</h3>
							<div className="space-y-2">
								{result.skillsToLearn.map((skill, idx) => (
									<div key={skill} className="flex items-center justify-between rounded-lg bg-white px-4 py-3">
										<span className="text-sm font-medium text-slate-700">
											{idx + 1}. Learn {skill}
										</span>
										<button className="text-xs font-semibold text-blue-600 hover:text-blue-700">Find Courses →</button>
									</div>
								))}
							</div>
						</div>
					)}
				</div>
			</div>
		</main>
	)
}

export default SkillGapAnalyzer
