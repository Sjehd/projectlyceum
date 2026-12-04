import type { ReactNode } from "react";

interface MarkdownRendererProps {
  content: string;
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Matches: [label](https://...), `code`, **bold**, *italic*
  const tokenRegex =
    /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIndex = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[2] && match[3]) {
      // Safe external link (http/https only)
      nodes.push(
        <a
          key={`lnk-${keyIndex++}`}
          href={match[3]}
          target="_blank"
          rel="noreferrer noopener"
          className="text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
        >
          {match[2]}
        </a>
      );
    } else if (match[4]) {
      // Inline code
      nodes.push(
        <code
          key={`code-${keyIndex++}`}
          className="rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[12px] text-foreground"
        >
          {match[4]}
        </code>
      );
    } else if (match[5]) {
      // Bold
      nodes.push(
        <strong
          key={`bold-${keyIndex++}`}
          className="font-semibold text-foreground"
        >
          {match[5]}
        </strong>
      );
    } else if (match[6]) {
      // Italic
      nodes.push(
        <em key={`em-${keyIndex++}`} className="italic text-foreground/90">
          {match[6]}
        </em>
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip blank lines
    if (trimmed === "") {
      i++;
      continue;
    }

    // Fenced code block ```lang
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consume closing ```
      blocks.push(
        <div
          key={`pre-${blockKey++}`}
          className="my-5 overflow-hidden rounded-md border border-border bg-background"
        >
          {lang && (
            <div className="border-b border-border bg-card px-3.5 py-1.5 font-mono text-[10px] tracking-wider uppercase text-muted-foreground">
              {lang}
            </div>
          )}
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-foreground/90">
            <code>{codeLines.join("\n")}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Horizontal Rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr key={`hr-${blockKey++}`} className="my-6 border-border" />
      );
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      if (level === 1) {
        blocks.push(
          <h2
            key={`h-${blockKey++}`}
            className="mt-8 mb-3 font-serif text-xl font-medium tracking-[0.04em] text-foreground first:mt-0"
          >
            {renderInline(text)}
          </h2>
        );
      } else if (level === 2) {
        blocks.push(
          <h3
            key={`h-${blockKey++}`}
            className="mt-7 mb-2.5 border-b border-border pb-2 text-base font-semibold tracking-tight text-foreground first:mt-0"
          >
            {renderInline(text)}
          </h3>
        );
      } else {
        blocks.push(
          <h4
            key={`h-${blockKey++}`}
            className="mt-5 mb-2 text-sm font-semibold tracking-tight text-foreground first:mt-0"
          >
            {renderInline(text)}
          </h4>
        );
      }
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq-${blockKey++}`}
          className="my-4 border-l-2 border-foreground/30 bg-background/60 py-2.5 pl-4 pr-3 text-sm italic leading-relaxed text-muted-foreground"
        >
          {renderInline(quoteLines.join(" "))}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul
          key={`ul-${blockKey++}`}
          className="my-4 space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground list-disc marker:text-muted-foreground/60"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol
          key={`ol-${blockKey++}`}
          className="my-4 space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground list-decimal marker:font-mono marker:text-xs marker:text-muted-foreground/70"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (group consecutive plain lines)
    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith(">") &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) {
      paragraphLines.push(lines[i].trim());
      i++;
    }

    blocks.push(
      <p
        key={`p-${blockKey++}`}
        className="my-4 text-sm leading-7 text-muted-foreground first:mt-0 last:mb-0"
      >
        {renderInline(paragraphLines.join(" "))}
      </p>
    );
  }

  return <div className="max-w-none">{blocks}</div>;
}