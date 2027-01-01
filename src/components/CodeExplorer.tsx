import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Info } from 'lucide-react';
import { GeneratedFile } from '../types';
import { triggerDownload } from '../utils/zip';

interface CodeExplorerProps {
  files: GeneratedFile[];
  onCopySuccess: (label: string) => void;
  onDownloadBundle: () => void;
}

export function CodeExplorer({
  files,
  onCopySuccess,
  onDownloadBundle,
}: CodeExplorerProps) {
  const [activeFileId, setActiveFileId] = useState<string>(files[0]?.id ?? 'main-tab-screen');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile = useMemo(
    () => files.find((file) => file.id === activeFileId) ?? files[0],
    [files, activeFileId]
  );

  if (!activeFile) return null;

  const lines = activeFile.content.replace(/\n$/, '').split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedId(activeFile.id);
      onCopySuccess(`Copied ${activeFile.filename}`);
      window.setTimeout(() => setCopiedId((curr) => (curr === activeFile.id ? null : curr)), 1800);
    } catch {
      onCopySuccess('Copy unavailable in this browser context');
    }
  };

  const handleDownloadSingle = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, activeFile.filename);
    onCopySuccess(`Downloaded ${activeFile.filename}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            GitHub-Ready Android Project
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Includes root Gradle config, GitHub Actions APK workflow, companion phone activity,
            launcher icon, and Android Auto TabTemplate screens—ready to push and build.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadBundle}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download GitHub Project (.zip)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[270px_minmax(0,1fr)] items-start">
        {/* File selector list */}
        <nav
          aria-label="Generated Android project files"
          className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden"
        >
          {files.map((file) => {
            const isActive = file.id === activeFile.id;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => setActiveFileId(file.id)}
                className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <FileCode2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isActive ? 'text-blue-400' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-xs font-medium truncate">{file.filename}</div>
                  <div
                    className={`mt-0.5 font-mono text-[11px] truncate ${
                      isActive ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {file.projectPath}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Active code pane */}
        <div className="min-w-0 space-y-4">
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D1117]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#21262D] bg-[#161B22] px-4 py-3">
              <div className="min-w-0 flex items-center gap-2 text-xs">
                <span className="font-mono font-medium text-[#E6EDF3] truncate">
                  {activeFile.projectPath}
                </span>
                <span aria-hidden="true" className="text-[#484F58]">·</span>
                <span className="font-mono text-[#8B949E] tabular-nums whitespace-nowrap">
                  {lines.length} lines
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadSingle}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#30363D] bg-[#21262D] px-3 py-1.5 text-xs font-medium text-[#E6EDF3] hover:bg-[#30363D] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-500"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Save File
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-400"
                >
                  {copiedId === activeFile.id ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto p-4">
              <pre className="font-mono text-[12.5px] leading-6 text-[#E6EDF3]">
                {lines.map((line, index) => (
                  <div key={index} className="flex">
                    <span
                      aria-hidden="true"
                      className="mr-4 w-8 shrink-0 select-none text-right tabular-nums text-[#484F58]"
                    >
                      {index + 1}
                    </span>
                    <code className="whitespace-pre">
                      {renderHighlightedLine(line, activeFile.language)}
                    </code>
                  </div>
                ))}
              </pre>
            </div>
          </div>

          {/* Implementation rationale note */}
          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
            <div className="space-y-0.5 text-xs leading-relaxed text-slate-600">
              <span className="font-medium text-slate-900">Why this file is written this way: </span>
              {activeFile.note}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Safe React-based lightweight syntax highlighting without dangerouslySetInnerHTML.
 */
function renderHighlightedLine(line: string, language: GeneratedFile['language']) {
  const trimmed = line.trimStart();

  if (language === 'kotlin' || language === 'gradle') {
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
      return <span className="text-[#8B949E]">{line}</span>;
    }

    const parts = line.split(/("[^"]*")/g);
    return parts.map((part, idx) => {
      if (part.startsWith('"') && part.endsWith('"')) {
        return (
          <span key={idx} className="text-[#A5D6FF]">
            {part}
          </span>
        );
      }

      const tokens = part.split(
        /\b(package|import|class|override|fun|val|var|private|object|when|else|if|return|try|catch|const|companion|plugins|android|defaultConfig|compileOptions|kotlinOptions|dependencies|implementation|testImplementation|true|false|null)\b/g
      );
      return tokens.map((tok, tIdx) => {
        if (
          /^(package|import|class|override|fun|val|var|private|object|when|else|if|return|try|catch|const|companion|plugins|android|defaultConfig|compileOptions|kotlinOptions|dependencies|implementation|testImplementation|true|false|null)$/.test(
            tok
          )
        ) {
          return (
            <span key={`${idx}-${tIdx}`} className="text-[#FF7B72]">
              {tok}
            </span>
          );
        }
        return <span key={`${idx}-${tIdx}`}>{tok}</span>;
      });
    });
  }

  if (language === 'xml') {
    if (trimmed.startsWith('<!--')) {
      return <span className="text-[#8B949E]">{line}</span>;
    }
    const parts = line.split(/("[^"]*")/g);
    return parts.map((part, idx) => {
      if (part.startsWith('"') && part.endsWith('"')) {
        return (
          <span key={idx} className="text-[#A5D6FF]">
            {part}
          </span>
        );
      }
      return (
        <span key={idx} className="text-[#7EE787]">
          {part}
        </span>
      );
    });
  }

  if (language === 'yaml') {
    if (trimmed.startsWith('#')) {
      return <span className="text-[#8B949E]">{line}</span>;
    }
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && !trimmed.startsWith('- ')) {
      return (
        <>
          <span className="text-[#7EE787]">{line.slice(0, colonIdx)}</span>
          <span className="text-[#8B949E]">:</span>
          <span className="text-[#A5D6FF]">{line.slice(colonIdx + 1)}</span>
        </>
      );
    }
    return <span>{line}</span>;
  }

  if (language === 'properties') {
    if (trimmed.startsWith('#')) {
      return <span className="text-[#8B949E]">{line}</span>;
    }
    const eqIdx = line.indexOf('=');
    if (eqIdx > 0) {
      return (
        <>
          <span className="text-[#79C0FF]">{line.slice(0, eqIdx)}</span>
          <span className="text-[#8B949E]">=</span>
          <span className="text-[#A5D6FF]">{line.slice(eqIdx + 1)}</span>
        </>
      );
    }
    return <span>{line}</span>;
  }

  if (language === 'markdown') {
    if (trimmed.startsWith('#')) {
      return <span className="font-semibold text-[#79C0FF]">{line}</span>;
    }
    return <span>{line}</span>;
  }

  return line;
}
