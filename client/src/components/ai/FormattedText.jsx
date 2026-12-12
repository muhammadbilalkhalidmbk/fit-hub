import { clsx } from 'clsx';
import { Fragment } from 'react';

/** **bold** -> <strong>; everything else stays plain text (React escapes it). */
function inline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={index} className="font-semibold text-fg">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={index}>{part.replace(/(^|\s)\*(\S[^*]*)\*/g, '$1$2')}</Fragment>
    ),
  );
}

/**
 * Safe renderer for AI replies: paragraphs, headings (#), bullet and numbered
 * lists and **bold**. Never uses innerHTML, so model output can't inject markup.
 */
export function FormattedText({ text, className }) {
  const blocks = [];
  let list = null;

  for (const rawLine of String(text).split('\n')) {
    const line = rawLine.trim();
    const bullet = line.match(/^[-*•]\s+(.*)/);
    const numbered = line.match(/^\d+[.)]\s+(.*)/);

    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (!list || list.ordered !== ordered) {
        list = { type: 'list', ordered, items: [] };
        blocks.push(list);
      }
      list.items.push((bullet ?? numbered)[1]);
      continue;
    }
    list = null;
    if (!line) continue;
    const heading = line.match(/^#{1,4}\s+(.*)/);
    blocks.push(heading ? { type: 'heading', text: heading[1] } : { type: 'p', text: line });
  }

  return (
    <div className={clsx('space-y-2.5 text-sm leading-relaxed text-fg-soft', className)}>
      {blocks.map((block, index) => {
        if (block.type === 'heading') return <p key={index} className="pt-1 font-semibold text-fg">{inline(block.text)}</p>;
        if (block.type === 'p') return <p key={index}>{inline(block.text)}</p>;
        const ListTag = block.ordered ? 'ol' : 'ul';
        return (
          <ListTag key={index} className={clsx('space-y-1 pl-5', block.ordered ? 'list-decimal' : 'list-disc')}>
            {block.items.map((item, i) => (
              <li key={i}>{inline(item)}</li>
            ))}
          </ListTag>
        );
      })}
    </div>
  );
}
