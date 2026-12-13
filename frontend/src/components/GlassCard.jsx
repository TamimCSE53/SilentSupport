import { motion } from 'framer-motion';
import './GlassCard.css';

export default function GlassCard({ children, className, hover = true }) {
  return (
    <motion.div
      className={`glass-card ${className || ''}`}
      whileHover={hover ? { y: -5, boxShadow: '0 22px 46px -14px rgba(45, 42, 74, 0.2)' } : undefined}
      whileTap={hover ? { scale: 0.99 } : undefined}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
    >
      {children}
    </motion.div>
  );
}
