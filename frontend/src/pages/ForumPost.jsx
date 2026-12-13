import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Flag, ArrowLeft, Send, Heart, Eye, MessageCircle, Trash2 } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import VerifiedBadge from '../components/VerifiedBadge';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/useAuth';
import { formatRelativeTime } from '../utils/time';
import './ForumPost.css';

export default function ForumPost() {
  const { id } = useParams();
  const { user } = useAuth();
  const [post, setPost] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest(`/api/posts/${id}`)
      .then((data) => {
        if (active) setPost(data.post);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const pollTimer = setInterval(() => {
      apiRequest(`/api/posts/${id}?poll=1`)
        .then((data) => {
          if (active) setPost(data.post);
        })
        .catch(() => {});
    }, 5000);

    const tickTimer = setInterval(() => setNowMs(Date.now()), 15000);

    return () => {
      active = false;
      clearInterval(pollTimer);
      clearInterval(tickTimer);
    };
  }, [id]);

  const handleLike = async () => {
    if (!user) {
      setError('Please sign in to react to this post.');
      return;
    }
    try {
      const data = await apiRequest(`/api/posts/${id}/like`, { method: 'POST' });
      setPost(data.post);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !user) return;
    setError('');
    try {
      const data = await apiRequest(`/api/posts/${id}/comment`, {
        method: 'POST',
        body: JSON.stringify({ text: replyText.trim() }),
      });
      setPost(data.post);
      setReplyText('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteComment = async (replyId) => {
    try {
      const data = await apiRequest(`/api/posts/${id}/replies/${replyId}`, {
        method: 'DELETE',
      });
      setPost(data.post);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFlag = async () => {
    try {
      const data = await apiRequest(`/api/posts/${id}/flag`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Community report for admin review' }),
      });
      setPost(data.post);
      setStatusMsg(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <section className="page-section forum-post-page">
        <p style={{ color: 'var(--text-secondary)' }}>Loading discussion...</p>
      </section>
    );
  }

  if (!post) {
    return (
      <section className="page-section forum-post-page">
        <div className="ss-alert ss-alert--error">{error || 'Post not found.'}</div>
        <Link to="/forums" className="btn btn-outline">
          <ArrowLeft size={16} /> Back to Community
        </Link>
      </section>
    );
  }

  const likesCount = post.likes?.length || 0;
  const likedByMe = user && (post.likes || []).some((uid) => uid === user.id || uid?.toString?.() === user.id);

  return (
    <section className="page-section forum-post-page">
      <div style={{ width: '100%', textAlign: 'left' }}>
        <Link to="/forums" className="btn btn-outline">
          <ArrowLeft size={16} /> Back to Community
        </Link>
      </div>

      {error && <div className="ss-alert ss-alert--error" style={{ width: '100%' }}>{error}</div>}
      {statusMsg && <div className="ss-alert ss-alert--info" style={{ width: '100%' }}>{statusMsg}</div>}

      <GlassCard className="post-main" hover={false}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span className="post-category-badge">{post.category}</span>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
            {formatRelativeTime(post.createdAt, nowMs)}
          </span>
        </div>

        <h1 style={{ marginTop: 14 }}>{post.title}</h1>
        {post.content && <p className="post-content">{post.content}</p>}

        {post.mediaType === 'image' && post.mediaUrl && (
          <img
            src={resolveMediaUrl(post.mediaUrl)}
            alt={post.title}
            className="detail-media-img"
          />
        )}

        {post.mediaType === 'video' && post.mediaUrl && (
          <video
            src={resolveMediaUrl(post.mediaUrl)}
            controls
            className="detail-media-video"
          />
        )}

        <div className="post-actions">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="author">Posted by {post.pseudonym}</span>
            {post.authorDoctorVerified && <VerifiedBadge verified compact />}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`react-pill ${likedByMe ? 'liked' : ''}`}
              onClick={handleLike}
            >
              <Heart size={14} fill={likedByMe ? 'currentColor' : 'none'} />
              <span>{likesCount} Hearts</span>
            </button>
            <span className="react-pill muted">
              <MessageCircle size={14} /> {post.replies?.length || 0} Comments
            </span>
            <span className="react-pill muted">
              <Eye size={14} /> {post.viewsCount || 0} Views
            </span>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleFlag}>
              <Flag size={14} /> Report
            </button>
          </div>
        </div>
      </GlassCard>

      <div className="replies-section">
        <h3>Live Comments ({post.replies?.length || 0})</h3>

        {user ? (
          <form onSubmit={handleReply} className="reply-form" style={{ marginBottom: 18 }}>
            <input
              type="text"
              className="ss-input"
              placeholder="Write a kind comment or encouragement..."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={!replyText.trim()}>
              <Send size={15} /> Comment
            </button>
          </form>
        ) : (
          <div className="reply-locked-note" style={{ marginBottom: 18 }}>
            <Link to="/login">Sign in with 2FA</Link> to post comments or send hearts.
          </div>
        )}

        {(post.replies || []).length === 0 ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'left' }}>
            No comments yet. Be the first to leave a supportive note!
          </p>
        ) : (
          [...post.replies].reverse().map((r) => {
            const canDelete = user && (user.role === 'admin' || r.authorId === user.id);
            return (
              <GlassCard key={r._id} className="reply-card" hover={false}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <p style={{ marginTop: 0, flex: 1 }}>{r.text}</p>
                  {canDelete && (
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="Delete comment"
                      onClick={() => handleDeleteComment(r._id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span className="author">— {r.pseudonym}</span>
                  {r.authorDoctorVerified && <VerifiedBadge verified compact />}
                  <small style={{ color: 'var(--text-muted)', marginLeft: 'auto' }}>
                    {formatRelativeTime(r.createdAt, nowMs)}
                  </small>
                </div>
              </GlassCard>
            );
          })
        )}
      </div>
    </section>
  );
}
