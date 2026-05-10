import { useState } from 'react'
import LinkedInHeadlineOptimizer from '../components/LinkedInHeadlineOptimizer'
import LinkedInSummaryOptimizer from '../components/LinkedInSummaryOptimizer'
import LinkedInSkillsOptimizer from '../components/LinkedInSkillsOptimizer'
import LinkedInProfileReview from '../components/LinkedInProfileReview'

function LinkedInOptimizer() {
	const [activeTab, setActiveTab] = useState('profile-review')
	const [savedData, setSavedData] = useState({
		headline: '',
		summary: '',
		skills: [],
		experience: '',
		jobTitle: '',
		yearsExperience: 0,
	})

	const tabs = [
		{
			id: 'profile-review',
			icon: '📊',
			name: 'Profile Review',
			description: 'Comprehensive analysis of your entire profile',
		},
		{
			id: 'headline',
			icon: '⭐',
			name: 'Headline Optimizer',
			description: 'Craft compelling headline variations',
		},
		{
			id: 'summary',
			icon: '📝',
			name: 'Summary Optimizer',
			description: 'Enhance your about/summary section',
		},
		{
			id: 'skills',
			icon: '🎯',
			name: 'Skills Optimizer',
			description: 'Reorder and optimize your skills',
		},
	]

	const handleDataSaved = (data) => {
		const normalizedSkills = Array.isArray(data.skills)
			? data.skills
			: String(data.skills || '')
				.split(',')
				.map((item) => item.trim())
				.filter(Boolean)

		setSavedData((prev) => ({
			...prev,
			...data,
			skills: normalizedSkills.length ? normalizedSkills : prev.skills,
		}))
	}

	return (
		<main className="min-h-screen bg-gradient-to-br from-violet-900 via-indigo-900 to-purple-900 px-4 py-8 sm:px-6 lg:px-10">
			{/* Header */}
			<div className="mb-10 text-center">
				<div className="mb-4 inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-4 py-2 backdrop-blur-sm">
					<span className="text-lg">⭐</span>
					<span className="text-sm font-medium text-purple-200">AI LinkedIn Profile Optimizer</span>
				</div>
				<h1 className="text-center text-5xl font-bold tracking-tight text-white sm:text-5xl">
					Transform Your LinkedIn Profile
					<br />
					<span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-400 bg-clip-text text-transparent">
						into a Recruiter Magnet
					</span>
				</h1>
				<p className="mx-auto mt-6 max-w-2xl text-lg text-purple-200">
					Enhance your LinkedIn profile with AI-driven suggestions. Optimize your headline, summary, and skills to attract more
					recruiters and expand your professional network.
				</p>

				<div className="mt-8 flex flex-wrap items-center justify-center gap-6">
					<div className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 backdrop-blur-sm">
						<span className="text-2xl">⬆️</span>
						<span className="text-sm font-medium text-white">Increase Profile Views</span>
					</div>
					<div className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 backdrop-blur-sm">
						<span className="text-2xl">👥</span>
						<span className="text-sm font-medium text-white">Trusted by Industry Leaders</span>
					</div>
				</div>
			</div>

			{/* Tab Navigation */}
			<div className="mx-auto max-w-7xl">
				<div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
					{tabs.map((tab) => (
						<button
							key={tab.id}
							onClick={() => setActiveTab(tab.id)}
							className={`group relative overflow-hidden rounded-2xl px-4 py-4 transition-all duration-300 sm:px-6 ${
								activeTab === tab.id
									? 'border border-cyan-400/50 bg-gradient-to-br from-cyan-500/20 via-blue-500/20 to-purple-500/20 shadow-lg shadow-cyan-500/20'
									: 'border border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
							}`}
						>
							<div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
							<div className="relative">
								<div className="text-2xl">{tab.icon}</div>
								<p className="mt-2 text-xs font-bold uppercase tracking-wider text-white sm:text-sm">{tab.name}</p>
								<p className="hidden text-xs text-gray-400 sm:block">{tab.description}</p>
							</div>
						</button>
					))}
				</div>

				{/* Tab Content */}
				<div className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900/50 via-purple-900/30 to-slate-900/50 backdrop-blur-xl">
					<div className="p-6 sm:p-10">
						{activeTab === 'profile-review' && (
							<LinkedInProfileReview onDataSaved={handleDataSaved} defaultData={savedData} />
						)}

						{activeTab === 'headline' && (
							<LinkedInHeadlineOptimizer onDataSaved={handleDataSaved} defaultData={savedData} />
						)}

						{activeTab === 'summary' && (
							<LinkedInSummaryOptimizer onDataSaved={handleDataSaved} defaultData={savedData} />
						)}

						{activeTab === 'skills' && (
							<LinkedInSkillsOptimizer onDataSaved={handleDataSaved} defaultData={savedData} />
						)}
					</div>
				</div>

				{/* Pro Tips */}
				<div className="mt-10 grid gap-4 sm:grid-cols-3">
					<div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-4 backdrop-blur-sm">
						<h3 className="font-semibold text-cyan-300">💡 Pro Tip: Keywords Matter</h3>
						<p className="mt-2 text-sm text-cyan-200">
							Include industry keywords in your headline, summary, and skills to improve discoverability by recruiters.
						</p>
					</div>
					<div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-4 backdrop-blur-sm">
						<h3 className="font-semibold text-blue-300">💡 Pro Tip: Focus on Value</h3>
						<p className="mt-2 text-sm text-blue-200">
							Highlight what value you bring to employers, not just what you&apos;ve done. Use metrics and results.
						</p>
					</div>
					<div className="rounded-xl border border-purple-500/20 bg-purple-500/10 p-4 backdrop-blur-sm">
						<h3 className="font-semibold text-purple-300">💡 Pro Tip: Start Strong</h3>
						<p className="mt-2 text-sm text-purple-200">
							Your headline and first 2 lines of summary are crucial. Make them powerful and attention-grabbing.
						</p>
					</div>
				</div>
			</div>
		</main>
	)
}

export default LinkedInOptimizer
