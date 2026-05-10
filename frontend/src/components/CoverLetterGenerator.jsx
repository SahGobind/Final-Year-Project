import { useMemo, useRef, useState } from 'react'
import { generateCoverLetter } from '../services/api'

const ATS_STOP_WORDS = new Set([
	'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'have', 'will', 'you', 'our',
	'they', 'their', 'about', 'into', 'were', 'been', 'are', 'who', 'what', 'when', 'where',
	'which', 'also', 'than', 'then', 'there', 'here', 'them', 'more', 'most', 'such', 'only',
	'work', 'role', 'team', 'able', 'must', 'should', 'high', 'using', 'across', 'strong',
])

const ACTION_VERBS = ['led', 'built', 'optimized', 'improved', 'designed', 'implemented', 'delivered', 'launched']

const buildFallbackCoverLetter = (resumeText, jobDescription, companyName) => {
	const company = companyName?.trim() || 'Hiring Team'
	const resumeSnippet = resumeText.split(/\n+/).slice(0, 3).join(' ').slice(0, 220)
	const jdSnippet = jobDescription.split(/\n+/).slice(0, 3).join(' ').slice(0, 240)

	return `Dear ${company},

I am excited to apply for this opportunity. My background aligns well with your role requirements, and I am confident I can contribute from day one. ${resumeSnippet}

What attracted me most to this role is the impact described in your job post: ${jdSnippet}. I would welcome the opportunity to bring my skills, ownership mindset, and collaboration approach to your team.

Thank you for your time and consideration. I look forward to discussing how I can add value.

Sincerely,
[Your Name]`
}

const extractKeywords = (text, max = 14) => {
	const tokens = (text || '')
		.toLowerCase()
		.replace(/[^a-z0-9\s]/g, ' ')
		.split(/\s+/)
		.filter((word) => word.length >= 4 && !ATS_STOP_WORDS.has(word))

	const frequencies = new Map()
	tokens.forEach((word) => frequencies.set(word, (frequencies.get(word) || 0) + 1))

	return Array.from(frequencies.entries())
		.sort((a, b) => b[1] - a[1])
		.slice(0, max)
		.map(([word]) => word)
}

const calculateAtsReport = ({ coverLetter, jobDescription, resumeText, companyName }) => {
	const letter = (coverLetter || '').toLowerCase()
	const jobKeywords = extractKeywords(jobDescription)
	const matchedKeywords = jobKeywords.filter((keyword) => letter.includes(keyword))
	const missingKeywords = jobKeywords.filter((keyword) => !letter.includes(keyword)).slice(0, 8)

	const keywordScore = jobKeywords.length
		? Math.round((matchedKeywords.length / jobKeywords.length) * 55)
		: 28

	const wordCount = (coverLetter || '').trim().split(/\s+/).filter(Boolean).length
	let structureScore = 0
	if (/^\s*dear\s+/i.test(coverLetter || '')) structureScore += 6
	if (/sincerely|regards|thank you/i.test(coverLetter || '')) structureScore += 6
	if (wordCount >= 170 && wordCount <= 420) structureScore += 6
	else if (wordCount >= 120) structureScore += 3
	if ((coverLetter || '').split(/\n\s*\n/).length >= 3) structureScore += 4
	if (companyName && letter.includes(companyName.toLowerCase())) structureScore += 3

	const resumeKeywords = extractKeywords(resumeText, 10)
	const resumeAlignedCount = resumeKeywords.filter((keyword) => letter.includes(keyword)).length
	const actionVerbHits = ACTION_VERBS.filter((verb) => letter.includes(verb)).length
	const alignmentScore = Math.min(20, resumeAlignedCount * 2 + actionVerbHits)

	const score = Math.min(100, keywordScore + structureScore + alignmentScore)

	const strengths = []
	if (matchedKeywords.length >= 5) strengths.push('Good keyword alignment with job description')
	if (wordCount >= 170) strengths.push('Professional cover letter length looks strong')
	if (actionVerbHits >= 3) strengths.push('Action-oriented language is present')

	const improvements = []
	if (missingKeywords.length) improvements.push(`Add keywords: ${missingKeywords.slice(0, 4).join(', ')}`)
	if (wordCount < 170) improvements.push('Increase detail with one more impact-focused paragraph')
	if (!/sincerely|regards|thank you/i.test(coverLetter || '')) improvements.push('Add a professional closing statement')
	if (!companyName || !letter.includes((companyName || '').toLowerCase())) improvements.push('Mention company name for better personalization')

	return {
		score,
		keywordCoverage: jobKeywords.length ? Math.round((matchedKeywords.length / jobKeywords.length) * 100) : 0,
		matchedKeywords,
		missingKeywords,
		strengths,
		improvements,
		wordCount,
	}
}

