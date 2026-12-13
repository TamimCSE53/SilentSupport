import { motion } from 'framer-motion';
import GlassCard from '../components/GlassCard';
import './Testimonials.css';

const testimonials = [
  { quote:'SilentSupport literally saved my semester. Just knowing I could vent anonymously gave me peace.', author:'@Sunflower23' },
  { quote:'The mood tracker helped me see patterns I never noticed. I now know when to reach out for help.', author:'@NebulaKid' },
  { quote:'I was scared to talk about my anxiety. The forums made me realize I’m not alone.', author:'@QuietStorm' },
];

export default function Testimonials() {
  return (
    <section className="page-section testimonials-section">
      <h2 className="gradient-text">What Students Say</h2>
      <div className="testimonials-grid">
        {testimonials.map((t,i) => (
          <motion.div
            key={i}
            initial={{ opacity:0, scale:0.9 }}
            whileInView={{ opacity:1, scale:1 }}
            viewport={{ once:true }}
            transition={{ duration:0.5, delay: i*0.1 }}
          >
            <GlassCard className="testimonial-card">
              <p className="quote">“{t.quote}”</p>
              <span className="author">— {t.author}</span>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    </section>
  );
}