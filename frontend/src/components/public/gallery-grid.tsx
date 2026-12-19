'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { ImageOff, Play, Video } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { localized } from '@/lib/utils';
import type { GalleryItem } from '@/types/api';

interface GalleryGridProps {
  items: GalleryItem[];
  locale: string;
  labels: { all: string; photos: string; videos: string; empty: string; categories: Record<string, string> };
}

function youtubeThumbnail(id: string): string {
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

export function GalleryGrid({ items, locale, labels }: GalleryGridProps) {
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all');
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  const filtered = useMemo(
    () => (filter === 'all' ? items : items.filter((item) => item.type === filter)),
    [items, filter],
  );
  const categories = Array.from(new Set(items.map((item) => item.category)));

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-lg border border-dashed border-gold/35 px-6 py-16 text-center">
        <ImageOff className="mb-3 h-8 w-8 text-gold/70" />
        <p className="text-sm text-muted-foreground">{labels.empty}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={filter} onValueChange={(value) => setFilter(value as typeof filter)}>
          <TabsList>
            <TabsTrigger value="all">{labels.all}</TabsTrigger>
            <TabsTrigger value="image">{labels.photos}</TabsTrigger>
            <TabsTrigger value="video">{labels.videos}</TabsTrigger>
          </TabsList>
        </Tabs>
        {categories.length > 1 ? (
          <p className="text-xs text-muted-foreground">
            {categories.map((category) => labels.categories[category] ?? category).join(' · ')}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {filtered.map((item) => {
          const thumb = item.thumbnail?.url ?? (item.youtubeId ? youtubeThumbnail(item.youtubeId) : item.media.url);
          return (
            <button
              key={item._id}
              type="button"
              onClick={() => setSelected(item)}
              className="group relative aspect-square overflow-hidden rounded-md border bg-surface text-left focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={localized(item.title, locale)}
            >
              {item.type === 'image' ? (
                <Image
                  src={thumb}
                  alt={localized(item.title, locale)}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  loading="lazy"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface to-secondary/60">
                  {/* Video thumbnails are external; fall back to an ornamental tile. */}
                  <Video className="h-8 w-8 text-gold/60" />
                </span>
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition group-hover:opacity-100">
                {item.type === 'video' ? <Play className="h-8 w-8 fill-white text-white" /> : null}
              </span>
              <span className="absolute inset-x-0 bottom-0 line-clamp-1 bg-gradient-to-t from-black/70 to-transparent p-2 text-xs text-white">
                {localized(item.title, locale)}
              </span>
            </button>
          );
        })}
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-3xl p-2 sm:p-4">
          <DialogTitle className="px-2 pt-2 font-serif text-lg">
            {selected ? localized(selected.title, locale) : ''}
          </DialogTitle>
          {selected ? (
            selected.type === 'video' ? (
              selected.youtubeId ? (
                <div className="aspect-video w-full overflow-hidden rounded-md bg-black">
                  <iframe
                    src={`https://www.youtube.com/embed/${selected.youtubeId}`}
                    title={localized(selected.title, locale)}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full"
                    loading="lazy"
                  />
                </div>
              ) : (
                <video src={selected.media.url} controls className="w-full rounded-md" />
              )
            ) : (
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-surface">
                <Image
                  src={selected.media.url}
                  alt={localized(selected.title, locale)}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              </div>
            )
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
