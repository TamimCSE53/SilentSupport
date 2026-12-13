import { motion } from 'framer-motion';
import './GlassCard.css';

export default function GlassCard({ children, className, hover = true }) {
  return (
    <motion.div
      className={`glass-card ${className || ''}`}
      whileHover={hover ? { y: -8, boxShadow: '0 20px 50px rgba(108,92,231,0.3)' } : {}}
    >
      {children}
    </motion.div>
  );
}