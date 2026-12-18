import React, { useEffect, useLayoutEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, HelpCircle, X } from 'lucide-react';

export type TutorialTabId =
  | 'overview'
  | 'projects'
  | 'media'
  | 'homepage'
  | 'about'
  | 'categories'
  | 'settings';

export interface TutorialStep {
  id: string;
  target: string;
  tab?: TutorialTabId;
  title: string;
  description: string;
  tip: string;
}

export const CMS_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    target: 'sidebar-overview',
    tab: 'overview',
    title: 'مرحباً بك في لوحة التحكم',
    description:
      'من هنا يمكنك إدارة موقعك بالكامل دون أي خبرة تقنية. تعرض صفحة «نظرة عامة» ملخصاً سريعاً لعدد المشاريع المنشورة والمسودات مع أزرار وصول مباشر لأهم المهام.',
    tip: 'يمكنك إعادة فتح هذا الدليل في أي وقت عبر زر «دليل الاستخدام» في الأعلى.',
  },
  {
    id: 'new-project',
    target: 'btn-new-project',
    tab: 'overview',
    title: 'إضافة مشروع جديد بسرعة',
    description:
      'اضغط على «مشروع جديد» في أي وقت لإنشاء عمل جديد. يمكنك حفظه كـ «مسودة» أولاً لإكمال تفاصيله وصوره، ثم نشره على الموقع عندما يكون جاهزاً.',
    tip: 'المشاريع المحفوظة كمسودة لا تظهر للزوار حتى تضغط «نشر المشروع».',
  },
  {
    id: 'projects',
    target: 'sidebar-projects',
    tab: 'projects',
    title: 'إدارة المشاريع والترتيب',
    description:
      'هنا تظهر جميع أعمالك. يمكنك سحب المشروع أو استخدام أسهم الأعلى والأسفل لتغيير ترتيبه في الموقع، وتمييزه بنجمة (مميز)، أو نشره وإخفاؤه بضغطة واحدة.',
    tip: 'اضغط «تعديل وتخطيط» بجانب أي مشروع لفتح محرر التفاصيل وباني صفحات العرض.',
  },
  {
    id: 'media',
    target: 'sidebar-media',
    tab: 'media',
    title: 'مكتبة الوسائط وربط Google Drive',
    description:
      'ارفع الصور والفيديوهات (حتى 500 ميجابايت) مباشرة إلى مجلد مخصص في Google Drive. كما يمكنك ضبط قص الصور ونقطة التركيز دون تعديل الملف الأصلي.',
    tip: 'الأفضل دائماً رفع صورك هنا أولاً قبل اختيارها داخل المشاريع أو صفحة النبذة.',
  },
  {
    id: 'homepage',
    target: 'sidebar-homepage',
    tab: 'homepage',
    title: 'نصوص الصفحة الرئيسية',
    description:
      'عدّل العنوان الرئيسي، الفلسفة، عناوين الأقسام، قائمة الخدمات، وقسم التواصل. قسّمنا النموذج إلى تبويبات واضحة حتى تصل إلى القسم المطلوب دون تشتيت.',
    tip: 'لا تنسَ الضغط على زر «حفظ الرئيسية» بعد أي تعديل.',
  },
  {
    id: 'about',
    target: 'sidebar-about',
    tab: 'about',
    title: 'صفحة نبذة عني والخبرات',
    description:
      'حدّث صورتك الشخصية، سيرتك الذاتية، المهارات، الأدوات، قائمة العملاء، والخط الزمني لخبراتك المهنية بسهولة.',
    tip: 'يمكنك اختيار صورتك مباشرة من مكتبة الوسائط أو إدخال رابط صورة.',
  },
  {
    id: 'categories',
    target: 'sidebar-categories',
    tab: 'categories',
    title: 'التصنيفات وتنظيم الأعمال',
    description:
      'أضف التصنيفات التي تظهر كأزرار تصفية في معرض الأعمال (مثل الهوية البصرية، الطباعة، التغليف) ورتّبها بالأسهم.',
    tip: 'حذف تصنيف لا يحذف المشاريع المرتبطة به، بل يزيل الوسم فقط.',
  },
  {
    id: 'settings',
    target: 'sidebar-settings',
    tab: 'settings',
    title: 'الإعدادات، التواصل ومحركات البحث (SEO)',
    description:
      'قسّمنا هذه الصفحة إلى 3 تبويبات بسيطة: الهوية، التواصل والروابط، و«محركات البحث (SEO)» حيث تتحكم بعنوان الموقع، الوصف، الأيقونة (Favicon)، وصورة المشاركة.',
    tip: 'تظهر لك معاينة حية لشكل موقعك في نتائج بحث جوجل عند تعديل بيانات السيو.',
  },
  {
    id: 'public-site',
    target: 'btn-public-site',
    title: 'معاينة الموقع العام',
    description:
      'بعد حفظ تعديلاتك، اضغط هنا في أي وقت لفتح موقعك كما يراه الزوار والتأكد من الترتيب والصور والنصوص.',
    tip: 'أنت الآن جاهز! ابدأ بإضافة مشروعك الأول أو تحديث بيانات التواصل.',
  },
];

interface CmsTutorialOverlayProps {
  open: boolean;
  onClose: () => void;
  onChangeTab: (tab: TutorialTabId) => void;
}

