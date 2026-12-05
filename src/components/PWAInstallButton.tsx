import React, {useState} from 'react';
import {Download, Share, WifiOff, X} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 text-xs font-medium text-[#43302E] dark:text-[#FFFDF7] hover:bg-[#FFF1B8]/60 dark:hover:bg-[#C1DBE8]/15 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Cài đặt App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 text-xs font-medium text-[#43302E] dark:text-[#FFFDF7] hover:bg-[#FFF1B8]/60 dark:hover:bg-[#C1DBE8]/15 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Thêm vào MH chính</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#FFFDF7] dark:bg-[#271B1A] border border-[#43302E]/15 dark:border-[#C1DBE8]/20 p-6 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-xl font-semibold">Cài đặt trên iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Đóng hướng dẫn"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-[#43302E]/10 dark:hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-[#43302E]/85 dark:text-[#FFFDF7]/85">
                <li className="flex items-start gap-2">
                  <span className="font-semibold">1.</span>
                  <span>
                    Nhấn vào biểu tượng <Share className="inline w-4 h-4 mx-0.5" />{' '}
                    <strong>Chia sẻ (Share)</strong> trên thanh công cụ Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold">2.</span>
                  <span>
                    Cuộn xuống và chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-[#43302E] text-[#FFF1B8] px-4 py-2 text-xs font-medium shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Đang ngoại tuyến — Hiển thị dữ liệu đã lưu đệm</span>
    </div>
  );
};
