import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Table, 
  Search, 
  ExternalLink,
  ChevronUp,
  ChevronDown,
  FileJson,
  FileSpreadsheet,
  FileText
} from 'lucide-react';
import { useScraper } from '@/lib/useScraper';
import { ProfileData } from '@/lib/types';
import { downloadResults } from '@/lib/api';

type SortKey = keyof ProfileData;
type SortOrder = 'asc' | 'desc';

export const ResultsTable = () => {
  const { results, currentProgress } = useScraper();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('Company');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredAndSorted = useMemo(() => {
    let data = [...results];

    // Filter by status (case-insensitive)
    if (statusFilter !== 'all') {
      data = data.filter((e) => {
        const status = e.Status || '';
        return status.toLowerCase() === statusFilter.toLowerCase() || 
               status === statusFilter ||
               (statusFilter === 'Post-Imarticus' && (status === 'Post-iMarticus' || status.toLowerCase() === 'post-imarticus')) ||
               (statusFilter === 'Pre-Imarticus' && (status === 'Pre-iMarticus' || status.toLowerCase() === 'pre-imarticus'));
      });
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      data = data.filter(
        (e) =>
          (e.Title?.toLowerCase().includes(query)) ||
          (e.Company?.toLowerCase().includes(query)) ||
          (e.Profile_URL?.toLowerCase().includes(query))
      );
    }

    // Sort
    data.sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;
      
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortOrder === 'asc' 
          ? aVal.localeCompare(bVal) 
          : bVal.localeCompare(aVal);
      }
      if (typeof aVal === 'boolean' && typeof bVal === 'boolean') {
        return sortOrder === 'asc' 
          ? Number(aVal) - Number(bVal) 
          : Number(bVal) - Number(aVal);
      }
      return 0;
    });

    return data;
  }, [results, searchQuery, sortKey, sortOrder, statusFilter]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  const exportData = (format: 'csv' | 'json') => {
    if (results.length === 0) return;

    if (format === 'json') {
      const content = JSON.stringify(results, null, 2);
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `linkedin-experiences.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else if (format === 'csv') {
      // Try to download from backend if available
      if (currentProgress?.output_file) {
        const filename = currentProgress.output_file.split(/[/\\]/).pop() || 'linkedin_experience_data.csv';
        downloadResults(filename);
      } else {
        // Fallback to client-side export
        const headers = ['Profile_URL', 'Title', 'Company', 'Duration', 'Start_Date', 'End_Date', 'Is_Present', 'Status', 'Batch_Start_Date', 'Batch_End_Date'];
        const rows = results.map((e) => [
          e.Profile_URL || '',
          e.Title || '',
          e.Company || '',
          e.Duration || '',
          e.Start_Date || '',
          e.End_Date || '',
          e.Is_Present ? 'True' : 'False',
          e.Status || 'Unknown',
          e.Batch_Start_Date || '',
          e.Batch_End_Date || '',
        ]);
        const content = [headers, ...rows].map((row) => row.map(cell => `"${cell}"`).join(',')).join('\n');
        const blob = new Blob([content], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `linkedin-experiences.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    }
  };

  const SortIcon = ({ columnKey }: { columnKey: SortKey }) => {
    if (sortKey !== columnKey) return null;
    return sortOrder === 'asc' ? (
      <ChevronUp className="h-4 w-4" />
    ) : (
      <ChevronDown className="h-4 w-4" />
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6 }}
      className="glass-card p-6"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Table className="h-5 w-5 text-accent" />
          <h2 className="text-lg font-semibold text-foreground">Results</h2>
          <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-medium text-accent">
            {results.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Status Filter */}
          <div className="flex gap-1">
            {['all', 'Post-Imarticus', 'Pre-Imarticus', 'Unknown'].map((status) => (
              <motion.button
                key={status}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  statusFilter === status
                    ? 'bg-accent text-accent-foreground'
                    : 'bg-white/5 text-muted-foreground hover:bg-white/10'
                }`}
              >
                {status === 'all' ? 'All' : status}
              </motion.button>
            ))}
          </div>

          {/* Search */}
          <div className="relative flex-1 sm:flex-none">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search results..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-glass w-full pl-9 sm:w-64"
            />
          </div>

          {/* Export buttons */}
          <div className="flex gap-1">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => exportData('csv')}
              disabled={results.length === 0}
              className="btn-ghost flex items-center gap-1 border border-white/10 px-3 py-2 text-xs disabled:opacity-50"
            >
              <FileText className="h-3.5 w-3.5" />
              CSV
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => exportData('json')}
              disabled={results.length === 0}
              className="btn-ghost flex items-center gap-1 border border-white/10 px-3 py-2 text-xs disabled:opacity-50"
            >
              <FileJson className="h-3.5 w-3.5" />
              JSON
            </motion.button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="scrollbar-thin overflow-auto rounded-lg bg-background/50">
        <table className="w-full min-w-[800px]">
          <thead>
            <tr className="border-b border-white/10">
              {[
                { key: 'Profile_URL' as SortKey, label: 'Profile URL' },
                { key: 'Title' as SortKey, label: 'Title' },
                { key: 'Company' as SortKey, label: 'Company' },
                { key: 'Duration' as SortKey, label: 'Duration' },
                { key: 'Start_Date' as SortKey, label: 'Start' },
                { key: 'End_Date' as SortKey, label: 'End' },
                { key: 'Is_Present' as SortKey, label: 'Current' },
                { key: 'Status' as SortKey, label: 'Status' },
              ].map(({ key, label }) => (
                <th
                  key={key}
                  onClick={() => handleSort(key)}
                  className="cursor-pointer px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
                >
                  <div className="flex items-center gap-1">
                    {label}
                    <SortIcon columnKey={key} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <AnimatePresence>
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                    {results.length === 0 
                      ? 'No experience data yet. Start scraping to see results.'
                      : 'No results match your search or filter.'}
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((entry, index) => (
                  <motion.tr
                    key={entry.Profile_URL || index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: index * 0.02 }}
                    className="border-b border-white/5 transition-colors hover:bg-white/5"
                  >
                    <td className="max-w-[200px] truncate px-4 py-3">
                      <a 
                        href={entry.Profile_URL} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="font-mono text-xs text-accent hover:underline flex items-center gap-1"
                      >
                        {entry.Profile_URL}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="px-4 py-3 text-sm text-foreground">{entry.Title || '-'}</td>
                    <td className="px-4 py-3 text-sm text-foreground">{entry.Company || '-'}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{entry.Duration || '-'}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {entry.Start_Date ? new Date(entry.Start_Date).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {entry.End_Date ? new Date(entry.End_Date).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3">
                      {entry.Is_Present ? (
                        <span className="tag tag-success">Current</span>
                      ) : (
                        <span className="tag tag-pending">Past</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {entry.Status ? (
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            entry.Status.toLowerCase() === 'post-imarticus' || entry.Status === 'Post-Imarticus'
                              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                              : entry.Status.toLowerCase() === 'pre-imarticus' || entry.Status === 'Pre-Imarticus'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {entry.Status}
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                          Unknown
                        </span>
                      )}
                    </td>
                  </motion.tr>
                ))
              )}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};
