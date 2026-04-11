import { useState } from 'react';
import { FileUp, Activity, ArrowRight, Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import VoiceReadButton from './VoiceReadButton.jsx'

// Using your theme variables for consistency
const STATUS_COLORS = {
  normal: 'var(--semantic-success)',
  warn: 'var(--semantic-warning)',
  out: 'var(--semantic-error)',
  missing: 'var(--text-muted)',
  unknown: 'var(--text-muted)',
};

function deltaStyle(pct, status2) {
  if (pct === null) return { color: 'var(--text-muted)' };
  if (status2 === 'normal') return { color: 'var(--semantic-success)' };
  if (status2 === 'out') return { color: 'var(--semantic-error)' };
  return { color: 'var(--semantic-warning)' };
}

export default function ReportCompare() {
  const [file1, setFile1] = useState(null);
  const [file2, setFile2] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('All');

  const handleCompare = async () => {
    if (!file1 || !file2) {
      setError('Please upload both reports to begin analysis.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    const formData = new FormData();
    formData.append('report1', file1);
    formData.append('report2', file2);

    try {
      const res = await fetch('http://localhost:8000/api/compare-reports', {
        method: 'POST',
        body: formData,
      });

      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error("Invalid response format from server");
      }

      if (!res.ok) throw new Error(data.error || 'Server error');

      setResult(data);
      setActiveTab('All');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredTests = result
    ? (activeTab === 'All'
      ? result.comparison
      : result.comparison.filter(t => t.category === activeTab))
    : [];

  const tabs = result ? ['All', ...result.categories] : [];
  const voiceText = (() => {
    if (loading) return 'Analysing your reports. Please wait.'
    if (!result) return ''

    const rows = filteredTests.slice(0, 30).map((row) => {
      const delta = row.delta_pct != null ? `${row.delta_pct}%` : 'no change'
      return `${row.test}: ${result.date1} ${row.value1}. ${result.date2} ${row.value2}. Change ${delta}.`
    })

    return [
      `Comparing ${result.date1} to ${result.date2}.`,
      activeTab !== 'All' ? `Category: ${activeTab}.` : '',
      ...rows,
      filteredTests.length > 30 ? 'More results are available on screen.' : '',
    ].filter(Boolean).join(' ')
  })()

  return (
    <div className="min-h-screen pt-32 pb-20 px-6 transition-colors duration-500" 
         style={{ backgroundColor: 'var(--background-primary)', color: 'var(--text-main)' }}>
      
      <div className="max-w-5xl mx-auto">
        {/* Header Section */}
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-black tracking-tight mb-3">Lab Report <span style={{ color: 'var(--accent)' }}>Compare</span></h1>
          <p style={{ color: 'var(--text-muted)' }}>Upload two reports to track your health trends and progress over time.</p>
        </div>

        {/* Upload Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {[
            { label: 'Older Report', setter: setFile1, file: file1 },
            { label: 'Recent Report', setter: setFile2, file: file2 }
          ].map(({ label, setter, file }, idx) => (
            <label key={idx} className="group relative flex flex-col items-center justify-center p-8 rounded-3xl border-2 border-dashed transition-all cursor-pointer hover:bg-black/5"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--background-island)' }}>
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                style={{ backgroundColor: file ? 'var(--semantic-success)20' : 'var(--accent)10', color: file ? 'var(--semantic-success)' : 'var(--accent)' }}>
                {file ? <CheckCircle2 size={24} /> : <FileUp size={24} />}
              </div>
              <span className="font-bold text-sm uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>{label}</span>
              <span className="text-sm font-medium truncate max-w-[200px]">
                {file ? file.name : 'Choose PDF File'}
              </span>
              <input type="file" accept=".pdf" hidden onChange={e => setter(e.target.files[0])} />
            </label>
          ))}
        </div>

        <button
          onClick={handleCompare}
          disabled={loading}
          className="w-full py-4 rounded-2xl font-bold text-lg shadow-xl transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
          style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
        >
          {loading ? (
            <><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> Analysing Trends...</>
          ) : (
            <><Activity size={22} /> Compare Lab Data</>
          )}
        </button>

        {error && (
          <div className="mt-6 p-4 rounded-2xl flex items-center gap-3 text-sm font-medium animate-in fade-in slide-in-from-top-2"
               style={{ backgroundColor: 'var(--semantic-error)15', color: 'var(--semantic-error)' }}>
            <AlertCircle size={18} /> {error}
          </div>
        )}

        {result && (
          <div className="mt-12 animate-in fade-in duration-700">
            {/* Metadata Bar */}
            <div className="flex items-center justify-between p-6 rounded-3xl border mb-8"
                 style={{ backgroundColor: 'var(--background-island)', borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-[10px] uppercase font-bold tracking-widest" style={{ color: 'var(--text-muted)' }}>Baseline</p>
                  <p className="font-bold">{result.date1}</p>
                </div>
                <ArrowRight style={{ color: 'var(--accent)' }} />
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-widest" style={{ color: 'var(--text-muted)' }}>Current</p>
                  <p className="font-bold">{result.date2}</p>
                </div>
              </div>
              <div className="hidden sm:block px-4 py-2 rounded-xl text-xs font-bold" style={{ backgroundColor: 'var(--accent)10', color: 'var(--accent)' }}>
                {result.comparison.length} Markers Analyzed
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
              {tabs.map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className="px-6 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all"
                  style={{
                    backgroundColor: activeTab === tab ? 'var(--accent)' : 'var(--background-island)',
                    color: activeTab === tab ? '#fff' : 'var(--text-main)',
                    border: `1px solid ${activeTab === tab ? 'var(--accent)' : 'var(--border)'}`
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Comparison Table */}
            <div className="mt-6 overflow-hidden rounded-3xl border shadow-sm" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--background-secondary)' }}>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr style={{ backgroundColor: 'var(--background-island)' }}>
                    <th className="p-5 text-xs font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Test Marker</th>
                    <th className="p-5 text-xs font-black uppercase tracking-widest text-center" style={{ color: 'var(--text-muted)' }}>Previous</th>
                    <th className="p-5 text-xs font-black uppercase tracking-widest text-center" style={{ color: 'var(--text-muted)' }}>Current</th>
                    <th className="p-5 text-xs font-black uppercase tracking-widest text-right" style={{ color: 'var(--text-muted)' }}>Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {filteredTests.map((row) => (
                    <tr key={row.test} className="hover:bg-black/5 transition-colors group">
                      <td className="p-5 font-bold flex items-center gap-2">
                        <div className="w-1.5 h-6 rounded-full" style={{ backgroundColor: STATUS_COLORS[row.status2] }} />
                        {row.test}
                      </td>
                      <td className="p-5 text-center font-medium" style={{ color: STATUS_COLORS[row.status1] }}>
                        {row.value1}
                      </td>
                      <td className="p-5 text-center font-bold" style={{ color: STATUS_COLORS[row.status2] }}>
                        {row.value2}
                      </td>
                      <td className="p-5 text-right font-black" style={deltaStyle(row.delta_pct, row.status2)}>
                        {row.delta_pct != null ? `${row.delta_pct > 0 ? '+' : ''}${row.delta_pct}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Visual Charts */}
            {result.charts && (
              <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
                {Object.entries(result.charts).map(([cat, img]) => (
                  <div key={cat} className="p-6 rounded-3xl border shadow-lg overflow-hidden group"
                       style={{ backgroundColor: 'var(--background-island)', borderColor: 'var(--border)' }}>
                    <div className="flex items-center gap-2 mb-4">
                      <Info size={16} style={{ color: 'var(--accent)' }} />
                      <h4 className="font-black text-sm uppercase tracking-tighter">{cat} Analytics</h4>
                    </div>
                    <img
                      src={`data:image/png;base64,${img}`}
                      alt={`${cat} trend chart`}
                      className="w-full rounded-2xl transition-transform group-hover:scale-[1.02]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}