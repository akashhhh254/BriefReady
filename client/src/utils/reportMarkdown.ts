import type { ReportBlock, ReportDocument } from '../types/report.js';

function escapePipes(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
}

function blockToMarkdown(block: ReportBlock): string {
  switch (block.kind) {
    case 'paragraph':
      return block.text.trim();
    case 'subheading':
      return `### ${block.text}`;
    case 'bullets':
      return block.items
        .map((item, index) =>
          block.ordered ? `${(block.start ?? 0) + index + 1}. ${item}` : `- ${item}`,
        )
        .join('\n');
    case 'callout':
      return `> **${block.title ?? 'Note'}**\n>\n> ${block.text.replace(/\n/g, '\n> ')}`;
    case 'kv':
      return block.rows.map((row) => `- **${row.label}:** ${row.value}`).join('\n');
    case 'table': {
      const header = `| ${block.columns.map(escapePipes).join(' | ')} |`;
      const divider = `| ${block.columns.map(() => '---').join(' | ')} |`;
      const rows = block.rows.map(
        (row) => `| ${row.map((cell) => escapePipes(cell)).join(' | ')} |`,
      );
      const caption = block.caption ? `\n\n*${block.caption}*` : '';
      return [header, divider, ...rows].join('\n') + caption;
    }
    case 'section-heading':
      return `## ${block.number}. ${block.title}`;
    default:
      return '';
  }
}

/** Serialises the same document model used by the PDF/DOCX renderers. */
export function reportToMarkdown(document: ReportDocument): string {
  const frontMatter = [
    `# ${document.title}`,
    '',
    `**${document.subtitle}**`,
    '',
    `- **Prepared for:** ${document.preparedFor}`,
    `- **Prepared by:** ${document.preparedBy}`,
    `- **Date:** ${document.date}`,
    `- **Version:** ${document.version}`,
    `- **Analysis:** ${document.modeLabel}`,
    '',
    `> ${document.disclaimer}`,
    '',
    '---',
    '',
  ].join('\n');

  const body = document.sections
    .map((section) => {
      const heading = `## ${section.number}. ${section.title}`;
      const blocks = section.blocks
        .map(blockToMarkdown)
        .filter(Boolean)
        .join('\n\n');
      return `${heading}\n\n${blocks}`;
    })
    .join('\n\n---\n\n');

  return `${frontMatter}${body}\n\n---\n\n_${document.footerNote}_\n`;
}
