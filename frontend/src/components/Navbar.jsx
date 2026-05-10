import { useState } from 'react'
import { groupedNavbarTools } from '../data/toolsCatalog'

const toolGroups = Object.entries(groupedNavbarTools)

function Navbar({ activePage, onNavigate }) {
	const [isOpen, setIsOpen] = useState(false)
	const [isToolsOpen, setIsToolsOpen] = useState(false)

	const handleNavigate = (page) => {
		onNavigate(page)
		setIsOpen(false)
		setIsToolsOpen(false)
	}

	return (
		<header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
			<nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
				<button
					type="button"
					onClick={() => handleNavigate('home')}
					className="group flex items-center gap-3"
				>
					<span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-orange-500 text-lg font-bold text-white shadow-md shadow-violet-500/30 transition group-hover:scale-[1.03]">
						R
					</span>
					<span className="text-left">
						<span className="block text-lg font-semibold leading-none tracking-tight text-slate-900">
							ResumeAI
						</span>
						<span className="mt-1 block text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
							AI Career Co-pilot
						</span>
					</span>
				</button>

				<div className="hidden items-center gap-6 md:flex">
					<div className="relative">
						<button
							type="button"
							onClick={() => setIsToolsOpen((current) => !current)}
							className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 transition hover:text-slate-900"
						>
							AI Career Tools
							<svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
								<path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
							</svg>
						</button>

						{isToolsOpen ? (
							<div className="absolute left-0 top-11 z-30 w-80 max-h-[72vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_18px_44px_-22px_rgba(15,23,42,0.45)]">
								{toolGroups.map(([group, items]) => (
									<div key={group} className="mb-2 last:mb-0">
										<p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
											{group}
										</p>
										{items.map((item) => (
											<button
												key={item.label}
												type="button"
												onClick={() => handleNavigate(item.target)}
												className="block w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
											>
												{item.label}
											</button>
										))}
									</div>
								))}
							</div>
						) : null}
					</div>

					<button
						type="button"
						onClick={() => handleNavigate('jobs')}
						className={`text-sm font-semibold transition ${
							activePage === 'jobs'
								? 'text-slate-900'
								: 'text-slate-600 hover:text-slate-900'
						}`}
					>
						Jobs
					</button>
					<button
						type="button"
						onClick={() => handleNavigate('sign-in')}
						className="text-sm font-semibold text-slate-600 transition hover:text-slate-900"
					>
						Sign In
					</button>
				</div>

				<div className="hidden md:block">
					<button
						type="button"
						onClick={() => handleNavigate('sign-up')}
						className="rounded-xl bg-gradient-to-r from-violet-600 to-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-400/25 transition hover:brightness-105"
					>
						Get Started Free
					</button>
				</div>

				<button
					type="button"
					onClick={() => setIsOpen((current) => !current)}
					className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
					aria-label="Toggle navigation menu"
					aria-expanded={isOpen}
				>
					<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
						{isOpen ? (
							<path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
						) : (
							<path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
						)}
					</svg>
				</button>
			</nav>

			{isOpen ? (
				<div className="max-h-[78vh] overflow-y-auto border-t border-slate-200 bg-white px-4 py-4 md:hidden sm:px-6">
					<div className="flex flex-col gap-2">
						<p className="px-2 pt-1 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
							AI Career Tools
						</p>
						{toolGroups.map(([group, items]) => (
							<div key={group} className="mb-1">
								<p className="px-4 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
									{group}
								</p>
								{items.map((item) => (
									<button
										key={item.label}
										type="button"
										onClick={() => handleNavigate(item.target)}
										className="rounded-xl px-4 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
									>
										{item.label}
									</button>
								))}
							</div>
						))}

						<button
							type="button"
							onClick={() => handleNavigate('jobs')}
							className="rounded-xl px-4 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
						>
							Jobs
						</button>
						<button
							type="button"
							onClick={() => handleNavigate('sign-in')}
							className="rounded-xl px-4 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100"
						>
							Sign In
						</button>
						<button
							type="button"
							onClick={() => handleNavigate('sign-up')}
							className="mt-2 rounded-xl bg-gradient-to-r from-violet-600 to-orange-500 px-4 py-2.5 text-sm font-semibold text-white"
						>
							Get Started Free
						</button>
					</div>
				</div>
			) : null}
		</header>
	)
}

export default Navbar
