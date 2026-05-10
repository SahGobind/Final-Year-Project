import { useRef, useState } from 'react'
import mammoth from 'mammoth'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { analyzeJobMatch, createResume, getLiveJobs } from '../services/api'
import { getCurrentUser } from '../services/auth'

GlobalWorkerOptions.workerSrc = pdfWorker

function AIJobMatching({ onNavigate }) {
	const fileInputRef = useRef(null)
	const [resumeText, setResumeText] = useState('')
	const [targetRole, setTargetRole] = useState('')
	const [locationFilter, setLocationFilter] = useState('all')
	const [jobTypeFilter, setJobTypeFilter] = useState('all')
	const [minimumScore, setMinimumScore] = useState(40)
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')
	const [uploadStatus, setUploadStatus] = useState('')
	const [matchedJobs, setMatchedJobs] = useState([])
	const [matchSummary, setMatchSummary] = useState({ analyzed: 0, aboveThreshold: 0, fallbackUsed: false })
	const [persistedResume, setPersistedResume] = useState({ id: null, content: '' })
	const currentUser = getCurrentUser()

	const ensurePersistedResumeId = async (trimmedResume) => {
		if (persistedResume.id && persistedResume.content === trimmedResume) {
			return persistedResume.id
		}

		const createdResume = await createResume({
			title: 'AI Job Matching Resume',
			content: trimmedResume,
			...(currentUser?.id ? { user: currentUser.id } : {}),
		})
		const resumeId = createdResume?.id || null
		setPersistedResume({ id: resumeId, content: trimmedResume })
		return resumeId
	}

	const parsePdf = async (file) => {
		const arrayBuffer = await file.arrayBuffer()
		const pdf = await getDocument({ data: arrayBuffer }).promise
		let content = ''

		for (let pageNo = 1; pageNo <= pdf.numPages; pageNo += 1) {
			const page = await pdf.getPage(pageNo)
			const textContent = await page.getTextContent()
			content += textContent.items.map((item) => item.str).join(' ') + '\n'
		}

		return content
	}

	const parseDocx = async (file) => {
		const arrayBuffer = await file.arrayBuffer()
		const result = await mammoth.extractRawText({ arrayBuffer })
		return result.value || ''
	}

	const parseFileText = async (file) => {
		const type = (file.type || '').toLowerCase()
		const ext = file.name.split('.').pop()?.toLowerCase()

		if (type.includes('pdf') || ext === 'pdf') return parsePdf(file)
		if (type.includes('word') || ext === 'docx' || ext === 'doc') return parseDocx(file)
		if (type.includes('text') || ext === 'txt') return file.text()

		throw new Error('Unsupported file type. Please upload PDF, DOCX, DOC or TXT.')
	}

	const handleUploadResume = async (event) => {
		const file = event.target.files?.[0]
		if (!file) return

		setError('')
		setUploadStatus('Parsing resume file...')

		try {
			const text = await parseFileText(file)
			if (!text.trim()) {
				setUploadStatus('')
				setError('Could not extract text from this file. Try a text-based PDF/DOCX or paste resume manually.')
				return
			}
			setResumeText(text)
			setUploadStatus(`Resume uploaded: ${file.name}`)
		} catch (uploadError) {
			setUploadStatus('')
			setError(uploadError?.message || 'Unable to parse resume file.')
		} finally {
			event.target.value = ''
		}
	}

	const fetchLiveJobs = async () => {
		const response = await getLiveJobs({
			locationType: locationFilter,
			jobType: jobTypeFilter,
			query: targetRole,
		})
		return response?.jobs || []
	}

	const applyTargetRoleFilter = (jobs) => {
		const query = targetRole.trim().toLowerCase()
		if (!query) return jobs

		const queryTokens = query.split(/\s+/).filter(Boolean)
		return jobs.filter((job) => {
			const haystack = [
				job.title || '',
				job.description || '',
				(Array.isArray(job.skills) ? job.skills.join(' ') : ''),
			].join(' ').toLowerCase()

			return queryTokens.some((token) => haystack.includes(token))
		})
	}

	const handleFindMatches = async () => {
		if (!resumeText.trim()) {
			setError('Please upload or paste your resume first.')
			return
		}

		setError('')
		setLoading(true)
		setMatchSummary({ analyzed: 0, aboveThreshold: 0, fallbackUsed: false })

		try {
			const trimmedResume = resumeText.trim()
			const resumeId = await ensurePersistedResumeId(trimmedResume)
			const jobsFromApi = await fetchLiveJobs()
			if (!jobsFromApi.length) {
				setMatchedJobs([])
				setError('No active jobs found in backend database.')
				return
			}

			const normalizedJobs = jobsFromApi.map((job) => ({
				...job,
				locationType: job.location_type || job.locationType || 'Remote',
				jobType: job.job_type || job.jobType || 'Full-time',
				skills: job.skills_list || (typeof job.skills === 'string' ? job.skills.split(',').map((item) => item.trim()).filter(Boolean) : job.skills || []),
			}))

			const jobsToAnalyze = applyTargetRoleFilter(normalizedJobs)
			if (!jobsToAnalyze.length) {
				setMatchedJobs([])
				setError('No jobs match your target role filter. Try broader role keywords (e.g., Data Analyst).')
				return
			}

			const analyzed = await Promise.all(
				jobsToAnalyze.map(async (job) => {
					const jobDescriptionText = [
						job.title,
						job.description,
						`Skills: ${job.skills.join(', ')}`,
					].join('\n\n')
					const response = await analyzeJobMatch(jobDescriptionText, trimmedResume, targetRole, resumeId)
					const score = response?.final_score ?? response?.resume_score ?? 0

					return {
						...job,
						score,
						semantic_similarity: response?.semantic_similarity ?? 0,
						role_priority_adjustment: response?.role_priority_adjustment ?? 0,
						matched_skills: response?.matched_skills || [],
						missing_skills: response?.missing_skills || [],
						suggestions: response?.suggestions || [],
					}
				})
			)

			const sortedByScore = [...analyzed].sort((a, b) => b.score - a.score)
			const aboveThreshold = sortedByScore.filter((job) => job.score >= minimumScore)

			if (aboveThreshold.length) {
				setMatchedJobs(aboveThreshold)
				setUploadStatus(`Found ${aboveThreshold.length} jobs above ${minimumScore}% match score.`)
				setMatchSummary({ analyzed: sortedByScore.length, aboveThreshold: aboveThreshold.length, fallbackUsed: false })
			} else {
				const topClosest = sortedByScore.slice(0, 3)
				setMatchedJobs(topClosest)
				setUploadStatus(`No jobs reached ${minimumScore}%. Showing top ${topClosest.length} closest matches.`)
				setMatchSummary({ analyzed: sortedByScore.length, aboveThreshold: 0, fallbackUsed: true })
			}
		} catch (requestError) {
			const message = requestError?.response?.data?.detail || 'Could not match jobs right now. Please try again.'
			setError(message)
		} finally {
			setLoading(false)
		}
	}

	return (
		<main className="min-h-screen bg-[radial-gradient(circle_at_12%_15%,_#eef2ff_0%,_#f8fafc_45%,_#fff7ed_100%)] px-4 py-10 sm:px-6 lg:px-10">
			<div className="mx-auto max-w-7xl">
				<header className="mb-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_18px_46px_-26px_rgba(15,23,42,0.34)] sm:p-8">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">AI Job Matching</p>
							<h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Find jobs matched to your resume</h1>
							<p className="mt-2 text-sm text-slate-600">Upload resume once, run matching across curated roles, and get ranked opportunities with skill gaps.</p>
						</div>
						<button
							type="button"
							onClick={() => onNavigate?.('dashboard')}
							className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
						>
							Back to Dashboard
						</button>
					</div>
				</header>

				<div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
					<section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_14px_38px_-22px_rgba(15,23,42,0.35)] sm:p-8">
						<h2 className="text-xl font-semibold text-slate-900">Your Profile Input</h2>
						<p className="mt-2 text-sm text-slate-600">Provide resume content and filter preferences, then run AI matching.</p>

						<div className="mt-5 rounded-2xl border border-dashed border-indigo-300 bg-indigo-50 p-4">
							<div className="flex items-center justify-between gap-3">
								<div>
									<p className="text-sm font-semibold text-indigo-900">Resume Upload</p>
									<p className="text-xs text-indigo-700">Accepts PDF, DOCX, DOC and TXT.</p>
								</div>
								<button
									type="button"
									onClick={() => fileInputRef.current?.click()}
									className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
								>
									Upload Resume
								</button>
							</div>
							<input
								ref={fileInputRef}
								type="file"
								onChange={handleUploadResume}
								accept=".pdf,.doc,.docx,.txt"
								className="hidden"
							/>
							{uploadStatus ? <p className="mt-3 text-xs text-indigo-800">{uploadStatus}</p> : null}
						</div>

						<label className="mt-5 block">
							<span className="mb-2 block text-sm font-medium text-slate-700">Resume Text</span>
							<textarea
								value={resumeText}
								onChange={(event) => setResumeText(event.target.value)}
								rows={12}
								placeholder="Paste your resume text if not uploading a file..."
								className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
							/>
						</label>

						<label className="mt-5 block">
							<span className="mb-2 block text-sm font-medium text-slate-700">Target Role (optional)</span>
							<input
								type="text"
								value={targetRole}
								onChange={(event) => setTargetRole(event.target.value)}
								placeholder="Example: Data Analyst, Business Analyst, Data Scientist"
								className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
							/>
						</label>

						<div className="mt-5 grid gap-3 sm:grid-cols-2">
							<label className="block">
								<span className="mb-2 block text-sm font-medium text-slate-700">Location Type</span>
								<select
									value={locationFilter}
									onChange={(event) => setLocationFilter(event.target.value)}
									className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
								>
									<option value="all">All</option>
									<option value="Remote">Remote</option>
									<option value="Hybrid">Hybrid</option>
									<option value="On-site">On-site</option>
								</select>
							</label>
							<label className="block">
								<span className="mb-2 block text-sm font-medium text-slate-700">Job Type</span>
								<select
									value={jobTypeFilter}
									onChange={(event) => setJobTypeFilter(event.target.value)}
									className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
								>
									<option value="all">All</option>
									<option value="Full-time">Full-time</option>
								</select>
							</label>
						</div>

						<label className="mt-5 block">
							<span className="mb-2 block text-sm font-medium text-slate-700">Minimum Match Score ({minimumScore}%)</span>
							<input
								type="range"
								min="0"
								max="100"
								step="5"
								value={minimumScore}
								onChange={(event) => setMinimumScore(Number(event.target.value))}
								className="w-full"
							/>
						</label>

						{error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}

						<button
							type="button"
							onClick={handleFindMatches}
							disabled={loading}
							className="mt-5 w-full rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70"
						>
							{loading ? 'Matching jobs with AI...' : 'Find AI Job Matches'}
						</button>
					</section>

					<section className="rounded-3xl border border-slate-900/10 bg-slate-900 p-6 text-slate-100 shadow-[0_16px_44px_-20px_rgba(15,23,42,0.45)] sm:p-8">
						<div className="flex items-center justify-between">
							<h2 className="text-xl font-semibold text-white">Ranked Matches</h2>
							<p className="text-xs uppercase tracking-[0.15em] text-slate-400">{matchedJobs.length} jobs</p>
						</div>

						{matchSummary.analyzed > 0 ? (
							<p className="mt-2 text-xs text-slate-300">
								Analyzed: {matchSummary.analyzed} · Above threshold: {matchSummary.aboveThreshold}
								{matchSummary.fallbackUsed ? ' · Showing closest matches' : ''}
							</p>
						) : null}

						{matchedJobs.length ? (
							<div className="mt-5 space-y-4">
								{matchedJobs.map((job) => (
									<article key={job.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
										<div className="flex items-start justify-between gap-3">
											<div>
												<h3 className="text-base font-semibold text-white">{job.title}</h3>
												<p className="mt-1 text-sm text-slate-300">{job.company} · {job.locationType}</p>
											</div>
											<p className={`rounded-lg px-3 py-1 text-sm font-bold ${job.score >= 80 ? 'bg-emerald-500/20 text-emerald-300' : job.score >= 60 ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'}`}>
												{job.score}%
											</p>
										</div>
										<p className="mt-2 text-xs text-slate-400">{job.location} · {job.jobType} · {job.salary}</p>
										<p className="mt-1 text-xs text-slate-300">Semantic Match: {job.semantic_similarity}%</p>
										<p className="mt-1 text-xs text-slate-300">
											Role Priority: {job.role_priority_adjustment >= 0 ? `+${job.role_priority_adjustment}` : job.role_priority_adjustment}
										</p>
										<div className="mt-3 flex flex-wrap gap-2">
											{job.matched_skills.slice(0, 5).map((skill) => (
												<span key={`${job.id}-${skill}`} className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs text-emerald-200">
													{skill}
												</span>
											))}
										</div>
										{job.suggestions?.length ? (
											<p className="mt-3 text-xs text-slate-300">Tip: {job.suggestions[0]}</p>
										) : null}
									</article>
								))}
							</div>
						) : (
							<p className="mt-6 text-sm text-slate-300">Run matching to see ranked roles for your resume.</p>
						)}
					</section>
				</div>
			</div>
		</main>
	)
}

export default AIJobMatching
