import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, PieChart, Clock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { useScraper } from '@/lib/useScraper';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export const AnalyticsCharts = () => {
  const { results } = useScraper();

  const jobTitlesData = useMemo(() => {
    if (!results || results.length === 0) return [];
    
    const titleCount: Record<string, number> = {};
    results.forEach((e) => {
      const title = e.Title || 'Unknown';
      titleCount[title] = (titleCount[title] || 0) + 1;
    });
    
    return Object.entries(titleCount)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [results]);

  const companyData = useMemo(() => {
    if (!results || results.length === 0) return [];
    
    const companyCount: Record<string, number> = {};
    results.forEach((e) => {
      const company = e.Company || 'Unknown';
      companyCount[company] = (companyCount[company] || 0) + 1;
    });
    
    return Object.entries(companyCount)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [results]);

  const startDateData = useMemo(() => {
    if (!results || results.length === 0) return [];
    
    const dateCount: Record<string, number> = {};
    results.forEach((e) => {
      if (e.Start_Date) {
        try {
          const date = new Date(e.Start_Date);
          if (!isNaN(date.getTime())) {
            const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            dateCount[monthYear] = (dateCount[monthYear] || 0) + 1;
          }
        } catch (err) {
          // Skip invalid dates
        }
      }
    });
    
    return Object.entries(dateCount)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(-12); // Last 12 months
  }, [results]);

  const tenureStats = useMemo(() => {
    if (!results || results.length === 0) {
      return [
        { name: 'Current Roles', value: 0 },
        { name: 'Past Roles', value: 0 },
      ];
    }
    
    const currentRoles = results.filter((e) => e.Is_Present).length;
    const pastRoles = results.filter((e) => !e.Is_Present).length;
    
    return [
      { name: 'Current Roles', value: currentRoles },
      { name: 'Past Roles', value: pastRoles },
    ];
  }, [results]);

  const statusData = useMemo(() => {
    if (!results || results.length === 0) return [];
    
    const statusCount: Record<string, number> = {};
    results.forEach((e) => {
      const status = e.Status || 'Unknown';
      statusCount[status] = (statusCount[status] || 0) + 1;
    });
    
    return [
      {
        name: 'Post-Imarticus',
        value: statusCount['Post-Imarticus'] || statusCount['Post-iMarticus'] || 0,
        color: '#22c55e' // Green - Success (placed after training)
      },
      {
        name: 'Pre-Imarticus',
        value: statusCount['Pre-Imarticus'] || statusCount['Pre-iMarticus'] || 0,
        color: '#ef4444' // Red - Warning (placed before training)
      },
      {
        name: 'Unknown',
        value: statusCount['Unknown'] || 0,
        color: '#6b7280' // Gray
      }
    ].filter(item => item.value > 0);
  }, [results]);

  if (!results || results.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.7 }}
      className="grid gap-6 lg:grid-cols-4"
    >
      {/* Status Distribution Pie Chart */}
      {statusData.length > 0 && (
        <div className="glass-card p-6">
          <div className="mb-4 flex items-center gap-2">
            <PieChart className="h-5 w-5 text-accent" />
            <h3 className="font-semibold text-foreground">Placement Status</h3>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(222 47% 11%)',
                    border: '1px solid hsl(217 33% 25%)',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {statusData.map((item, index) => (
              <div key={item.name} className="flex items-center gap-1">
                <div 
                  className="h-2 w-2 rounded-full" 
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs text-muted-foreground">
                  {item.name}: {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Start Dates Timeline */}
      {startDateData.length > 0 && (
        <div className="glass-card p-6 lg:col-span-3">
          <div className="mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5 text-accent" />
            <h3 className="font-semibold text-foreground">Start Dates Timeline</h3>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={startDateData}>
                <XAxis 
                  dataKey="name" 
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(222 47% 11%)',
                    border: '1px solid hsl(217 33% 25%)',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      {/* Job Titles Bar Chart */}
      <div className="glass-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-accent" />
          <h3 className="font-semibold text-foreground">Top Job Titles</h3>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={jobTitlesData} layout="vertical">
              <XAxis type="number" hide />
              <YAxis 
                type="category" 
                dataKey="name" 
                width={100}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(222 47% 11%)',
                  border: '1px solid hsl(217 33% 25%)',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
              <Bar 
                dataKey="value" 
                fill="url(#barGradient)" 
                radius={[0, 4, 4, 0]}
              />
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1e40af" />
                  <stop offset="100%" stopColor="#3b82f6" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Company Distribution Pie Chart */}
      <div className="glass-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <PieChart className="h-5 w-5 text-accent" />
          <h3 className="font-semibold text-foreground">Company Distribution</h3>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <RechartsPieChart>
              <Pie
                data={companyData}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={2}
                dataKey="value"
              >
                {companyData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(222 47% 11%)',
                  border: '1px solid hsl(217 33% 25%)',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {companyData.slice(0, 4).map((item, index) => (
            <div key={item.name} className="flex items-center gap-1">
              <div 
                className="h-2 w-2 rounded-full" 
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <span className="text-xs text-muted-foreground truncate max-w-[80px]">
                {item.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Tenure Stats */}
      <div className="glass-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5 text-accent" />
          <h3 className="font-semibold text-foreground">Role Status</h3>
        </div>
        <div className="flex h-48 flex-col justify-center gap-4">
          {tenureStats.map((stat, index) => (
            <div key={stat.name}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-muted-foreground">{stat.name}</span>
                <span className="font-semibold text-foreground">{stat.value}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ 
                    width: `${(stat.value / Math.max(results.length, 1)) * 100}%` 
                  }}
                  transition={{ duration: 0.8, delay: 0.5 + index * 0.1 }}
                  className="h-full rounded-full"
                  style={{ 
                    backgroundColor: index === 0 ? '#10b981' : '#3b82f6' 
                  }}
                />
              </div>
            </div>
          ))}
          
          <div className="mt-4 rounded-lg bg-accent/10 p-3 text-center">
            <p className="text-2xl font-bold text-accent">{results.length}</p>
            <p className="text-xs text-muted-foreground">Total Experiences</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
