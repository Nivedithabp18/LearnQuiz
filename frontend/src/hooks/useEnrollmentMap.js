import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchMyEnrollments } from '../services/enrollmentApi';
import useApiData from './useApiData';

// Returns a Map of course slug -> the signed-in student's enrollment (with real progress).
// Empty when logged out, for teachers (enrollment is student-only), or if the request fails, so course lists still work either way.
export default function useEnrollmentMap() {
  const { user } = useAuth();
  const { data } = useApiData(
    () => (user?.role === 'student' ? fetchMyEnrollments() : Promise.resolve([])),
    [user?.id]
  );

  return useMemo(
    () => new Map((data ?? []).map((enrollment) => [enrollment.course.id, enrollment])),
    [data]
  );
}
