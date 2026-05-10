function SalaryIntelligence({ onNavigate }) {
  return (
    <main className="min-h-screen bg-gradient-to-b from-emerald-50 via-white to-teal-50 px-4 py-12">
      <div className="mx-auto max-w-4xl rounded-2xl border border-emerald-100 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-slate-900">Salary Intelligence</h1>
          <button
            type="button"
            onClick={() => onNavigate?.('all-tools')}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Back to Tools
          </button>
        </div>

        <p className="text-slate-600">
          View market salary ranges, compensation benchmarks, and growth trends tailored to your role.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <article className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Median</p>
            <p className="mt-2 text-2xl font-bold text-emerald-900">$145K</p>
          </article>
          <article className="rounded-xl border border-teal-100 bg-teal-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">Top Quartile</p>
            <p className="mt-2 text-2xl font-bold text-teal-900">$182K</p>
          </article>
          <article className="rounded-xl border border-cyan-100 bg-cyan-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">YoY Growth</p>
            <p className="mt-2 text-2xl font-bold text-cyan-900">+9.2%</p>
          </article>
        </div>
      </div>
    </main>
  )
}

export default SalaryIntelligence
