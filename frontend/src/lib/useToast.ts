import { useCallback } from "react";
import toast, { ToastPosition } from "react-hot-toast";

interface ToastProps {
  message: string;
  position?: ToastPosition;
}

export const useToast = () => {
  const showSuccess = useCallback(({ message, position }: ToastProps) => {
    toast.success(message, {
      position: position || "top-right",
      duration: 2000,
    });
  }, []);

  const showError = useCallback(({ message, position }: ToastProps) => {
    toast.error(message, {
      position: position || "top-right",
      duration: 2000,
    });
  }, []);

  return { showError, showSuccess };
};
