import { useMemo } from 'react'
import { getTrackedJobs } from '../services/jobTrackerStorage'

const jobs = [
	{ title: 'Software Engineer', company: 'Google', meta: ['Mountain View', 'Remote', 'Full-time'] },
	{ title: 'Product Manager', company: 'Microsoft', meta: ['Redmond', 'Hybrid', 'Full-time'] },
	{ title: 'Data Scientist', company: 'Amazon', meta: ['Seattle', 'Remote', 'Full-time'] },
	{ title: 'UX Designer', company: 'Apple', meta: ['Cupertino', 'On-site', 'Full-time'] },
	{ title: 'DevOps Engineer', company: 'Meta', meta: ['Menlo Park', 'Remote', 'Full-time'] },
]

const sideSections = [
	{
		title: 'Create and Optimize',
		items: [
			{ label: 'AI Resume Builder', target: 'ai-resume-builder' },
			{ label: 'ATS Scanner', target: 'job-match' },
			{ label: 'Cover Letters', target: 'cover-letter' },
			{ label: 'LinkedIn Optimizer', target: 'linkedin' },
		],
	},
	{
		title: 'Job Applications',
		items: [
			{ label: 'Jobs', target: 'jobs' },
			{ label: 'Job Tracker', target: 'jobs' },
			{ label: 'My Profile', target: 'profile' },
			{ label: 'Skill Gap Analyzer', target: 'skill-gap-analyzer' },
		],
	},
	{
		title: 'Interview Preparation',
		items: [
			{ label: 'Interview Practice', target: 'dashboard' },
			{ label: 'AI Interview Agent', target: 'dashboard' },
			{ label: 'Salary Intelligence', target: 'dashboard' },
		],
	},
]

