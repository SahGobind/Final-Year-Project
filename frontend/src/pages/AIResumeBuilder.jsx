import { useEffect, useRef, useState } from 'react'
import mammoth from 'mammoth'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = pdfWorker

function AIResumeBuilder({ onNavigate }) {
	const [step, setStep] = useState(2)
	const [resumeData, setResumeData] = useState({
		fullName: '',
		email: '',
		phone: '',
		linkedin: '',
		portfolio: '',
		professionalSummary: '',
		skills: [],
		experience: [],
		education: [],
		certifications: [],
	})

	const [skillInput, setSkillInput] = useState('')
	const [aiSuggestions, setAiSuggestions] = useState([])
	const [resumeScore, setResumeScore] = useState(0)
	const [uploadStatus, setUploadStatus] = useState('')
	const [uploadError, setUploadError] = useState('')
	const [isExportingPdf, setIsExportingPdf] = useState(false)
	const [exportError, setExportError] = useState('')
	const fileInputRef = useRef(null)

	useEffect(() => {
		setStep(2)
	}, [])

	const knownSkills = [
		'React',
		'JavaScript',
		'TypeScript',
		'Node.js',
		'Express',
		'Python',
		'Java',
		'C++',
		'SQL',
		'MongoDB',
		'PostgreSQL',
		'AWS',
		'Docker',
		'Kubernetes',
		'Git',
		'Tailwind CSS',
		'HTML',
		'CSS',
		'Redux',
		'Rest API',
		'GraphQL',
		'Testing',
		'Leadership',
		'Communication',
		'Problem Solving',
	]

	const uniqueNonEmpty = (items) => Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)))

	const extractName = (text) => {
		const lines = text
			.split('\n')
			.map((line) => line.trim())
			.filter(Boolean)

		for (const line of lines.slice(0, 8)) {
			const words = line.split(/\s+/)
			const hasInvalidChars = /[@\d]/.test(line)
			if (!hasInvalidChars && words.length >= 2 && words.length <= 4) {
				return line
			}
		}

		return ''
	}

	const extractSummary = (text) => {
		const summaryMatch = text.match(/(?:summary|profile|objective)\s*[:-]?\s*([\s\S]{40,500})/i)
		if (summaryMatch?.[1]) {
			return summaryMatch[1].split(/\n\s*\n|experience|education|skills/i)[0].trim().slice(0, 450)
		}

		const compact = text.replace(/\s+/g, ' ').trim()
		if (!compact) return ''

		const sentences = compact.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ')
		return sentences.slice(0, 450)
	}

	const extractSkills = (text) => {
		const lower = text.toLowerCase()
		const detected = knownSkills.filter((skill) => lower.includes(skill.toLowerCase()))

		const skillsSection = text.match(/skills?\s*[:-]?([\s\S]{0,300})/i)
		const sectionSkills = skillsSection?.[1]
			? skillsSection[1]
					.split(/[\n,|•]/)
					.map((skill) => skill.trim())
					.filter((skill) => skill && skill.length <= 30)
			: []

		return uniqueNonEmpty([...detected, ...sectionSkills]).slice(0, 12)
	}

	const extractFirstExperience = (text) => {
		const lines = text
			.split('\n')
			.map((line) => line.trim())
			.filter(Boolean)

		for (let i = 0; i < lines.length - 1; i += 1) {
			const line = lines[i]
			if (/\b(software|engineer|developer|manager|analyst|designer|intern|consultant|lead)\b/i.test(line)) {
				const nextLine = lines[i + 1]
				const maybeDate = lines[i + 2] || ''
				return {
					id: Date.now(),
					title: line,
					company: nextLine,
					startDate: /\d{4}/.test(maybeDate) ? maybeDate.split('-')[0]?.trim() || '' : '',
					endDate: /\d{4}|present/i.test(maybeDate) ? maybeDate.split('-')[1]?.trim() || '' : '',
					description: '',
					achievements: [],
				}
			}
		}

		return null
	}

	const extractEducation = (text) => {
		const educationMatch = text.match(/(b\.?tech|bachelor|master|mba|m\.?tech|bsc|msc|phd)[^\n]*/i)
		if (!educationMatch) return null

		return {
			id: Date.now() + 1,
			school: '',
			degree: educationMatch[0],
			field: '',
			graduationDate: '',
			gpa: '',
		}
	}

	const parsePdf = async (file) => {
		const arrayBuffer = await file.arrayBuffer()
		const pdf = await getDocument({ data: arrayBuffer }).promise
		let content = ''

		for (let i = 1; i <= pdf.numPages; i += 1) {
			const page = await pdf.getPage(i)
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

		setUploadError('')
		setUploadStatus('Parsing your resume...')

		if (file.size > 10 * 1024 * 1024) {
			setUploadStatus('')
			setUploadError('File is too large. Maximum size is 10MB.')
			return
		}

		try {
			const text = await parseFileText(file)
			const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || ''
			const phone = text.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3}\)?[\s-]?)?\d{3}[\s-]?\d{4}/)?.[0] || ''
			const linkedin = text.match(/https?:\/\/(?:www\.)?linkedin\.com\/[^\s)]+/i)?.[0] || ''
			const urls = text.match(/https?:\/\/[^\s)]+/gi) || []
			const portfolio = urls.find((url) => !/linkedin\.com/i.test(url)) || ''
			const name = extractName(text)
			const professionalSummary = extractSummary(text)
			const parsedSkills = extractSkills(text)
			const firstExperience = extractFirstExperience(text)
			const firstEducation = extractEducation(text)

			setResumeData((prev) => ({
				...prev,
				fullName: name || prev.fullName,
				email: email || prev.email,
				phone: phone || prev.phone,
				linkedin: linkedin || prev.linkedin,
				portfolio: portfolio || prev.portfolio,
				professionalSummary: professionalSummary || prev.professionalSummary,
				skills: parsedSkills.length ? parsedSkills : prev.skills,
				experience: prev.experience.length ? prev.experience : firstExperience ? [firstExperience] : prev.experience,
				education: prev.education.length ? prev.education : firstEducation ? [firstEducation] : prev.education,
			}))

			setStep(2)
			setUploadStatus('Resume uploaded and fields auto-filled. Please review before continuing.')
		} catch (error) {
			setUploadStatus('')
			setUploadError(error?.message || 'Unable to parse this file. Try PDF, DOCX, DOC or TXT.')
		} finally {
			event.target.value = ''
		}
	}

	const handleExportPdf = async () => {
		setExportError('')
		setIsExportingPdf(true)

		try {
			const { jsPDF } = await import('jspdf')
			const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' })
			const pageWidth = doc.internal.pageSize.getWidth()
			const pageHeight = doc.internal.pageSize.getHeight()
			const margin = 48
			const contentWidth = pageWidth - margin * 2
			let y = margin

			const ensurePageSpace = (requiredHeight = 20) => {
				if (y + requiredHeight > pageHeight - margin) {
					doc.addPage()
					y = margin
				}
			}

			const writeRule = () => {
				ensurePageSpace(16)
				doc.setDrawColor(220, 226, 235)
				doc.line(margin, y, pageWidth - margin, y)
				y += 14
			}

			const writeHeading = (text) => {
				ensurePageSpace(36)
				doc.setFont('helvetica', 'bold')
				doc.setFontSize(26)
				doc.text(text, pageWidth / 2, y, { align: 'center' })
				doc.setTextColor(0, 0, 0)
				y += 24
			}

			const writeSubHeading = (text) => {
				if (!text) return
				ensurePageSpace(20)
				doc.setFont('helvetica', 'normal')
				doc.setTextColor(71, 85, 105)
				doc.setFontSize(10)
				doc.text(text, pageWidth / 2, y, { align: 'center' })
				y += 16
				doc.setTextColor(0, 0, 0)
			}

			const writeSectionTitle = (text) => {
				ensurePageSpace(20)
				doc.setFont('helvetica', 'bold')
				doc.setFontSize(11)
				doc.text(text.toUpperCase(), margin, y)
				doc.setTextColor(0, 0, 0)
				y += 12
				writeRule()
			}

			const writeParagraph = (text) => {
				const lines = doc.splitTextToSize(text || '-', contentWidth)
				ensurePageSpace(lines.length * 14)
				doc.setFont('helvetica', 'normal')
				doc.setFontSize(11)
				doc.text(lines, margin, y)
				y += lines.length * 14 + 8
			}

			const writeBullets = (items) => {
				if (!items.length) {
					writeParagraph('Not provided')
					return
				}

				items.forEach((item) => {
					const lines = doc.splitTextToSize(item || '-', contentWidth - 14)
					ensurePageSpace(lines.length * 14)
					doc.setFont('helvetica', 'normal')
					doc.setFontSize(11)
					doc.text('•', margin, y)
					doc.text(lines, margin + 12, y)
					y += lines.length * 14 + 6
				})
				y += 4
			}

			const safeName = (resumeData.fullName || 'resume').trim().replace(/\s+/g, '_').toLowerCase()

			writeHeading(resumeData.fullName || 'Your Name')
			writeSubHeading('Professional Resume')
			writeRule()
			writeSubHeading([resumeData.email, resumeData.phone, resumeData.linkedin, resumeData.portfolio].filter(Boolean).join('  |  '))
			writeRule()

			writeSectionTitle('Professional Summary')
			writeParagraph(resumeData.professionalSummary || 'Not provided')

			writeSectionTitle('Skills')
			writeParagraph(resumeData.skills.length ? resumeData.skills.join(' • ') : 'Not provided')

			writeSectionTitle('Work Experience')
			if (resumeData.experience.length) {
				resumeData.experience.forEach((exp) => {
					writeParagraph(`${exp.title || 'Role'} | ${exp.company || 'Company'} ${exp.startDate || exp.endDate ? `(${exp.startDate || ''} - ${exp.endDate || ''})` : ''}`.trim())
					if (exp.description) {
						writeBullets(
							exp.description
								.split('\n')
								.map((line) => line.trim())
								.filter(Boolean)
						)
					}
				})
			} else {
				writeParagraph('Not provided')
			}

			writeSectionTitle('Education')
			if (resumeData.education.length) {
				resumeData.education.forEach((edu) => {
					writeParagraph(`${edu.degree || 'Degree'} ${edu.field ? `in ${edu.field}` : ''}`.trim())
					writeParagraph(`${edu.school || 'Institution'} ${edu.graduationDate ? `| ${edu.graduationDate}` : ''}`.trim())
				})
			} else {
				writeParagraph('Not provided')
			}

			doc.save(`${safeName}.pdf`)
		} catch (error) {
			setExportError(error?.message || 'Failed to export PDF. Please try again.')
		} finally {
			setIsExportingPdf(false)
		}
	}

	// Calculate resume score based on completeness and quality
	const calculateResumeScore = () => {
		let score = 0
		const maxScore = 100

		// Contact info (15%)
		if (resumeData.fullName) score += 5
		if (resumeData.email) score += 5
		if (resumeData.linkedin) score += 5

		// Professional summary (15%)
		if (resumeData.professionalSummary && resumeData.professionalSummary.length > 50) score += 15

		// Skills (20%)
		if (resumeData.skills.length >= 3) score += 10
		if (resumeData.skills.length >= 8) score += 10

		// Experience (30%)
		if (resumeData.experience.length >= 1) score += 10
		if (resumeData.experience.length >= 2) score += 10
		if (resumeData.experience.length >= 3) score += 10

		// Education (20%)
		if (resumeData.education.length >= 1) score += 20

		setResumeScore(Math.min(score, maxScore))
		return score
	}

	// Generate AI suggestions
	const generateAISuggestions = () => {
		const suggestions = []

		if (!resumeData.fullName) suggestions.push('Add your full name for better visibility')
		if (!resumeData.professionalSummary) suggestions.push('Add a professional summary (2-3 sentences) to stand out')
		if (resumeData.skills.length < 5) suggestions.push('Add at least 5 relevant skills to improve ATS compatibility')
		if (resumeData.experience.length === 0) suggestions.push('Add your work experience with quantifiable achievements')
		if (resumeData.education.length === 0) suggestions.push('Add your educational background')
		if (resumeData.professionalSummary.length < 50 && resumeData.professionalSummary.length > 0)
			suggestions.push('Expand your professional summary with more specific achievements')
		if (!resumeData.linkedin) suggestions.push('Add your LinkedIn profile for social credibility')

		// Strength-based suggestions
		if (resumeData.skills.length >= 5) suggestions.push('✓ Strong skill set - great for ATS optimization')
		if (resumeData.experience.length >= 2) suggestions.push('✓ Good work history - focus on quantifying achievements')
		if (resumeData.professionalSummary.length > 100) suggestions.push('✓ Professional summary shows depth - excellent!')

		setAiSuggestions(suggestions)
	}

	// Add skill
	const addSkill = () => {
		if (skillInput.trim() && !resumeData.skills.includes(skillInput.trim())) {
			setResumeData({
				...resumeData,
				skills: [...resumeData.skills, skillInput.trim()],
			})
			setSkillInput('')
		}
	}

	// Remove skill
	const removeSkill = (skill) => {
		setResumeData({
			...resumeData,
			skills: resumeData.skills.filter((s) => s !== skill),
		})
	}

	// Add experience
	const addExperience = () => {
		setResumeData({
			...resumeData,
			experience: [
				...resumeData.experience,
				{
					id: Date.now(),
					title: '',
					company: '',
					startDate: '',
					endDate: '',
					description: '',
					achievements: [],
				},
			],
		})
	}

	// Update experience
	const updateExperience = (id, field, value) => {
		setResumeData({
			...resumeData,
			experience: resumeData.experience.map((exp) => (exp.id === id ? { ...exp, [field]: value } : exp)),
		})
	}

	// Remove experience
	const removeExperience = (id) => {
		setResumeData({
			...resumeData,
			experience: resumeData.experience.filter((exp) => exp.id !== id),
		})
	}

	// Add education
	const addEducation = () => {
		setResumeData({
			...resumeData,
			education: [
				...resumeData.education,
				{
					id: Date.now(),
					school: '',
					degree: '',
					field: '',
					graduationDate: '',
					gpa: '',
				},
			],
		})
	}

	// Update education
	const updateEducation = (id, field, value) => {
		setResumeData({
			...resumeData,
			education: resumeData.education.map((edu) => (edu.id === id ? { ...edu, [field]: value } : edu)),
		})
	}

	// Remove education
	const removeEducation = (id) => {
		setResumeData({
			...resumeData,
			education: resumeData.education.filter((edu) => edu.id !== id),
		})
	}

	// Step 1: Get Started
	if (step === 1) {
		return (
				<main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.16)_0%,_rgba(15,23,42,0)_34%),linear-gradient(180deg,_#fffdf8_0%,_#eef6ff_48%,_#f8fafc_100%)] text-slate-900">
					<header className="border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
						<div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-4 sm:px-8">
							<button
								type="button"
								onClick={() => onNavigate?.('all-tools')}
								className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
							>
								&lt;
							</button>
							<div className="flex-1">
								<p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">AI Resume Builder</p>
									<h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Edit your resume and export it fast</h1>
							</div>
						</div>
					</header>

					<div className="mx-auto grid max-w-7xl gap-6 px-5 py-6 sm:px-8 lg:grid-cols-[1.55fr_0.95fr] lg:items-start lg:py-8">
						<div className="space-y-6">
							<section className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_24px_72px_-40px_rgba(15,23,42,0.5)] sm:p-8">
								<div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
									<div>
										<p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Edit mode</p>
										<h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Build your resume here</h2>
										<p className="mt-2 text-sm text-slate-600">Fill in all your professional information to create a strong, ATS-optimized resume.</p>
									</div>
									<div className="rounded-2xl bg-slate-50 px-4 py-3 text-right">
										<p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Status</p>
										<p className="mt-1 text-sm font-semibold text-slate-900">Ready to edit</p>
									</div>
								</div>
							</section>
						</div>

						<aside className="space-y-6 lg:sticky lg:top-8">
							{uploadStatus ? (
								<div className="rounded-3xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800 shadow-sm">
									{uploadStatus}
								</div>
							) : null}

							{uploadError ? (
								<div className="rounded-3xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700 shadow-sm">
									{uploadError}
								</div>
							) : null}

							<input
								ref={fileInputRef}
								type="file"
								accept=".pdf,.doc,.docx,.txt"
								onChange={handleResumeUpload}
								className="hidden"
							/>

							<div className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_24px_72px_-48px_rgba(15,23,42,0.55)]">
								<p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Quick start</p>
								<h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Upload a resume or start editing</h2>
								<p className="mt-3 text-sm leading-6 text-slate-600">If you already have a resume, upload it and we’ll extract content into the editor.</p>

								<div className="mt-5 space-y-3">
									<button
										type="button"
										onClick={() => fileInputRef.current?.click()}
										className="w-full rounded-2xl bg-gradient-to-r from-slate-900 to-slate-700 px-5 py-3.5 text-sm font-semibold text-white transition hover:from-slate-800 hover:to-slate-600"
									>
										Upload Resume (PDF, DOCX, TXT)
									</button>
								</div>

								<div className="mt-6 rounded-2xl bg-slate-50 p-4">
									<p className="text-sm font-semibold text-slate-700">Use upload to auto-fill your resume fields.</p>
								</div>
							</div>
						</aside>
					</div>
			</main>
		)
	}

	// Step 2: Build Resume
	if (step === 2) {
		return (
			<main className="min-h-screen bg-gray-50">
				<header className="border-b border-slate-200/70 bg-white/80 px-5 py-4 backdrop-blur-md sm:px-8">
					<div className="mb-4 flex items-center gap-3">
						<button
							type="button"
							onClick={() => onNavigate?.('all-tools')}
							className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white"
						>
							&lt;
						</button>
						<h1 className="text-2xl font-bold text-slate-800">📄 AI Resume Builder</h1>
					</div>
					<p className="text-sm text-slate-600">Fill in your professional information</p>
				</header>

				<div className="mx-auto max-w-6xl p-5 sm:p-8">
					<div className="mb-6 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
						<p className="text-xs font-semibold uppercase tracking-[0.12em] text-sky-700">Builder Form</p>
						<p className="mt-1 text-sm font-semibold text-sky-900">Edit your professional information below</p>
						<p className="mt-1 text-xs text-sky-800">Fill in all sections to create a complete, ATS-optimized resume.</p>
					</div>

					<div className="grid gap-6 lg:grid-cols-[1fr_380px]">
						{/* Form Section */}
						<div className="space-y-6">
							{/* Contact Information */}
							<section className="rounded-2xl border border-slate-200 bg-white p-6">
								<h2 className="mb-4 text-xl font-bold text-slate-900">👤 Contact Information</h2>
								<div className="grid gap-4 sm:grid-cols-2">
									<input
										type="text"
										placeholder="Full Name"
										value={resumeData.fullName}
										onChange={(e) => setResumeData({ ...resumeData, fullName: e.target.value })}
										className="rounded-lg border border-slate-200 px-4 py-2 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
									/>
									<input
										type="email"
										placeholder="Email Address"
										value={resumeData.email}
										onChange={(e) => setResumeData({ ...resumeData, email: e.target.value })}
										className="rounded-lg border border-slate-200 px-4 py-2 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
									/>
									<input
										type="tel"
										placeholder="Phone Number"
										value={resumeData.phone}
										onChange={(e) => setResumeData({ ...resumeData, phone: e.target.value })}
										className="rounded-lg border border-slate-200 px-4 py-2 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
									/>
									<input
										type="url"
										placeholder="LinkedIn Profile"
										value={resumeData.linkedin}
										onChange={(e) => setResumeData({ ...resumeData, linkedin: e.target.value })}
										className="rounded-lg border border-slate-200 px-4 py-2 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
									/>
									<input
										type="url"
										placeholder="Portfolio/Website"
										value={resumeData.portfolio}
										onChange={(e) => setResumeData({ ...resumeData, portfolio: e.target.value })}
										className="rounded-lg border border-slate-200 px-4 py-2 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200 sm:col-span-2"
									/>
								</div>
							</section>

							{/* Professional Summary */}
							<section className="rounded-2xl border border-slate-200 bg-white p-6">
								<h2 className="mb-4 text-xl font-bold text-slate-900">📝 Professional Summary</h2>
								<textarea
									placeholder="A brief overview of your professional background, key achievements, and career objective (2-3 sentences)"
									value={resumeData.professionalSummary}
									onChange={(e) => setResumeData({ ...resumeData, professionalSummary: e.target.value })}
									className="mb-2 w-full rounded-lg border border-slate-200 px-4 py-2 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
									rows={4}
								/>
								<p className="text-xs text-slate-500">{resumeData.professionalSummary.length} / 500 characters</p>
							</section>

							{/* Skills */}
							<section className="rounded-2xl border border-slate-200 bg-white p-6">
								<h2 className="mb-4 text-xl font-bold text-slate-900">🎯 Skills</h2>
								<div className="mb-4 flex gap-2">
									<input
										type="text"
										placeholder="Add a skill (e.g., React, Python, Leadership)"
										value={skillInput}
										onChange={(e) => setSkillInput(e.target.value)}
										onKeyPress={(e) => {
											if (e.key === 'Enter') addSkill()
										}}
										className="flex-1 rounded-lg border border-slate-200 px-4 py-2 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
									/>
									<button
										onClick={addSkill}
										className="rounded-lg bg-violet-600 px-4 py-2 font-semibold text-white transition hover:bg-violet-700"
									>
										Add
									</button>
								</div>
								<div className="flex flex-wrap gap-2">
									{resumeData.skills.map((skill, idx) => (
										<div
											key={idx}
											className="flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-sm text-violet-700"
										>
											{skill}
											<button
												onClick={() => removeSkill(skill)}
												className="hover:text-violet-900"
											>
												✕
											</button>
										</div>
									))}
								</div>
								<p className="mt-2 text-xs text-slate-500">{resumeData.skills.length} skills added</p>
							</section>

							{/* Experience */}
							<section className="rounded-2xl border border-slate-200 bg-white p-6">
								<div className="mb-4 flex items-center justify-between">
									<h2 className="text-xl font-bold text-slate-900">💼 Work Experience</h2>
									<button
										onClick={addExperience}
										className="rounded-lg bg-green-600 px-3 py-1 text-sm font-semibold text-white transition hover:bg-green-700"
									>
										+ Add Experience
									</button>
								</div>
								<div className="space-y-4">
									{resumeData.experience.map((exp) => (
										<div key={exp.id} className="rounded-lg border border-slate-200 p-4">
											<div className="mb-3 grid gap-2 sm:grid-cols-2">
												<input
													type="text"
													placeholder="Job Title"
													value={exp.title}
													onChange={(e) => updateExperience(exp.id, 'title', e.target.value)}
													className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
												/>
												<input
													type="text"
													placeholder="Company"
													value={exp.company}
													onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
													className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
												/>
												<input
													type="text"
													placeholder="Start Date (e.g., Jan 2020)"
													value={exp.startDate}
													onChange={(e) => updateExperience(exp.id, 'startDate', e.target.value)}
													className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
												/>
												<input
													type="text"
													placeholder="End Date (e.g., Present)"
													value={exp.endDate}
													onChange={(e) => updateExperience(exp.id, 'endDate', e.target.value)}
													className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
												/>
											</div>
											<textarea
												placeholder="Job description and key achievements"
												value={exp.description}
												onChange={(e) => updateExperience(exp.id, 'description', e.target.value)}
												className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
												rows={3}
											/>
											<button
												onClick={() => removeExperience(exp.id)}
												className="mt-2 text-sm text-rose-600 hover:text-rose-700"
											>
												🗑️ Remove
											</button>
										</div>
									))}
								</div>
							</section>

							{/* Education */}
							<section className="rounded-2xl border border-slate-200 bg-white p-6">
								<div className="mb-4 flex items-center justify-between">
									<h2 className="text-xl font-bold text-slate-900">🎓 Education</h2>
									<button
										onClick={addEducation}
										className="rounded-lg bg-green-600 px-3 py-1 text-sm font-semibold text-white transition hover:bg-green-700"
									>
										+ Add Education
									</button>
								</div>
								<div className="space-y-4">
									{resumeData.education.map((edu) => (
										<div key={edu.id} className="rounded-lg border border-slate-200 p-4">
											<input
												type="text"
												placeholder="School/University"
												value={edu.school}
												onChange={(e) => updateEducation(edu.id, 'school', e.target.value)}
												className="mb-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
											/>
											<div className="mb-2 grid gap-2 sm:grid-cols-3">
												<input
													type="text"
													placeholder="Degree"
													value={edu.degree}
													onChange={(e) => updateEducation(edu.id, 'degree', e.target.value)}
													className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
												/>
												<input
													type="text"
													placeholder="Field of Study"
													value={edu.field}
													onChange={(e) => updateEducation(edu.id, 'field', e.target.value)}
													className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
												/>
												<input
													type="text"
													placeholder="Graduation Date"
													value={edu.graduationDate}
													onChange={(e) => updateEducation(edu.id, 'graduationDate', e.target.value)}
													className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
												/>
											</div>
											<button
												onClick={() => removeEducation(edu.id)}
												className="text-sm text-rose-600 hover:text-rose-700"
											>
												🗑️ Remove
											</button>
										</div>
									))}
								</div>
							</section>

							{/* Navigation */}
							<div className="flex gap-3">
								<button
									onClick={() => setStep(1)}
									className="flex-1 rounded-lg border-2 border-slate-200 px-4 py-3 font-semibold text-slate-900 transition hover:bg-slate-50"
								>
									← Back
								</button>
								<button
									onClick={() => {
										calculateResumeScore()
										generateAISuggestions()
										setStep(3)
									}}
									className="flex-1 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-3 font-semibold text-white transition hover:from-violet-700 hover:to-purple-700"
								>
									Continue to AI Optimization →
								</button>
							</div>
						</div>
\t\t\t\t\t</div>
				</div>
			</main>
		)
	}

	// Step 3: AI Optimization
	if (step === 3) {
		return (
			<main className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-slate-50">
				<header className="border-b border-slate-200/70 bg-white/80 px-5 py-4 backdrop-blur-md sm:px-8">
					<div className="mb-4 flex items-center gap-3">
						<button
							type="button"
							onClick={() => setStep(2)}
							className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white"
						>
							&lt;
						</button>
						<h1 className="text-2xl font-bold text-slate-800">🤖 AI Optimization & Analysis - Step 3 of 3</h1>
					</div>
					<p className="text-sm text-slate-600">Get AI-powered suggestions to improve your resume</p>
				</header>

				<div className="mx-auto max-w-6xl p-5 sm:p-8">
					<div className="grid gap-6 lg:grid-cols-3">
						{/* Main Content */}
						<div className="lg:col-span-2 space-y-6">
							{/* Resume Score */}
							<div className="rounded-2xl border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 p-6">
								<div className="flex items-center justify-between">
									<div>
										<p className="text-sm text-green-700 uppercase font-semibold">Your Resume Score</p>
										<p className="mt-2 text-4xl font-bold text-green-900">{resumeScore}%</p>
										<p className="mt-1 text-sm text-green-800">
											{resumeScore >= 80 ? '🎉 Excellent!' : resumeScore >= 60 ? '👍 Good' : '📈 Can be better'}
										</p>
									</div>
									<div className="relative h-32 w-32">
										<svg viewBox="0 0 100 100" className="h-full w-full">
											<circle cx="50" cy="50" r="45" fill="none" stroke="#e0f2fe" strokeWidth="8" />
											<circle
												cx="50"
												cy="50"
												r="45"
												fill="none"
												stroke="#10b981"
												strokeWidth="8"
												strokeDasharray={`${2.827 * resumeScore} 282.7`}
												strokeLinecap="round"
												transform="rotate(-90 50 50)"
											/>
											<text x="50" y="55" textAnchor="middle" fontSize="20" fontWeight="bold" fill="#047857">
												{resumeScore}%
											</text>
										</svg>
									</div>
								</div>
							</div>

							{/* AI Suggestions */}
							<div className="rounded-2xl border border-slate-200 bg-white p-6">
								<h2 className="mb-4 text-xl font-bold text-slate-900">💡 AI Suggestions</h2>
								<div className="space-y-3">
									{aiSuggestions.length > 0 ? (
										aiSuggestions.map((suggestion, idx) => (
											<div
												key={idx}
												className={`rounded-lg p-3 text-sm ${
													suggestion.includes('✓')
														? 'border border-green-200 bg-green-50 text-green-800'
														: 'border border-amber-200 bg-amber-50 text-amber-800'
												}`}
											>
												{suggestion}
											</div>
										))
									) : (
										<p className="text-slate-600">No suggestions at the moment - your resume looks great!</p>
									)}
								</div>
							</div>

							{/* ATS Compatibility Check */}
							<div className="rounded-2xl border border-slate-200 bg-white p-6">
								<h2 className="mb-4 text-xl font-bold text-slate-900">🎯 ATS Compatibility</h2>
								<div className="space-y-3">
									<div className="flex items-center gap-3">
										<span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
											resumeData.fullName ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
										}`}>
											{resumeData.fullName ? '✓' : '○'}
										</span>
										<span className="text-sm text-slate-700">Contact information included</span>
									</div>
									<div className="flex items-center gap-3">
										<span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
											resumeData.professionalSummary ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
										}`}>
											{resumeData.professionalSummary ? '✓' : '○'}
										</span>
										<span className="text-sm text-slate-700">Professional summary added</span>
									</div>
									<div className="flex items-center gap-3">
										<span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
											resumeData.skills.length >= 5 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
										}`}>
											{resumeData.skills.length >= 5 ? '✓' : '○'}
										</span>
										<span className="text-sm text-slate-700">At least 5 skills ({resumeData.skills.length})</span>
									</div>
									<div className="flex items-center gap-3">
										<span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
											resumeData.experience.length > 0 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
										}`}>
											{resumeData.experience.length > 0 ? '✓' : '○'}
										</span>
										<span className="text-sm text-slate-700">Work experience included ({resumeData.experience.length})</span>
									</div>
									<div className="flex items-center gap-3">
										<span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
											resumeData.education.length > 0 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
										}`}>
											{resumeData.education.length > 0 ? '✓' : '○'}
										</span>
										<span className="text-sm text-slate-700">Education details added ({resumeData.education.length})</span>
									</div>
									<div className="flex items-center gap-3">
										<span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-700">✓</span>
										<span className="text-sm text-slate-700">ATS-ready layout active</span>
									</div>
								</div>
							</div>

							{/* Final Actions */}
							<div className="flex gap-3">
								<button
									onClick={() => setStep(2)}
									className="flex-1 rounded-lg border-2 border-slate-200 px-4 py-3 font-semibold text-slate-900 transition hover:bg-slate-50"
								>
									← Edit Resume
								</button>
								<button
									onClick={handleExportPdf}
									disabled={isExportingPdf}
									className="flex-1 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-3 font-semibold text-white transition hover:from-violet-700 hover:to-purple-700"
								>
									{isExportingPdf ? 'Generating PDF...' : '📥 Export as PDF'}
								</button>
							</div>
							{exportError ? (
								<p className="text-sm text-rose-600">{exportError}</p>
							) : null}
						</div>


					</div>
				</div>
			</main>
		)
	}
}

export default AIResumeBuilder

