import React from 'react';
import { ExternalLink } from 'lucide-react';

interface RichArticleContentProps {
  content: string;
  className?: string;
}

/**
 * RichArticleContent
 * Safely parses and renders academic article content with tables, links, images, blockquotes, and lists.
 */
export const RichArticleContent: React.FC<RichArticleContentProps> = ({ content, className = '' }) => {
  if (!content) return null;

  // Split into block chunks (e.g. paragraphs, tables, blockquotes, lists)
  const blocks = content.split(/\n\s*\n/);

  const renderInlineFormatted = (text: string) => {
    // 1. Parse Images: ![alt](url)
    const imgRegex = /!\[(.*?)\]\((.*?)\)/g;
    // 2. Parse Links: [label](url)
    const linkRegex = /\[(.*?)\]\((.*?)\)/g;

    const parts: React.ReactNode[] = [];
    let lastIndex = 0;

    // Combined regex for images and links
    const combinedRegex = /(!?\[(.*?)\]\((.*?)\))|(\*\*(.*?)\*\*)|(\*(.*?)\*)/g;
    let match;

    while ((match = combinedRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }

      if (match[0].startsWith('![')) {
        // Image
        const alt = match[2];
        const url = match[3];
        parts.push(
          <span key={match.index} className="block my-3 text-center">
            <img src={url} alt={alt} className="rounded-xl max-h-80 mx-auto object-cover shadow-sm border border-slate-200 dark:border-slate-700" />
            {alt && <span className="block text-[11px] text-chanakya-slate mt-1 italic">{alt}</span>}
          </span>
        );
      } else if (match[0].startsWith('[')) {
        // Link
        const label = match[2];
        const url = match[3];
        parts.push(
          <a
            key={match.index}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-chanakya-blue dark:text-chanakya-gold font-semibold underline inline-flex items-center gap-0.5 hover:opacity-80"
          >
            <span>{label}</span>
            <ExternalLink className="w-3 h-3 inline-block shrink-0" />
          </a>
        );
      } else if (match[0].startsWith('**')) {
        // Bold
        parts.push(<strong key={match.index} className="font-bold text-chanakya-navy dark:text-white">{match[5]}</strong>);
      } else if (match[0].startsWith('*')) {
        // Italic
        parts.push(<em key={match.index} className="italic">{match[7]}</em>);
      }

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  const renderTable = (tableLines: string[], key: number) => {
    // Filter out separator line |---|---|
    const rows = tableLines.filter(line => !line.match(/^\|?\s*[-:]+\s*\|/));
    if (rows.length === 0) return null;

    const parseRow = (line: string) => {
      const trimmed = line.trim();
      const stripped = trimmed.replace(/^\|/, '').replace(/\|$/, '');
      return stripped.split('|').map(cell => cell.trim());
    };

    const headerCells = parseRow(rows[0]);
    const bodyRows = rows.slice(1).map(parseRow);

    return (
      <div key={key} className="my-5 overflow-x-auto rounded-2xl border border-chanakya-border dark:border-slate-700 shadow-xs">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-chanakya-soft-grey/80 dark:bg-slate-800 text-chanakya-navy dark:text-white border-b border-chanakya-border dark:border-slate-700 font-serif font-bold">
            <tr>
              {headerCells.map((h, i) => (
                <th key={i} className="p-3 border-r last:border-r-0 border-chanakya-border/60 dark:border-slate-700">
                  {renderInlineFormatted(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-chanakya-border/40 dark:divide-slate-800">
            {bodyRows.map((r, rIdx) => (
              <tr 
                key={rIdx} 
                className={rIdx % 2 === 0 ? 'bg-white dark:bg-chanakya-dark-surface' : 'bg-slate-50/60 dark:bg-slate-800/40'}
              >
                {r.map((cell, cIdx) => (
                  <td key={cIdx} className="p-3 border-r last:border-r-0 border-chanakya-border/40 dark:border-slate-800 text-chanakya-text dark:text-slate-200">
                    {renderInlineFormatted(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className={`space-y-4 text-xs sm:text-sm text-chanakya-text/90 dark:text-slate-200 leading-relaxed ${className}`}>
      {blocks.map((block, idx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        // Check if block is a Markdown Table (starts with | or contains | in lines)
        const lines = trimmed.split('\n').map(l => l.trim());
        const isTable = lines.length >= 2 && lines.every(l => l.includes('|'));
        if (isTable) {
          return renderTable(lines, idx);
        }

        // Check if Heading 1, 2, or 3
        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={idx} className="font-serif font-bold text-base sm:text-lg text-chanakya-navy dark:text-white pt-2">
              {renderInlineFormatted(trimmed.replace(/^###\s+/, ''))}
            </h3>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h2 key={idx} className="font-serif font-bold text-lg sm:text-xl text-chanakya-navy dark:text-white pt-3 border-b border-chanakya-border/40 pb-1">
              {renderInlineFormatted(trimmed.replace(/^##\s+/, ''))}
            </h2>
          );
        }
        if (trimmed.startsWith('# ')) {
          return (
            <h1 key={idx} className="font-serif font-bold text-xl sm:text-2xl text-chanakya-navy dark:text-white pt-4">
              {renderInlineFormatted(trimmed.replace(/^#\s+/, ''))}
            </h1>
          );
        }

        // Check if Blockquote / Callout
        if (trimmed.startsWith('>')) {
          const quoteText = trimmed.replace(/^>\s*/gm, '');
          return (
            <div key={idx} className="my-3 p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border-l-4 border-chanakya-gold text-amber-950 dark:text-amber-200 font-medium italic">
              {renderInlineFormatted(quoteText)}
            </div>
          );
        }

        // Check if Bullet List
        if (lines.every(l => l.startsWith('- ') || l.startsWith('* '))) {
          return (
            <ul key={idx} className="my-2 list-disc list-inside space-y-1.5 pl-2 text-chanakya-text/90 dark:text-slate-200">
              {lines.map((item, i) => (
                <li key={i}>{renderInlineFormatted(item.replace(/^[-*]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }

        // Standard Paragraph
        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineFormatted(trimmed)}
          </p>
        );
      })}
    </div>
  );
};
