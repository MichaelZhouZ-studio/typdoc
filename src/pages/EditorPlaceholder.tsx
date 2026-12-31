import { useState } from 'react';
import { zhCN } from '../i18n/zh-CN';
import { formatZihaoLabel } from '../services/defaults';
import type { DocumentFile, Settings } from '../services/types';

interface EditorPlaceholderProps {
  doc: DocumentFile;
  settings: Settings;
  onSave: (content: string) => void;
  onBack: () => void;
}

export function EditorPlaceholder({ doc, settings, onSave, onBack }: EditorPlaceholderProps) {
  const [content, setContent] = useState(doc.content);
  const [copied, setCopied] = useState(false);

  return (
    <div>
      <div className="editor-bar">
        <div>
          <h1 className="editor-title">{doc.name}</h1>
          <div className="editor-meta">{doc.path}</div>
        </div>
        <div className="editor-actions">
          <button type="button" className="btn" onClick={onBack}>{zhCN.editor.back}</button>
          <button
            type="button"
            className="btn"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(content);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? zhCN.editor.copied : zhCN.editor.copySource}
          </button>
          <button type="button" className="btn primary" onClick={() => onSave(content)}>
            {zhCN.editor.save}
          </button>
        </div>
      </div>

      <div className="banner">{zhCN.editor.placeholderBanner}</div>
      <div className="source-label">{zhCN.editor.sourceLabel}</div>
      <textarea
        className="source-area"
        value={content}
        spellCheck={false}
        onChange={(e) => setContent(e.target.value)}
      />

      {settings.showStatusBar && (
        <div className="status-bar">
          <span>{zhCN.editor.statusReady}</span>
          <span>{zhCN.editor.currentFont}：{settings.defaultFont}</span>
          <span>{zhCN.editor.currentSize}：{formatZihaoLabel(settings.defaultFontSizeArg)}</span>
          <span>{zhCN.editor.zoom}：{settings.canvasZoom}%</span>
          <span>纸张：{settings.paper.toUpperCase()}</span>
          <span>格式：{doc.format.toUpperCase()}</span>
        </div>
      )}
    </div>
  );
}
