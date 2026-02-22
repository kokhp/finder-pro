'use client';

import { Home, ChevronRight } from 'lucide-react';

interface BreadcrumbsProps {
  path: { id: string; name: string }[];
  onNavigate: (id: string | null) => void;
}

export function Breadcrumbs({ path, onNavigate }: BreadcrumbsProps) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  let displayPath = path;
  if (isMobile && path.length > 2) {
    displayPath = path.slice(-2);
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
      <button
        onClick={() => onNavigate(null)}
        className="flex items-center gap-1 text-gray-600 hover:text-gray-900"
      >
        <Home className="h-4 w-4" />
        <span className="hidden sm:inline">Home</span>
      </button>
      {displayPath.map((segment, index) => {
        const isLast = index === displayPath.length - 1;
        return (
          <div key={segment.id} className="flex items-center gap-2">
            <ChevronRight className="h-4 w-4 text-gray-400" />
            <button
              onClick={() => !isLast && onNavigate(segment.id)}
              className={isLast ? 'font-semibold text-gray-900' : 'text-gray-600 hover:text-gray-900'}
              disabled={isLast}
            >
              {segment.name}
            </button>
          </div>
        );
      })}
    </div>
  );
}
