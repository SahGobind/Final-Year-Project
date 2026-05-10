import { useState } from 'react'

function ResumeForm({ initialData, onResumeChange, onSubmitResume, isSubmitting }) {
	const [formData, setFormData] = useState(initialData)
	const [activeTab, setActiveTab] = useState('basic')

	const handleChange = (field) => (event) => {
		const value = event.target.value
		const updatedFormData = { ...formData, [field]: value }

		setFormData(updatedFormData)
		onResumeChange(updatedFormData)
	}

	return (
		<>
			<h2 className="text-xl font-semibold text-slate-900">Resume Inputs</h2>
			<p className="mt-2 text-sm text-slate-500">
				Update your core details and tailor your profile to each role.
			</p>

			{/* Tabs */}
			<div className="mt-6 flex gap-2 border-b border-slate-200">
				<button
					onClick={() => setActiveTab('basic')}
					className={`px-4 py-2 text-sm font-medium transition ${
						activeTab === 'basic'
							? 'border-b-2 border-indigo-600 text-indigo-600'
							: 'text-slate-600 hover:text-slate-900'
					}`}
				>
					📋 Basic Info
				</button>
				<button
					onClick={() => setActiveTab('experience')}
					className={`px-4 py-2 text-sm font-medium transition ${
						activeTab === 'experience'
							? 'border-b-2 border-indigo-600 text-indigo-600'
							: 'text-slate-600 hover:text-slate-900'
					}`}
				>
					💼 Experience
				</button>
				<button
					onClick={() => setActiveTab('skills')}
					className={`px-4 py-2 text-sm font-medium transition ${
						activeTab === 'skills'
							? 'border-b-2 border-indigo-600 text-indigo-600'
							: 'text-slate-600 hover:text-slate-900'
					}`}
				>
					🎯 Skills
				</button>
			</div>

			<form
				className="mt-6 space-y-5"
				onSubmit={(event) => {
					event.preventDefault()
					onSubmitResume(formData)
				}}
			>
				{/* Basic Info Tab */}
				{activeTab === 'basic' && (
					<div className="space-y-5">
						<label className="block">
							<span className="mb-2 block text-sm font-medium text-slate-700">Full Name</span>
							<input
								type="text"
								value={formData.name}
								onChange={handleChange('name')}
								className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
								placeholder="Enter your name"
							/>
						</label>

						<label className="block">
							<span className="mb-2 block text-sm font-medium text-slate-700">Email</span>
							<input
								type="email"
								value={formData.email || ''}
								onChange={handleChange('email')}
								className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
								placeholder="your.email@example.com"
							/>
						</label>

						<label className="block">
							<span className="mb-2 block text-sm font-medium text-slate-700">Phone Number</span>
							<input
								type="tel"
								value={formData.phone || ''}
								onChange={handleChange('phone')}
								className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
								placeholder="+1 (555) 000-0000"
							/>
						</label>

						<label className="block">
							<span className="mb-2 block text-sm font-medium text-slate-700">LinkedIn / Portfolio</span>
							<input
								type="url"
								value={formData.portfolio || ''}
								onChange={handleChange('portfolio')}
								className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
								placeholder="https://linkedin.com/in/yourprofile"
							/>
						</label>

						<label className="block">
							<span className="mb-2 block text-sm font-medium text-slate-700">
								Professional Summary
							</span>
							<textarea
								value={formData.summary || ''}
								onChange={handleChange('summary')}
								rows={3}
								className="w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
								placeholder="Brief overview of your career goals and strengths (2-3 sentences)"
							/>
						</label>
					</div>
				)}

				{/* Experience Tab */}
				{activeTab === 'experience' && (
					<label className="block">
						<span className="mb-2 block text-sm font-medium text-slate-700">
							💡 Experience & Achievements
						</span>
						<p className="mb-2 text-xs text-slate-500">
							Add your key accomplishments with metrics (e.g., improved performance by 40%, led team of 5)
						</p>
						<textarea
							value={formData.experience}
							onChange={handleChange('experience')}
							rows={12}
							className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-mono outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
							placeholder="Frontend Engineer at NovaStack (2022-Present)&#10;- Built reusable UI components scaling to 4 product teams&#10;- Optimized dashboard performance by 38% using code splitting&#10;- Shipped WCAG-compliant redesign with 99% Lighthouse score"
						/>
					</label>
				)}

				{/* Skills Tab */}
				{activeTab === 'skills' && (
					<label className="block">
						<span className="mb-2 block text-sm font-medium text-slate-700">
							🎯 Skills (comma separated)
						</span>
						<p className="mb-2 text-xs text-slate-500">
							Include both technical and soft skills. More specific = better matching
						</p>
						<textarea
							value={formData.skills}
							onChange={handleChange('skills')}
							rows={6}
							className="w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none ring-indigo-200 transition focus:border-indigo-500 focus:bg-white focus:ring-4"
							placeholder="React, TypeScript, Node.js, PostgreSQL, Docker, Leadership, Problem-solving"
						/>
					</label>
				)}

				<button
					type="submit"
					disabled={isSubmitting}
					className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
				>
					{isSubmitting ? '✨ Improving...' : '✨ Improve Resume with AI'}
				</button>
			</form>
		</>
	)
}

export default ResumeForm
