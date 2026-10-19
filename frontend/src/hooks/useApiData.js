import { useCallback, useEffect, useState } from 'react';

// Runs an async fetcher and tracks loading / error state.
//   const { data, loading, error, status, errorData, reload } = useApiData(() => fetchCourses());
// Pass `deps` (for example [id]) to fetch again when they change.
export default function useApiData(fetcher, deps = []) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: '',
    status: null,
    errorData: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((previous) => ({ ...previous, loading: true, error: '', status: null, errorData: null }));

    fetcher()
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: '', status: null, errorData: null });
      })
      .catch((error) => {
        if (!cancelled) {
          setState({
            data: null,
            loading: false,
            error: error.message,
            status: error.status ?? null,
            errorData: error.data ?? null,
          });
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  return { ...state, reload };
}
