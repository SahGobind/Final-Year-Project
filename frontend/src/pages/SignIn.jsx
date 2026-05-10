import { useState } from 'react'
import { signInUser } from '../services/auth'

function SignIn({ onNavigate, onAuthSuccess }) {
	const [form, setForm] = useState({ email: '', password: '' })
	const [error, setError] = useState('')
	const [isSubmitting, setIsSubmitting] = useState(false)

	const handleChange = (field, value) => {
		setForm((prev) => ({ ...prev, [field]: value }))
	}

	const handleSubmit = async (event) => {
		event.preventDefault()
		setError('')

		if (!form.email || !form.password) {
			setError('Please fill in email and password')
			return
		}

		try {
			setIsSubmitting(true)
			const user = await signInUser(form)
			if (typeof onAuthSuccess === 'function') {
				onAuthSuccess(user)
			} else {
				onNavigate?.('dashboard')
			}
		} catch (submitError) {
			setError(submitError?.message || 'Unable to sign in')
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<main className="min-h-screen bg-[radial-gradient(circle_at_8%_10%,_#e0f2fe_0%,_#f8fafc_35%,_#ecfccb_100%)] px-4 py-10 sm:px-6 lg:px-8">
			<div className="mx-auto max-w-5xl">
				<div className="grid overflow-hidden rounded-3xl border border-white/70 bg-white/90 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.5)] lg:grid-cols-[1fr_1fr]">
					<section className="bg-slate-900 p-8 text-slate-100 sm:p-10">
						<p className="inline-flex rounded-full border border-cyan-300/40 bg-cyan-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200">
							Welcome Back
						</p>
						<h1 className="mt-5 text-3xl font-semibold leading-tight text-white">
							Sign in and continue your job-winning workflow
						</h1>
						<ul className="mt-6 space-y-3 text-sm text-slate-200">
							<li>Resume progress and AI tools in one dashboard</li>
							<li>Track job applications and interview prep</li>
							<li>Instant access to all career tools</li>
						</ul>
					</section>

					<section className="p-8 sm:p-10">
						<div className="mb-6 flex items-center justify-between">
							<h2 className="text-2xl font-semibold text-slate-900">Sign In</h2>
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
									placeholder="Enter password"
									className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-200"
								/>
							</div>

							<div className="flex justify-end">
								<button
									type="button"
									onClick={() => onNavigate?.('forgot-password')}
									className="text-sm font-semibold text-violet-700 hover:text-violet-900"
								>
									Forgot password?
								</button>
							</div>

							{error ? (
								<p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
									{error}
								</p>
							) : null}

							<button
								type="submit"
								disabled={isSubmitting}
								className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
							>
								{isSubmitting ? 'Signing in...' : 'Sign In'}
							</button>
						</form>

						<p className="mt-5 text-sm text-slate-600">
							New user?{' '}
							<button
								type="button"
								onClick={() => onNavigate?.('sign-up')}
								className="font-semibold text-violet-700 hover:text-violet-900"
							>
								Create account
							</button>
						</p>
					</section>
				</div>
			</div>
		</main>
	)
}

export default SignIn
