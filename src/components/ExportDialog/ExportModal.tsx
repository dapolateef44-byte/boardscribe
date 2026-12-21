import React, { useState } from 'react';
import { X, FileText, Printer, FileCode, Image, Download, Check } from 'lucide-react';
import { useDocumentStore } from '../../store/useDocumentStore';
import { exportDocumentToJson } from '../../lib/export/json';
import { exportDocumentToDocx } from '../../lib/export/docx';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose }) => {
  const currentDoc = useDocumentStore((s) => s.currentDoc);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

  const handlePrintPdf = () => {
    onClose();
    setTimeout(() => {
      window.print();
    }, 200);
  };

  const handleExportJson = () => {
    exportDocumentToJson(currentDoc);
    onClose();
  };

  const handleExportDocx = async () => {
    try {
      setIsExportingDocx(true);
      await exportDocumentToDocx(currentDoc);
      onClose();
    } catch (err) {
      alert('Failed to generate DOCX file. Please check console.');
      console.error(err);
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleCopyShareableHash = () => {
    try {
      // Compress document JSON to base64
      const jsonStr = JSON.stringify(currentDoc);
      const encoded = btoa(unescape(encodeURIComponent(jsonStr)));
      const shareUrl = `${window.location.origin}${window.location.pathname}#doc=${encoded}`;
      navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error('Failed to create shareable link:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Download className="w-4 h-4 text-brand-600" />
            <span>Export Document</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options */}
        <div className="p-5 space-y-3">
          {/* PDF Print Option */}
          <button
            type="button"
            onClick={handlePrintPdf}
            className="w-full flex items-start gap-3.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-brand-500 hover:bg-brand-50/50 dark:hover:bg-slate-800 transition-colors text-left group"
          >
            <div className="p-2 rounded-lg bg-red-100 dark:bg-red-950/50 text-red-600 group-hover:scale-105 transition-transform">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                PDF Document (Print)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Vector SVG chess diagrams, print-optimized pagination, and no split boards.
              </div>
            </div>
          </button>

          {/* Microsoft Word DOCX Option */}
          <button
            type="button"
            disabled={isExportingDocx}
            onClick={handleExportDocx}
            className="w-full flex items-start gap-3.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-brand-500 hover:bg-brand-50/50 dark:hover:bg-slate-800 transition-colors text-left group"
          >
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/50 text-blue-600 group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                Microsoft Word (.docx)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Export text formatting, headings, and chess diagrams into a native .docx document.
              </div>
            </div>
          </button>

          {/* Project File (.boardscribe.json) */}
          <button
            type="button"
            onClick={handleExportJson}
            className="w-full flex items-start gap-3.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-brand-500 hover:bg-brand-50/50 dark:hover:bg-slate-800 transition-colors text-left group"
          >
            <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 group-hover:scale-105 transition-transform">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                BoardScribe Project File (.boardscribe.json)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Save complete document, boards, moves, arrows, and settings to reopen identically.
              </div>
            </div>
          </button>

          {/* Shareable URL Link */}
          <button
            type="button"
            onClick={handleCopyShareableHash}
            className="w-full flex items-start gap-3.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-brand-500 hover:bg-brand-50/50 dark:hover:bg-slate-800 transition-colors text-left group"
          >
            <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-950/50 text-purple-600 group-hover:scale-105 transition-transform">
              {copiedLink ? <Check className="w-5 h-5" /> : <FileCode className="w-5 h-5" />}
            </div>
            <div>
              <div className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                {copiedLink ? 'Link Copied to Clipboard!' : 'Shareable URL Link'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Compact encoded document inside URL hash. No server needed.
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
