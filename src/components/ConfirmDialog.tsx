import React from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'تأكيد',
  cancelLabel = 'إلغاء',
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/60 p-4 font-arabic"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md bg-[#F5F3EE] border border-[#171717]/20 p-6 md:p-8 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h3
            id="confirm-dialog-title"
            className="text-xl font-semibold text-[#171717]"
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 text-[#6E6C66] hover:text-[#171717] transition-colors cursor-pointer"
            aria-label="إغلاق نافذة التأكيد"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-[#6E6C66] leading-relaxed mb-6">{description}</p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-xs font-medium border border-[#171717]/20 text-[#171717] hover:bg-[#ECE8DF] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 text-xs font-medium text-[#F5F3EE] transition-colors cursor-pointer disabled:opacity-50 ${
              danger
                ? 'bg-[#6B272B] hover:bg-[#521D20]'
                : 'bg-[#171717] hover:bg-[#333333]'
            }`}
          >
            {loading ? 'جارٍ التنفيذ...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
