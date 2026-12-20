import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Eraser,
  FileText,
  ImagePlus,
  Loader2,
  Paperclip,
  Square,
  X
} from 'lucide-react';
import { useChat } from '../context/ChatContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const TEXT_EXTENSIONS = new Set([
  'txt', 'md', 'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'hpp',
  'html', 'css', 'scss', 'json', 'yaml', 'yml', 'xml', 'csv', 'sql', 'sh', 'env', 'log'
]);

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsText(file);
  });
}

export function ChatInput({ inputRef }) {
  const { enterToSend, isGenerating, sendMessage, stopGenerating } = useChat();
  const { showToast } = useToast();

  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  // Auto-resize textarea smoothly up to ~200px
  useEffect(() => {
    const el = inputRef?.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text, inputRef]);

  const processFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const remainingSlots = 5 - attachments.length;
    if (remainingSlots <= 0) {
      showToast('Maximum 5 attachments per message', 'error');
      return;
    }

    const nextBatch = [];
    for (const file of files.slice(0, remainingSlots)) {
      if (file.size > MAX_FILE_SIZE) {
        showToast(`${file.name} exceeds 5 MB limit`, 'error');
        continue;
      }

      try {
        if (file.type.startsWith('image/')) {
          const dataUrl = await readFileAsDataUrl(file);
          nextBatch.push({
            name: file.name,
            mimeType: file.type,
            size: file.size,
            kind: 'image',
            dataUrl
          });
        } else if (file.type === 'application/pdf') {
          const dataUrl = await readFileAsDataUrl(file);
          nextBatch.push({
            name: file.name,
            mimeType: file.type,
            size: file.size,
            kind: 'file',
            dataUrl
          });
        } else {
          const ext = file.name.split('.').pop()?.toLowerCase() || '';
          const isText = file.type.startsWith('text/') || TEXT_EXTENSIONS.has(ext);
          if (!isText) {
            showToast(`Unsupported format for ${file.name}. Use images, PDF, or text/code files.`, 'error');
            continue;
          }
          const textContent = await readFileAsText(file);
          nextBatch.push({
            name: file.name,
            mimeType: file.type || 'text/plain',
            size: file.size,
            kind: 'text',
            textContent: String(textContent).slice(0, 120000)
          });
        }
      } catch (err) {
        showToast(err.message || `Could not attach ${file.name}`, 'error');
      }
    }

    if (nextBatch.length > 0) {
      setAttachments((prev) => [...prev, ...nextBatch]);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (isGenerating) return;
    if (!text.trim() && attachments.length === 0) return;

    const currentText = text;
    const currentAttachments = attachments;
    setText('');
    setAttachments([]);
    if (inputRef?.current) {
      inputRef.current.style.height = 'auto';
    }

    await sendMessage({ text: currentText, attachments: currentAttachments });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && enterToSend && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handlePaste = (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageFiles = items
      .filter((item) => item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter(Boolean);
    if (imageFiles.length > 0) {
      processFiles(imageFiles);
    }
  };

  const canSend = !isGenerating && (text.trim().length > 0 || attachments.length > 0);

  return (
    <div className="px-3 sm:px-6 pb-4 pt-2 shrink-0 bg-gradient-to-t from-[var(--bg-app)] via-[var(--bg-app)] to-transparent">
      <form
        onSubmit={handleSubmit}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          processFiles(e.dataTransfer.files);
        }}
        className={`max-w-3xl mx-auto rounded-2xl border backdrop-blur-2xl transition-all shadow-xl ${
          isDragging
            ? 'border-emerald-400 bg-emerald-500/10 ring-2 ring-emerald-400/30'
            : 'border-zinc-200 dark:border-white/[0.11] bg-white/90 dark:bg-[#131620]/90 focus-within:border-emerald-500/50 focus-within:ring-2 focus-within:ring-emerald-500/15'
        }`}
      >
        {/* Staged Attachments Preview */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-3.5 pt-3">
            {attachments.map((att, idx) => (
              <div
                key={`${att.name}_${idx}`}
                className="relative group flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/[0.06] p-1.5 pr-7 text-xs"
              >
                {att.kind === 'image' && att.dataUrl ? (
                  <img
                    src={att.dataUrl}
                    alt={att.name}
                    className="w-10 h-10 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center text-blue-400">
                    <FileText className="w-4 h-4" />
                  </div>
                )}
                <div className="max-w-[140px]">
                  <div className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                    {att.name}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {Math.max(1, Math.round(att.size / 1024))} KB
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute right-1.5 top-1.5 p-0.5 rounded-full bg-zinc-900/80 text-white hover:bg-rose-600 transition cursor-pointer"
                  aria-label={`Remove ${att.name}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Multiline Textarea */}
        <div className="px-4 pt-3 pb-1.5">
          <textarea
            ref={inputRef}
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder="Message SNOWFIES AI... (Paste images, attach code/files, or ask in English / Hinglish)"
            className="w-full resize-none bg-transparent text-sm sm:text-[15px] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none max-h-[200px] leading-relaxed"
          />
        </div>

        {/* Bottom Composer Controls */}
        <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
          <div className="flex items-center gap-1">
            {/* Hidden file inputs */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.md,.js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.h,.html,.css,.json,.csv,.sql,.pdf"
              className="hidden"
              onChange={(e) => {
                processFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={imageInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                processFiles(e.target.files);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-xl text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.08] transition cursor-pointer"
              title="Attach code, document, or PDF"
              aria-label="Attach file"
            >
              <Paperclip className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="p-2 rounded-xl text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.08] transition cursor-pointer"
              title="Upload image for AI vision"
              aria-label="Upload image"
            >
              <ImagePlus className="w-4 h-4" />
            </button>

            {(text.length > 0 || attachments.length > 0) && (
              <button
                type="button"
                onClick={() => {
                  setText('');
                  setAttachments([]);
                  inputRef?.current?.focus();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                title="Clear input"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-[11px] text-zinc-400 dark:text-zinc-500">
              {enterToSend ? 'Enter to send • Shift+Enter newline' : 'Click Send to submit'}
            </span>

            {isGenerating ? (
              <button
                type="button"
                onClick={stopGenerating}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/25 transition cursor-pointer"
                title="Stop generating"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSend}
                className={`p-2.5 rounded-xl transition flex items-center justify-center ${
                  canSend
                    ? 'bg-gradient-to-r from-emerald-500 via-blue-500 to-violet-500 text-white shadow-lg shadow-emerald-500/25 hover:brightness-110 cursor-pointer'
                    : 'bg-zinc-200 dark:bg-white/[0.08] text-zinc-400 dark:text-zinc-600 cursor-not-allowed'
                }`}
                title="Send message"
                aria-label="Send message"
              >
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      </form>

      <p className="text-center text-[11px] text-zinc-400 dark:text-zinc-500 mt-2">
        SNOWFIES AI uses your configured Google Gemini backend. Always double-check critical code & math.
      </p>
    </div>
  );
}
