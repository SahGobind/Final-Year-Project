     import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getFooterConfig } from '../services/api'

const defaultFooterConfig = {
brand: {
name: 'ResumeAI',
tagline: 'AI Career Co-pilot',
description: 'Build stronger resumes, match better jobs, and grow your career faster with AI tools designed for results.',
},
quick_links: [
{ label: 'Home', target: 'home' },
{ label: 'AI Resume Builder', target: 'ai-resume-builder' },
{ label: 'Job Match', target: 'job-match' },
{ label: 'LinkedIn Optimizer', target: 'linkedin' },
],
contact: {
email: 'support@resumeai.com',
phone: '+91 98765 43210',
address: 'Bengaluru, India',
},
social: [
{ name: 'LinkedIn', url: 'https://www.linkedin.com', icon: 'linkedin' },
{ name: 'GitHub', url: 'https://github.com', icon: 'github' },
{ name: 'X', url: 'https://x.com', icon: 'x' },
{ name: 'YouTube', url: 'https://www.youtube.com', icon: 'youtube' },
],
}

function SocialIcon({ type }) {
if (type === 'linkedin') return <span aria-hidden="true">in</span>
if (type === 'github') return <span aria-hidden="true">GH</span>
if (type === 'youtube') return <span aria-hidden="true">YT</span>
return <span aria-hidden="true">X</span>
}

function Footer({ onNavigate }) {
const navigate = useNavigate()
const route = typeof onNavigate === 'function' ? onNavigate : (page) => navigate(page)
const [footerConfig, setFooterConfig] = useState(defaultFooterConfig)
const [theme, setTheme] = useState(() => localStorage.getItem('footer_theme') || 'dark')

useEffect(() => {
let isMounted = true

const loadConfig = async () => {
try {
const data = await getFooterConfig()
if (isMounted && data) {
setFooterConfig(data)
}
} catch {
if (isMounted) {
setFooterConfig(defaultFooterConfig)
}
}
}

loadConfig()

return () => {
isMounted = false
}
}, [])

const toggleTheme = () => {
setTheme((prev) => {
const nextTheme = prev === 'dark' ? 'light' : 'dark'
localStorage.setItem('footer_theme', nextTheme)
return nextTheme
})
}

const styles = useMemo(() => {
if (theme === 'light') {
return {
container: 'border-t border-slate-200 bg-gradient-to-r from-white via-slate-50 to-white text-slate-900',
cardText: 'text-slate-600',
headingText: 'text-slate-700',
buttonSecondary: 'rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100',
bottomBorder: 'border-t border-slate-200',
bottomText: 'text-slate-500',
themeButton: 'rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200',
}
}

return {
container: 'border-t border-slate-200 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-slate-100',
cardText: 'text-slate-300',
headingText: 'text-slate-300',
buttonSecondary: 'rounded-lg border border-slate-400 px-4 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/10',
bottomBorder: 'border-t border-white/10',
bottomText: 'text-slate-400',
themeButton: 'rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/20',
}
}, [theme])

return (
<>
<footer className={styles.container}>
<div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
<div>
<div className="flex items-center justify-between gap-3">
<div className="flex items-center gap-3">
<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-orange-500 text-lg font-bold text-white">
R
</div>
<div>
<p className="text-lg font-semibold leading-none">{footerConfig.brand?.name || 'ResumeAI'}</p>
<p className={`mt-1 text-xs uppercase tracking-[0.14em] ${styles.headingText}`}>{footerConfig.brand?.tagline || 'AI Career Co-pilot'}</p>
</div>
</div>

<button type="button" onClick={toggleTheme} className={styles.themeButton}>
{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
</button>
</div>
<p className={`mt-4 max-w-md text-sm leading-relaxed ${styles.cardText}`}>
{footerConfig.brand?.description}
</p>

<div className="mt-5 flex flex-wrap gap-2">
{(footerConfig.social || []).map((item) => (
<a
key={item.name}
href={item.url}
target="_blank"
rel="noreferrer"
className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-slate-400/40 px-3 text-xs font-semibold transition hover:bg-white/10"
title={item.name}
>
<SocialIcon type={item.icon} />
</a>
))}
</div>
</div>

<div>
<p className={`text-sm font-semibold uppercase tracking-[0.14em] ${styles.headingText}`}>Quick Links</p>
<div className="mt-3 space-y-2">
{(footerConfig.quick_links || []).map((link) => (
<button
key={link.label}
type="button"
onClick={() => route(link.target)}
className="block text-sm transition hover:text-violet-500"
>
{link.label}
</button>
))}
</div>
</div>

<div>
<p className={`text-sm font-semibold uppercase tracking-[0.14em] ${styles.headingText}`}>Contact & Access</p>
<div className={`mt-3 space-y-2 text-sm ${styles.cardText}`}>
<p>Email: {footerConfig.contact?.email}</p>
<p>Phone: {footerConfig.contact?.phone}</p>
<p>Location: {footerConfig.contact?.address}</p>
</div>
</div>
</div>

<div className={`${styles.bottomBorder} px-4 py-4 sm:px-6 lg:px-8`}>
<div className={`mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 text-xs ${styles.bottomText}`}>
<p>© {new Date().getFullYear()} ResumeAI. All rights reserved.</p>
<p>Made for smarter job search workflows.</p>
</div>
</div>
</footer>
</>
)
}

export default Footer
