import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import { getAccessToken } from '../../services/tokenMemory.js';

function buildStatsQueryString(filters = {}) {
  const params = new URLSearchParams();
  if (filters.preset && !filters.from && !filters.to) params.set('preset', filters.preset);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.year) params.set('year', String(filters.year));
  if (filters.timezone) params.set('timezone', filters.timezone);
  if (filters.report) params.set('report', filters.report);
  const str = params.toString();
  return str ? `?${str}` : '';
}

export function useStatsOverviewQuery(filters = {}) {
  const qs = buildStatsQueryString(filters);
  return useQuery({
    queryKey: ['stats', 'overview', filters],
    queryFn: () => apiRequest(`/stats/overview${qs}`),
    enabled: filters.enabled !== false,
    retry: false,
  });
}

export function useStatsDailyQuery(filters = {}) {
  const qs = buildStatsQueryString(filters);
  return useQuery({
    queryKey: ['stats', 'daily', filters],
    queryFn: () => apiRequest(`/stats/daily${qs}`),
    enabled: filters.enabled !== false,
    retry: false,
  });
}

export function useStatsHeatmapQuery(filters = {}) {
  const qs = buildStatsQueryString(filters);
  return useQuery({
    queryKey: ['stats', 'heatmap', filters],
    queryFn: () => apiRequest(`/stats/heatmap${qs}`),
    enabled: filters.enabled !== false,
    retry: false,
  });
}

export function useStatsBreakdownQuery(filters = {}) {
  const qs = buildStatsQueryString(filters);
  return useQuery({
    queryKey: ['stats', 'breakdown', filters],
    queryFn: () => apiRequest(`/stats/breakdown${qs}`),
    enabled: filters.enabled !== false,
    retry: false,
  });
}

export function useStatsReportsQuery(filters = {}) {
  const qs = buildStatsQueryString(filters);
  return useQuery({
    queryKey: ['stats', 'reports', filters],
    queryFn: () => apiRequest(`/stats/reports${qs}`),
    enabled: filters.enabled !== false,
    retry: false,
  });
}

export function useReadingWrappedQuery(filters = {}) {
  const qs = buildStatsQueryString(filters);
  return useQuery({
    queryKey: ['stats', 'wrapped', filters],
    queryFn: () => apiRequest(`/stats/wrapped${qs}`),
    enabled: filters.enabled !== false,
    retry: false,
  });
}

export async function downloadStatsReportCsv({
  report = 'daily',
  preset = '30d',
  from = '',
  to = '',
  timezone = '',
} = {}) {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
  const token = getAccessToken();
  const qs = buildStatsQueryString({ report, preset, from, to, timezone });

  const response = await fetch(`${baseUrl}/stats/export${qs}`, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    throw new Error('Failed to export reading report CSV.');
  }

  const content = await response.text();
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `readora-${report}-report.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
