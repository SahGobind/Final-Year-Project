const highlightStats = [
	{ label: 'Avg ATS Lift', value: '+32%' },
	{ label: 'Time Saved', value: '4.7 hrs/wk' },
	{ label: 'Interview Call Rate', value: '2.4x' },
]

const featureCards = [
	{
		title: 'Role-Tuned Resume Studio',
		description: 'Turn a generic resume into a role-specific version using ATS keywords, semantic matching, and strong achievement language.',
		tag: 'Precision Writing',
		accent: 'from-emerald-500 to-cyan-500',
	},
	{
		title: 'AI Job Matching Engine',
		description: 'Upload your resume once and rank live job listings by fit score, semantic similarity, and role-priority boost.',
		tag: 'Live Ranking',
		accent: 'from-indigo-500 to-sky-500',
	},
	{
		title: 'Cover Letter + Bullet Optimizer',
		description: 'Generate tailored cover letters and auto-rewrite bullets that mirror the target job description.',
		tag: 'Auto Optimization',
		accent: 'from-fuchsia-500 to-orange-500',
	},
	{
		title: 'Export-Ready Workflow',
		description: 'Download polished resume and cover letter files in recruiter-friendly formats without manual cleanup.',
		tag: 'One Click Export',
		accent: 'from-orange-500 to-amber-500',
	},
]

const steps = [
	{
		title: 'Upload Resume',
		detail: 'PDF, DOCX, or pasted text. We parse and normalize content instantly.',
	},
	{
		title: 'Pick Target Role',
		detail: 'Set your desired role and compare against real job descriptions.',
	},
	{
		title: 'Optimize & Apply',
		detail: 'Get ATS score, rewritten bullets, and application-ready documents.',
	},
]

function Home({ onNavigate, currentUser }) {
	const primaryTarget = currentUser ? 'dashboard' : 'sign-in'
	const primaryLabel = currentUser ? 'Go to Dashboard' : 'Sign In to Continue'

	return (
		<main className="min-h-screen bg-[radial-gradient(circle_at_10%_12%,_#cffafe_0%,_#e0f2fe_28%,_#f8fafc_60%,_#fff7ed_100%)] px-4 pb-16 pt-10 sm:px-6 lg:px-10">
			<div className="mx-auto max-w-7xl">
				<section className="relative overflow-hidden rounded-[28px] border border-white/70 bg-white/85 p-8 shadow-[0_24px_65px_-34px_rgba(15,23,42,0.55)] backdrop-blur-md lg:p-12">
					<div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-gradient-to-br from-cyan-300/30 to-blue-400/20 blur-2xl" />
					<div className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-gradient-to-br from-amber-200/40 to-orange-300/20 blur-2xl" />

					<div className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
						<div>
							<p className="inline-flex rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.17em] text-cyan-700">
								Career Workflow OS
							</p>
							<h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-[3.2rem]">
								Stop guessing.
								<span className="block bg-gradient-to-r from-emerald-500 via-cyan-500 to-blue-600 bg-clip-text text-transparent">
									Start applying with signal.
								</span>
							</h1>
							<p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
								From resume optimization to job-fit ranking, everything is designed to improve interview conversion, not just polish text.
							</p>

							<div className="mt-8 flex flex-wrap items-center gap-3">
								<button
									type="button"
									onClick={() => onNavigate(primaryTarget)}
									className="rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-400/25 transition hover:brightness-105"
								>
									{primaryLabel}
								</button>
								<button
									type="button"
									onClick={() => onNavigate('job-match')}
									className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
								>
									Check ATS Score (No Sign Up)
								</button>
							</div>
							<p className="mt-3 text-sm text-slate-600">
								You can analyze ATS score directly from home without signup. Signup is only needed for dashboard features.
							</p>
						</div>

						<div className="grid gap-3">
							{highlightStats.map((item) => (
								<div key={item.label} className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-[0_10px_24px_-20px_rgba(15,23,42,0.5)]">
									<p className="text-xs uppercase tracking-[0.14em] text-slate-500">{item.label}</p>
									<p className="mt-1 text-2xl font-semibold text-slate-900">{item.value}</p>
								</div>
							))}
						</div>
					</div>
				</section>

				<section className="mt-12">
					<div className="mb-6 flex items-end justify-between gap-3">
						<div>
							<p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-700">Platform Features</p>
							<h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Built to improve interview outcomes</h2>
						</div>
						<button
							type="button"
							onClick={() => onNavigate('all-tools')}
							className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
						>
							Explore All Tools
						</button>
					</div>

					<div className="grid gap-5 md:grid-cols-2">
						{featureCards.map((card) => (
							<article
								key={card.title}
								className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_14px_32px_-18px_rgba(15,23,42,0.35)]"
							>
								<div className={`absolute right-0 top-0 h-1.5 w-24 bg-gradient-to-r ${card.accent}`} />
								<p className="text-xs font-semibold uppercase tracking-[0.13em] text-slate-500">{card.tag}</p>
								<h3 className="mt-2 text-xl font-semibold text-slate-900">{card.title}</h3>
								<p className="mt-2 text-sm leading-relaxed text-slate-600">{card.description}</p>
							</article>
						))}
					</div>
				</section>

				<section className="mt-12 grid gap-5 lg:grid-cols-[1fr_1fr]">
					<div className="rounded-3xl border border-slate-200 bg-slate-900 p-7 text-slate-100 shadow-[0_20px_45px_-26px_rgba(15,23,42,0.75)]">
						<p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">How It Works</p>
						<h3 className="mt-2 text-2xl font-semibold text-white">3-step high-conversion loop</h3>
						<div className="mt-5 space-y-4">
							{steps.map((step, index) => (
								<div key={step.title} className="rounded-xl border border-white/10 bg-white/5 p-4">
									<p className="text-xs font-semibold uppercase tracking-[0.13em] text-cyan-200">Step {index + 1}</p>
									<p className="mt-1 font-semibold text-white">{step.title}</p>
									<p className="mt-1 text-sm text-slate-300">{step.detail}</p>
								</div>
							))}
						</div>
					</div>

					<div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-[0_20px_45px_-26px_rgba(15,23,42,0.45)]">
						<p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Get Started</p>
						<h3 className="mt-2 text-2xl font-semibold text-slate-900">Use the workflow that fits your goal</h3>
						<div className="mt-5 grid gap-3 sm:grid-cols-2">
							<button
								type="button"
							onClick={() => onNavigate('ai-resume-builder')}
							className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
						>
							AI Resume Builder
							</button>
							<button
								type="button"
								onClick={() => onNavigate('job-match')}
								className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
							>
								ATS Score Analyzer
							</button>
							<button
								type="button"
								onClick={() => onNavigate('cover-letter')}
								className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
							>
								Cover Letter AI
							</button>
							<button
								type="button"
								onClick={() => onNavigate('ai-job-matching')}
								className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
							>
								AI Job Matching
							</button>
						</div>
						<div className="mt-6 flex flex-wrap items-center gap-3">
							<button
								type="button"
								onClick={() => onNavigate(primaryTarget)}
								className="rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-105"
							>
								{primaryLabel}
							</button>
							{currentUser ? null : (
								<button
									type="button"
									onClick={() => onNavigate('sign-up')}
									className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
								>
									Create Free Account
								</button>
							)}
						</div>
					</div>
				</section>
			</div>
		</main>
	)
}

export default Home
