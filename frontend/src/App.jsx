import { useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import AIButton from './components/AIButton'
import Home from './pages/Home'
import JobMatch from './pages/JobMatch'
import LinkedInOptimizer from './pages/LinkedInOptimizer'
import Dashboard from './pages/Dashboard'
import Jobs from './pages/Jobs'
import AllTools from './pages/AllTools'
import SkillGapAnalyzer from './pages/SkillGapAnalyzer'
import InterviewPractice from './pages/InterviewPractice'
import SalaryIntelligence from './pages/SalaryIntelligence'
import CareerPlanner from './pages/CareerPlanner'
import AIInterviewAgent from './pages/AIInterviewAgent'
import JobTracker from './pages/JobTracker'
import UserProfile from './pages/UserProfile'
import AIResumeBuilder from './pages/AIResumeBuilder'
import CoverLetterPage from './pages/CoverLetterPage'
import AIJobMatching from './pages/AIJobMatching'
import AIChatAssistant from './pages/AIChatAssistant'
import SignIn from './pages/SignIn'
import SignUp from './pages/SignUp'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import VerifyEmail from './pages/VerifyEmail'
import AdminDashboard from './pages/AdminDashboard'
import { getCurrentUser, signOutUser } from './services/auth'

const PATH_TO_PAGE = {
'/': 'home',
'/login': 'sign-in',
'/sign-in': 'sign-in',
'/signup': 'sign-up',
'/sign-up': 'sign-up',
'/forgot-password': 'forgot-password',
'/reset-password': 'reset-password',
'/verify-email': 'verify-email',
'/dashboard': 'dashboard',
'/admin': 'admin-dashboard',
'/profile': 'profile',
'/job-match': 'job-match',
'/linkedin': 'linkedin',
'/jobs': 'jobs',
'/all-tools': 'all-tools',
'/skill-gap-analyzer': 'skill-gap-analyzer',
'/interview-practice': 'interview-practice',
'/salary-intelligence': 'salary-intelligence',
'/career-planner': 'career-planner',
'/ai-interview-agent': 'ai-interview-agent',
'/job-tracker': 'job-tracker',
'/ai-job-matching': 'ai-job-matching',
'/ai-chat-assistant': 'ai-chat-assistant',
'/cover-letter': 'cover-letter',
'/ai-resume-builder': 'ai-resume-builder',
}

const PAGE_TO_PATH = {
home: '/',
'sign-in': '/login',
'sign-up': '/signup',
'forgot-password': '/forgot-password',
'reset-password': '/reset-password',
'verify-email': '/verify-email',
dashboard: '/dashboard',
'admin-dashboard': '/admin',
profile: '/profile',
'job-match': '/job-match',
linkedin: '/linkedin',
jobs: '/jobs',
'all-tools': '/all-tools',
'skill-gap-analyzer': '/skill-gap-analyzer',
'interview-practice': '/interview-practice',
'salary-intelligence': '/salary-intelligence',
'career-planner': '/career-planner',
'ai-interview-agent': '/ai-interview-agent',
'job-tracker': '/job-tracker',
'ai-job-matching': '/ai-job-matching',
'ai-chat-assistant': '/ai-chat-assistant',
'cover-letter': '/cover-letter',
'ai-resume-builder': '/ai-resume-builder',
}

const normalizePath = (pathname) => {
const trimmed = pathname.replace(/\/+$/, '')
return trimmed || '/'
}

const getPageFromPath = (pathname) => PATH_TO_PAGE[normalizePath(pathname)] || 'home'
const getPathForPage = (page) => PAGE_TO_PATH[page] || `/${page}`

function App() {
	const navigate = useNavigate()
	const location = useLocation()
	const [currentUser, setCurrentUser] = useState(() => getCurrentUser())
	const activePage = getPageFromPath(location.pathname)

	const protectedPages = new Set(['dashboard', 'profile'])
	const showTopNavbar = !['dashboard', 'admin-dashboard'].includes(activePage)
	const showFooter = !['dashboard', 'admin-dashboard', 'sign-in', 'sign-up', 'forgot-password', 'reset-password', 'verify-email'].includes(activePage)
	const showFloatingAssistant = !['sign-in', 'sign-up', 'forgot-password', 'reset-password', 'verify-email', 'ai-chat-assistant'].includes(activePage)

	const handleNavigate = (page) => {
		const nextPage = page && typeof page === 'object' ? page.page || 'home' : page
		if (!nextPage) {
			return
		}

		if (protectedPages.has(nextPage) && !currentUser) {
			navigate('/login')
			return
		}

		navigate(getPathForPage(nextPage))
	}

	const handleAuthSuccess = (user) => {
		setCurrentUser(user)
		const nextPage = user?.role === 'admin' ? 'admin-dashboard' : 'dashboard'
		navigate(getPathForPage(nextPage))
	}

	const handleLogout = () => {
		signOutUser()
		setCurrentUser(null)
		navigate('/')
	}

	return (
		<div className="min-h-screen bg-white text-slate-900">
			{showTopNavbar ? <Navbar onNavigate={handleNavigate} currentUser={currentUser} onLogout={handleLogout} /> : null}

			<Routes>
				<Route path="/" element={<Home onNavigate={handleNavigate} currentUser={currentUser} />} />
				<Route path="/login" element={<SignIn onNavigate={handleNavigate} onAuthSuccess={handleAuthSuccess} />} />
				<Route path="/sign-in" element={<Navigate to="/login" replace />} />
				<Route path="/signup" element={<SignUp onNavigate={handleNavigate} onAuthSuccess={handleAuthSuccess} />} />
				<Route path="/sign-up" element={<Navigate to="/signup" replace />} />
				<Route path="/forgot-password" element={<ForgotPassword onNavigate={handleNavigate} />} />
				<Route path="/reset-password" element={<ResetPassword onNavigate={handleNavigate} />} />
				<Route path="/verify-email" element={<VerifyEmail onNavigate={handleNavigate} />} />

				<Route
					path="/dashboard"
					element={
						currentUser ? (
							<Dashboard onNavigate={handleNavigate} onLogout={handleLogout} currentUser={currentUser} />
						) : (
							<Navigate to="/login" replace />
						)
					}
				/>
				<Route
					path="/profile"
					element={
						currentUser ? (
							<UserProfile onNavigate={handleNavigate} currentUser={currentUser} onUserUpdate={setCurrentUser} />
						) : (
							<Navigate to="/login" replace />
						)
					}
				/>

				<Route path="/cover-letter" element={<CoverLetterPage onNavigate={handleNavigate} />} />
				<Route path="/job-match" element={<JobMatch onNavigate={handleNavigate} />} />
				<Route path="/linkedin" element={<LinkedInOptimizer onNavigate={handleNavigate} />} />
				<Route path="/jobs" element={<Jobs onNavigate={handleNavigate} />} />
				<Route path="/all-tools" element={<AllTools onNavigate={handleNavigate} />} />
				<Route path="/skill-gap-analyzer" element={<SkillGapAnalyzer onNavigate={handleNavigate} />} />
				<Route path="/interview-practice" element={<InterviewPractice onNavigate={handleNavigate} />} />
				<Route path="/salary-intelligence" element={<SalaryIntelligence onNavigate={handleNavigate} />} />
				<Route path="/career-planner" element={<CareerPlanner onNavigate={handleNavigate} />} />
				<Route path="/ai-interview-agent" element={<AIInterviewAgent onNavigate={handleNavigate} />} />
				<Route path="/job-tracker" element={<JobTracker onNavigate={handleNavigate} />} />
				<Route path="/ai-job-matching" element={<AIJobMatching onNavigate={handleNavigate} />} />
				<Route path="/ai-chat-assistant" element={<AIChatAssistant onNavigate={handleNavigate} />} />
				<Route path="/admin" element={<AdminDashboard onNavigate={handleNavigate} currentUser={currentUser} onAuthSuccess={handleAuthSuccess} />} />

				<Route path="*" element={<Navigate to="/" replace />} />
			</Routes>

			{showFloatingAssistant ? <AIButton onNavigate={handleNavigate} /> : null}
			{showFooter ? <Footer onNavigate={handleNavigate} /> : null}
		</div>
	)
}

export default App
