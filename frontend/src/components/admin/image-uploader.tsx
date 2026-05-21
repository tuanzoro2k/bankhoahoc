"use client";

import { useRef, useState } from "react";
import { uploadFile } from "@/lib/api-client";
import type { UploadResponse } from "@/lib/types";
import { useToast } from "./toast";

export function ImageUploader({
  endpoint,
  value,
  onChange,
  label = "Tải ảnh",
  maxMb = 5,
}: {
  endpoint: string;
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  maxMb?: number;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [uploading, setUploading] = useState(false);

  async function pick(file: File) {
    if (file.size > maxMb * 1024 * 1024) {
      toast.error(`File quá lớn (max ${maxMb}MB)`);
      return;
    }
    setUploading(true);
    try {
      const res = await uploadFile<UploadResponse>(endpoint, file);
      onChange(res.url);
      toast.success("Upload thành công");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload thất bại");
    } finally {
      setUploading(false);
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className="w-32 h-20 bg-zinc-100 dark:bg-zinc-800 rounded border border-zinc-200 dark:border-zinc-700 overflow-hidden">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-zinc-400">
              chưa có
            </div>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => ref.current?.click()}
            disabled={uploading}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 disabled:opacity-50"
          >
            {uploading ? "Đang tải…" : label}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="text-xs text-red-600 hover:underline text-left"
            >
              Xóa ảnh
            </button>
          )}
        </div>
      </div>
      <input
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void pick(f);
        }}
      />
    </div>
  );
}