interface RectState {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const CmsTutorialOverlay: React.FC<CmsTutorialOverlayProps> = ({
  open,
  onClose,
  onChangeTab,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectState | null>(null);

  const currentStep = CMS_TUTORIAL_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === CMS_TUTORIAL_STEPS.length - 1;

  useEffect(() => {
    if (!open) {
      setStepIndex(0);
      setTargetRect(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !currentStep?.tab) return;
    onChangeTab(currentStep.tab);
  }, [open, stepIndex, currentStep, onChangeTab]);

  useLayoutEffect(() => {
    if (!open || !currentStep) return;

    const measure = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${currentStep.target}"]`);
      if (!el) {
        setTargetRect(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      // Element may be hidden (e.g., desktop sidebar on mobile)
      if (rect.width === 0 || rect.height === 0) {
        setTargetRect(null);
        return;
      }
      setTargetRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
    };

    const el = document.querySelector<HTMLElement>(`[data-tour="${currentStep.target}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }

    const rafId = requestAnimationFrame(measure);
    const timeoutId = window.setTimeout(measure, 180);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, stepIndex, currentStep]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        // RTL: Left moves forward
        if (!isLast) setStepIndex((i) => i + 1);
      } else if (e.key === 'ArrowRight') {
        // RTL: Right moves backward
        if (!isFirst) setStepIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, isFirst, isLast, onClose]);

  if (!open || !currentStep) return null;

  const progressPercent = Math.round(((stepIndex + 1) / CMS_TUTORIAL_STEPS.length) * 100);
  const pad = 6;

  // Determine safe card position beside or below target on desktop; centered fallback on mobile
  const getCardStyle = (): React.CSSProperties => {
    if (!targetRect || typeof window === 'undefined' || window.innerWidth < 768) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }

    const cardWidth = 370;
    const cardHeight = 290;
    const margin = 20;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Prefer placing to the left of an RTL sidebar item
    const spaceLeft = targetRect.left - pad - margin;
    if (spaceLeft >= cardWidth) {
      const top = Math.min(Math.max(margin, targetRect.top - 12), vh - cardHeight - margin);
      return {
        top,
        left: targetRect.left - pad - margin - cardWidth,
      };
    }

    // Else place below the element if there's space
    const spaceBelow = vh - (targetRect.top + targetRect.height + pad + margin);
    if (spaceBelow >= cardHeight) {
      const left = Math.min(
        Math.max(margin, targetRect.left + targetRect.width / 2 - cardWidth / 2),
        vw - cardWidth - margin
      );
      return {
        top: targetRect.top + targetRect.height + pad + 14,
        left,
      };
    }

    // Else place to the right if there's space
    const spaceRight = vw - (targetRect.left + targetRect.width + pad + margin);
    if (spaceRight >= cardWidth) {
      const top = Math.min(Math.max(margin, targetRect.top - 12), vh - cardHeight - margin);
      return {
        top,
        left: targetRect.left + targetRect.width + pad + margin,
      };
    }

    return {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
    };
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[70] font-arabic"
      role="dialog"
      aria-modal="true"
      aria-label="دليل استخدام لوحة التحكم"
    >
      {/* Dim backdrop when no visible target */}
      {!targetRect && (
        <div
          className="fixed inset-0 bg-[#171717]/65 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Spotlight highlight frame */}
      {targetRect && (
        <>
          <div
            className="fixed inset-0"
            onClick={onClose}
          />
          <div
            className="fixed pointer-events-none transition-all duration-300 ease-out border-2 border-[#6B272B]"
            style={{
              top: Math.max(0, targetRect.top - pad),
              left: Math.max(0, targetRect.left - pad),
              width: targetRect.width + pad * 2,
              height: targetRect.height + pad * 2,
              boxShadow: '0 0 0 9999px rgba(23, 23, 23, 0.62)',
            }}
          />
        </>
      )}

      {/* Guided step card */}
      <div
        className="fixed z-[71] w-[calc(100vw-2rem)] max-w-[370px] bg-[#F5F3EE] border border-[#171717]/25 shadow-2xl overflow-hidden transition-all duration-300 ease-out"
        style={getCardStyle()}
      >
        {/* Top Progress Bar */}
        <div className="h-1 w-full bg-[#ECE8DF]">
          <div
            className="h-full bg-[#6B272B] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="p-5 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6B272B]">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>
                خطوة {stepIndex + 1} من {CMS_TUTORIAL_STEPS.length}
              </span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-[11px] text-[#6E6C66] hover:text-[#171717] cursor-pointer"
              aria-label="إغلاق الدليل"
            >
              <span>تخطي</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Content */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-[#171717] leading-snug">
              {currentStep.title}
            </h3>
            <p className="text-xs text-[#6E6C66] leading-relaxed">
              {currentStep.description}
            </p>
          </div>

          {/* Practical Tip */}
          <div className="bg-[#ECE8DF]/70 border border-[#171717]/10 px-3 py-2 text-[11px] text-[#171717] leading-relaxed">
            <span className="font-semibold text-[#6B272B]">نصيحة: </span>
            {currentStep.tip}
          </div>

          {/* Step dots + navigation */}
          <div className="pt-2 border-t border-[#171717]/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {CMS_TUTORIAL_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  aria-label={`الانتقال إلى الخطوة ${idx + 1}`}
                  className={`h-1.5 transition-all cursor-pointer ${
                    idx === stepIndex
                      ? 'w-4 bg-[#6B272B]'
                      : 'w-1.5 bg-[#171717]/20 hover:bg-[#171717]/40'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>السابق</span>
                </button>
              )}

              {isLast ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-[#6B272B] text-[#F5F3EE] hover:bg-[#521D20] cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>إنهاء وبدء العمل</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setStepIndex((i) => Math.min(CMS_TUTORIAL_STEPS.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer"
                >
                  <span>التالي</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
