import { useEffect, useMemo, useState } from 'react'
import { getAdminUsers } from '../services/api'
import { getCurrentUser, signInUser, signOutUser } from '../services/auth'

function AdminDashboard({ currentUser, onAuthSuccess }) {
	const storedUser = currentUser || getCurrentUser()
	const role = localStorage.getItem('role') || storedUser?.role || 'user'
	const [loginForm, setLoginForm] = useState({ email: '', password: '' })
	const [loginError, setLoginError] = useState('')
	const [isLoggingIn, setIsLoggingIn] = useState(false)
	const [users, setUsers] = useState([])
	const [isLoadingUsers, setIsLoadingUsers] = useState(false)
	const [usersError, setUsersError] = useState('')

	useEffect(() => {
		const loadUsers = async () => {
			if (!storedUser || role !== 'admin') {
				return
			}

			try {
				setIsLoadingUsers(true)
				setUsersError('')
				const data = await getAdminUsers()
				setUsers(Array.isArray(data?.results) ? data.results : [])
			} catch (error) {
				setUsersError(error?.response?.data?.detail || error?.message || 'Unable to load user list.')
			} finally {
				setIsLoadingUsers(false)
			}
		}

		loadUsers()
	}, [role, storedUser])

	const handleLoginChange = (field, value) => {
		setLoginForm((previous) => ({ ...previous, [field]: value }))
	}

	const handleAdminLogin = async (event) => {
		event.preventDefault()
		setLoginError('')

		try {
			setIsLoggingIn(true)
			const sessionUser = await signInUser(loginForm)
			if (sessionUser?.role !== 'admin') {
				signOutUser()
				setLoginError('Admin account required.')
				return
			}

			if (typeof onAuthSuccess === 'function') {
				onAuthSuccess(sessionUser)
			}

			const data = await getAdminUsers()
			setUsers(Array.isArray(data?.results) ? data.results : [])
		} catch (error) {
			setLoginError(error?.message || 'Unable to sign in as admin.')
		} finally {
			setIsLoggingIn(false)
		}
	}

	const userStats = useMemo(() => {
		const total = users.length
		const active = users.filter((user) => user.is_active).length
		const admins = users.filter((user) => user.role === 'admin').length
		return { total, active, admins }
	}, [users])

	const loginPanel = (
		<section className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-2xl">
			<h2 className="text-2xl font-semibold text-white">Sign in as Admin</h2>
			<p className="mt-2 text-sm text-slate-300">
				Use your admin account to open the registry of all users.
			</p>
			<form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
				<div>
					<label className="mb-1 block text-sm font-semibold text-slate-300">Email</label>
					<input
						type="email"
						value={loginForm.email}
						onChange={(event) => handleLoginChange('email', event.target.value)}
						className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-300/40"
						placeholder="admin@example.com"
					/>
				</div>
				<div>
					<label className="mb-1 block text-sm font-semibold text-slate-300">Password</label>
					<input
						type="password"
						value={loginForm.password}
						onChange={(event) => handleLoginChange('password', event.target.value)}
						className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-300/40"
						placeholder="Admin password"
					/>
				</div>

				{loginError ? <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{loginError}</p> : null}

				<button
					type="submit"
					disabled={isLoggingIn}
					className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
				>
					{isLoggingIn ? 'Signing in...' : 'Open Admin Panel'}
				</button>
			</form>
		</section>
	)

	if (!storedUser) {
		return (
			<main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-10 text-white sm:px-6 lg:px-8">
				<div className="mx-auto grid min-h-[80vh] max-w-6xl items-center gap-8 lg:grid-cols-[0.95fr_1.05fr]">
					<section className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-[0_24px_80px_-30px_rgba(15,23,42,0.7)] backdrop-blur">
						<p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">Admin Access</p>
						<h1 className="mt-3 text-4xl font-bold tracking-tight">Admin Login</h1>
						<p className="mt-3 max-w-xl text-sm text-slate-300">
							Use the admin endpoint to sign in and view the list of all users who have registered or logged in to this project.
						</p>
						<div className="mt-8 grid gap-4 sm:grid-cols-3">
							<div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
								<p className="text-sm text-slate-300">Access</p>
								<p className="mt-2 text-xl font-bold text-cyan-300">/admin</p>
							</div>
							<div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
								<p className="text-sm text-slate-300">Scope</p>
								<p className="mt-2 text-xl font-bold text-white">All users</p>
							</div>
							<div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
								<p className="text-sm text-slate-300">Status</p>
								<p className="mt-2 text-xl font-bold text-emerald-300">Protected</p>
							</div>
						</div>
					</section>

					{loginPanel}
				</div>
			</main>
		)
	}

	if (role !== 'admin') {
		return (
			<main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-10 text-white sm:px-6 lg:px-8">
				<div className="mx-auto grid min-h-[80vh] max-w-6xl items-center gap-8 lg:grid-cols-[0.95fr_1.05fr]">
					<section className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-[0_24px_80px_-30px_rgba(15,23,42,0.7)] backdrop-blur">
						<p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">Admin Access</p>
						<h1 className="mt-3 text-4xl font-bold tracking-tight">Admin Login</h1>
						<p className="mt-3 max-w-xl text-sm text-slate-300">
							You are currently signed in as a non-admin user. Sign in with an admin account to view all users.
						</p>
						<div className="mt-8 grid gap-4 sm:grid-cols-3">
							<div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
								<p className="text-sm text-slate-300">Access</p>
								<p className="mt-2 text-xl font-bold text-cyan-300">/admin</p>
							</div>
							<div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
								<p className="text-sm text-slate-300">Scope</p>
								<p className="mt-2 text-xl font-bold text-white">All users</p>
							</div>
							<div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
								<p className="text-sm text-slate-300">Status</p>
								<p className="mt-2 text-xl font-bold text-rose-300">Restricted</p>
							</div>
						</div>
					</section>

					{loginPanel}
				</div>
			</main>
		)
	}

	return (
		<main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-10 text-white sm:px-6 lg:px-8">
			<div className="mx-auto max-w-6xl">
				<div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-[0_24px_80px_-30px_rgba(15,23,42,0.7)] backdrop-blur">
					<p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">Admin Dashboard</p>
					<h1 className="mt-3 text-4xl font-bold tracking-tight">Welcome, Admin</h1>
					<p className="mt-2 max-w-2xl text-sm text-slate-300">
						This panel is visible only to admin users. Use it to review platform usage, manage content, and inspect user activity.
					</p>

					<div className="mt-8 grid gap-4 md:grid-cols-3">
						<div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
							<p className="text-sm text-slate-300">Admin Role</p>
							<p className="mt-2 text-2xl font-bold text-emerald-300">Verified</p>
						</div>
						<div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
							<p className="text-sm text-slate-300">Current User</p>
							<p className="mt-2 text-2xl font-bold text-white">{storedUser?.email || 'Admin'}</p>
						</div>
						<div className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
							<p className="text-sm text-slate-300">Access Level</p>
							<p className="mt-2 text-2xl font-bold text-cyan-300">Full</p>
						</div>
					</div>

					<div className="mt-10 rounded-3xl border border-white/10 bg-slate-950/50 p-6">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div>
								<p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-200">User Registry</p>
								<p className="mt-1 text-sm text-slate-300">Showing every registered user and their last known login.</p>
							</div>
							<div className="grid grid-cols-3 gap-3 text-center text-xs">
								<div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
									<p className="text-slate-400">Total</p>
									<p className="mt-1 text-lg font-semibold text-white">{userStats.total}</p>
								</div>
								<div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
									<p className="text-slate-400">Active</p>
									<p className="mt-1 text-lg font-semibold text-emerald-300">{userStats.active}</p>
								</div>
								<div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
									<p className="text-slate-400">Admins</p>
									<p className="mt-1 text-lg font-semibold text-cyan-300">{userStats.admins}</p>
								</div>
							</div>
						</div>

						{usersError ? <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">{usersError}</p> : null}
						{isLoadingUsers ? (
							<p className="mt-4 text-sm text-slate-300">Loading users...</p>
						) : (
							<div className="mt-6 overflow-hidden rounded-2xl border border-white/10">
								<div className="grid grid-cols-[1.1fr_1fr_0.8fr_0.9fr_0.9fr] gap-3 bg-white/5 px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">
									<div>User</div>
									<div>Email</div>
									<div>Role</div>
									<div>Last Login</div>
									<div>Joined</div>
								</div>
								<div className="divide-y divide-white/10 bg-slate-950/60">
									{users.map((user) => (
										<div key={user.id} className="grid grid-cols-[1.1fr_1fr_0.8fr_0.9fr_0.9fr] gap-3 px-4 py-3 text-sm text-slate-200">
											<div>
												<p className="font-semibold text-white">{`${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Unnamed User'}</p>
												<p className="text-xs text-slate-400">{user.resume_count || 0} resumes</p>
											</div>
											<div className="break-all text-slate-300">{user.email}</div>
											<div className={user.role === 'admin' ? 'font-semibold text-cyan-300' : 'text-slate-300'}>{user.role}</div>
											<div className="text-slate-300">{user.last_login ? new Date(user.last_login).toLocaleString() : 'Never'}</div>
											<div className="text-slate-300">{user.date_joined ? new Date(user.date_joined).toLocaleDateString() : '-'}</div>
										</div>
									))}
									{!users.length ? (
										<div className="px-4 py-8 text-center text-sm text-slate-400">No users found.</div>
									) : null}
								</div>
							</div>
						)}
					</div>
				</div>
			</div>
		</main>
	)
}

export default AdminDashboard
