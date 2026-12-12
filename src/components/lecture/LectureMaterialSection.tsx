"use client";

import { useRef } from "react";
import { toast } from "sonner";
import Download from "@/assets/svg/Download";
import Delete from "@/assets/svg/Delete";
import Plus from "@/assets/svg/Plus";
import {
  LECTURE_MATERIAL_EXTENSIONS,
  LECTURE_MATERIAL_MAX_BYTES,
  LECTURE_MATERIAL_MAX_COUNT,
} from "@/constants/lecture";
import type { LectureMaterial } from "@/entities/lecture";

interface LectureMaterialSectionProps {
  materials: LectureMaterial[];
  /** 연사만 올릴 수 있습니다. */
  canUpload?: boolean;
  onUpload?: (file: File) => void;
  isUploading?: boolean;
  onDownload: (material: LectureMaterial) => void;
  downloadingId?: number | null;
  /** 넘기면 삭제 버튼을 보여 줍니다(연사·학생회). 확인 창은 부르는 쪽이 띄웁니다. */
  onDelete?: (material: LectureMaterial) => void;
  deletingId?: number | null;
}

const ACCEPT = LECTURE_MATERIAL_EXTENSIONS.map((ext) => `.${ext}`).join(",");

const getExtension = (name: string) =>
  name.includes(".") ? (name.split(".").pop() ?? "").toLowerCase() : "";

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)}MB`
    : `${Math.max(1, Math.round(bytes / 1024))}KB`;

/** 서버도 같은 규칙으로 막지만, 50MB를 다 올린 뒤에 거절당하지 않게 미리 걸러 냅니다. */
const getUploadError = (file: File, count: number) => {
  const extension = getExtension(file.name);
  if (
    !LECTURE_MATERIAL_EXTENSIONS.some((allowed) => allowed === extension)
  ) {
    return "PPT(.ppt, .pptx) 또는 PDF 파일만 올릴 수 있습니다.";
  }
  if (file.size > LECTURE_MATERIAL_MAX_BYTES) {
    return "파일은 50MB 이하만 올릴 수 있습니다.";
  }
  if (count >= LECTURE_MATERIAL_MAX_COUNT) {
    return `자료는 강연당 ${LECTURE_MATERIAL_MAX_COUNT}개까지 올릴 수 있습니다.`;
  }
  return null;
};

export default function LectureMaterialSection({
  materials,
  canUpload = false,
  onUpload,
  isUploading = false,
  onDownload,
  downloadingId = null,
  onDelete,
  deletingId = null,
}: LectureMaterialSectionProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isFull = materials.length >= LECTURE_MATERIAL_MAX_COUNT;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // 같은 파일을 다시 골라도 change가 일어나도록 비웁니다.
    event.target.value = "";
    if (!file || !onUpload) return;

    const error = getUploadError(file, materials.length);
    if (error) {
      toast.error(error);
      return;
    }
    onUpload(file);
  };

  return (
    <section className="mt-16">
      <div className="flex items-end justify-between gap-4">
        <div className="flex items-baseline gap-2">
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-gray-900">
            강연 자료
          </h2>
          {canUpload && (
            <span className="tnum text-sm text-gray-500">
              {materials.length}/{LECTURE_MATERIAL_MAX_COUNT}
            </span>
          )}
        </div>
        {canUpload && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              disabled={isUploading || isFull}
              onClick={() => inputRef.current?.click()}
              className="focusable flex cursor-pointer items-center gap-1.5 rounded-xl bg-surface px-3.5 py-2 text-sm font-semibold text-gray-900 shadow-e1 transition-shadow hover:shadow-e2 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:shadow-e1"
            >
              <Plus />
              {isUploading ? "올리는 중" : "자료 올리기"}
            </button>
          </>
        )}
      </div>
      {canUpload && (
        <p className="mt-2 text-xs text-gray-500">
          PPT(.ppt, .pptx)·PDF 파일을 50MB까지, {LECTURE_MATERIAL_MAX_COUNT}
          개까지 올릴 수 있습니다.
        </p>
      )}

      {materials.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-surface py-10 text-center text-sm text-gray-500 shadow-e1">
          아직 올린 자료가 없습니다.
        </p>
      ) : (
        <ul className="mt-5 flex flex-col gap-2">
          {materials.map((material) => (
            <li
              key={material.materialId}
              className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3.5 shadow-e1"
            >
              <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded-lg bg-main-soft text-[11px] font-bold text-main-strong">
                {getExtension(material.originalName).toUpperCase() || "FILE"}
              </span>
              <div className="flex min-w-0 flex-col">
                <span
                  title={material.originalName}
                  className="truncate text-sm font-semibold text-gray-900"
                >
                  {material.originalName}
                </span>
                <span className="tnum text-xs text-gray-500">
                  {formatSize(material.size)}
                </span>
              </div>
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={downloadingId === material.materialId}
                  onClick={() => onDownload(material)}
                  className="focusable flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  <Download />
                  {downloadingId === material.materialId ? "받는 중" : "받기"}
                </button>
                {onDelete && (
                  <button
                    type="button"
                    aria-label={`${material.originalName} 삭제`}
                    disabled={deletingId === material.materialId}
                    onClick={() => onDelete(material)}
                    className="focusable cursor-pointer rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-error-soft hover:text-error disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <Delete />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
