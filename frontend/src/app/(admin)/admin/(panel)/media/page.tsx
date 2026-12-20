'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Copy, ImageIcon, Loader2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { API_URL, getAccessToken } from '@/lib/api';
import { useAdminI18n } from '@/lib/admin-i18n';

interface MediaRow {
  _id: string;
  title?: { en?: string };
  type: 'image' | 'video';
  media?: { url?: string };
  createdAt?: string;
}

interface UploadResult {
  url: string;
  publicId?: string;
  resourceType?: string;
}

export default function AdminMediaPage() {
  const { tr } = useAdminI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [recent, setRecent] = useState<MediaRow[] | null>(null);

  const loadRecent = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/gallery/admin/all?limit=12`, {
        headers: { Authorization: `Bearer ${getAccessToken() ?? ''}` },
        credentials: 'include',
      });
      const json = (await res.json()) as { data?: MediaRow[] };
      setRecent(json.data ?? []);
    } catch {
      setRecent([]);
    }
  }, []);

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  async function upload() {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      toast.error('Choose a file first');
      return;
    }
    setUploading(true);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const token = getAccessToken();
      const res = await fetch(`${API_URL}/uploads`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
        credentials: 'include',
      });
      const json = (await res.json()) as { success: boolean; data?: UploadResult; error?: { message?: string } };
      if (!res.ok || !json.success || !json.data) throw new Error(json.error?.message ?? 'Upload failed');
      setResult(json.data);
      toast.success('File uploaded');
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold sm:text-3xl">{tr('Media Library')}</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Upload images and videos. Cloudinary is used when configured; otherwise files are stored locally in development only.
      </p>

      <div className="mt-5 rounded-lg border border-dashed border-gold/40 bg-card p-6">
        <div className="flex flex-col items-center justify-center gap-3 text-center">
          <UploadCloud className="h-8 w-8 text-gold/70" />
          <p className="text-sm">JPEG, PNG, WebP, AVIF, MP4 or WebM · max 8 MB</p>
          <Input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" className="max-w-sm" />
          <Button onClick={() => void upload()} disabled={uploading}>
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />} Upload
          </Button>
        </div>

        {result ? (
          <div className="mt-5 rounded-md border bg-surface/60 p-4">
            <p className="text-xs font-medium">Uploaded URL</p>
            <div className="mt-1.5 flex items-center gap-2">
              <Input readOnly value={result.url} className="font-mono text-xs" />
              <Button
                variant="outline"
                size="icon"
                onClick={async () => {
                  await navigator.clipboard.writeText(result.url);
                  toast.success('URL copied');
                }}
                aria-label="Copy URL"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            {result.resourceType === 'image' ? (
              <div className="relative mt-3 h-40 w-full max-w-xs overflow-hidden rounded-md border">
                <Image src={result.url} alt="Uploaded media" fill sizes="320px" className="object-cover" unoptimized />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <h2 className="mt-8 font-serif text-xl font-semibold">Recent gallery media</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {recent === null
          ? Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="aspect-square" />)
          : recent.length === 0
            ? (
                <p className="col-span-full rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                  No gallery media yet.
                </p>
              )
            : recent.map((item) => (
                <div key={item._id} className="overflow-hidden rounded-md border bg-card">
                  <div className="relative aspect-square bg-surface">
                    {item.type === 'image' && item.media?.url ? (
                      <Image src={item.media.url} alt={item.title?.en ?? ''} fill sizes="150px" className="object-cover" unoptimized />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ImageIcon className="h-6 w-6 text-gold/50" />
                      </div>
                    )}
                  </div>
                  <p className="truncate p-2 text-[10px] text-muted-foreground">{item.title?.en ?? item._id}</p>
                </div>
              ))}
      </div>
    </div>
  );
}
