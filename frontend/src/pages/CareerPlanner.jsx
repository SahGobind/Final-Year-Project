function CareerPlanner({ onNavigate }) {
  return (
    <main className="min-h-screen bg-gradient-to-b from-amber-50 via-white to-yellow-50 px-4 py-12">
      <div className="mx-auto max-w-4xl rounded-2xl border border-amber-100 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-slate-900">AI Career Planner</h1>
          <button
            type="button"
            onClick={() => onNavigate?.('all-tools')}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Back to Tools
          </button>
        </div>

        <p className="text-slate-600">
          Build your personalized growth roadmap with role milestones, skill targets, and AI action plans.
        </p>

        <div className="mt-8 space-y-3">
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-sm font-semibold text-slate-900">Now: Software Engineer I</p>
            <p className="mt-1 text-sm text-slate-600">Focus on architecture fundamentals and API design.</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-sm font-semibold text-slate-900">Next: Software Engineer II</p>
            <p className="mt-1 text-sm text-slate-600">Lead one production project and strengthen system design.</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-sm font-semibold text-slate-900">Goal: Senior Engineer</p>
            <p className="mt-1 text-sm text-slate-600">Mentor peers, own platform initiatives, and improve delivery metrics.</p>
          </div>
        </div>
      </div>
    </main>
  )
}

export default CareerPlanner
