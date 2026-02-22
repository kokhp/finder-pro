'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createTag, deleteTag, listTags, updateTag } from '@/app/app/actions';
import { Tag } from '@/types/file';

const COLOR_PRESETS = ['#6B7280', '#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6'];

interface TagManagerProps {
  open: boolean;
  onClose: () => void;
}

export function TagManager({ open, onClose }: TagManagerProps) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { name: string; color: string }>>({});
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(COLOR_PRESETS[0]);
  const [error, setError] = useState('');

  const refresh = async () => {
    const list = await listTags();
    setTags(list);
    const nextDrafts: Record<string, { name: string; color: string }> = {};
    list.forEach((tag) => {
      nextDrafts[tag.id] = { name: tag.name, color: tag.color };
    });
    setDrafts(nextDrafts);
  };

  useEffect(() => {
    if (open) {
      setError('');
      refresh();
    }
  }, [open]);

  const handleSave = async (tagId: string) => {
    setError('');
    try {
      const draft = drafts[tagId];
      await updateTag(tagId, draft.name, draft.color);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update tag');
    }
  };

  const handleDelete = async (tagId: string) => {
    if (!confirm('Delete this tag?')) return;
    await deleteTag(tagId);
    refresh();
  };

  const handleCreate = async () => {
    setError('');
    try {
      await createTag(newName, newColor);
      setNewName('');
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create tag');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Manage Tags" className="max-w-2xl">
      <div className="space-y-4">
        <div className="space-y-3">
          {tags.map((tag) => (
            <div key={tag.id} className="flex flex-wrap items-center gap-2 rounded-md border border-gray-200 p-3">
              <Input
                value={drafts[tag.id]?.name || ''}
                onChange={(e) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [tag.id]: { ...prev[tag.id], name: e.target.value },
                  }))
                }
                className="flex-1"
              />
              <div className="flex items-center gap-1">
                {COLOR_PRESETS.map((color) => (
                  <button
                    key={color}
                    onClick={() =>
                      setDrafts((prev) => ({
                        ...prev,
                        [tag.id]: { ...prev[tag.id], color },
                      }))
                    }
                    className="h-6 w-6 rounded-full border"
                    style={{ backgroundColor: color, borderColor: drafts[tag.id]?.color === color ? '#111827' : '#E5E7EB' }}
                  />
                ))}
              </div>
              <Button size="sm" onClick={() => handleSave(tag.id)}>Save</Button>
              <Button size="sm" variant="secondary" onClick={() => handleDelete(tag.id)}>Delete</Button>
            </div>
          ))}
        </div>

        <div className="rounded-md border border-gray-200 p-3 space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Create new tag</h3>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tag name"
              className="flex-1"
            />
            <div className="flex items-center gap-1">
              {COLOR_PRESETS.map((color) => (
                <button
                  key={color}
                  onClick={() => setNewColor(color)}
                  className="h-6 w-6 rounded-full border"
                  style={{ backgroundColor: color, borderColor: newColor === color ? '#111827' : '#E5E7EB' }}
                />
              ))}
            </div>
            <Button onClick={handleCreate}>Add</Button>
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </Modal>
  );
}
