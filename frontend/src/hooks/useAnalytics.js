// frontend/src/hooks/useAnalytics.js
import { useState, useEffect, useCallback } from 'react';
import api from '../api/axiosInstance';

const useAnalytics = () => {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const { data: res } = await api.get('/analytics/dashboard?limit=20');
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { data: res } = await api.get('/analytics/dashboard?limit=20');
        if (active) {
          setData(res.data);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load analytics');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return {
    overview: data?.overview || null,
    trends: data?.trends || [],
    topics: data?.topics || { all: [], strong: [], weak: [], developing: [] },
    companies: data?.companies || [],
    breakdown: data?.breakdown || [],
    isLoading,
    error,
    refetch: fetchAnalytics,
  };
};

export default useAnalytics;
