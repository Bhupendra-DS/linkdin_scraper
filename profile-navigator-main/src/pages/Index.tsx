import { Header } from '@/components/Header';
import { FileUpload } from '@/components/FileUpload';
import { ConfigPanel } from '@/components/ConfigPanel';
import { ProfileSelector } from '@/components/ProfileSelector';
import { LoginTimer } from '@/components/LoginTimer';
import { ProgressVisualization } from '@/components/ProgressVisualization';
import { StatsCards } from '@/components/StatsCards';
import { ConsoleLog } from '@/components/ConsoleLog';
import { ResultsTable } from '@/components/ResultsTable';
import { AnalyticsCharts } from '@/components/AnalyticsCharts';
import { motion } from 'framer-motion';

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <LoginTimer />

      <main className="container mx-auto max-w-7xl px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <h1 className="mb-3 text-4xl font-bold text-foreground md:text-5xl">
            Professional{' '}
            <span className="text-gradient-accent">Data Extraction</span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            Extract LinkedIn experience data from profiles and resumes with precision. 
            Upload your Excel file, configure your settings, and watch the magic happen.
          </p>
        </motion.div>

        {/* Upload and Config Row */}
        <div className="mb-8 grid gap-6 lg:grid-cols-2">
          <FileUpload />
          <ConfigPanel />
        </div>

        {/* Profile Selector */}
        <div className="mb-8">
          <ProfileSelector />
        </div>

        {/* 3D Visualization */}
        <div className="mb-8">
          <ProgressVisualization />
        </div>

        {/* Stats and Console Row */}
        <div className="mb-8 grid gap-6 lg:grid-cols-2">
          <StatsCards />
          <ConsoleLog />
        </div>

        {/* Analytics Charts */}
        <div className="mb-8">
          <AnalyticsCharts />
        </div>

        {/* Results Table */}
        <div className="mb-8">
          <ResultsTable />
        </div>

        {/* Footer */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-12 border-t border-white/10 py-8 text-center"
        >
          <p className="text-sm text-muted-foreground">
            Built with precision. Designed for professionals.
          </p>
          <p className="mt-1 text-xs text-muted-foreground/60">
            LinkedIn Experience Scraper • v1.0.0
          </p>
        </motion.footer>
      </main>
    </div>
  );
};

export default Index;
