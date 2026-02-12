import { motion } from 'framer-motion';
import { Linkedin, Zap } from 'lucide-react';
import { useScraperStore } from '@/store/scraperStore';

export const Header = () => {
  const { isScrapingActive } = useScraperStore();

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="glass-card sticky top-0 z-50 border-b border-white/10 px-6 py-4"
    >
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-primary">
              <Linkedin className="h-5 w-5 text-white" />
            </div>
            <motion.div
              className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-success"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">
              LinkedIn <span className="text-gradient">Experience Scraper</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              Extract professional data with precision
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {isScrapingActive && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2 rounded-full bg-success/20 px-4 py-2"
            >
              <div className="pulse-dot" />
              <span className="text-sm font-medium text-success">Live</span>
            </motion.div>
          )}

          <div className="flex items-center gap-2 rounded-full bg-accent/20 px-4 py-2">
            <Zap className="h-4 w-4 text-accent" />
            <span className="text-sm font-medium text-accent">Pro</span>
          </div>
        </div>
      </div>
    </motion.header>
  );
};
