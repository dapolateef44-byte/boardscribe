import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ExternalHyperlink,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  Table,
  TableRow,
  TableCell,
  WidthType,
} from 'docx';
import type { JSONContent } from '@tiptap/react';
import type { BoardScribeDoc } from '../../types/document';
import { sanitizeGameSourceUrl } from '../chess/pgn';

/**
 * Converts a TipTap document JSON into a structured .docx file and downloads it.
 */
export async function exportDocumentToDocx(doc: BoardScribeDoc): Promise<void> {
  const children: (Paragraph | Table)[] = [];

  // Document Title
  children.push(
    new Paragraph({
      text: doc.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 300 },
    })
  );

  // Traverse TipTap content nodes
  if (doc.content?.content) {
    for (const node of doc.content.content) {
      processNode(node, children);
    }
  }

  const docxFile = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(docxFile);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const sanitizedTitle = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'document';
  link.download = `${sanitizedTitle}.docx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function processNode(node: JSONContent, children: (Paragraph | Table)[]) {
  switch (node.type) {
    case 'heading': {
      const level = node.attrs?.level || 1;
      const text = extractText(node);
      const headingLevel =
        level === 1
          ? HeadingLevel.HEADING_1
          : level === 2
          ? HeadingLevel.HEADING_2
          : HeadingLevel.HEADING_3;

      children.push(
        new Paragraph({
          text,
          heading: headingLevel,
          spacing: { before: 240, after: 120 },
        })
      );
      break;
    }

    case 'paragraph': {
      const runs: TextRun[] = [];
      if (node.content) {
        for (const child of node.content) {
          if (child.type === 'text') {
            const isBold = child.marks?.some((m) => m.type === 'bold');
            const isItalic = child.marks?.some((m) => m.type === 'italic');
            const isUnderline = child.marks?.some((m) => m.type === 'underline');
            runs.push(
              new TextRun({
                text: child.text || '',
                bold: isBold,
                italics: isItalic,
                underline: isUnderline ? {} : undefined,
              })
            );
          }
        }
      }

      children.push(
        new Paragraph({
          children: runs.length > 0 ? runs : [new TextRun('')],
          spacing: { after: 120 },
        })
      );
      break;
    }

    case 'bulletList':
    case 'orderedList': {
      if (node.content) {
        node.content.forEach((item, index) => {
          const itemText = extractText(item);
          children.push(
            new Paragraph({
              text: itemText,
              bullet: node.type === 'bulletList' ? { level: 0 } : undefined,
              spacing: { after: 60 },
            })
          );
        });
      }
      break;
    }

    case 'blockquote': {
      const text = extractText(node);
      children.push(
        new Paragraph({
          text: `“${text}”`,
          spacing: { before: 120, after: 120 },
          indent: { left: 720 },
        })
      );
      break;
    }

    case 'chessBoard': {
      const caption = node.attrs?.caption || 'Chess Diagram';
      const fen = node.attrs?.fen || '';
      const comment = node.attrs?.comment || '';
      const white = node.attrs?.white || '';
      const black = node.attrs?.black || '';
      const event = node.attrs?.event || '';
      const date = node.attrs?.date || '';
      const result = node.attrs?.result || '';
      const safeSourceUrl = sanitizeGameSourceUrl(node.attrs?.sourceUrl);

      const gameMetaParts = [
        white && black ? `${white} vs. ${black}` : '',
        event,
        date && date !== 'Unknown Date' ? date : '',
        result && result !== '*' ? result : '',
      ].filter(Boolean);

      // Create a neat callout table in Word for the chess board diagram
      const boardTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 100, type: WidthType.PERCENTAGE },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: `♟ ${caption}`,
                        bold: true,
                        size: 24,
                      }),
                    ],
                    spacing: { after: 100 },
                  }),
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: `FEN: ${fen}`,
                        italics: true,
                        size: 18,
                        color: '666666',
                      }),
                    ],
                    spacing: { after: 100 },
                  }),
                  ...(gameMetaParts.length > 0
                    ? [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: gameMetaParts.join(' • '),
                              size: 18,
                              color: '444444',
                            }),
                          ],
                          spacing: { after: 80 },
                        }),
                      ]
                    : []),
                  ...(safeSourceUrl
                    ? [
                        new Paragraph({
                          children: [
                            new ExternalHyperlink({
                              children: [
                                new TextRun({
                                  text: 'View original game',
                                  style: 'Hyperlink',
                                  size: 18,
                                }),
                              ],
                              link: safeSourceUrl,
                            }),
                          ],
                          spacing: { after: 80 },
                        }),
                      ]
                    : []),
                  ...(comment
                    ? [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: `Notes: ${comment}`,
                              size: 20,
                            }),
                          ],
                        }),
                      ]
                    : []),
                ],
              }),
            ],
          }),
        ],
      });

      children.push(boardTable);
      children.push(new Paragraph({ spacing: { after: 180 } }));
      break;
    }
  }
}

function extractText(node: JSONContent): string {
  if (node.text) return node.text;
  if (!node.content) return '';
  return node.content.map(extractText).join('');
}
