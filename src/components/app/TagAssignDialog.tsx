'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { listTags, tagEntry, untagEntry, getEntry } from '@/app/app/actions';
import { Tag } from '@/types/file';
import { TagManager } from './TagManager';

interface TagAssignDialogProps {
  open: boolean;
  onClose: () => void;
  entryIds: string[];
  currentTags: Tag[];
}

export function TagAssignDialog({ open, onClose, entryIds }: TagAssignDialogProps) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [tagState, setTagState] = useState<Record<string, 'checked' | 'indeterminate' | 'unchecked'>>({});
  const [showManager, setShowManager] = useState(false);

  const refresh = async () => {
    const [tagList, entries] = await Promise.all([
      listTags(),
      Promise.all(entryIds.map((id) => getEntry(id))),
    ]);

    const counts: Record<string, number> = {};
    entries.forEach((entry) => {
      if (!entry?.tags) return;
      entry.tags.forEach((tag) => {
        counts[tag.id] = (counts[tag.id] || 0) + 1;
      });
    });

    const state: Record<string, 'checked' | 'indeterminate' | 'unchecked'> = {};
    tagList.forEach((tag) => {
      const count = counts[tag.id] || 0;
      if (count === entryIds.length) state[tag.id] = 'checked';
      else if (count > 0) state[tag.id] = 'indeterminate';
      else state[tag.id] = 'unchecked';
    });

    setTags(tagList);
    setTagState(state);
  };

  useEffect(() => {
    if (open) {
      refresh();
    }
  }, [open]);

  const toggle = async (tagId: string) => {
    const state = tagState[tagId];
    if (state === 'checked') {
      await Promise.all(entryIds.map((id) => untagEntry(id, tagId)));
    } else {
      await Promise.all(entryIds.map((id) => tagEntry(id, tagId)));
    }
    refresh();
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title="Assign Tags" className="max-w-lg">
        <div className="space-y-4">
          <div className="space-y-2">
            {tags.map((tag) => (
              <label key={tag.id} className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={tagState[tag.id] === 'checked'}
                  ref={(el) => {
                    if (el) el.indeterminate = tagState[tag.id] === 'indeterminate';
                  }}
                  onChange={() => toggle(tag.id)}
                  className="h-4 w-4"
                />
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tag.color }} />
                {tag.name}
              </label>
            ))}
          </div>
          <div className="flex justify-between">
            <Button variant="secondary" onClick={() => setShowManager(true)}>Manage Tags</Button>
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      </Modal>
      <TagManager open={showManager} onClose={() => { setShowManager(false); refresh(); }} />
    </>
  );
}
