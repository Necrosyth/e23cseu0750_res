import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Briefcase, MapPin, DollarSign, Clock, ExternalLink } from 'lucide-react';

type Job = {
  title?: string;
  company?: string;
  location?: string;
  salary?: string;
  experience?: string;
  postedDate?: string;
  skills?: string[] | string;
  platform?: string;
  url?: string;
  matchScore?: number;
};

const JobListings = () => {
  const [keyword, setKeyword] = useState('software developer');
  const [location, setLocation] = useState('bangalore');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [error, setError] = useState('');

  const filteredJobs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return jobs;
    return jobs.filter((job) =>
      [job.title, job.company, job.location, job.platform].some((value) =>
        String(value || '').toLowerCase().includes(term)
      )
    );
  }, [jobs, searchTerm]);

  const handleSearch = async () => {
    setError('');
    setIsLoading(true);
    try {
      const res = await fetch('/api/jobs/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword,
          location,
          totalJobs: 30,
          websites: ['naukri', 'indeed', 'shine', 'linkedin']
        })
      });

      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Job search failed');
      }

      setJobs(payload.results?.allJobs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch jobs');
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-blue-100 to-cyan-50 py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <h1 className="text-4xl font-bold text-gray-900 sm:text-5xl mb-4">Multi-Site Job Search</h1>
          <p className="text-lg text-gray-600">Integrated with your `Job-Seeker` scrapers.</p>
        </motion.div>

        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Keyword"
            className="px-4 py-3 rounded-lg border border-blue-200"
          />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location"
            className="px-4 py-3 rounded-lg border border-blue-200"
          />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter loaded jobs..."
            className="px-4 py-3 rounded-lg border border-blue-200"
          />
          <button
            onClick={handleSearch}
            disabled={isLoading}
            className="bg-blue-600 text-white rounded-lg px-4 py-3 hover:bg-blue-700 disabled:opacity-60"
          >
            {isLoading ? 'Searching...' : 'Search Jobs'}
          </button>
        </div>

        {error && <p className="text-red-600 mb-6">{error}</p>}

        <div className="grid gap-6 md:grid-cols-2">
          {filteredJobs.map((job, idx) => (
            <div key={`${job.url || job.title || 'job'}-${idx}`} className="bg-white rounded-xl p-6 shadow-lg">
              <div className="flex justify-between items-start mb-3 gap-3">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">{job.title || 'Untitled role'}</h3>
                  <p className="text-blue-600 font-medium">{job.company || 'Unknown company'}</p>
                </div>
                <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                  {job.platform || 'Unknown'}
                </span>
              </div>

              <div className="space-y-2 text-gray-600 mb-4">
                <div className="flex items-center"><MapPin className="w-4 h-4 mr-2" />{job.location || 'N/A'}</div>
                <div className="flex items-center"><DollarSign className="w-4 h-4 mr-2" />{job.salary || 'Not disclosed'}</div>
                <div className="flex items-center"><Clock className="w-4 h-4 mr-2" />{job.postedDate || job.experience || 'N/A'}</div>
                {typeof job.matchScore === 'number' && (
                  <div className="flex items-center"><Briefcase className="w-4 h-4 mr-2" />Match: {job.matchScore}%</div>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">
                  {Array.isArray(job.skills) ? job.skills.slice(0, 4).join(', ') : String(job.skills || '').slice(0, 60)}
                </span>
                {job.url ? (
                  <a href={job.url} target="_blank" rel="noreferrer" className="text-blue-700 hover:text-blue-900 flex items-center gap-1">
                    Open <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <span className="text-gray-400 text-sm">No link</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {!isLoading && filteredJobs.length === 0 && (
          <div className="text-center text-gray-600 mt-10">
            <Search className="mx-auto mb-2" />
            Run a search to load jobs.
          </div>
        )}
      </div>
    </div>
  );
};

export default JobListings;
