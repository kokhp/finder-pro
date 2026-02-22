import { File, FileAudio, FileCode, FileText, FileVideo, Folder, Image as ImageIcon } from 'lucide-react';

interface FileIconProps {
  mimeType?: string | null;
  entryType: 'file' | 'folder';
  size?: number | null;
  className?: string;
}

export function FileIcon({ mimeType, entryType, className }: FileIconProps) {
  if (entryType === 'folder') {
    return <Folder className={className ? className : 'h-5 w-5 text-amber-500'} />;
  }

  const type = mimeType || '';
  if (type.startsWith('image/')) return <ImageIcon className={className ? className : 'h-5 w-5 text-indigo-500'} />;
  if (type.startsWith('video/')) return <FileVideo className={className ? className : 'h-5 w-5 text-purple-500'} />;
  if (type.startsWith('audio/')) return <FileAudio className={className ? className : 'h-5 w-5 text-emerald-500'} />;
  if (type.startsWith('text/') || type.includes('json') || type.includes('xml')) {
    return <FileText className={className ? className : 'h-5 w-5 text-blue-500'} />;
  }
  if (type.includes('javascript') || type.includes('typescript') || type.includes('x-') || type.includes('code')) {
    return <FileCode className={className ? className : 'h-5 w-5 text-sky-500'} />;
  }
  return <File className={className ? className : 'h-5 w-5 text-gray-500'} />;
}
