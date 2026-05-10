import { useEffect, useState } from 'react'
import { getCurrentUser } from '../services/auth'
import { addTrackedJob, getTrackedJobs, removeTrackedJob } from '../services/jobTrackerStorage'

const jobListings = [
	{
		id: 1,
		title: 'Senior Software Engineer',
		company: 'Google',
		location: 'Mountain View, CA',
		locationType: 'Remote',
		jobType: 'Full-time',
		salary: '$200k - $250k',
		description: 'Lead the development of core infrastructure systems. Work with a team of talented engineers.',
		skills: ['Python', 'Go', 'Cloud Computing', 'System Design'],
		posted: '2 days ago',
		applicants: 324,
		saved: false,
		matchScore: 92,
	},
	{
		id: 2,
		title: 'Product Manager',
		company: 'Microsoft',
		location: 'Redmond, WA',
		locationType: 'Hybrid',
		jobType: 'Full-time',
		salary: '$180k - $220k',
		description: 'Drive product strategy and roadmap for our cloud services division.',
		skills: ['Product Strategy', 'Analytics', 'Leadership', 'Cloud Services'],
		posted: '1 week ago',
		applicants: 156,
		saved: false,
		matchScore: 78,
	},
	{
		id: 3,
		title: 'Data Scientist',
		company: 'Amazon',
		location: 'Seattle, WA',
		locationType: 'Remote',
		jobType: 'Full-time',
		salary: '$190k - $240k',
		description: 'Build machine learning models that power our recommendation systems.',
		skills: ['Python', 'Machine Learning', 'SQL', 'TensorFlow'],
		posted: '3 days ago',
		applicants: 412,
		saved: false,
		matchScore: 85,
	},
	{
		id: 4,
		title: 'UX Designer',
		company: 'Apple',
		location: 'Cupertino, CA',
		locationType: 'On-site',
		jobType: 'Full-time',
		salary: '$165k - $210k',
		description: 'Design intuitive interfaces for millions of users worldwide.',
		skills: ['UI/UX Design', 'Figma', 'User Research', 'Prototyping'],
		posted: '5 days ago',
		applicants: 289,
		saved: false,
		matchScore: 71,
	},
	{
		id: 5,
		title: 'DevOps Engineer',
		company: 'Meta',
		location: 'Menlo Park, CA',
		locationType: 'Remote',
		jobType: 'Full-time',
		salary: '$175k - $225k',
		description: 'Build and maintain infrastructure at scale for billions of users.',
		skills: ['Kubernetes', 'Docker', 'AWS', 'Infrastructure'],
		posted: '1 week ago',
		applicants: 198,
		saved: false,
		matchScore: 88,
	},
	{
		id: 6,
		title: 'Frontend Engineer',
		company: 'Stripe',
		location: 'San Francisco, CA',
		locationType: 'Hybrid',
		jobType: 'Full-time',
		salary: '$185k - $235k',
		description: 'Build payment processing interfaces used by millions of merchants.',
		skills: ['React', 'TypeScript', 'REST APIs', 'Performance'],
		posted: '4 days ago',
		applicants: 267,
		saved: false,
		matchScore: 91,
	},
]

