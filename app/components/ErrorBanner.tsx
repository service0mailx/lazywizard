import { motion } from "framer-motion";

interface ErrorBannerProps {
  message: string;
}

export function ErrorBanner({ message }: ErrorBannerProps) {
  if (!message) return null;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="glass-panel rounded-2xl p-4 border-l-4 border-destructive mb-6"
    >
      <p className="text-destructive">{message}</p>
    </motion.div>
  );
}
