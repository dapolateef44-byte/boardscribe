import { toPng } from 'html-to-image';

/**
 * Exports an HTML element (such as a chess board) to a crisp high-res PNG image.
 */
export async function exportElementToPng(element: HTMLElement, filename: string = 'chess-diagram.png'): Promise<string> {
  try {
    const dataUrl = await toPng(element, {
      pixelRatio: 2, // 2x resolution for high DPI / print sharpness
      backgroundColor: '#ffffff',
    });

    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return dataUrl;
  } catch (err) {
    console.error('Failed to export element to PNG:', err);
    throw err;
  }
}
