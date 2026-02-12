import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, Trash2, Pause, Play, Filter, Info, CheckCircle, AlertCircle, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { useScraper } from '@/lib/useScraper';
import { LogEntry } from '@/lib/types';

const LogIcon = ({ type }: { type: LogEntry['type'] }) => {
  switch (type) {
    case 'info':
      return <Info className="h-3.5 w-3.5 text-muted-foreground" />;
    case 'success':
      return <CheckCircle className="h-3.5 w-3.5 text-success" />;
    case 'error':
      return <AlertCircle className="h-3.5 w-3.5 text-destructive" />;
    case 'warning':
      return <AlertTriangle className="h-3.5 w-3.5 text-warning" />;
  }
};

export const ConsoleLog = () => {
  const { logs, clearLogs } = useScraper();
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [filter, setFilter] = useState<LogEntry['level'] | 'all'>('all');

  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const filteredLogs = filter === 'all' 
    ? logs 
    : logs.filter((log) => log.type === filter);

  const filters: { value: LogEntry['type'] | 'all'; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'info', label: 'Info' },
    { value: 'success', label: 'Success' },
    { value: 'error', label: 'Errors' },
    { value: 'warning', label: 'Warnings' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="glass-card flex flex-col p-6"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="h-5 w-5 text-accent" />
          <h2 className="text-lg font-semibold text-foreground">Console</h2>
          <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-medium text-accent">
            {logs.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`btn-ghost flex items-center gap-1 px-2 py-1 text-xs ${
              autoScroll ? 'text-accent' : ''
            }`}
          >
            {autoScroll ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            Auto-scroll
          </button>
          <button
            onClick={clearLogs}
            className="btn-ghost flex items-center gap-1 px-2 py-1 text-xs text-destructive"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-3 flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <div className="flex gap-1">
          {filters.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filter === value
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-white/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Log container */}
      <div
        ref={containerRef}
        className="scrollbar-thin flex-1 overflow-auto rounded-lg bg-background/50 p-4 font-mono text-sm"
        style={{ maxHeight: '300px', minHeight: '200px' }}
      >
        <AnimatePresence initial={false}>
          {filteredLogs.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex h-full items-center justify-center text-muted-foreground"
            >
              No logs yet. Start scraping to see activity.
            </motion.div>
          ) : (
            filteredLogs.map((log) => (
              <motion.div
                key={log.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="mb-1 flex items-start gap-2 leading-relaxed"
              >
                <span className="shrink-0 text-xs text-muted-foreground">
                  [{format(log.timestamp, 'HH:mm:ss')}]
                </span>
                <LogIcon type={log.type} />
                <span
                  className={`console-log console-log-${log.type}`}
                >
                  {log.message}
                </span>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
