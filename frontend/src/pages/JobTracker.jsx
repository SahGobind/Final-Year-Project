import { useEffect, useMemo, useState } from 'react'
import { getCurrentUser } from '../services/auth'
import { getTrackedJobs, removeTrackedJob, updateTrackedJob } from '../services/jobTrackerStorage'

const JOB_MATCH_PREFILL_KEY = 'resumeai_job_match_prefill'
const INTERVIEW_CONTEXT_KEY = 'resumeai_interview_context'

const statusColors = {
	Applied: { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' },
	Interview: { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
	Offered: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200' },
	Rejected: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200' },
	Negotiating: { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200' },
}

const formatAppliedDateTime = (job) => {
	const raw = job.appliedAt || job.dateApplied
	if (!raw) {
		return 'N/A'
	}

	const parsed = new Date(raw)
	if (Number.isNaN(parsed.getTime())) {
		return String(raw)
	}

	return parsed.toLocaleString('en-IN', {
		year: 'numeric',
		month: 'short',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
	})
}

function JobTracker({ onNavigate }) {
	const currentUser = getCurrentUser()
	const [applications, setApplications] = useState([])
	const [selectedStatus, setSelectedStatus] = useState('All')
	const [selectedJob, setSelectedJob] = useState(null)
	const [viewMode, setViewMode] = useState('list') // list or calendar
	const [noteInput, setNoteInput] = useState('')

	useEffect(() => {
		const storedApplications = getTrackedJobs(currentUser?.id)
		// eslint-disable-next-line react-hooks/set-state-in-effect
		setApplications(storedApplications)
		setSelectedJob((prev) => {
			if (!prev) return null
			return storedApplications.find((app) => app.id === prev.id) || null
		})
	}, [currentUser?.id])

	const statuses = ['All', 'Applied', 'Interview', 'Offered', 'Rejected', 'Negotiating']
	const filteredApplications = selectedStatus === 'All'
		? applications
		: applications.filter(app => app.status === selectedStatus)

	useEffect(() => {
		if (!filteredApplications.length) {
			// eslint-disable-next-line react-hooks/set-state-in-effect
			setSelectedJob(null)
			return
		}

		if (selectedJob && filteredApplications.some((app) => app.id === selectedJob.id)) {
			return
		}

		setSelectedJob(filteredApplications[0])
	}, [filteredApplications, selectedJob])

	const stats = useMemo(() => ({
		total: applications.length,
		applied: applications.filter(a => a.status === 'Applied').length,
		interviews: applications.filter(a => a.status === 'Interview').length,
		offers: applications.filter(a => a.status === 'Offered').length,
		rejected: applications.filter(a => a.status === 'Rejected').length,
	}), [applications])

	const updateApplicationStatus = (id, newStatus) => {
		const next = updateTrackedJob(currentUser?.id, id, { status: newStatus })
		setApplications(next)
		setSelectedJob(next.find((app) => app.id === id) || null)
		setNoteInput('')
	}

	const handleSelectJob = (job) => {
		setSelectedJob(job)
		setNoteInput('')
	}

	const handleAddNote = () => {
		if (!selectedJob || !noteInput.trim()) {
			return
		}

		const appendedNotes = `${selectedJob.notes}\n• ${noteInput.trim()}`
		const next = updateTrackedJob(currentUser?.id, selectedJob.id, { notes: appendedNotes })
		setApplications(next)
		setSelectedJob(next.find((app) => app.id === selectedJob.id) || null)
		setNoteInput('')
	}

	const handleScheduleInterview = () => {
		if (!selectedJob) {
			return
		}

		const interviewContext = {
			company: selectedJob.company,
			position: selectedJob.position,
			location: selectedJob.location,
			status: selectedJob.status,
		}
		localStorage.setItem(INTERVIEW_CONTEXT_KEY, JSON.stringify(interviewContext))
		onNavigate?.('interview-practice')
	}

	const handleCompareWithResume = () => {
		if (!selectedJob) {
			return
		}

		const generatedJobDescription = [
			`Company: ${selectedJob.company}`,
			`Role: ${selectedJob.position}`,
			`Location: ${selectedJob.location}`,
			`Salary: ${selectedJob.salary}`,
			`Applied On: ${formatAppliedDateTime(selectedJob)}`,
			`Source: ${selectedJob.source}`,
			`Notes: ${selectedJob.notes}`,
		].join('\n')

		localStorage.setItem(
			JOB_MATCH_PREFILL_KEY,
			JSON.stringify({
				job_description: generatedJobDescription,
				target_role: selectedJob.position,
				company: selectedJob.company,
			}),
		)
		onNavigate?.('job-match')
	}

	const handleRemoveFromTracker = () => {
		if (!selectedJob) {
			return
		}

		const next = removeTrackedJob(currentUser?.id, selectedJob.id)
		setApplications(next)
		setSelectedJob(null)
		setNoteInput('')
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
					<h1 className="text-2xl font-bold text-slate-800">📊 Job Tracker</h1>
				</div>
				<p className="text-sm text-slate-600">Track your job applications and interview progress</p>
			</header>

			<div className="mx-auto max-w-6xl p-5 sm:p-8">
				{/* Stats Cards */}
				<div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
					{[
						{ label: 'Total', value: stats.total, color: 'bg-blue-100 text-blue-700' },
						{ label: 'Applied', value: stats.applied, color: 'bg-purple-100 text-purple-700' },
						{ label: 'Interviews', value: stats.interviews, color: 'bg-orange-100 text-orange-700' },
						{ label: 'Offers', value: stats.offers, color: 'bg-green-100 text-green-700' },
						{ label: 'Rejected', value: stats.rejected, color: 'bg-red-100 text-red-700' },
					].map((stat, idx) => (
						<div key={idx} className={`rounded-lg ${stat.color} p-4 text-center`}>
							<p className="text-xs font-semibold opacity-75">{ stat.label}</p>
							<p className="mt-1 text-2xl font-bold">{stat.value}</p>
						</div>
					))}
				</div>

				{/* Filters and View Toggle */}
				<div className="mb-6 flex items-center justify-between gap-4">
					<div className="flex flex-wrap gap-2">
						{statuses.map(status => (
							<button
								key={status}
								onClick={() => setSelectedStatus(status)}
								className={`rounded-full px-4 py-2 text-sm font-medium transition-all ${
									selectedStatus === status
										? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white'
										: 'border border-slate-300 bg-white text-slate-700 hover:border-slate-400'
								}`}
							>
								{status}
							</button>
						))}
					</div>
					<div className="flex gap-2">
						<button
							onClick={() => setViewMode('list')}
							className={`rounded-lg px-3 py-2 ${viewMode === 'list' ? 'bg-violet-600 text-white' : 'border border-slate-300 text-slate-700'}`}
						>
							List
						</button>
						<button
							onClick={() => setViewMode('calendar')}
							className={`rounded-lg px-3 py-2 ${viewMode === 'calendar' ? 'bg-violet-600 text-white' : 'border border-slate-300 text-slate-700'}`}
						>
							Timeline
						</button>
					</div>
				</div>

				<div className="grid gap-6 lg:grid-cols-[350px_1fr]">
					{/* Sidebar - Application List */}
					<div className="space-y-2">
						{filteredApplications.map(app => (
							<button
								key={app.id}
								onClick={() => handleSelectJob(app)}
								className={`w-full rounded-lg border-2 p-3 text-left transition-all ${
									selectedJob?.id === app.id
										? 'border-violet-600 bg-violet-50 shadow-[0_10px_24px_-14px_rgba(124,58,237,0.85)] ring-1 ring-violet-300'
										: 'border-slate-200 bg-white hover:border-slate-300'
								}`}
							>
								<div className="flex items-start justify-between gap-2">
									<p className="font-semibold text-slate-900">{app.company}</p>
									{selectedJob?.id === app.id ? (
										<span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white">
											Selected
										</span>
									) : null}
								</div>
								<p className="text-xs text-slate-600 mt-1">{app.position}</p>
								<div className="mt-2">
									<span className={`inline-block rounded-full px-2 py-1 text-xs font-semibold ${statusColors[app.status]?.bg} ${statusColors[app.status]?.text}`}>
										{app.status}
									</span>
								</div>
							</button>
						))}
					</div>

					{/* Main Content */}
					{selectedJob ? (
						<div className="space-y-4">
							{/* Job Details */}
							<div className="rounded-2xl border border-slate-200 bg-white p-6">
								<div className="mb-4 flex items-start justify-between gap-4">
									<div>
										<h2 className="text-2xl font-bold text-slate-900">{selectedJob.position}</h2>
										<p className="text-lg text-slate-600">{selectedJob.company}</p>
									</div>
									<span className={`inline-block rounded-full px-4 py-2 font-bold ${statusColors[selectedJob.status]?.bg} ${statusColors[selectedJob.status]?.text}`}>
										{selectedJob.status}
									</span>
								</div>

								<div className="grid gap-4 sm:grid-cols-2">
									<div>
										<p className="text-xs font-semibold text-slate-600 uppercase">Location</p>
										<p className="mt-1 text-slate-900">{selectedJob.location}</p>
									</div>
									<div>
										<p className="text-xs font-semibold text-slate-600 uppercase">Salary Range</p>
										<p className="mt-1 text-slate-900">{selectedJob.salary}</p>
									</div>
									<div>
										<p className="text-xs font-semibold text-slate-600 uppercase">Applied On</p>
										<p className="mt-1 text-slate-900">{formatAppliedDateTime(selectedJob)}</p>
									</div>
									<div>
										<p className="text-xs font-semibold text-slate-600 uppercase">Source</p>
										<p className="mt-1 text-slate-900">{selectedJob.source}</p>
									</div>
								</div>
							</div>

							{/* Notes */}
							<div className="rounded-2xl border border-slate-200 bg-white p-6">
								<p className="text-sm font-semibold text-slate-900 uppercase mb-2">Notes</p>
								<p className="text-slate-700">{selectedJob.notes}</p>
								<div className="mt-4 flex gap-2">
									<input
										type="text"
										value={noteInput}
										onChange={(event) => setNoteInput(event.target.value)}
										placeholder="Add a note..."
										className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
									/>
									<button
										onClick={handleAddNote}
										className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:shadow-lg transition-shadow"
									>
										Add
									</button>
								</div>
							</div>

							{/* Status Update */}
							<div className="rounded-2xl border border-slate-200 bg-white p-6">
								<p className="mb-3 text-sm font-semibold text-slate-900 uppercase">Update Status</p>
								<div className="flex flex-wrap gap-2">
									{['Applied', 'Interview', 'Offered', 'Rejected', 'Negotiating'].map(status => (
										<button
											key={status}
											onClick={() => updateApplicationStatus(selectedJob.id, status)}
											disabled={status === selectedJob.status}
											className={`rounded-lg px-3 py-2 text-sm font-medium transition-all ${
												status === selectedJob.status
													? 'bg-slate-100 text-slate-600 cursor-not-allowed'
													: 'bg-slate-100 text-slate-900 hover:bg-slate-200'
											}`}
										>
											{status}
										</button>
									))}
								</div>
							</div>

							{/* Action Buttons */}
							<div className="flex gap-3">
								<button
									onClick={handleScheduleInterview}
									className="flex-1 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 px-6 py-3 font-semibold text-white hover:shadow-lg transition-shadow"
								>
									Schedule Interview
								</button>
								<button
									onClick={handleCompareWithResume}
									className="flex-1 rounded-lg border-2 border-violet-200 px-6 py-3 font-semibold text-violet-600 hover:bg-violet-50"
								>
									Compare with Resume
								</button>
								<button
									onClick={handleRemoveFromTracker}
									className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 font-semibold text-rose-700 hover:bg-rose-100"
								>
									Remove
								</button>
							</div>
						</div>
					) : (
						<div className="rounded-lg border-2 border-dashed border-slate-300 p-8 text-center">
							<p className="text-slate-600">
								{applications.length ? 'Select a job to view details' : 'No applied jobs yet. Apply from Jobs page and they will appear here.'}
							</p>
						</div>
					)}
				</div>
			</div>
		</main>
	)
}

export default JobTracker
