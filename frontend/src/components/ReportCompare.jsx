import { useState } from 'react';
import { FileUp, Activity, ArrowRight, Info, AlertCircle, CheckCircle2 } from 'lucide-react';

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

  return (
    <div className="min-h-screen pt-32 pb-20 px-6 transition-colors duration-500" 
         style={{ backgroundColor: 'var(--background-primary)', color: 'var(--text-main)' }}>
      
      <div className="max-w-5xl mx-auto">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-black tracking-tight mb-3">Lab Report <span style={{ color: 'var(--accent)' }}>Compare</span></h1>
          <p style={{ color: 'var(--text-muted)' }}>Upload two reports to track your health trends and progress over time.</p>
        </div>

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
          <div className="mt-6 p-4 rounded-2xl flex items-center gap-3 text-sm font-medium"
               style={{ backgroundColor: 'var(--semantic-error)15', color: 'var(--semantic-error)' }}>
            <AlertCircle size={18} /> {error}
          </div>
        )}

        {result && (
          <div className="mt-12">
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
          </div>
        )}
      </div>
    </div>
  );
}