function Jobs({ onNavigate }) {
	const currentUser = getCurrentUser()
	const [searchTerm, setSearchTerm] = useState('')
	const [selectedJobType, setSelectedJobType] = useState('all')
	const [selectedLocation, setSelectedLocation] = useState('all')
	const [jobs] = useState(jobListings)
	const [selectedJob, setSelectedJob] = useState(null)
	const [appliedJobs, setAppliedJobs] = useState([])
	const [savedJobs, setSavedJobs] = useState([])

	useEffect(() => {
		const trackedJobs = getTrackedJobs(currentUser?.id)
		const sourceIds = trackedJobs
			.map((job) => job.sourceJobId)
			.filter((sourceId) => typeof sourceId === 'number')
		// eslint-disable-next-line react-hooks/set-state-in-effect
		setAppliedJobs(sourceIds)
	}, [currentUser?.id])

	const jobTypes = ['all', 'Full-time', 'Part-time', 'Contract', 'Freelance']
	const locations = ['all', 'Remote', 'On-site', 'Hybrid']

	const filteredJobs = jobs.filter((job) => {
		const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
			job.company.toLowerCase().includes(searchTerm.toLowerCase())
		const matchesJobType = selectedJobType === 'all' || job.jobType === selectedJobType
		const matchesLocation = selectedLocation === 'all' || job.locationType === selectedLocation

		return matchesSearch && matchesJobType && matchesLocation
	})

	const handleSaveJob = (id) => {
		setSavedJobs((prev) => {
			if (prev.includes(id)) {
				return prev.filter((jobId) => jobId !== id)
			}
			return [...prev, id]
		})
	}

	const handleApplyJob = (id) => {
		const selected = jobs.find((job) => job.id === id)
		if (!selected) {
			return
		}

		const trackerJob = {
			id: `job-${selected.id}`,
			sourceJobId: selected.id,
			company: selected.company,
			position: selected.title,
			appliedAt: new Date().toISOString(),
			dateApplied: new Date().toISOString().slice(0, 10),
			status: 'Applied',
			salary: selected.salary,
			location: selected.location,
			notes: `Applied via Jobs page${selected.matchScore ? ` (${selected.matchScore}% match)` : ''}`,
			source: 'Jobs Page',
		}

		addTrackedJob(currentUser?.id, trackerJob)
		setAppliedJobs((prev) => (prev.includes(id) ? prev : [...prev, id]))
	}

	const handleWithdrawJob = (id) => {
		removeTrackedJob(currentUser?.id, `job-${id}`)
		setAppliedJobs((prev) => prev.filter((jobId) => jobId !== id))
	}

	const handleCompareWithResume = () => {
		// Navigate to JobMatch page with job description
		if (typeof onNavigate === 'function') {
			onNavigate('job-match')
		}
	}

	return (
		<main className="min-h-screen bg-[#eceff4]">
			<header className="border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
				<div className="mb-4 flex items-center gap-3">
					<button
						type="button"
						onClick={() => onNavigate?.('dashboard')}
						className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white"
					>
						&lt;
					</button>
					<h1 className="text-2xl font-bold text-slate-800">Jobs</h1>
				</div>
				<p className="text-sm text-slate-600">Browse and apply to opportunities matching your skills</p>
			</header>

			<div className="grid min-h-[calc(100vh-80px)] lg:grid-cols-[320px_1fr]">
				{/* Sidebar - Search & Filters */}
				<aside className="hidden border-r border-slate-200 bg-white p-5 lg:block">
					<div className="space-y-5">
						{/* Search */}
						<div>
							<label className="mb-2 block text-sm font-semibold text-slate-900">Search Jobs</label>
							<input
								type="text"
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								placeholder="Job title, company..."
								className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
							/>
						</div>

						{/* Job Type Filter */}
						<div>
							<label className="mb-3 block text-sm font-semibold text-slate-900">Job Type</label>
							<div className="space-y-2">
								{jobTypes.map((type) => (
									<label key={type} className="flex cursor-pointer items-center gap-2">
										<input
											type="radio"
											name="jobType"
											value={type}
											checked={selectedJobType === type}
											onChange={(e) => setSelectedJobType(e.target.value)}
											className="h-4 w-4 cursor-pointer"
										/>
										<span className="text-sm text-slate-600 capitalize">{type}</span>
									</label>
								))}
							</div>
						</div>

						{/* Location Filter */}
						<div>
							<label className="mb-3 block text-sm font-semibold text-slate-900">Location</label>
							<div className="space-y-2">
								{locations.map((loc) => (
									<label key={loc} className="flex cursor-pointer items-center gap-2">
										<input
											type="radio"
											name="location"
											value={loc}
											checked={selectedLocation === loc}
											onChange={(e) => setSelectedLocation(e.target.value)}
											className="h-4 w-4 cursor-pointer"
										/>
										<span className="text-sm text-slate-600 capitalize">{loc}</span>
									</label>
								))}
							</div>
						</div>

						{/* Stats */}
						<div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
							<p className="text-xs font-semibold text-slate-600">Results found</p>
							<p className="mt-1 text-2xl font-bold text-slate-900">{filteredJobs.length}</p>
						</div>

						<div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
							<p className="text-xs font-semibold text-slate-600">Jobs saved</p>
							<p className="mt-1 text-2xl font-bold text-slate-900">{savedJobs.length}</p>
						</div>

						<div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
							<p className="text-xs font-semibold text-slate-600">Applications sent</p>
							<p className="mt-1 text-2xl font-bold text-slate-900">{appliedJobs.length}</p>
						</div>
					</div>
				</aside>

				{/* Main Content - Job Listings */}
				<div className="flex flex-col lg:grid lg:grid-cols-[1fr_420px]">
					<div className="border-r border-slate-200 bg-white p-5 sm:p-8">
						{filteredJobs.length === 0 ? (
							<div className="flex flex-col items-center justify-center py-12">
								<div className="text-5xl mb-4">🔍</div>
								<p className="text-lg font-semibold text-slate-900">No jobs found</p>
								<p className="mt-2 text-sm text-slate-600">Try adjusting your search or filters</p>
							</div>
						) : (
							<div className="space-y-3">
								{filteredJobs.map((job) => (
									<button
										key={job.id}
										onClick={() => setSelectedJob(job)}
										type="button"
										className={`w-full rounded-xl border-2 p-4 text-left transition ${
											selectedJob?.id === job.id
												? 'border-violet-500 bg-violet-50'
												: 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
										}`}
									>
										<div className="flex items-start justify-between gap-3">
											<div className="flex-1">
												<div className="flex items-center gap-2">
													<h3 className="font-semibold text-slate-900">{job.title}</h3>
													{job.matchScore >= 85 && (
														<span className="inline-flex items-center rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700">
															🔥 {job.matchScore}%
														</span>
													)}
												</div>
												<p className="mt-1 text-sm text-slate-600">{job.company}</p>
												<div className="mt-2 flex flex-wrap gap-2">
													<span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
														📍 {job.locationType}
													</span>
													<span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
														⏱️ {job.jobType}
													</span>
													<span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
														{job.posted}
													</span>
												</div>
											</div>
											<button
												type="button"
												onClick={(e) => {
													e.stopPropagation()
													handleSaveJob(job.id)
												}}
												className={`flex-shrink-0 text-xl transition ${
													savedJobs.includes(job.id) ? 'text-orange-500' : 'text-slate-400 hover:text-orange-500'
												}`}
											>
												{savedJobs.includes(job.id) ? '⭐' : '☆'}
											</button>
										</div>
									</button>
								))}
							</div>
						)}
					</div>

					{/* Job Details Panel */}
					{selectedJob ? (
						<div className="border-t border-slate-200 bg-white p-5 sm:p-8 lg:border-l lg:border-t-0">
							<div className="space-y-5">
								{/* Header */}
								<div>
									<h2 className="text-2xl font-bold text-slate-900">{selectedJob.title}</h2>
									<p className="mt-1 text-base font-semibold text-slate-600">{selectedJob.company}</p>
								</div>

								{/* Match Score */}
								<div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
									<p className="text-xs font-semibold text-blue-700 uppercase">Match Score</p>
									<p className="mt-2 text-3xl font-bold text-blue-600">{selectedJob.matchScore}%</p>
									<p className="mt-1 text-sm text-blue-600">
										{selectedJob.matchScore >= 85 ? '🔥 Excellent fit!' : 'Good opportunity'}
									</p>
								</div>

								{/* Job Details */}
								<div className="space-y-3">
									<div className="rounded-lg bg-slate-50 p-3">
										<p className="text-xs font-semibold text-slate-600">Location</p>
										<p className="mt-1 text-sm font-medium text-slate-900">{selectedJob.location}</p>
									</div>
									<div className="rounded-lg bg-slate-50 p-3">
										<p className="text-xs font-semibold text-slate-600">Salary</p>
										<p className="mt-1 text-sm font-medium text-slate-900">{selectedJob.salary}</p>
									</div>
									<div className="rounded-lg bg-slate-50 p-3">
										<p className="text-xs font-semibold text-slate-600">Applicants</p>
										<p className="mt-1 text-sm font-medium text-slate-900">{selectedJob.applicants} applied</p>
									</div>
								</div>

								{/* Description */}
								<div>
									<h3 className="text-sm font-semibold text-slate-900">About this role</h3>
									<p className="mt-2 text-sm text-slate-600 leading-relaxed">{selectedJob.description}</p>
								</div>

								{/* Required Skills */}
								<div>
									<h3 className="text-sm font-semibold text-slate-900">Required Skills</h3>
									<div className="mt-2 flex flex-wrap gap-2">
										{selectedJob.skills.map((skill) => (
											<span key={skill} className="inline-flex rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700">
												{skill}
											</span>
										))}
									</div>
								</div>

								{/* Action Buttons */}
								<div className="space-y-2 pt-4">
									{appliedJobs.includes(selectedJob.id) ? (
										<div className="rounded-lg border border-green-200 bg-green-50 p-3 text-center">
											<p className="text-sm font-semibold text-green-700">✓ Applied</p>
											<button
												type="button"
												onClick={() => handleWithdrawJob(selectedJob.id)}
												className="mt-2 rounded-md border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
											>
												Withdraw
											</button>
										</div>
									) : (
										<button
											type="button"
											onClick={() => handleApplyJob(selectedJob.id)}
											className="w-full rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-2.5 font-semibold text-white transition hover:from-violet-700 hover:to-purple-700"
										>
											Apply Now
										</button>
									)}

									<button
										type="button"
										onClick={handleCompareWithResume}
										className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 transition hover:bg-slate-50"
									>
										Compare with Resume
									</button>
								</div>
							</div>
						</div>
					) : (
						<div className="hidden flex-col items-center justify-center bg-slate-50 p-8 lg:flex">
							<div className="text-5xl mb-3">👼</div>
							<p className="text-lg font-semibold text-slate-600">Select a job to view details</p>
						</div>
					)}
				</div>
			</div>
		</main>
	)
}

export default Jobs
