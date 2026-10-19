import { Outlet } from 'react-router-dom';

export default function TeacherLayout() {
  return (
    <div className="min-h-[70vh] bg-slate-50">
      <div className="page-container py-8">
        <Outlet />
      </div>
    </div>
  );
}
