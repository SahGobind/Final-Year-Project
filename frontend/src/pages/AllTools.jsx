import { useState } from 'react'
import { toolsCatalog } from '../data/toolsCatalog'

const tools = toolsCatalog

function AllTools({ onNavigate }) {
	const [searchTerm, setSearchTerm] = useState('')
	const [filterPremium, setFilterPremium] = useState(false)

	const filteredTools = tools.filter((tool) => {
		const matchesSearch = tool.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
			tool.description.toLowerCase().includes(searchTerm.toLowerCase())
		const matchesFilter = !filterPremium || tool.premium

		return matchesSearch && matchesFilter
	})

	return (
		<main className="min-h-screen bg-[#eceff4]">
			{/* Header */}
			<header className="border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
				<div className="mb-4 flex items-center gap-3">
					<button
						type="button"
						onClick={() => onNavigate?.('dashboard')}
						className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white"
					>
						&lt;
					</button>
					<h1 className="text-2xl font-bold text-slate-800">Your AI Career Tools</h1>
				</div>
				<p className="text-sm text-slate-600">Everything you need to land your dream job</p>
			</header>

			<div className="mx-auto max-w-7xl p-5 sm:p-8">
				{/* Search & Filter Bar */}
				<div className="mb-8 grid gap-4 md:grid-cols-[1fr_200px]">
					<div>
						<input
							type="text"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							placeholder="Search tools..."
							className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
						/>
					</div>
					<label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm transition hover:bg-slate-50">
						<input
							type="checkbox"
							checked={filterPremium}
							onChange={(e) => setFilterPremium(e.target.checked)}
							className="h-4 w-4 cursor-pointer"
						/>
						<span className="text-slate-600">Premium Only</span>
					</label>
				</div>

				{/* Tools Grid */}
				<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{filteredTools.length === 0 ? (
						<div className="col-span-full flex flex-col items-center justify-center py-12">
							<div className="text-5xl mb-4">🔍</div>
							<p className="text-lg font-semibold text-slate-900">No tools found</p>
							<p className="mt-2 text-sm text-slate-600">Try adjusting your search or filters</p>
						</div>
					) : (
						filteredTools.map((tool) => (
							<button
								key={tool.id}
								type="button"
								onClick={() => onNavigate?.(tool.target)}
								className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-slate-300 hover:shadow-lg"
							>
								{/* Background gradient */}
								<div
									className={`absolute inset-0 bg-gradient-to-br ${tool.color} opacity-0 transition group-hover:opacity-10`}
								/>

								{/* Badges */}
								<div className="mb-3 flex items-center justify-between gap-2">
									<span className="text-3xl">{tool.icon}</span>
									<div className="flex gap-2">
										{tool.new && (
											<span className="inline-flex rounded-full bg-yellow-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-yellow-700">
												New
											</span>
										)}
										{tool.premium && (
											<span className="inline-flex rounded-full bg-orange-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-700">
												Premium
											</span>
										)}
									</div>
								</div>

								{/* Title & Description */}
								<h3 className="text-lg font-bold text-slate-900">{tool.title}</h3>
								<p className="mt-1 text-xs text-slate-600 leading-relaxed">{tool.description}</p>

								{/* Content Section */}
								<div className="mt-4 space-y-2">
									{/* Usage Bar */}
									{tool.usage && (
										<div>
											<div className="mb-1 flex items-center justify-between text-xs">
												<span className="text-slate-600">Usage</span>
												<span className="font-semibold text-slate-900">
													{tool.usage[0]}/{tool.usage[1]}
												</span>
											</div>
											<div className="h-2 w-full rounded-full bg-slate-100">
												<div
													className={`h-full rounded-full bg-gradient-to-r ${tool.color}`}
													style={{ width: `${(tool.usage[0] / tool.usage[1]) * 100}%` }}
												/>
											</div>
										</div>
									)}

									{/* Score Display */}
									{tool.score && (
										<div className="rounded-lg bg-slate-50 px-3 py-2 text-center">
											<p className="text-sm font-bold text-slate-900">{tool.score}</p>
										</div>
									)}

									{/* Match Data */}
									{tool.matchData && (
										<div className="space-y-1">
											{tool.matchData.map((match) => (
												<div key={match.role} className="flex items-center justify-between text-xs">
													<span className="text-slate-600">{match.role}</span>
													<span className="font-semibold text-slate-900">{match.score}%</span>
												</div>
											))}
											<button
												type="button"
												className="mt-2 text-xs font-semibold text-violet-600 hover:text-violet-700"
											>
												Find Jobs →
											</button>
										</div>
									)}

									{/* Salary Display */}
									{tool.salary && (
										<div>
											<p className="text-2xl font-bold text-green-600">{tool.salary}</p>
											<p className="text-xs text-slate-600">{tool.meta}</p>
										</div>
									)}
								</div>

								{/* Footer */}
								<div className="absolute bottom-0 left-0 right-0 top-0 transition group-hover:from-blue-400/5 group-hover:to-transparent" />
							</button>
						))
					)}
				</div>

				{/* Stats Section */}
				<div className="mt-12 grid gap-4 sm:grid-cols-3">
					<div className="rounded-xl border border-slate-200 bg-white p-4">
						<p className="text-xs font-semibold text-slate-600">Total Tools</p>
						<p className="mt-2 text-3xl font-bold text-slate-900">{tools.length}</p>
					</div>
					<div className="rounded-xl border border-slate-200 bg-white p-4">
						<p className="text-xs font-semibold text-slate-600">Premium Tools</p>
						<p className="mt-2 text-3xl font-bold text-orange-600">{tools.filter((t) => t.premium).length}</p>
					</div>
					<div className="rounded-xl border border-slate-200 bg-white p-4">
						<p className="text-xs font-semibold text-slate-600">New This Month</p>
						<p className="mt-2 text-3xl font-bold text-yellow-600">{tools.filter((t) => t.new).length}</p>
					</div>
				</div>
			</div>
		</main>
	)
}

export default AllTools
