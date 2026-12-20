import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  FileText,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  User
} from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';

function CodeBlock({ children, className }) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();
  const match = /language-([\w+#-]+)/.exec(className || '');
  const language = match ? match[1] : 'code';

  const extractText = (node) => {
    if (typeof node === 'string') return node;
    if (Array.isArray(node)) return node.map(extractText).join('');
    if (node?.props?.children) return extractText(node.props.children);
    return '';
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(extractText(children).replace(/\n$/, ''));
      setCopied(true);
      showToast('Code copied to clipboard', 'success', 1800);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Unable to copy code', 'error');
    }
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-zinc-200 dark:border-white/10 shadow-md bg-[#0d1017]">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-zinc-900/95 border-b border-white/[0.07] text-[11px] text-zinc-400">
        <span className="font-mono uppercase tracking-wider">{language}</span>
        <button
          onClick={handleCopyCode}
          className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className={className}>
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

export function MessageBubble({
  message,
  isStreaming,
  isLastAssistant,
  onRegenerate,
  onFeedback
}) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();
  const isUser = message.role === 'user';

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content || '');
      setCopied(true);
      showToast('Response copied to clipboard', 'success', 1800);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Failed to copy response', 'error');
    }
  };

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="flex justify-end gap-3"
      >
        <div className="max-w-[85%] sm:max-w-[75%] space-y-2">
          {message.attachments?.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {message.attachments.map((att, idx) =>
                att.kind === 'image' && att.dataUrl ? (
                  <img
                    key={`${att.name}_${idx}`}
                    src={att.dataUrl}
                    alt={att.name}
                    className="max-h-48 rounded-2xl border border-zinc-200 dark:border-white/10 object-cover shadow-md"
                  />
                ) : (
                  <div
                    key={`${att.name}_${idx}`}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-200 dark:bg-white/10 text-xs font-medium text-zinc-800 dark:text-zinc-200"
                  >
                    <FileText className="w-3.5 h-3.5 text-blue-400" />
                    <span className="truncate max-w-[180px]">{att.name}</span>
                  </div>
                )
              )}
            </div>
          )}

          {message.content && (
            <div className="px-4 py-3 rounded-2xl rounded-tr-sm bg-gradient-to-br from-emerald-600/90 via-blue-600/90 to-indigo-600/90 text-white text-sm sm:text-[15px] leading-relaxed shadow-lg shadow-blue-500/10 whitespace-pre-wrap break-words">
              {message.content}
            </div>
          )}
        </div>

        <div className="w-8 h-8 rounded-xl bg-zinc-200 dark:bg-white/10 flex items-center justify-center shrink-0 mt-0.5 text-zinc-700 dark:text-zinc-200">
          <User className="w-4 h-4" />
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="flex items-start gap-3 group"
    >
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 via-blue-500 to-violet-500 p-[1px] shrink-0 mt-0.5 shadow-md shadow-emerald-500/15">
        <div className="w-full h-full rounded-[11px] bg-zinc-950 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-emerald-400" />
        </div>
      </div>

      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-semibold text-zinc-800 dark:text-zinc-200">SNOWFIES AI</span>
          {message.model && (
            <span className="px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.06] text-[10px] font-mono">
              {message.model}
            </span>
          )}
        </div>

        <div className="text-sm sm:text-[15px] text-zinc-800 dark:text-zinc-100 snowfies-markdown">
          {!message.content && isStreaming ? (
            <div className="flex items-center gap-2 py-2 text-zinc-500 dark:text-zinc-400 text-sm">
              <span className="flex gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:-0.3s]" />
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.15s]" />
                <span className="w-2 h-2 rounded-full bg-violet-400 animate-bounce" />
              </span>
              <span>Thinking with Gemini...</span>
            </div>
          ) : (
            <>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                  pre({ children }) {
                    const child = React.Children.toArray(children)[0];
                    const codeClass = child?.props?.className || '';
                    return <CodeBlock className={codeClass}>{child?.props?.children || children}</CodeBlock>;
                  }
                }}
              >
                {message.content || ''}
              </ReactMarkdown>
              {isStreaming && <span className="streaming-cursor" />}
            </>
          )}
        </div>

        {/* Action Toolbar */}
        {!isStreaming && message.content && (
          <div className="flex items-center gap-1 pt-1">
            <button
              onClick={handleCopyMessage}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] transition cursor-pointer"
              title="Copy response"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            {isLastAssistant && onRegenerate && (
              <button
                onClick={() => onRegenerate(message.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] transition cursor-pointer"
                title="Regenerate response"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Regenerate</span>
              </button>
            )}

            {onFeedback && (
              <>
                <button
                  onClick={() =>
                    onFeedback(message.id, message.feedback === 'up' ? null : 'up')
                  }
                  className={`p-1.5 rounded-lg transition cursor-pointer ${
                    message.feedback === 'up'
                      ? 'text-emerald-400 bg-emerald-500/15'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/[0.06]'
                  }`}
                  title="Helpful"
                  aria-label="Thumbs up"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() =>
                    onFeedback(message.id, message.feedback === 'down' ? null : 'down')
                  }
                  className={`p-1.5 rounded-lg transition cursor-pointer ${
                    message.feedback === 'down'
                      ? 'text-rose-400 bg-rose-500/15'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/[0.06]'
                  }`}
                  title="Not helpful"
                  aria-label="Thumbs down"
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
