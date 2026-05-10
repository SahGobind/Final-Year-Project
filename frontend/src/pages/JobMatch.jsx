import { useEffect, useRef, useState } from 'react'
import mammoth from 'mammoth'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { analyzeJobMatch, createResume, improveBulletPoints } from '../services/api'
import { getCurrentUser } from '../services/auth'

GlobalWorkerOptions.workerSrc = pdfWorker

const JOB_MATCH_PREFILL_KEY = 'resumeai_job_match_prefill'

const SCORE_BUCKETS = [
	{ min: 80, label: 'Excellent ATS Fit', tone: 'text-emerald-300' },
	{ min: 60, label: 'Good ATS Fit', tone: 'text-amber-300' },
	{ min: 0, label: 'Needs Improvement', tone: 'text-rose-300' },
]

function Metric({ label, value }) {
	const safeValue = Math.max(0, Math.min(100, value || 0))

	return (
		<div className="rounded-xl border border-white/10 bg-white/5 p-3">
			<div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.12em] text-slate-300">
				<span>{label}</span>
				<span>{safeValue}%</span>
			</div>
			<div className="h-2 w-full rounded-full bg-slate-700/60">
				<div
					className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400"
					style={{ width: `${safeValue}%` }}
				/>
			</div>
		</div>
	)
}

function KeywordList({ title, items, tone }) {
	return (
		<div className="rounded-2xl border border-white/10 bg-white/5 p-5">
			<p className="text-xs uppercase tracking-[0.15em] text-slate-300">{title}</p>
			<div className="mt-3 flex flex-wrap gap-2">
				{items?.length ? (
					items.map((item) => (
						<span key={item} className={`rounded-full px-3 py-1 text-xs ${tone}`}>
							{item}
						</span>
					))
				) : (
					<span className="text-xs text-slate-400">No items available.</span>
				)}
			</div>
		</div>
	)
}

