import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import GlassCard from '../components/GlassCard';
import ScrollReveal from '../components/ScrollReveal';
import './Forums.css';

const categories = ['All', 'Anxiety', 'Academic Stress', 'Relationships', 'Family Issues'];

const dummyPosts = [
  {
    id: 1,
    category: 'Anxiety',
    title: 'Feeling overwhelmed before final exams',
    pseudonym: '@CalmKoala',
    replies: 12,
    excerpt: 'I can’t stop thinking about the exams. It’s 3 AM and my mind is racing...',
    time: '2 hours ago',
  },
  {
    id: 2,
    category: 'Relationships',
    title: 'Struggling with a long‑distance friendship',
    pseudonym: '@StarSeeker',
    replies: 8,
    excerpt: 'We used to talk every day, now it’s once a week. I feel like I’m losing them...',
    time: '5 hours ago',
  },
  {
    id: 3,
    category: 'Academic Stress',
    title: 'Can’t focus on my thesis',
    pseudonym: '@NebulaKid',
    replies: 23,
    excerpt: 'Every time I open my laptop I just stare at the blank page...',
    time: '1 day ago',
  },
  {
    id: 4,
    category: 'Family Issues',
    title: 'Pressure from parents about my major',
    pseudonym: '@QuietStorm',
    replies: 15,
    excerpt: 'They want me to be an engineer but my heart is in art...',
    time: '2 days ago',
  },
  {
    id: 5,
    category: 'Anxiety',
    title: 'Panic attacks during presentations',
    pseudonym: '@SilverLining',
    replies: 19,
    excerpt: 'My heart races and I forget everything the moment I stand up...',
    time: '3 days ago',
  },
  {
    id: 6,
    category: 'Relationships',
    title: 'Breaking up during final semester',
    pseudonym: '@MidnightOwl',
    replies: 31,
    excerpt: 'I thought we’d get through it together, but now I’m alone...',
    time: '4 days ago',
  },
];

export default function Forums() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredPosts = dummyPosts.filter((post) => {
    const matchesCat = activeCategory === 'All' || post.category === activeCategory;
    const matchesSearch = post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          post.excerpt.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <section className="page-section forums-section">
      <ScrollReveal>
        <span className="section-badge">💬 COMMUNITY</span>
        <h2 className="gradient-text section-title">Anonymous Discussion Forums</h2>
        <p className="section-subtitle">
          Choose a topic, read what others are going through, or share your own story — completely anonymously.
        </p>
      </ScrollReveal>

      {/* Category filter & search */}
      <div className="forums-controls">
        <div className="category-filters">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`cat-btn ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search posts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Posts grid */}
      <motion.div className="forums-grid" layout>
        {filteredPosts.length > 0 ? (
          filteredPosts.map((post, index) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <GlassCard className="forum-post-card">
                <div className="post-header">
                  <span className="post-category-badge">{post.category}</span>
                  <span className="post-time">{post.time}</span>
                </div>
                <h3 className="post-title">{post.title}</h3>
                <p className="post-excerpt">{post.excerpt}</p>
                <div className="post-footer">
                  <div className="post-meta">
                    <span className="post-author">{post.pseudonym}</span>
                    <span className="post-replies">{post.replies} replies</span>
                  </div>
                  <Link to={`/forum/${post.id}`} className="btn btn-outline btn-sm post-link">
                    View Discussion →
                  </Link>
                </div>
              </GlassCard>
            </motion.div>
          ))
        ) : (
          <div className="no-posts">
            <p>No posts found. Try a different category or search term.</p>
          </div>
        )}
      </motion.div>
    </section>
  );
}