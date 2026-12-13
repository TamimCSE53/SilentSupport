// BlogPost.jsx
import { useParams } from 'react-router-dom';
import GlassCard from '../components/GlassCard';
export default function BlogPost() {
  const { id } = useParams();
  return (
    <section className="page-section">
      <GlassCard><h2 className="gradient-text">Post {id}</h2><p>Full article content...</p></GlassCard>
    </section>
  );
}