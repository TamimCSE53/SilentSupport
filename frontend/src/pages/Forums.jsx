import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Plus,
  Image as ImageIcon,
  Video,
  Search,
  Trash2,
  EyeOff,
  Eye,
  Heart,
  MessageCircle,
  Send,
  Activity,
} from 'lucide-react';
import GlassCard from '../components/GlassCard';
import VerifiedBadge from '../components/VerifiedBadge';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/useAuth';
import { formatRelativeTime } from '../utils/time';
import './Forums.css';

const CATEGORIES = ['All', 'Anxiety', 'Academic Stress', 'Relationships', 'Family Issues', 'Wellness Media', 'General'];
const POST_CATEGORIES = ['Anxiety', 'Academic Stress', 'Relationships', 'Family Issues', 'Wellness Media', 'General'];

export default function Forums() {
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [posts, setPosts] = useState([]);
  const [categoryCounts, setCategoryCounts] = useState({});
  const [liveStats, setLiveStats] = useState({ totalPosts: 0, totalComments: 0, totalLikes: 0, totalViews: 0 });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [showComposer, setShowComposer] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Anxiety');
  const [content, setContent] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [commentDrafts, setCommentDrafts] = useState({});
  const [openCommentBoxId, setOpenCommentBoxId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = () => {
      const params = new URLSearchParams();
      if (activeCategory !== 'All') params.set('category', activeCategory);
      if (searchTerm.trim()) params.set('search', searchTerm.trim());

      apiRequest(`/api/posts?${params.toString()}`)
        .then((data) => {
          if (!active) return;
          setPosts(data.posts || []);
          setCategoryCounts(data.categoryCounts || {});
          if (data.stats) setLiveStats(data.stats);
        })
        .catch((err) => {
          if (active) setError(err.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    load();
    const pollTimer = setInterval(load, 5000);
    const tickTimer = setInterval(() => setNowMs(Date.now()), 15000);

    return () => {
      active = false;
      clearInterval(pollTimer);
      clearInterval(tickTimer);
    };
  }, [activeCategory, searchTerm]);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('category', category);
      formData.append('content', content);
      if (mediaFile) {
        formData.append('media', mediaFile);
      } else if (mediaUrlInput.trim()) {
        formData.append('mediaUrl', mediaUrlInput.trim());
      }

      const data = await apiRequest('/api/posts', {
        method: 'POST',
        body: formData,
      });

      setPosts((prev) => [data.post, ...prev]);
      setLiveStats((prev) => ({ ...prev, totalPosts: prev.totalPosts + 1 }));
      setTitle('');
      setContent('');
      setMediaFile(null);
      setMediaUrlInput('');
      setShowComposer(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikePost = async (postId) => {
    if (!user) {
      setError('Please sign in to react or comment on posts.');
      return;
    }
    try {
      const data = await apiRequest(`/api/posts/${postId}/like`, { method: 'POST' });
      setPosts((prev) => prev.map((p) => (p._id === data.post._id ? data.post : p)));
      setLiveStats((prev) => ({
        ...prev,
        totalLikes: Math.max(0, prev.totalLikes + (data.liked ? 1 : -1)),
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleQuickComment = async (e, postId) => {
    e.preventDefault();
    const text = (commentDrafts[postId] || '').trim();
    if (!text || !user) return;
    setError('');
    try {
      const data = await apiRequest(`/api/posts/${postId}/comment`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setPosts((prev) => prev.map((p) => (p._id === data.post._id ? data.post : p)));
      setLiveStats((prev) => ({ ...prev, totalComments: prev.totalComments + 1 }));
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdminToggleVisibility = async (post) => {
    try {
      const nextStatus = post.status === 'hidden' ? 'published' : 'hidden';
      const data = await apiRequest(`/api/admin/posts/${post._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setPosts((prev) => prev.map((p) => (p._id === data.post._id ? data.post : p)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeletePost = async (postId) => {
    try {
      const endpoint = user?.role === 'admin' ? `/api/admin/posts/${postId}` : `/api/posts/${postId}`;
      await apiRequest(endpoint, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p._id !== postId));
      setLiveStats((prev) => ({ ...prev, totalPosts: Math.max(0, prev.totalPosts - 1) }));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="page-section forums-section">
      <div className="forums-top-bar">
        <div>
          <span className="section-badge">
            <Activity size={14} /> LIVE COMMUNITY FEED · AUTO-UPDATING
          </span>
          <h1 className="gradient-text">Community Sanctuary</h1>
          <p className="section-subtitle">
            Share stories, calming photos, or videos anonymously, react with support, and leave live comments. Verified doctors also join discussions with their Verified mark.
          </p>
        </div>

        {user ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowComposer((prev) => !prev)}
          >
            <Plus size={16} /> Post Text / Photo / Video
          </button>
        ) : (
          <Link to="/login" className="btn btn-primary">
            Sign In to Share &amp; Comment
          </Link>
        )}
      </div>

      {/* Real-time live counter strip */}
      <div className="forums-live-counters">
        <div className="live-stat-pill">
          <span className="live-dot" /> <strong>{liveStats.totalPosts}</strong> Live Posts
        </div>
        <div className="live-stat-pill">
          <MessageCircle size={15} /> <strong>{liveStats.totalComments}</strong> Comments
        </div>
        <div className="live-stat-pill">
          <Heart size={15} /> <strong>{liveStats.totalLikes}</strong> Support Hearts
        </div>
        <div className="live-stat-pill">
          <Eye size={15} /> <strong>{liveStats.totalViews}</strong> Views
        </div>
      </div>

      {error && <div className="ss-alert ss-alert--error" style={{ width: '100%' }}>{error}</div>}

      {showComposer && user && (
        <GlassCard className="post-composer-card" hover={false}>
          <h3>Share a Post, Photo, or Video</h3>
          <form onSubmit={handleCreatePost} className="post-composer-form">
            <div className="composer-row">
              <input
                type="text"
                className="ss-input"
                placeholder="Post title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <select
                className="ss-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {POST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <textarea
              rows="3"
              className="ss-input"
              placeholder="Write your thoughts or wellness tip..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <div className="composer-media-row">
              <label className="media-upload-btn">
                <ImageIcon size={16} /> <Video size={16} />
                <span>{mediaFile ? mediaFile.name : 'Upload Photo or Video (JPG, PNG, MP4, WEBM)'}</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  hidden
                  onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                />
              </label>
              <input
                type="url"
                className="ss-input"
                placeholder="Or paste image/video URL (optional)"
                value={mediaUrlInput}
                onChange={(e) => setMediaUrlInput(e.target.value)}
                disabled={Boolean(mediaFile)}
              />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              {mediaFile && (
                <button type="button" className="btn btn-outline" onClick={() => setMediaFile(null)}>
                  Clear File
                </button>
              )}
              <button type="button" className="btn btn-outline" onClick={() => setShowComposer(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Publishing...' : 'Publish Post'}
              </button>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="forums-controls">
        <div className="category-filters">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cat-btn ${activeCategory === cat ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat} ({categoryCounts[cat] ?? 0})
            </button>
          ))}
        </div>
        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search posts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <motion.div className="forums-grid" layout>
        {loading ? (
          <div className="no-posts"><p>Loading community posts...</p></div>
        ) : posts.length > 0 ? (
          posts.map((post, index) => {
            const likesCount = post.likes?.length || 0;
            const likedByMe = user && (post.likes || []).some((id) => id === user.id || id?.toString?.() === user.id);
            const commentsCount = post.replies?.length || 0;
            const isOpenComments = openCommentBoxId === post._id;

            return (
              <motion.div
                key={post._id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.25) }}
              >
                <GlassCard className={`forum-post-card ${post.status === 'hidden' ? 'hidden-post' : ''}`}>
                  <div className="post-header">
                    <span className="post-category-badge">{post.category}</span>
                    <span className="post-time">
                      {post.status === 'hidden' ? 'Hidden · ' : ''}
                      {formatRelativeTime(post.createdAt, nowMs)}
                    </span>
                  </div>

                  <h3 className="post-title">{post.title}</h3>
                  {post.content && <p className="post-excerpt">{post.content}</p>}

                  {post.mediaType === 'image' && post.mediaUrl && (
                    <div className="post-media-wrap">
                      <img
                        src={resolveMediaUrl(post.mediaUrl)}
                        alt={post.title}
                        className="post-media-img"
                      />
                    </div>
                  )}

                  {post.mediaType === 'video' && post.mediaUrl && (
                    <div className="post-media-wrap">
                      <video
                        src={resolveMediaUrl(post.mediaUrl)}
                        controls
                        preload="metadata"
                        className="post-media-video"
                      />
                    </div>
                  )}

                  <div className="post-footer">
                    <div className="post-meta">
                      <span className="post-author">{post.pseudonym}</span>
                      {post.authorDoctorVerified && <VerifiedBadge verified compact />}
                    </div>

                    <div className="post-card-actions">
                      <button
                        type="button"
                        className={`react-pill ${likedByMe ? 'liked' : ''}`}
                        onClick={() => handleLikePost(post._id)}
                        title="Send Support Heart"
                      >
                        <Heart size={14} fill={likedByMe ? 'currentColor' : 'none'} />
                        <span>{likesCount}</span>
                      </button>
                      <button
                        type="button"
                        className="react-pill"
                        onClick={() => setOpenCommentBoxId(isOpenComments ? null : post._id)}
                        title="Toggle Quick Comments"
                      >
                        <MessageCircle size={14} />
                        <span>{commentsCount}</span>
                      </button>
                      <span className="react-pill muted" title="Views">
                        <Eye size={14} /> {post.viewsCount || 0}
                      </span>

                      {user?.role === 'admin' && (
                        <>
                          <button
                            type="button"
                            className="icon-btn"
                            title={post.status === 'hidden' ? 'Publish post' : 'Hide post'}
                            onClick={() => handleAdminToggleVisibility(post)}
                          >
                            {post.status === 'hidden' ? <Eye size={15} /> : <EyeOff size={15} />}
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Delete post"
                            onClick={() => handleDeletePost(post._id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}

                      <Link to={`/forum/${post._id}`} className="btn btn-outline post-link">
                        Open →
                      </Link>
                    </div>
                  </div>

                  {/* Inline Live Comment Preview + Quick Comment Input */}
                  {isOpenComments && (
                    <div className="quick-comments-box">
                      {(post.replies || []).slice(-3).map((r) => (
                        <div key={r._id} className="quick-comment-item">
                          <div className="quick-comment-head">
                            <strong>{r.pseudonym}</strong>
                            {r.authorDoctorVerified && <VerifiedBadge verified compact />}
                            <small>{formatRelativeTime(r.createdAt, nowMs)}</small>
                          </div>
                          <p>{r.text}</p>
                        </div>
                      ))}

                      {user ? (
                        <form className="quick-comment-form" onSubmit={(e) => handleQuickComment(e, post._id)}>
                          <input
                            type="text"
                            className="ss-input"
                            placeholder="Write a supportive comment..."
                            value={commentDrafts[post._id] || ''}
                            onChange={(e) =>
                              setCommentDrafts((prev) => ({ ...prev, [post._id]: e.target.value }))
                            }
                          />
                          <button
                            type="submit"
                            className="btn btn-primary btn-sm"
                            disabled={!(commentDrafts[post._id] || '').trim()}
                          >
                            <Send size={14} />
                          </button>
                        </form>
                      ) : (
                        <p className="quick-login-note">
                          <Link to="/login">Sign in</Link> to post a comment.
                        </p>
                      )}
                    </div>
                  )}
                </GlassCard>
              </motion.div>
            );
          })
        ) : (
          <div className="no-posts">
            <p>No posts found. Share the first story, photo, or video!</p>
          </div>
        )}
      </motion.div>
    </section>
  );
}