function CoverLetterGenerator({ mode = 'embedded' }) {
	const coverLetterRef = useRef(null)
	const [formData, setFormData] = useState({
		resumeText: '',
		jobDescription: '',
		companyName: '',
	})
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState('')
	const [coverLetter, setCoverLetter] = useState('')
	const [atsReport, setAtsReport] = useState(null)
	const [isDownloadingPdf, setIsDownloadingPdf] = useState(false)
	const [isDownloadingDocx, setIsDownloadingDocx] = useState(false)

	const isPageMode = useMemo(() => mode === 'page', [mode])

	const handleChange = (field) => (e) => {
		setFormData({ ...formData, [field]: e.target.value })
	}

	const handleGenerate = async () => {
		if (!formData.resumeText.trim() || !formData.jobDescription.trim()) {
			setError('Resume and job description are required')
			return
		}

		setLoading(true)
		setError('')

		try {
			const response = await generateCoverLetter(
				formData.resumeText,
				formData.jobDescription,
				formData.companyName
			)
			const generated = response.cover_letter || ''
			setCoverLetter(generated)
			setAtsReport(
				calculateAtsReport({
					coverLetter: generated,
					jobDescription: formData.jobDescription,
					resumeText: formData.resumeText,
					companyName: formData.companyName,
				})
			)
		} catch (err) {
			const fallback = buildFallbackCoverLetter(
				formData.resumeText,
				formData.jobDescription,
				formData.companyName
			)
			setCoverLetter(fallback)
			setAtsReport(
				calculateAtsReport({
					coverLetter: fallback,
					jobDescription: formData.jobDescription,
					resumeText: formData.resumeText,
					companyName: formData.companyName,
				})
			)
			setError(err?.response?.data?.detail || 'API unavailable. Fallback cover letter generated.')
		} finally {
			setLoading(false)
		}
	}

	const downloadPdf = async () => {
		if (!coverLetter) return

		setIsDownloadingPdf(true)
		try {
			const jsPdfModule = await import('jspdf')
			const { jsPDF } = jsPdfModule
			const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })

			const pageWidth = doc.internal.pageSize.getWidth()
			const pageHeight = doc.internal.pageSize.getHeight()
			const margin = 48
			const maxWidth = pageWidth - margin * 2
			const lineHeight = 18
			let cursorY = margin

			doc.setFont('helvetica', 'normal')
			doc.setFontSize(12)

			const paragraphs = coverLetter
				.split('\n')
				.map((line) => line.trim())

			paragraphs.forEach((paragraph) => {
				const text = paragraph || ' '
				const lines = doc.splitTextToSize(text, maxWidth)

				lines.forEach((line) => {
					if (cursorY > pageHeight - margin) {
						doc.addPage()
						cursorY = margin
					}
					doc.text(line, margin, cursorY)
					cursorY += lineHeight
				})

				cursorY += lineHeight * 0.6
			})

			doc.save('cover-letter.pdf')
		} catch (downloadError) {
			setError(downloadError?.message || 'Failed to download PDF')
		} finally {
			setIsDownloadingPdf(false)
		}
	}

	const downloadDocx = async () => {
		if (!coverLetter) return

		setIsDownloadingDocx(true)
		try {
			const docxModule = await import('docx')
			const { Document, Packer, Paragraph, TextRun } = docxModule

			const paragraphs = coverLetter.split('\n').map((line) => new Paragraph({
				children: [new TextRun(line || ' ')],
			}))

			const doc = new Document({
				sections: [
					{
						properties: {},
						children: paragraphs,
					},
				],
			})

			const blob = await Packer.toBlob(doc)
			const url = URL.createObjectURL(blob)
			const link = document.createElement('a')
			link.href = url
			link.download = 'cover-letter.docx'
			document.body.appendChild(link)
			link.click()
			document.body.removeChild(link)
			URL.revokeObjectURL(url)
		} catch (downloadError) {
			setError(downloadError?.message || 'Failed to download DOCX')
		} finally {
			setIsDownloadingDocx(false)
		}
	}

	const recalculateAts = () => {
		if (!coverLetter.trim()) return
		setAtsReport(
			calculateAtsReport({
				coverLetter,
				jobDescription: formData.jobDescription,
				resumeText: formData.resumeText,
				companyName: formData.companyName,
			})
		)
	}

	return (
		<div className={`space-y-5 ${isPageMode ? '' : ''}`}>
			{isPageMode ? (
				<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
					<div className="grid gap-4 sm:grid-cols-3">
						<div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
							<p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-700">Outcome</p>
							<p className="mt-1 text-sm text-blue-900">Professional tone + role-specific writing</p>
						</div>
						<div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
							<p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">ATS Layer</p>
							<p className="mt-1 text-sm text-emerald-900">Keyword match score and fixes</p>
						</div>
						<div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
							<p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-700">Export</p>
							<p className="mt-1 text-sm text-amber-900">Download as PDF or DOCX</p>
						</div>
					</div>
				</div>
			) : null}

			<div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
				<div className="mb-4">
					<h3 className="text-lg font-semibold text-slate-900">Input Details</h3>
					<p className="mt-1 text-sm text-slate-600">Add resume + job description for personalized cover letter output.</p>
				</div>

			<label className="block">
				<span className="mb-2 block text-sm font-medium text-slate-700">Company Name</span>
				<input
					type="text"
					value={formData.companyName}
					onChange={handleChange('companyName')}
					placeholder="e.g., TechCorp Innovations"
					className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
				/>
			</label>

			<label className="block">
				<span className="mb-2 block text-sm font-medium text-slate-700">Your Resume</span>
				<textarea
					value={formData.resumeText}
					onChange={handleChange('resumeText')}
					rows={6}
					placeholder="Paste your resume..."
					className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
				/>
			</label>

			<label className="block">
				<span className="mb-2 block text-sm font-medium text-slate-700">Job Description</span>
				<textarea
					value={formData.jobDescription}
					onChange={handleChange('jobDescription')}
					rows={6}
					placeholder="Paste the job description..."
					className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
				/>
			</label>

			<button
				onClick={handleGenerate}
				disabled={loading}
				className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-105 disabled:opacity-70"
			>
				{loading ? 'Generating...' : 'Generate Professional Cover Letter'}
			</button>
			</div>

			{error && (
				<div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
					{error}
				</div>
			)}

			{coverLetter && (
				<div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:p-5">
					<div className="mb-3 flex items-center justify-between">
						<h4 className="font-semibold text-blue-900">Generated Cover Letter:</h4>
						<div className="flex flex-wrap items-center gap-2">
							<button
								onClick={() => {
									navigator.clipboard.writeText(coverLetter)
									alert('Copied to clipboard!')
								}}
								className="text-sm text-blue-600 hover:text-blue-700"
							>
								📋 Copy
							</button>
							<button
								onClick={downloadPdf}
								disabled={isDownloadingPdf}
								className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
							>
								{isDownloadingPdf ? 'Downloading PDF...' : 'Download PDF'}
							</button>
							<button
								onClick={downloadDocx}
								disabled={isDownloadingDocx}
								className="rounded-lg border border-blue-300 bg-white px-3 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-70"
							>
								{isDownloadingDocx ? 'Downloading DOCX...' : 'Download DOCX'}
							</button>
						</div>
					</div>
					<div ref={coverLetterRef} className="rounded-lg bg-white p-3">
						<textarea
							value={coverLetter}
							onChange={(event) => setCoverLetter(event.target.value)}
							rows={12}
							className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-200"
						/>
					</div>
					<div className="mt-3 flex justify-end">
						<button
							type="button"
							onClick={recalculateAts}
							className="rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
						>
							Recalculate ATS Score
						</button>
					</div>
				</div>
			)}

			{atsReport ? (
				<div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">ATS Score</p>
							<p className="mt-1 text-3xl font-bold text-emerald-900">{atsReport.score}%</p>
						</div>
						<div className="min-w-[220px] flex-1">
							<div className="h-3 rounded-full bg-emerald-100">
								<div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-600" style={{ width: `${atsReport.score}%` }} />
							</div>
							<p className="mt-2 text-xs text-emerald-800">Keyword Coverage: {atsReport.keywordCoverage}% | Word Count: {atsReport.wordCount}</p>
						</div>
					</div>

					<div className="mt-4 grid gap-4 lg:grid-cols-2">
						<div className="rounded-xl border border-emerald-200 bg-white p-3">
							<p className="text-sm font-semibold text-emerald-800">Strengths</p>
							<ul className="mt-2 space-y-1 text-sm text-emerald-900">
								{(atsReport.strengths.length ? atsReport.strengths : ['Basic ATS readiness achieved']).map((item) => (
									<li key={item}>- {item}</li>
								))}
							</ul>
						</div>
						<div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
							<p className="text-sm font-semibold text-amber-800">Improvements</p>
							<ul className="mt-2 space-y-1 text-sm text-amber-900">
								{(atsReport.improvements.length ? atsReport.improvements : ['No major gaps found']).map((item) => (
									<li key={item}>- {item}</li>
								))}
							</ul>
						</div>
					</div>

					{atsReport.missingKeywords.length ? (
						<div className="mt-4">
							<p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-700">Missing Priority Keywords</p>
							<div className="mt-2 flex flex-wrap gap-2">
								{atsReport.missingKeywords.map((keyword) => (
									<span key={keyword} className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-semibold text-amber-800">
										{keyword}
									</span>
								))}
							</div>
						</div>
					) : null}
				</div>
			) : null}
		</div>
	)
}

export default CoverLetterGenerator
