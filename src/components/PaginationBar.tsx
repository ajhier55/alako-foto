import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  disabled = false,
}) => {
  if (totalItems === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);

  const getPages = (): (number | 'ellipsis')[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | 'ellipsis')[] = [1];
    if (currentPage > 3) pages.push('ellipsis');
    for (
      let p = Math.max(2, currentPage - 1);
      p <= Math.min(totalPages - 1, currentPage + 1);
      p++
    ) {
      pages.push(p);
    }
    if (currentPage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
    return pages;
  };

  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-white/[0.08] pt-4 sm:flex-row">
      <p className="text-xs text-zinc-400 tabular-nums">
        Menampilkan <span className="text-zinc-200">{start}–{end}</span> dari{' '}
        <span className="text-zinc-200">{totalItems}</span> foto (Halaman {currentPage} / {totalPages})
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={disabled || currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 bg-[#14141b] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Sebelumnya</span>
        </button>

        {getPages().map((item, idx) =>
          item === 'ellipsis' ? (
            <span key={`e-${idx}`} className="px-2 text-xs text-zinc-500">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              disabled={disabled}
              onClick={() => onPageChange(item)}
              className={`h-9 min-w-[36px] rounded-lg px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                item === currentPage
                  ? 'bg-amber-500 text-zinc-950'
                  : 'border border-white/10 bg-[#14141b] text-zinc-300 hover:border-amber-400/50'
              }`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          disabled={disabled || currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 bg-[#14141b] px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Berikutnya</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};