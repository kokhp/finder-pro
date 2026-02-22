'use client';

import { useMemo, useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FileEntry } from '@/types/file';
import { batchRename } from '@/app/app/actions';

interface BatchRenameDialogProps {
  open: boolean;
  onClose: () => void;
  entries: FileEntry[];
}

type Mode = 'find' | 'prefix' | 'sequence';

function splitFileName(name: string): { base: string; ext: string } {
  const lastDot = name.lastIndexOf('.');
  if (lastDot <= 0) return { base: name, ext: '' };
  return { base: name.slice(0, lastDot), ext: name.slice(lastDot) };
}

export function BatchRenameDialog({ open, onClose, entries }: BatchRenameDialogProps) {
  const [mode, setMode] = useState<Mode>('find');
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');
  const [seqPrefix, setSeqPrefix] = useState('File');
  const [seqStart, setSeqStart] = useState(1);
  const [seqPadding, setSeqPadding] = useState(2);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const preview = useMemo(() => {
    return entries.map((entry, index) => {
      const { base, ext } = splitFileName(entry.name);
      if (mode === 'find') {
        return {
          id: entry.id,
          oldName: entry.name,
          newName: entry.name.replace(findText, replaceText),
        };
      }
      if (mode === 'prefix') {
        return {
          id: entry.id,
          oldName: entry.name,
          newName: `${prefix}${entry.name}${suffix}`,
        };
      }
      const number = String(seqStart + index).padStart(seqPadding, '0');
      return {
        id: entry.id,
        oldName: entry.name,
        newName: `${seqPrefix} ${number}${ext || ''}`,
      };
    });
  }, [entries, mode, findText, replaceText, prefix, suffix, seqPrefix, seqStart, seqPadding]);

  const handleApply = async () => {
    setError('');
    setLoading(true);
    try {
      await batchRename(preview.map((item) => ({ id: item.id, newName: item.newName })));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Batch rename failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Batch Rename" className="max-w-2xl">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={mode === 'find' ? 'primary' : 'secondary'} onClick={() => setMode('find')}>Find & Replace</Button>
          <Button size="sm" variant={mode === 'prefix' ? 'primary' : 'secondary'} onClick={() => setMode('prefix')}>Prefix/Suffix</Button>
          <Button size="sm" variant={mode === 'sequence' ? 'primary' : 'secondary'} onClick={() => setMode('sequence')}>Sequential</Button>
        </div>

        {mode === 'find' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Input placeholder="Find" value={findText} onChange={(e) => setFindText(e.target.value)} />
            <Input placeholder="Replace" value={replaceText} onChange={(e) => setReplaceText(e.target.value)} />
          </div>
        )}

        {mode === 'prefix' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Input placeholder="Prefix" value={prefix} onChange={(e) => setPrefix(e.target.value)} />
            <Input placeholder="Suffix" value={suffix} onChange={(e) => setSuffix(e.target.value)} />
          </div>
        )}

        {mode === 'sequence' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Input placeholder="Prefix" value={seqPrefix} onChange={(e) => setSeqPrefix(e.target.value)} />
            <Input type="number" placeholder="Start" value={seqStart} onChange={(e) => setSeqStart(Number(e.target.value))} />
            <Input type="number" placeholder="Padding" value={seqPadding} onChange={(e) => setSeqPadding(Number(e.target.value))} />
          </div>
        )}

        <div className="max-h-64 overflow-y-auto rounded-md border border-gray-200">
          {preview.map((item) => (
            <div key={item.id} className="flex items-center justify-between px-4 py-2 text-sm">
              <span className="truncate text-gray-600">{item.oldName}</span>
              <span className="truncate font-medium text-gray-900">{item.newName}</span>
            </div>
          ))}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleApply} disabled={loading}>Apply</Button>
        </div>
      </div>
    </Modal>
  );
}
