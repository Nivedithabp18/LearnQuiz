import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="page-container flex flex-col gap-3 py-8 sm:flex-row sm:items-center sm:justify-between">
        <Logo showTagline={false} />
        <p className="text-sm text-slate-500">
          &copy; {new Date().getFullYear()} LearnQuiz. Learn. Practice. Improve.
        </p>
      </div>
    </footer>
  );
}
