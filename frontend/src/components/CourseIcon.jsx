import { BookOpen, Braces, Database, Network, Terminal } from 'lucide-react';

const iconByCategory = {
  Databases: Database,
  'Web Development': Braces,
  Programming: Terminal,
  'Computer Science': Network,
};

export default function CourseIcon({ category, size = 22 }) {
  const Icon = iconByCategory[category] ?? BookOpen;
  return <Icon size={size} aria-hidden="true" />;
}
