import CoverLetterGenerator from '../components/CoverLetterGenerator'

function CoverLetterPage({ onNavigate }) {
	return (
		<main className="min-h-screen bg-[radial-gradient(circle_at_top_right,_#fef3c7_0%,_#f8fafc_42%,_#e0f2fe_100%)] px-4 py-8 sm:px-6 lg:px-10">
			<div className="mx-auto max-w-7xl">
				<header className="mb-6 rounded-3xl border border-white/70 bg-white/85 p-6 shadow-[0_18px_58px_-28px_rgba(15,23,42,0.45)] backdrop-blur-md sm:p-8">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex items-center gap-3">
							<button
								type="button"
								onClick={() => onNavigate?.('all-tools')}
								className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white"
							>
								&lt;
							</button>
							<div>
								<p className="inline-flex rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-700">
									Professional Writing Suite
								</p>
								<h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
									Cover Letter Generator
								</h1>
							</div>
						</div>
					</div>
					<p className="mt-4 max-w-3xl text-sm text-slate-600 sm:text-base">
						Generate recruiter-ready cover letters with ATS scoring, keyword match insights, and export options.
					</p>
				</header>

				<CoverLetterGenerator mode="page" />
			</div>
		</main>
	)
}

export default CoverLetterPage
