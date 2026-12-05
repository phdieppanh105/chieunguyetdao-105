import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{children: React.ReactNode}, State> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): State {
    return {hasError: true, message: error.message || 'Đã xảy ra lỗi không mong muốn.'};
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FFFDF7] dark:bg-[#1E1413] text-[#43302E] dark:text-[#FFFDF7] p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#43302E]/15 dark:border-[#C1DBE8]/20 bg-[#FFFDF7] dark:bg-[#271B1A] p-8 text-center shadow-sm">
            <h2 className="font-display text-2xl font-semibold mb-2">Ánh trăng tạm khuất</h2>
            <p className="text-sm text-[#43302E]/75 dark:text-[#FFFDF7]/75 mb-6">
              Ứng dụng gặp sự cố khi tải dữ liệu. Vui lòng tải lại trang để tiếp tục.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
