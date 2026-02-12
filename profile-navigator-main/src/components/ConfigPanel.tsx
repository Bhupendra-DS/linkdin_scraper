import { motion } from 'framer-motion';
import { Settings, Clock, Gauge, Eye, EyeOff, Play, Pause, Square } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { useScraper } from '@/lib/useScraper';

export const ConfigPanel = () => {
  const {
    profiles,
    selectedProfiles,
    config,
    setConfig,
    isScraperRunning,
    startScraping,
    stopScraping,
    filePath,
  } = useScraper();

  const selectedCount = selectedProfiles.length;
  const canStart = selectedCount > 0 && !isScraperRunning && filePath !== null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="glass-card p-6"
    >
      <div className="mb-6 flex items-center gap-2">
        <Settings className="h-5 w-5 text-accent" />
        <h2 className="text-lg font-semibold text-foreground">Configuration</h2>
      </div>

      <div className="space-y-6">
        {/* Headless Mode */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {config.headless ? (
              <EyeOff className="h-5 w-5 text-muted-foreground" />
            ) : (
              <Eye className="h-5 w-5 text-accent" />
            )}
            <div>
              <p className="text-sm font-medium text-foreground">Headless Mode</p>
              <p className="text-xs text-muted-foreground">Run browser in background</p>
            </div>
          </div>
          <Switch checked={config.headless} onCheckedChange={(checked) => setConfig({ headless: checked })} />
        </div>

        {/* Rate Limiting */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Gauge className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">Rate Limiting</p>
                <p className="text-xs text-muted-foreground">Add delay between profiles</p>
              </div>
            </div>
            <Switch checked={config.rateLimit} onCheckedChange={(checked) => setConfig({ rateLimit: checked })} />
          </div>

          {config.rateLimit && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="ml-8 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Delay</span>
                <span className="text-xs font-medium text-accent">2s</span>
              </div>
              <Slider
                value={[2]}
                onValueChange={() => {}}
                min={1}
                max={10}
                step={0.5}
                className="w-full"
                disabled
              />
            </motion.div>
          )}
        </div>

        {/* Selected Profiles Count */}
        <div className="flex items-center justify-between rounded-lg bg-accent/10 p-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-accent" />
            <span className="text-sm text-muted-foreground">Selected Profiles</span>
          </div>
          <span className="text-sm font-semibold text-accent">{selectedCount}</span>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          {!isScraperRunning ? (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={startScraping}
              disabled={!canStart}
              className={`btn-primary flex flex-1 items-center justify-center gap-2 ${
                !canStart ? 'cursor-not-allowed opacity-50' : ''
              }`}
            >
              <Play className="h-4 w-4" />
              Start Scraping
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={stopScraping}
              className="btn-ghost flex flex-1 items-center justify-center gap-2 border border-destructive/50 text-destructive hover:bg-destructive/10"
            >
              <Square className="h-4 w-4" />
              Stop Scraping
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
