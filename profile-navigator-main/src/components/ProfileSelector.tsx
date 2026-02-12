import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, CheckCircle, Circle, CheckSquare, Square } from 'lucide-react';
import { useScraper } from '@/lib/useScraper';

export const ProfileSelector = () => {
  const { profiles, toggleProfileSelection, selectAllProfiles, deselectAllProfiles, isScraperRunning } = useScraper();

  const selectedCount = useMemo(
    () => profiles.filter((p) => p.selected).length,
    [profiles]
  );

  const allSelected = profiles.length > 0 && selectedCount === profiles.length;
  const someSelected = selectedCount > 0 && selectedCount < profiles.length;

  if (profiles.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="glass-card p-6"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-accent" />
          <h2 className="text-lg font-semibold text-foreground">Profiles to Scrape</h2>
          <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-medium text-accent">
            {selectedCount}/{profiles.length}
          </span>
        </div>

        <button
          onClick={() => allSelected ? deselectAllProfiles() : selectAllProfiles()}
          disabled={isScraperRunning}
          className="btn-ghost flex items-center gap-2 text-sm disabled:opacity-50"
        >
          {allSelected ? (
            <CheckSquare className="h-4 w-4 text-accent" />
          ) : (
            <Square className="h-4 w-4" />
          )}
          {allSelected ? 'Deselect All' : 'Select All'}
        </button>
      </div>

      <div className="scrollbar-thin max-h-48 space-y-2 overflow-auto">
        <AnimatePresence>
          {profiles.map((profile, index) => (
            <motion.div
              key={profile.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.02 }}
              onClick={() => !isScraperRunning && toggleProfileSelection(profile.id)}
              className={`flex items-center gap-3 rounded-lg p-3 transition-all ${
                isScraperRunning ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
              } ${
                profile.selected
                  ? 'bg-accent/10 border border-accent/30'
                  : 'bg-white/5 border border-transparent hover:bg-white/10'
              }`}
            >
              {profile.selected ? (
                <CheckCircle className="h-5 w-5 shrink-0 text-accent" />
              ) : (
                <Circle className="h-5 w-5 shrink-0 text-muted-foreground" />
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-sm text-foreground">
                  {profile.url || profile.driveLink || 'Unknown URL'}
                </p>
                {profile.driveLink && profile.url && (
                  <p className="truncate text-xs text-muted-foreground">
                    Drive: {profile.driveLink}
                  </p>
                )}
              </div>

              <span
                className={`tag ${
                  profile.status === 'success'
                    ? 'tag-success'
                    : profile.status === 'failed'
                    ? 'tag-error'
                    : profile.status === 'processing'
                    ? 'tag-processing'
                    : 'tag-pending'
                }`}
              >
                {profile.status}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
