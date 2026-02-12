import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Users, CheckCircle, XCircle, TrendingUp } from 'lucide-react';
import { useScraper } from '@/lib/useScraper';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subValue?: string;
  color: 'accent' | 'success' | 'destructive' | 'muted';
  delay: number;
}

const StatCard = ({ icon, label, value, subValue, color, delay }: StatCardProps) => {
  const colorClasses = {
    accent: 'bg-accent/20 text-accent',
    success: 'bg-success/20 text-success',
    destructive: 'bg-destructive/20 text-destructive',
    muted: 'bg-muted text-muted-foreground',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="stat-card"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
        {subValue && (
          <span className="text-xs text-muted-foreground">{subValue}</span>
        )}
      </div>
      <p className="stat-value">{value}</p>
      <p className="stat-label">{label}</p>
    </motion.div>
  );
};

export const StatsCards = () => {
  const { totalCount, completedCount, failedCount, isScraperRunning, results } = useScraper();

  const stats = useMemo(() => {
    const total = totalCount;
    const completed = completedCount;
    const failed = failedCount;
    const successRate = total > 0 && (completed + failed) > 0 
      ? Math.round((completed / (completed + failed)) * 100) 
      : 0;

    // Calculate placement rate (Post-Imarticus)
    const postImarticusCount = results.filter((r) => r.Status === 'Post-Imarticus').length;
    const placementRate = results.length > 0 
      ? ((postImarticusCount / results.length) * 100).toFixed(1)
      : '0.0';

    return {
      total,
      completed,
      failed,
      successRate,
      postImarticusCount,
      placementRate,
    };
  }, [totalCount, completedCount, failedCount, results]);

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      <StatCard
        icon={<Users className="h-5 w-5" />}
        label="Total Profiles"
        value={stats.total}
        color="accent"
        delay={0.4}
      />
      <StatCard
        icon={<CheckCircle className="h-5 w-5" />}
        label="Completed"
        value={stats.completed}
        color="success"
        delay={0.45}
      />
      <StatCard
        icon={<XCircle className="h-5 w-5" />}
        label="Failed"
        value={stats.failed}
        color="destructive"
        delay={0.5}
      />
      <StatCard
        icon={<TrendingUp className="h-5 w-5" />}
        label="Success Rate"
        value={`${stats.successRate}%`}
        subValue={isScraperRunning ? 'Live' : ''}
        color="success"
        delay={0.6}
      />
      <StatCard
        icon={<TrendingUp className="h-5 w-5" />}
        label="Placement Rate"
        value={`${stats.placementRate}%`}
        subValue={`${stats.postImarticusCount} Post-Imarticus`}
        color="success"
        delay={0.65}
      />
    </div>
  );
};
