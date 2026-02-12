// DemoSimulator is disabled - using real WebSocket scraper instead
export const DemoSimulator = () => {
  // This component is kept for compatibility but does nothing
  // Real scraping happens via WebSocket in useScraper hook
  return null;
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const currentIndexRef = useRef(0);

  useEffect(() => {
    if (isScrapingActive && !isPaused) {
      const selectedProfiles = profiles.filter((p) => p.selected && p.status === 'pending');
      
      if (selectedProfiles.length === 0) {
        if (currentIndexRef.current > 0) {
          addLog('success', '✨ Scraping completed successfully!');
        }
        return;
      }

      const delay = rateLimit ? (rateLimitDelay + 2) * 1000 : 2000;

      intervalRef.current = setInterval(() => {
        const pendingProfiles = profiles.filter((p) => p.selected && p.status === 'pending');
        
        if (pendingProfiles.length === 0) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
          }
          addLog('success', '✨ All profiles processed!');
          return;
        }

        const profile = pendingProfiles[0];
        
        // Set to processing
        updateProfileStatus(profile.id, 'processing');
        addLog('info', `🔄 Processing: ${profile.url || profile.driveLink}`);

        // Simulate processing time
        setTimeout(() => {
          const success = Math.random() > 0.15; // 85% success rate
          
          if (success) {
            updateProfileStatus(profile.id, 'success');
            addLog('success', `✅ Scraped: ${profile.url || profile.driveLink}`);
            
            // Add sample experience
            const randomExp = sampleExperiences[Math.floor(Math.random() * sampleExperiences.length)];
            addExperience({
              id: crypto.randomUUID(),
              profileUrl: profile.url || profile.driveLink || '',
              ...randomExp,
            });
          } else {
            updateProfileStatus(profile.id, 'failed');
            addLog('error', `❌ Failed: ${profile.url || profile.driveLink}`);
          }
          
          currentIndexRef.current++;
        }, 1500);
      }, delay);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    } else if (!isScrapingActive) {
      currentIndexRef.current = 0;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
  }, [isScrapingActive, isPaused, profiles, updateProfileStatus, addExperience, addLog, rateLimitDelay, rateLimit]);

  return null;
};
