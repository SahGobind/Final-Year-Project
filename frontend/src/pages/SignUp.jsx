import { useState } from 'react'
import { signUpUser } from '../services/auth'

function SignUp({ onNavigate }) {
	const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
	const [error, setError] = useState('')
	const [success, setSuccess] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)

	const handleChange = (field, value) => {
		setForm((prev) => ({ ...prev, [field]: value }))
	}

	const handleSubmit = async (event) => {
		event.preventDefault()
		setError('')
		setSuccess('')

		if (!form.name || !form.email || !form.password || !form.confirmPassword) {
			setError('Please fill all required fields')
			return
		}

		if (form.password.length < 6) {
			setError('Password must be at least 6 characters')
			return
		}

		if (form.password !== form.confirmPassword) {
			setError('Passwords do not match')
			return
		}

		try {
			setIsSubmitting(true)
			const signedUp = await signUpUser({
				name: form.name,
				email: form.email,
				password: form.password,
			})
			if (signedUp?.requires_email_verification) {
				setSuccess('Account created. Please verify your email, then sign in.')
				setTimeout(() => onNavigate?.('sign-in'), 1200)
				return
			}
			setSuccess('Account created successfully. Redirecting to dashboard...')
			setTimeout(() => onNavigate?.('dashboard'), 900)
		} catch (submitError) {
			setError(submitError?.message || 'Unable to create account')
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<main className="min-h-screen bg-[radial-gradient(circle_at_95%_8%,_#ddd6fe_0%,_#f8fafc_35%,_#e0f2fe_100%)] px-4 py-10 sm:px-6 lg:px-8">
			<div className="mx-auto max-w-5xl">
				<div className="grid overflow-hidden rounded-3xl border border-white/70 bg-white/90 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.5)] lg:grid-cols-[1fr_1fr]">
					<section className="bg-gradient-to-br from-violet-700 to-indigo-700 p-8 text-white sm:p-10">
						<p className="inline-flex rounded-full border border-violet-200/40 bg-violet-200/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em]">
							Get Started Free
						</p>
						<h1 className="mt-5 text-3xl font-semibold leading-tight">
							Create your ResumeAI account in under a minute
						</h1>
						<ul className="mt-6 space-y-3 text-sm text-violet-100">
							<li>Build ATS-friendly resumes with AI support</li>
							<li>Access interview practice and career tools</li>
							<li>Track your jobs from a single dashboard</li>
						</ul>
					</section>

					<section className="p-8 sm:p-10">
						<div className="mb-6 flex items-center justify-between">
							<h2 className="text-2xl font-semibold text-slate-900">Sign Up</h2>
							<button
								type="button"
								onClick={() => onNavigate?.('home')}
								className="text-sm font-semibold text-slate-500 transition hover:text-slate-800"
							>
								Back to Home
							</button>
						</div>

						<form onSubmit={handleSubmit} className="space-y-4">
							<div>
								<label className="mb-1 block text-sm font-semibold text-slate-700">Full Name</label>
								<input
									type="text"
									value={form.name}
									onChange={(event) => handleChange('name', event.target.value)}
									placeholder="Your full name"
									className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
								/>
							</div>
							<div>
								<label className="mb-1 block text-sm font-semibold text-slate-700">Email</label>
								<input
									type="email"
									value={form.email}
									onChange={(event) => handleChange('email', event.target.value)}
									placeholder="you@example.com"
									className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
								/>
							</div>
							<div>
								<label className="mb-1 block text-sm font-semibold text-slate-700">Password</label>
								<input
									type="password"
									value={form.password}
									onChange={(event) => handleChange('password', event.target.value)}
									placeholder="Minimum 6 characters"
									className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
								/>
							</div>
							<div>
								<label className="mb-1 block text-sm font-semibold text-slate-700">Confirm Password</label>
								<input
									type="password"
									value={form.confirmPassword}
									onChange={(event) => handleChange('confirmPassword', event.target.value)}
									placeholder="Re-enter password"
									className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
								/>
							</div>

							{error ? (
								<p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
									{error}
								</p>
							) : null}
							{success ? (
								<p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
									{success}
								</p>
							) : null}

							<button
								type="submit"
								disabled={isSubmitting}
								className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
							>
								{isSubmitting ? 'Creating account...' : 'Create Account'}
							</button>
						</form>

						<p className="mt-5 text-sm text-slate-600">
							Already have an account?{' '}
							<button
								type="button"
								onClick={() => onNavigate?.('sign-in')}
								className="font-semibold text-violet-700 hover:text-violet-900"
							>
								Sign in now
							</button>
						</p>
					</section>
				</div>
			</div>
		</main>
	)
}

export default SignUp
