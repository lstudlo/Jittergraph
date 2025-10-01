'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

interface PingData {
  timestamp: number;
  latency: number | null;
  time: string;
}

interface Stats {
  min: number;
  max: number;
  avg: number;
  current: number | null;
  jitter: number;
  packetLoss: number;
}

export function JitterGraph() {
  const [data, setData] = useState<PingData[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [viewRange, setViewRange] = useState(50);
  const [chartHeight, setChartHeight] = useState(400);
  const [samplingRate, setSamplingRate] = useState(1000); // in milliseconds
  const [stats, setStats] = useState<Stats>({
    min: 0,
    max: 0,
    avg: 0,
    current: null,
    jitter: 0,
    packetLoss: 0,
  });

  const fetchPing = useCallback(async () => {
    try {
      const response = await fetch('/api/ping');
      const result = await response.json();

      const now = new Date();
      const timeStr = now.toLocaleTimeString();

      const newDataPoint: PingData = {
        timestamp: result.timestamp,
        latency: result.latency,
        time: timeStr,
      };

      setData((prev) => {
        const updated = [...prev, newDataPoint];

        // Calculate statistics on ALL data
        const validLatencies = updated
          .filter((d) => d.latency !== null)
          .map((d) => d.latency as number);

        if (validLatencies.length > 0) {
          const min = Math.min(...validLatencies);
          const max = Math.max(...validLatencies);
          const avg = validLatencies.reduce((a, b) => a + b, 0) / validLatencies.length;

          let jitter = 0;
          if (validLatencies.length > 1) {
            const differences = validLatencies
              .slice(1)
              .map((val, i) => Math.abs(val - validLatencies[i]));
            jitter = differences.reduce((a, b) => a + b, 0) / differences.length;
          }

          const packetLoss = ((updated.length - validLatencies.length) / updated.length) * 100;

          setStats({
            min,
            max,
            avg,
            current: result.latency,
            jitter,
            packetLoss,
          });
        }

        return updated;
      });
    } catch (error) {
      console.error('Failed to fetch ping:', error);
    }
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isMonitoring) {
      fetchPing();
      interval = setInterval(fetchPing, samplingRate);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isMonitoring, fetchPing, samplingRate]);

  const toggleMonitoring = () => {
    if (isMonitoring) {
      setIsMonitoring(false);
    } else {
      setData([]);
      setIsMonitoring(true);
    }
  };

  const clearData = () => {
    setData([]);
    setStats({
      min: 0,
      max: 0,
      avg: 0,
      current: null,
      jitter: 0,
      packetLoss: 0,
    });
  };

  const displayData = useMemo(() => {
    return data.slice(-viewRange);
  }, [data, viewRange]);

  const getLatencyColor = (latency: number | null) => {
    if (latency === null) return 'text-gray-500';
    if (latency > 200) return 'text-red-600';
    return 'text-gray-900';
  };

  const getLatencyStatus = (latency: number | null) => {
    if (latency === null) return 'Timeout';
    if (latency < 50) return 'Excellent';
    if (latency < 100) return 'Good';
    if (latency < 200) return 'Fair';
    return 'Poor';
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-6 space-y-6">
      <Card className="border-2 border-gray-200 bg-white shadow-lg">
        <CardHeader className="border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-3xl font-bold text-gray-900">Network Jitter Monitor</CardTitle>
              <CardDescription className="text-lg mt-2 text-gray-600">
                Real-time ping monitoring to 8.8.8.8 (Google DNS)
              </CardDescription>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={clearData}
                size="lg"
                variant="outline"
                className="min-w-[120px] border-gray-300 text-gray-700 hover:bg-gray-50"
                disabled={data.length === 0}
              >
                Clear
              </Button>
              <Button
                onClick={toggleMonitoring}
                size="lg"
                variant={isMonitoring ? 'destructive' : 'default'}
                className={isMonitoring ? 'min-w-[120px]' : 'min-w-[120px] bg-red-600 hover:bg-red-700'}
              >
                {isMonitoring ? 'Stop' : 'Start'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
            <StatCard
              label="Current"
              value={stats.current !== null ? `${stats.current.toFixed(1)} ms` : 'N/A'}
              status={getLatencyStatus(stats.current)}
              className={getLatencyColor(stats.current)}
            />
            <StatCard
              label="Average"
              value={data.length > 0 ? `${stats.avg.toFixed(1)} ms` : 'N/A'}
            />
            <StatCard
              label="Min"
              value={data.length > 0 ? `${stats.min.toFixed(1)} ms` : 'N/A'}
            />
            <StatCard
              label="Max"
              value={data.length > 0 ? `${stats.max.toFixed(1)} ms` : 'N/A'}
              className="text-red-600"
            />
            <StatCard
              label="Jitter"
              value={data.length > 1 ? `${stats.jitter.toFixed(1)} ms` : 'N/A'}
              subtitle="Avg variation"
            />
            <StatCard
              label="Packet Loss"
              value={data.length > 0 ? `${stats.packetLoss.toFixed(1)}%` : 'N/A'}
              className={stats.packetLoss > 5 ? 'text-red-600' : 'text-gray-900'}
            />
          </div>

          {/* View Configuration */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Sampling Rate
              </label>
              <Select
                value={samplingRate.toString()}
                onValueChange={(value) => setSamplingRate(parseInt(value))}
              >
                <SelectTrigger className="w-full bg-white border-gray-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="500">0.5s (500ms)</SelectItem>
                  <SelectItem value="1000">1s (1000ms)</SelectItem>
                  <SelectItem value="2000">2s (2000ms)</SelectItem>
                  <SelectItem value="5000">5s (5000ms)</SelectItem>
                  <SelectItem value="10000">10s (10000ms)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                View Range
              </label>
              <Select
                value={viewRange.toString()}
                onValueChange={(value) => setViewRange(parseInt(value))}
              >
                <SelectTrigger className="w-full bg-white border-gray-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="20">Last 20 samples</SelectItem>
                  <SelectItem value="50">Last 50 samples</SelectItem>
                  <SelectItem value="100">Last 100 samples</SelectItem>
                  <SelectItem value="200">Last 200 samples</SelectItem>
                  <SelectItem value="500">Last 500 samples</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Chart Height
              </label>
              <Select
                value={chartHeight.toString()}
                onValueChange={(value) => setChartHeight(parseInt(value))}
              >
                <SelectTrigger className="w-full bg-white border-gray-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="300">Small (300px)</SelectItem>
                  <SelectItem value="400">Medium (400px)</SelectItem>
                  <SelectItem value="500">Large (500px)</SelectItem>
                  <SelectItem value="600">Extra Large (600px)</SelectItem>
                  <SelectItem value="800">Huge (800px)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg border-2 border-gray-200">
            {data.length === 0 ? (
              <div className="flex items-center justify-center text-gray-500 text-lg" style={{ height: `${chartHeight}px` }}>
                {isMonitoring ? 'Collecting data...' : 'Click Start to begin monitoring'}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={chartHeight}>
                <LineChart data={displayData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <defs>
                    <linearGradient id="latencyGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#dc2626" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#dc2626" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d1d5db" opacity={0.5} />
                  <XAxis
                    dataKey="time"
                    stroke="#4b5563"
                    style={{ fontSize: '12px' }}
                    interval="preserveStartEnd"
                    minTickGap={50}
                  />
                  <YAxis
                    stroke="#4b5563"
                    style={{ fontSize: '12px' }}
                    label={{ value: 'Latency (ms)', angle: -90, position: 'insideLeft', fill: '#6b7280' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      color: '#111827',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    }}
                    formatter={(value: any) => {
                      if (value === null) return ['Timeout', 'Latency'];
                      return [`${value.toFixed(2)} ms`, 'Latency'];
                    }}
                  />
                  <ReferenceLine
                    y={stats.avg}
                    stroke="#6b7280"
                    strokeDasharray="3 3"
                    strokeWidth={1.5}
                    label={{ value: 'Avg', fill: '#6b7280', fontSize: 12 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="latency"
                    stroke="#dc2626"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0, fill: '#dc2626' }}
                    connectNulls={false}
                    fill="url(#latencyGradient)"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {isMonitoring && (
            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-600">
              <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse"></div>
              Monitoring active • {data.length} samples collected • Viewing last {Math.min(viewRange, data.length)}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  label,
  value,
  status,
  subtitle,
  className,
}: {
  label: string;
  value: string;
  status?: string;
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className="bg-white border-2 border-gray-200 rounded-lg p-4 space-y-1">
      <p className="text-sm text-gray-600">{label}</p>
      <p className={`text-2xl font-bold ${className || 'text-gray-900'}`}>{value}</p>
      {status && <p className="text-xs text-gray-500">{status}</p>}
      {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
    </div>
  );
}
