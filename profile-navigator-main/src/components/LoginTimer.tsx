import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, CheckCircle } from 'lucide-react';
import { useScraper } from '@/lib/useScraper';

export const LoginTimer = () => {
  const { loginTimerActive, loginTimeRemaining, setLoginTimerActive } = useScraper();
  const [showTimer, setShowTimer] = useState(false);

  useEffect(() => {
    if (loginTimerActive) {
      setShowTimer(true);
    } else {
      setShowTimer(false);
    }
  }, [loginTimerActive]);

  const circumference = 2 * Math.PI * 45;
  const progress = (loginTimeRemaining / 60) * 100;
  const strokeDashoffset = circumference - (progress / 100) * circumference;


  return (
    <AnimatePresence>
      {showTimer && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
        >
          <motion.div
            initial={{ y: 20 }}
            animate={{ y: 0 }}
            className="glass-card max-w-md p-8 text-center"
          >
            <div className="relative mx-auto mb-6 h-32 w-32">
              {/* Background ring */}
              <svg className="h-full w-full" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="hsl(217 33% 17%)"
                  strokeWidth="6"
                />
              </svg>

              {/* Progress ring */}
              <svg
                className="progress-ring absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="url(#gradient)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000"
                />
                <defs>
                  <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="hsl(217 91% 40%)" />
                    <stop offset="100%" stopColor="hsl(217 91% 60%)" />
                  </linearGradient>
                </defs>
              </svg>

              {/* Center content */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-foreground">{loginTimeRemaining}</span>
                <span className="text-xs text-muted-foreground">seconds</span>
              </div>
            </div>

            <div className="mb-4 flex items-center justify-center gap-2">
              <LogIn className="h-5 w-5 text-accent" />
              <h3 className="text-lg font-semibold text-foreground">Login to LinkedIn</h3>
            </div>

            <p className="mb-6 text-sm text-muted-foreground">
              A browser window has opened. Please log in to your LinkedIn account to continue scraping.
            </p>

            <p className="text-xs text-muted-foreground">
              The browser window will close automatically when the timer reaches zero.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

