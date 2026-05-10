import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/'

const apiClient = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
	headers: {
		'Content-Type': 'application/json',
	},
})

let csrfInitPromise = null

function getCookieValue(name) {
	if (typeof document === 'undefined') return ''
	const cookie = document.cookie
		.split('; ')
		.find((row) => row.startsWith(`${name}=`))
	return cookie ? decodeURIComponent(cookie.split('=')[1]) : ''
}

async function ensureCsrfCookie() {
	const existingToken = getCookieValue('csrftoken')
	if (existingToken) return existingToken

	if (!csrfInitPromise) {
		csrfInitPromise = apiClient
			.get('auth/csrf/')
			.catch(() => null)
			.finally(() => {
				csrfInitPromise = null
			})
		await csrfInitPromise
	} else {
		await csrfInitPromise
	}

	return getCookieValue('csrftoken')
}

apiClient.interceptors.request.use(async (config) => {
	const method = (config.method || 'get').toLowerCase()
	const unsafeMethods = ['post', 'put', 'patch', 'delete']

	if (unsafeMethods.includes(method)) {
		const csrfToken = await ensureCsrfCookie()
		if (csrfToken) {
			config.headers = config.headers || {}
			config.headers['X-CSRFToken'] = csrfToken
		}
	}

	return config
})

// Authentication APIs
export async function registerUser(email, password, firstName = '', lastName = '') {
	const response = await apiClient.post('auth/register/', {
		email,
		password,
		first_name: firstName,
		last_name: lastName,
	})
	return response.data
}

export async function loginUser(email, password) {
	const response = await apiClient.post('auth/login/', {
		email,
		password,
	})
	return response.data
}

export async function getUserProfile(userId) {
	const response = await apiClient.get(`auth/profile/${userId}/`)
	return response.data
}

// Resume APIs
export async function createResume(payload) {
	const response = await apiClient.post('resume/', payload)
	return response.data
}

export async function getResume(id) {
	const response = await apiClient.get(`resume/${id}/`)
	return response.data
}

export async function listResumes(userId = null) {
	const params = userId ? { user_id: userId } : {}
	const response = await apiClient.get('resumes/', { params })
	return response.data
}

export async function updateResume(id, payload) {
	const response = await apiClient.patch(`resume/${id}/`, payload)
	return response.data
}

export async function deleteResume(id) {
	await apiClient.delete(`resume/${id}/`)
}

export async function exportResume(id, format = 'json') {
	const response = await apiClient.post(`resume/${id}/export/`, { format })
	return response.data
}

export async function duplicateResume(id) {
	const response = await apiClient.post(`resume/${id}/duplicate/`)
	return response.data
}

// AI APIs
export async function generateAI(resumeText) {
	const response = await apiClient.post('ai/', {
		resume_text: resumeText,
	})
	return response.data
}

export async function analyzeJobMatch(jobDescription, resumeText = '', targetRole = '', resumeId = null) {
	const payload = {
		job_description: jobDescription,
		resume_text: resumeText,
	}

	if (targetRole && targetRole.trim()) {
		payload.target_role = targetRole.trim()
	}

	if (resumeId) {
		payload.resume_id = resumeId
	}

	const response = await apiClient.post('job-match/', payload)
	return response.data
}

export async function improveResumeText(resumeText) {
	return generateAI(resumeText)
}

export async function improveBulletPoints(bullets, jobDescription = '') {
	const response = await apiClient.post('ai/bullets/', {
		bullets: Array.isArray(bullets) ? bullets : bullets.split('\n').filter(b => b.trim()),
		job_description: jobDescription,
	})
	return response.data
}

export async function generateCoverLetter(resumeText, jobDescription, companyName = '') {
	const response = await apiClient.post('ai/cover-letter/', {
		resume_text: resumeText,
		job_description: jobDescription,
		company_name: companyName,
	})
	return response.data
}

// LinkedIn Optimizer APIs
export async function optimizeLinkedInHeadline(currentHeadline, jobTitle = '', skills = '', yearsExperience = 0) {
	const response = await apiClient.post('linkedin/headline/', {
		current_headline: currentHeadline,
		job_title: jobTitle,
		skills,
		years_experience: yearsExperience,
	})
	return response.data
}

export async function optimizeLinkedInSummary(currentSummary, jobTitle = '', specialties = '') {
	const response = await apiClient.post('linkedin/summary/', {
		current_summary: currentSummary,
		job_title: jobTitle,
		specialties,
	})
	return response.data
}

export async function optimizeLinkedInSkills(currentSkills, jobTitle = '', targetRoles = '') {
	const response = await apiClient.post('linkedin/skills/', {
		current_skills: Array.isArray(currentSkills) ? currentSkills : currentSkills.split(',').map(s => s.trim()),
		job_title: jobTitle,
		target_roles: targetRoles,
	})
	return response.data
}

export async function reviewLinkedInProfile(profileDataOrHeadline, summary = '', skills = [], experience = '', targetRoles = '') {
	const payload = typeof profileDataOrHeadline === 'object' && profileDataOrHeadline !== null
		? {
			headline: profileDataOrHeadline.headline || '',
			summary: profileDataOrHeadline.summary || '',
			skills: Array.isArray(profileDataOrHeadline.skills)
				? profileDataOrHeadline.skills
				: String(profileDataOrHeadline.skills || '')
					.split(',')
					.map(s => s.trim())
					.filter(Boolean),
			experience: profileDataOrHeadline.experience || '',
			target_roles: profileDataOrHeadline.target_roles || profileDataOrHeadline.targetRoles || '',
		}
		: {
			headline: profileDataOrHeadline || '',
			summary,
			skills: Array.isArray(skills) ? skills : String(skills || '').split(',').map(s => s.trim()).filter(Boolean),
			experience,
			target_roles: targetRoles,
		}

	const response = await apiClient.post('linkedin/review/', payload)
	return response.data
}
