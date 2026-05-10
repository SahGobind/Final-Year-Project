const JOB_TRACKER_STORAGE_PREFIX = 'resumeai_job_tracker'

const getStorageKey = (userId) => `${JOB_TRACKER_STORAGE_PREFIX}_${userId || 'guest'}`

const parseJobs = (raw) => {
	if (!raw) {
		return []
	}

	try {
		const parsed = JSON.parse(raw)
		return Array.isArray(parsed) ? parsed : []
	} catch {
		return []
	}
}

export const getTrackedJobs = (userId) => {
	const key = getStorageKey(userId)
	return parseJobs(localStorage.getItem(key))
}

export const saveTrackedJobs = (userId, jobs) => {
	const key = getStorageKey(userId)
	localStorage.setItem(key, JSON.stringify(Array.isArray(jobs) ? jobs : []))
}

export const addTrackedJob = (userId, newJob) => {
	const existing = getTrackedJobs(userId)
	const alreadyExists = existing.some((job) => job.id === newJob.id)
	if (alreadyExists) {
		return existing
	}

	const next = [newJob, ...existing]
	saveTrackedJobs(userId, next)
	return next
}

export const updateTrackedJob = (userId, jobId, updater) => {
	const existing = getTrackedJobs(userId)
	const next = existing.map((job) => {
		if (job.id !== jobId) {
			return job
		}
		return typeof updater === 'function' ? updater(job) : { ...job, ...updater }
	})
	saveTrackedJobs(userId, next)
	return next
}

export const removeTrackedJob = (userId, jobId) => {
	const existing = getTrackedJobs(userId)
	const next = existing.filter((job) => job.id !== jobId)
	saveTrackedJobs(userId, next)
	return next
}