function Dashboard({ onNavigate, onLogout, currentUser }) {
	const navigate = typeof onNavigate === 'function' ? onNavigate : () => {}
	const logout = typeof onLogout === 'function' ? onLogout : () => {}
	const displayName = currentUser?.name?.trim() || currentUser?.email?.split('@')[0] || 'User'
	const avatarLabel = displayName.charAt(0).toUpperCase()
	const trackedJobs = useMemo(() => getTrackedJobs(currentUser?.id), [currentUser?.id])
	const appliedJobsCount = trackedJobs.length
	const applicationsThisWeek = useMemo(() => {
		const now = new Date()
		const weekStart = new Date(now)
		weekStart.setDate(now.getDate() - 7)

		return trackedJobs.filter((job) => {
			const raw = job.appliedAt || job.dateApplied
			if (!raw) return false
			const appliedDate = new Date(raw)
			return !Number.isNaN(appliedDate.getTime()) && appliedDate >= weekStart
		}).length
	}, [trackedJobs])

	return (
		<main className="min-h-screen bg-[#eceff4] text-slate-900">
			<div className="grid min-h-screen lg:grid-cols-[260px_1fr]">
				<aside className="hidden bg-gradient-to-b from-[#0a1a3c] via-[#0e214a] to-[#081733] p-4 text-slate-100 lg:block">
					<div className="mb-6 flex items-center gap-3 px-2">
						<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-cyan-400 text-sm font-bold text-white">
							NR
						</div>
						<div>
							<p className="text-lg font-bold leading-none">NewResumeAI</p>
							<p className="mt-1 text-[11px] uppercase tracking-[0.15em] text-slate-300">AI Career Co-pilot</p>
						</div>
					</div>

					<button
						type="button"
						onClick={() => navigate('dashboard')}
						className="mb-3 w-full rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-500 px-4 py-3 text-left text-sm font-semibold"
					>
						Dashboard
					</button>

					<button
						type="button"
						onClick={() => navigate('all-tools')}
						className="mb-3 w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-left text-sm font-semibold transition hover:bg-white/20"
					>
						✨ All Tools
					</button>

					<button
						type="button"
						onClick={logout}
						className="mb-3 w-full rounded-xl border border-rose-300/50 bg-rose-500/20 px-4 py-3 text-left text-sm font-semibold transition hover:bg-rose-500/30"
					>
						Logout
					</button>

					{sideSections.map((section) => (
						<div key={section.title} className="mb-4 rounded-2xl border border-white/10 bg-white/5 p-3">
							<p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.13em] text-slate-300">
								{section.title}
							</p>
							<div className="space-y-1.5">
								{section.items.map((item) => (
									<button
										key={item.label}
										type="button"
										onClick={() => navigate(item.target)}
										className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-white/10"
									>
										{item.label}
									</button>
								))}
							</div>
						</div>
					))}
				</aside>

				<div className="min-w-0">
					<header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
						<div className="flex items-center gap-3">
							<button
								type="button"
								onClick={() => navigate('home')}
								className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white"
							>
								&lt;
							</button>
							<h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
						</div>
						<div className="flex items-center gap-3">
							<div className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">AI Credits 0/5</div>
							<button
								type="button"
								onClick={logout}
								className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
							>
								Logout
							</button>
							<button
								type="button"
								onClick={() => navigate('profile')}
								className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
								title="My Profile"
								aria-label="Open my profile"
							>
								{avatarLabel}
							</button>
						</div>
					</header>

					<section className="mx-auto max-w-6xl p-5 sm:p-8">
						<p className="text-sm text-slate-500">NewResumeAI</p>
						<div className="mt-2 flex flex-wrap items-center gap-3">
							<h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Welcome back, {displayName}</h2>
							<span className="text-3xl">👋</span>
						</div>
						<p className="mt-2 text-slate-600">Continue your career journey</p>

						<div className="mt-6 grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
							<article className="rounded-2xl border border-violet-200 bg-[#f8f6ff] p-4">
								<div className="mb-4 flex items-center justify-between">
									<h3 className="text-xl font-bold text-slate-900">Trending Jobs</h3>
									<button
										type="button"
										onClick={() => navigate('jobs')}
										className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700"
									>
										Find Jobs
									</button>
								</div>

								<div className="space-y-2.5">
									{jobs.map((job) => (
										<div key={job.title} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5">
											<div className="flex items-center gap-3">
												<div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500">▦</div>
												<div>
													<p className="font-semibold text-slate-900">{job.title}</p>
													<p className="text-sm text-slate-500">{job.company}</p>
													<div className="mt-1 flex flex-wrap gap-1.5">
														{job.meta.map((chip) => (
															<span key={chip} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
																{chip}
															</span>
														))}
													</div>
												</div>
											</div>
										</div>
									))}
								</div>
							</article>

							<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-2">
								<div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-5 text-white sm:col-span-2">
									<p className="text-sm font-semibold text-emerald-100">Jobs Applied</p>
									<p className="mt-2 text-4xl font-bold">{appliedJobsCount}</p>
									<p className="mt-2 text-sm text-emerald-50">{appliedJobsCount ? 'Great momentum! Keep going.' : 'Start applying to jobs!'}</p>
								</div>
								<div className="rounded-2xl bg-gradient-to-br from-fuchsia-500 to-purple-500 p-5 text-white">
									<p className="text-sm font-semibold text-fuchsia-100">Practice Interviews</p>
									<p className="mt-2 text-4xl font-bold">0</p>
									<p className="mt-2 text-sm text-fuchsia-50">Start practicing!</p>
								</div>
								<div className="rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 p-5 text-white">
									<p className="text-sm font-semibold text-orange-100">Avg Interview Score</p>
									<p className="mt-2 text-4xl font-bold">N/A</p>
									<p className="mt-2 text-sm text-orange-50">Take your first interview</p>
								</div>
								<div className="rounded-2xl bg-gradient-to-br from-orange-500 via-amber-500 to-yellow-500 p-5 text-white">
									<p className="text-sm font-semibold text-amber-100">Applications This Week</p>
									<p className="mt-2 text-4xl font-bold">{applicationsThisWeek}</p>
									<p className="mt-2 text-sm text-amber-50">Track your weekly momentum</p>
								</div>
								<div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 p-5 text-white">
									<p className="text-sm font-semibold text-indigo-100">Career Progress</p>
									<p className="mt-2 text-4xl font-bold">25%</p>
									<p className="mt-2 text-sm text-indigo-50">Getting started</p>
								</div>
							</div>
						</div>
					</section>
				</div>
			</div>
		</main>
	)
}

export default Dashboard