function JobMatch() {
	const fileInputRef = useRef(null)
	const [jobDescription, setJobDescription] = useState('')
	const [resumeText, setResumeText] = useState('')
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')
	const [result, setResult] = useState(null)
	const [activeTab, setActiveTab] = useState('job')
	const [uploadStatus, setUploadStatus] = useState('')
	const [isOptimizingBullets, setIsOptimizingBullets] = useState(false)
	const [optimizedBullets, setOptimizedBullets] = useState([])
	const [persistedResume, setPersistedResume] = useState({ id: null, content: '' })
	const currentUser = getCurrentUser()

	useEffect(() => {
		try {
			const raw = localStorage.getItem(JOB_MATCH_PREFILL_KEY)
			if (!raw) {
				return
			}

			const parsed = JSON.parse(raw)
			if (parsed?.job_description) {
				setJobDescription(parsed.job_description)
				setActiveTab('job')
				setUploadStatus(`Prefilled job details for ${parsed.company || 'selected role'}.`)
			}
		} catch {
			// no-op if prefill payload is corrupted
		} finally {
			localStorage.removeItem(JOB_MATCH_PREFILL_KEY)
		}
	}, [])

	const ensurePersistedResumeId = async (trimmedResume) => {
		if (persistedResume.id && persistedResume.content === trimmedResume) {
			return persistedResume.id
		}

		const createdResume = await createResume({
			title: 'ATS Scanner Resume',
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

		for (let index = 1; index <= pdf.numPages; index += 1) {
			const page = await pdf.getPage(index)
			const textContent = await page.getTextContent()
			content += textContent.items.map((item) => item.str).join(' ') + '\n'
		}

		return content
	}

	const parseDocx = async (file) => {
		const arrayBuffer = await file.arrayBuffer()
		const parsed = await mammoth.extractRawText({ arrayBuffer })
		return parsed.value || ''
	}

	const parseFileText = async (file) => {
		const type = (file.type || '').toLowerCase()
		const ext = file.name.split('.').pop()?.toLowerCase()

		if (type.includes('pdf') || ext === 'pdf') {
			return parsePdf(file)
		}

		if (type.includes('word') || ext === 'docx' || ext === 'doc') {
			return parseDocx(file)
		}

		if (type.includes('text') || ext === 'txt') {
			return file.text()
		}

		throw new Error('Unsupported file type. Please upload PDF, DOCX, DOC or TXT.')
	}

	const handleResumeUpload = async (event) => {
		const file = event.target.files?.[0]
		if (!file) return

		setError('')
		setUploadStatus('Reading resume file...')

		if (file.size > 10 * 1024 * 1024) {
			setUploadStatus('')
			setError('File is too large. Maximum size is 10MB.')
			event.target.value = ''
			return
		}

		try {
			const text = await parseFileText(file)
			setResumeText(text)
			setActiveTab('resume')
			setUploadStatus(`Resume uploaded: ${file.name}`)
		} catch (uploadError) {
			setUploadStatus('')
			setError(uploadError?.message || 'Unable to parse resume file. Try PDF, DOCX, DOC or TXT.')
		} finally {
			event.target.value = ''
		}
	}

	const handleAnalyze = async () => {
		const trimmedDescription = jobDescription.trim()
		const trimmedResume = resumeText.trim()

		if (!trimmedDescription) {
			setError('Please paste the full job description before analyzing.')
			return
		}

		if (!trimmedResume) {
			setError('Please upload or paste your resume to calculate final ATS score.')
			return
		}

		setLoading(true)
		setError('')
		setUploadStatus('')

		try {
			const resumeId = await ensurePersistedResumeId(trimmedResume)
			const response = await analyzeJobMatch(trimmedDescription, trimmedResume, '', resumeId)
			setResult(response)
		} catch (requestError) {
			const message =
				requestError?.response?.data?.detail ||
				'Unable to analyze the job description right now. Please try again.'
			setError(message)
		} finally {
			setLoading(false)
		}
	}

	const extractBulletCandidates = (text) => {
		const lines = text
			.split('\n')
			.map((line) => line.trim())
			.filter(Boolean)

		const explicitBullets = lines
			.filter((line) => /^(-|\*|•|\d+\.)\s+/.test(line))
			.map((line) => line.replace(/^(-|\*|•|\d+\.)\s+/, '').trim())

		if (explicitBullets.length >= 3) {
			return explicitBullets.slice(0, 12)
		}

		const fallbackLines = lines
			.filter((line) => line.length >= 25)
			.slice(0, 10)

		return fallbackLines
	}

	const handleOptimizeResumeForJd = async () => {
		const trimmedDescription = jobDescription.trim()
		const trimmedResume = resumeText.trim()

		if (!trimmedDescription) {
			setError('Please paste the full job description before optimizing bullets.')
			return
		}

		if (!trimmedResume) {
			setError('Please upload or paste your resume before optimizing bullets.')
			return
		}

		const candidateBullets = extractBulletCandidates(trimmedResume)
		if (!candidateBullets.length) {
			setError('Could not detect bullet points in resume text. Add a few achievement lines and try again.')
			return
		}

		setError('')
		setUploadStatus('')
		setIsOptimizingBullets(true)

		try {
			const response = await improveBulletPoints(candidateBullets, trimmedDescription)
			const improved = (response?.improved_bullets || []).filter(Boolean)
			if (!improved.length) {
				setError('No optimized bullet suggestions returned. Please try again.')
				return
			}
			setOptimizedBullets(improved)
			setActiveTab('resume')
		} catch (requestError) {
			const message =
				requestError?.response?.data?.detail ||
				'Unable to optimize resume bullets right now. Please try again.'
			setError(message)
		} finally {
			setIsOptimizingBullets(false)
		}
	}

	const score = result?.final_score ?? result?.resume_score ?? 0
	const scoreMeta = SCORE_BUCKETS.find((bucket) => score >= bucket.min) || SCORE_BUCKETS[SCORE_BUCKETS.length - 1]
	const selectedTabClass = 'border-b-2 border-blue-600 text-blue-600'
	const defaultTabClass = 'text-slate-600 hover:text-slate-900'

	return (
		<main className="min-h-screen bg-[radial-gradient(circle_at_10%_10%,_#dbeafe_0%,_#f8fafc_40%,_#fff7ed_100%)] px-4 py-10 sm:px-6 lg:px-10">
			<div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[1.2fr_0.8fr]">
				<section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_14px_42px_-18px_rgba(15,23,42,0.28)] sm:p-8">
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">ATS Scanner</p>
					<h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">ATS Score Analyzer</h1>
					<p className="mt-3 text-sm text-slate-600">
						Upload your resume, paste full job description, and get final ATS score with a detailed breakdown.
					</p>

					<div className="mt-6 rounded-2xl border border-dashed border-blue-300 bg-blue-50/70 p-4">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div>
								<p className="text-sm font-semibold text-blue-900">Resume Upload</p>
								<p className="text-xs text-blue-700">Upload PDF, DOCX, DOC, or TXT for full ATS matching.</p>
							</div>
							<button
								type="button"
								onClick={() => fileInputRef.current?.click()}
								className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
							>
								Upload Resume
							</button>
						</div>
						<input
							ref={fileInputRef}
							type="file"
							onChange={handleResumeUpload}
							accept=".pdf,.doc,.docx,.txt"
							className="hidden"
						/>
						{uploadStatus ? <p className="mt-3 text-xs text-blue-800">{uploadStatus}</p> : null}
					</div>

					<div className="mt-6 flex gap-2 border-b border-slate-200">
						<button
							type="button"
							onClick={() => setActiveTab('job')}
							className={`px-4 py-2 text-sm font-medium transition ${activeTab === 'job' ? selectedTabClass : defaultTabClass}`}
						>
							Job Description
						</button>
						<button
							type="button"
							onClick={() => setActiveTab('resume')}
							className={`px-4 py-2 text-sm font-medium transition ${activeTab === 'resume' ? selectedTabClass : defaultTabClass}`}
						>
							Resume
						</button>
					</div>

					{activeTab === 'job' ? (
						<label className="mt-6 block">
							<span className="mb-2 block text-sm font-medium text-slate-700">Full Job Description</span>
							<textarea
								value={jobDescription}
								onChange={(event) => setJobDescription(event.target.value)}
								rows={14}
								placeholder="Paste complete JD with responsibilities, requirements, and qualifications..."
								className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none ring-blue-200 transition focus:border-blue-500 focus:bg-white focus:ring-4"
							/>
						</label>
					) : null}

					{activeTab === 'resume' ? (
						<label className="mt-6 block">
							<span className="mb-2 block text-sm font-medium text-slate-700">Resume Text</span>
							<p className="mb-2 text-xs text-slate-500">Upload your resume or paste full content for precise final ATS scoring.</p>
							<textarea
								value={resumeText}
								onChange={(event) => setResumeText(event.target.value)}
								rows={14}
								placeholder="Paste full resume text here..."
								className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none ring-blue-200 transition focus:border-blue-500 focus:bg-white focus:ring-4"
							/>
						</label>
					) : null}

					{error ? <p className="mt-3 text-sm text-rose-600">{error}</p> : null}

					<button
						type="button"
						onClick={handleAnalyze}
						disabled={loading || isOptimizingBullets}
						className="mt-5 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
					>
						{loading ? 'Analyzing ATS score...' : 'Analyze Final ATS Score'}
					</button>

					<button
						type="button"
						onClick={handleOptimizeResumeForJd}
						disabled={loading || isOptimizingBullets}
						className="mt-3 inline-flex items-center justify-center rounded-xl border border-blue-600 bg-white px-5 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-70"
					>
						{isOptimizingBullets ? 'Optimizing bullets...' : 'Optimize Resume for this JD'}
					</button>
				</section>

				<section className="rounded-3xl border border-slate-900/10 bg-slate-900 p-6 text-slate-100 shadow-[0_16px_44px_-20px_rgba(15,23,42,0.45)] sm:p-8">
					<h2 className="text-xl font-semibold text-white">ATS Result</h2>

					{result || optimizedBullets.length ? (
						<div className="mt-6 space-y-5">
							{optimizedBullets.length ? (
								<div className="rounded-2xl border border-indigo-300/40 bg-indigo-500/10 p-5">
									<div className="flex flex-wrap items-center justify-between gap-2">
										<p className="text-xs uppercase tracking-[0.15em] text-indigo-200">Optimized Bullet Suggestions</p>
										<div className="flex gap-2">
											<button
												type="button"
												onClick={() => navigator.clipboard.writeText(optimizedBullets.map((item) => `- ${item}`).join('\n'))}
												className="rounded-lg border border-indigo-300/50 bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-100 transition hover:bg-indigo-500/30"
											>
												Copy
											</button>
											<button
												type="button"
												onClick={() => setResumeText(optimizedBullets.map((item) => `- ${item}`).join('\n'))}
												className="rounded-lg bg-indigo-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-indigo-400"
											>
												Apply to Resume
											</button>
										</div>
									</div>
									<ul className="mt-3 space-y-2 text-sm text-indigo-100">
										{optimizedBullets.map((bullet, index) => (
											<li key={`${bullet}-${index}`}>- {bullet}</li>
										))}
									</ul>
								</div>
							) : null}

							{result ? (
								<>
									<div className="rounded-2xl border border-cyan-400/30 bg-cyan-500/10 p-5">
										<p className="text-xs uppercase tracking-[0.15em] text-slate-300">Final ATS Score</p>
										<p className="mt-3 text-5xl font-bold text-cyan-300">{score}%</p>
										<p className={`mt-2 text-sm ${scoreMeta.tone}`}>{scoreMeta.label}</p>
										<p className="mt-2 text-xs text-slate-300">Mode: {result.analysis_mode || 'full'} · Confidence: {result.confidence || 'medium'}</p>
									</div>

									<div className="grid gap-3">
										<Metric label="Keyword Coverage" value={result.keyword_coverage || 0} />
										<Metric label="Skill Coverage" value={result.skill_coverage || 0} />
										<Metric label="Phrase Coverage" value={result.phrase_coverage || 0} />
										<Metric label="Experience Alignment" value={result.experience_alignment || 0} />
									</div>

									<KeywordList
										title={`Matched Skills (${result.matched_skills?.length || 0})`}
										items={result.matched_skills || []}
										tone="bg-emerald-500/20 text-emerald-200"
									/>

									<KeywordList
										title={`Missing Skills (${result.missing_skills?.length || 0})`}
										items={result.missing_skills || []}
										tone="bg-amber-500/20 text-amber-200"
									/>

									<KeywordList
										title={`Missing Keywords (${result.missing_keywords?.length || 0})`}
										items={result.missing_keywords || []}
										tone="bg-sky-500/20 text-sky-200"
									/>

									<div className="rounded-2xl border border-white/10 bg-white/5 p-5">
										<p className="text-xs uppercase tracking-[0.15em] text-slate-300">Recommendations</p>
										<ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-200">
											{result.suggestions?.map((suggestion, index) => (
												<li key={`${suggestion}-${index}`}>- {suggestion}</li>
											))}
										</ul>
									</div>
								</>
							) : (
								<p className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
									Bullet suggestions are ready. Run Analyze Final ATS Score to get complete score breakdown.
								</p>
							)}
						</div>
					) : (
						<p className="mt-6 text-sm text-slate-300">Upload resume + paste full job description, then run analysis for final ATS score.</p>
					)}
				</section>
			</div>
		</main>
	)
}

export default JobMatch
