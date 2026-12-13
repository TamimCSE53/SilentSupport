import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Users,
  MessageSquare,
  Bell,
  CheckCircle2,
  Trash2,
  Ban,
  QrCode,
  FileImage,
  Eye,
  EyeOff,
  BadgeCheck,
  XCircle,
  Stethoscope,
  Send,
  Plus,
} from 'lucide-react';
import GlassCard from '../components/GlassCard';
import VerifiedBadge from '../components/VerifiedBadge';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/useAuth';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [overview, setOverview] = useState(null);
  const [activeTab, setActiveTab] = useState('doctors');
  const [adminCommentDrafts, setAdminCommentDrafts] = useState({});
  const [expandedPostComments, setExpandedPostComments] = useState({});
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostCategory, setNewPostCategory] = useState('Wellness Media');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostMedia, setNewPostMedia] = useState(null);
  const [showAdminComposer, setShowAdminComposer] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(() => {
    return apiRequest('/api/admin/overview')
      .then((data) => {
        setOverview(data);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/admin/overview')
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    const interval = setInterval(loadOverview, 6000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [loadOverview]);

  const runAction = async (fn, successMsg = '') => {
    setError('');
    setNotice('');
    try {
      await fn();
      if (successMsg) setNotice(successMsg);
      await loadOverview();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdminCreatePost = async (e) => {
    e.preventDefault();
    if (!newPostTitle.trim()) return;
    await runAction(async () => {
      const fd = new FormData();
      fd.append('title', newPostTitle.trim());
      fd.append('category', newPostCategory);
      fd.append('content', newPostContent.trim());
      if (newPostMedia) fd.append('media', newPostMedia);
      await apiRequest('/api/posts', { method: 'POST', body: fd });
      setNewPostTitle('');
      setNewPostContent('');
      setNewPostMedia(null);
      setShowAdminComposer(false);
    }, 'Official post published cleanly.');
  };

  const handleAdminAddComment = async (e, postId) => {
    e.preventDefault();
    const text = (adminCommentDrafts[postId] || '').trim();
    if (!text) return;
    await runAction(async () => {
      await apiRequest(`/api/admin/posts/${postId}/replies`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      });
      setAdminCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    }, 'Admin comment posted.');
  };

  if (loading) {
    return (
      <section className="page-section admin-page">
        <p style={{ color: 'var(--text-secondary)' }}>Loading Admin Control Center...</p>
      </section>
    );
  }

  const stats = overview?.stats || {};
  const notifications = overview?.notifications || [];
  const doctors = overview?.doctors || (overview?.users || []).filter((u) => u.role === 'doctor');
  const patients = overview?.patients || (overview?.users || []).filter((u) => u.role === 'patient');
  const pendingDoctors = doctors.filter((u) => !u.isDoctorVerified);
  const bookings = overview?.bookings || [];
  const posts = overview?.posts || [];
  const threads = overview?.threads || [];
  const contacts = overview?.contacts || [];

  return (
    <section className="page-section admin-page">
      <div className="admin-header">
        <div>
          <span className="section-badge">
            <Shield size={14} /> FIXED ADMIN CONTROL CENTER ({user?.email})
          </span>
          <h1 className="gradient-text">Platform Administration</h1>
          <p className="admin-sub">
            Dedicated management for Doctors, Patients, Posts &amp; Comments, QR Payments &amp; Sessions, and Private Chats.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/chat" className="btn btn-primary">
            <MessageSquare size={15} /> Patient Chats
          </Link>
          <button type="button" className="btn btn-outline" onClick={logout}>
            Log Out
          </button>
        </div>
      </div>

      {error && <div className="ss-alert ss-alert--error">{error}</div>}
      {notice && <div className="ss-alert ss-alert--info">{notice}</div>}

      <div className="admin-kpis">
        <GlassCard className="kpi-card" hover={false}>
          <Stethoscope size={20} style={{ color: 'var(--primary)' }} />
          <strong>{doctors.length}</strong>
          <span>Doctors ({stats.pendingDoctorsCount ?? 0} pending)</span>
        </GlassCard>
        <GlassCard className="kpi-card" hover={false}>
          <Users size={20} style={{ color: 'var(--accent)' }} />
          <strong>{patients.length}</strong>
          <span>Patients</span>
        </GlassCard>
        <GlassCard className="kpi-card" hover={false}>
          <FileImage size={20} style={{ color: 'var(--secondary)' }} />
          <strong>{stats.totalPosts ?? 0} / {stats.totalComments ?? 0}</strong>
          <span>Posts / Comments</span>
        </GlassCard>
        <GlassCard className="kpi-card" hover={false}>
          <QrCode size={20} style={{ color: 'var(--primary)' }} />
          <strong>${stats.verifiedRevenue ?? 0}</strong>
          <span>{stats.totalBookings ?? 0} Sessions · {stats.unreadNotificationsCount ?? 0} Alerts</span>
        </GlassCard>
      </div>

      {/* Live Alerts Feed */}
      <GlassCard className="admin-panel notifications-panel" hover={false}>
        <div className="panel-head">
          <h2>
            <Bell size={18} /> Live Admin Notifications ({stats.unreadNotificationsCount ?? 0} unread)
          </h2>
          {notifications.some((n) => !n.isRead) && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                runAction(() => apiRequest('/api/admin/notifications/read-all', { method: 'PATCH' }))
              }
            >
              Mark All Read
            </button>
          )}
        </div>
        <div className="admin-list compact-scroll">
          {notifications.length === 0 ? (
            <p className="empty-note">No alerts yet. QR payments and doctor applications appear here live.</p>
          ) : (
            notifications.map((n) => (
              <div key={n._id} className={`admin-item ${!n.isRead ? 'unread-alert' : ''}`}>
                <div>
                  <span className={`type-pill type-pill--${n.type}`}>{n.type.replaceAll('_', ' ')}</span>{' '}
                  <strong>{n.title}</strong>
                  <p className="notif-msg">{n.message}</p>
                  <small className="notif-time">{new Date(n.createdAt).toLocaleString()}</small>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      runAction(() =>
                        apiRequest(`/api/admin/notifications/${n._id}/read`, { method: 'PATCH' })
                      )
                    }
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </GlassCard>

      {/* Dedicated Separated Tabs: Doctors | Patients | Posts & Comments | QR & Sessions | Chats */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`admin-tab ${activeTab === 'doctors' ? 'active' : ''}`}
          onClick={() => setActiveTab('doctors')}
        >
          <Stethoscope size={15} /> Doctors ({doctors.length})
        </button>
        <button
          type="button"
          className={`admin-tab ${activeTab === 'patients' ? 'active' : ''}`}
          onClick={() => setActiveTab('patients')}
        >
          <Users size={15} /> Patients ({patients.length})
        </button>
        <button
          type="button"
          className={`admin-tab ${activeTab === 'posts' ? 'active' : ''}`}
          onClick={() => setActiveTab('posts')}
        >
          <FileImage size={15} /> Posts &amp; Comments ({posts.length})
        </button>
        <button
          type="button"
          className={`admin-tab ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('bookings')}
        >
          <QrCode size={15} /> QR Payments &amp; Sessions ({bookings.length})
        </button>
        <button
          type="button"
          className={`admin-tab ${activeTab === 'chats' ? 'active' : ''}`}
          onClick={() => setActiveTab('chats')}
        >
          <MessageSquare size={15} /> Chats &amp; Inbox ({threads.length + contacts.length})
        </button>
      </div>

      {/* TAB 1: SEPARATE DOCTORS MANAGEMENT */}
      {activeTab === 'doctors' && (
        <div className="admin-grid-full">
          {pendingDoctors.length > 0 && (
            <GlassCard className="admin-panel" hover={false}>
              <h2>Doctors Pending Verification ({pendingDoctors.length})</h2>
              <div className="admin-list">
                {pendingDoctors.map((doc) => (
                  <div key={doc._id} className="admin-item unread-alert">
                    <div>
                      <strong>{doc.fullName || doc.pseudonym}</strong> ({doc.pseudonym}) · {doc.email}
                      <div className="item-sub">
                        Specialization: {doc.specialization} · License: <code>{doc.licenseNumber}</code> · Fee: ${doc.sessionFee}
                      </div>
                    </div>
                    <div className="admin-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          runAction(
                            () =>
                              apiRequest(`/api/admin/doctors/${doc._id}/verify`, {
                                method: 'PATCH',
                                body: JSON.stringify({ action: 'approve' }),
                              }),
                            `${doc.fullName || doc.pseudonym} is now a Verified Doctor with badge!`
                          )
                        }
                      >
                        <CheckCircle2 size={14} /> Approve &amp; Verify Mark
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() =>
                          runAction(() =>
                            apiRequest(`/api/admin/doctors/${doc._id}/verify`, {
                              method: 'PATCH',
                              body: JSON.stringify({ action: 'reject' }),
                            })
                          )
                        }
                      >
                        <XCircle size={14} /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          <GlassCard className="admin-panel" hover={false}>
            <h2><BadgeCheck size={18} /> All Doctors Directory ({doctors.length})</h2>
            <div className="admin-list">
              {doctors.length === 0 ? (
                <p className="empty-note">No doctors registered yet.</p>
              ) : (
                doctors.map((doc) => (
                  <div key={doc._id} className="admin-item">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong>{doc.fullName || doc.pseudonym}</strong>
                        <VerifiedBadge
                          verified={doc.isDoctorVerified}
                          pending={doc.doctorVerificationStatus === 'pending'}
                          compact
                        />
                        {doc.isSuspended && <span className="suspended-pill">Suspended</span>}
                      </div>
                      <div className="item-sub">
                        {doc.pseudonym} · {doc.email} · {doc.specialization || 'General'} · Fee: ${doc.sessionFee ?? 25} · License: <code>{doc.licenseNumber || 'N/A'}</code>
                      </div>
                    </div>
                    <div className="admin-actions">
                      {!doc.isDoctorVerified ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            runAction(() =>
                              apiRequest(`/api/admin/doctors/${doc._id}/verify`, {
                                method: 'PATCH',
                                body: JSON.stringify({ action: 'approve' }),
                              })
                            )
                          }
                        >
                          Verify Doctor
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            runAction(() =>
                              apiRequest(`/api/admin/doctors/${doc._id}/verify`, {
                                method: 'PATCH',
                                body: JSON.stringify({ action: 'pending' }),
                              })
                            )
                          }
                        >
                          Revoke Mark
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() =>
                          runAction(() =>
                            apiRequest(`/api/admin/users/${doc._id}/suspend`, {
                              method: 'PATCH',
                              body: JSON.stringify({ suspended: !doc.isSuspended }),
                            })
                          )
                        }
                      >
                        <Ban size={14} /> {doc.isSuspended ? 'Unsuspend' : 'Suspend'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() =>
                          runAction(() => apiRequest(`/api/admin/users/${doc._id}`, { method: 'DELETE' }))
                        }
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB 2: SEPARATE PATIENTS DIRECTORY */}
      {activeTab === 'patients' && (
        <GlassCard className="admin-panel" hover={false}>
          <h2><Users size={18} /> Registered Patients ({patients.length})</h2>
          <div className="admin-list">
            {patients.length === 0 ? (
              <p className="empty-note">No patient accounts registered yet.</p>
            ) : (
              patients.map((pt) => (
                <div key={pt._id} className="admin-item">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong>{pt.pseudonym}</strong>
                      <span className="type-pill">{pt.isVerified ? '2FA Verified' : 'Unverified'}</span>
                      {pt.isSuspended && <span className="suspended-pill">Suspended</span>}
                    </div>
                    <div className="item-sub">
                      Email: {pt.email} · Joined: {new Date(pt.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="admin-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        runAction(() =>
                          apiRequest(`/api/admin/users/${pt._id}/suspend`, {
                            method: 'PATCH',
                            body: JSON.stringify({ suspended: !pt.isSuspended }),
                          })
                        )
                      }
                    >
                      <Ban size={14} /> {pt.isSuspended ? 'Unsuspend' : 'Suspend'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() =>
                        runAction(() => apiRequest(`/api/admin/users/${pt._id}`, { method: 'DELETE' }))
                      }
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      )}

      {/* TAB 3: SEPARATE POSTS & COMMENTS CONTROL */}
      {activeTab === 'posts' && (
        <div className="admin-grid-full">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0 }}>Community Posts &amp; Comments Control ({posts.length} posts)</h2>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowAdminComposer((v) => !v)}
            >
              <Plus size={15} /> Create Official Post
            </button>
          </div>

          {showAdminComposer && (
            <GlassCard className="admin-panel" hover={false}>
              <h3>Publish Official Admin Post (Text, Photo, or Video)</h3>
              <form onSubmit={handleAdminCreatePost} className="auth-form">
                <div className="admin-composer-row">
                  <input
                    type="text"
                    className="ss-input"
                    placeholder="Announcement or wellness post title..."
                    value={newPostTitle}
                    onChange={(e) => setNewPostTitle(e.target.value)}
                    required
                  />
                  <select
                    className="ss-input"
                    value={newPostCategory}
                    onChange={(e) => setNewPostCategory(e.target.value)}
                  >
                    {['Wellness Media', 'General', 'Anxiety', 'Academic Stress', 'Relationships', 'Family Issues'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows="3"
                  className="ss-input"
                  placeholder="Write post content..."
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                />
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="ss-input"
                  onChange={(e) => setNewPostMedia(e.target.files?.[0] || null)}
                />
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setShowAdminComposer(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">Publish Post</button>
                </div>
              </form>
            </GlassCard>
          )}

          <GlassCard className="admin-panel" hover={false}>
            <div className="admin-list">
              {posts.map((p) => {
                const isExpanded = Boolean(expandedPostComments[p._id]);
                const comments = p.replies || [];

                return (
                  <div key={p._id} className="admin-post-card">
                    <div className="admin-item-head">
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong>{p.title}</strong>
                          <span className="type-pill">{p.category}</span>
                          <span className="type-pill">{p.status}</span>
                          {p.mediaType !== 'none' && <span className="type-pill">{p.mediaType}</span>}
                          {p.flagged && <span className="suspended-pill">Flagged</span>}
                        </div>
                        <div className="item-sub">
                          By {p.pseudonym} · {comments.length} comments · {p.likes?.length || 0} hearts · {p.viewsCount || 0} views
                        </div>
                        {p.content && <p className="notif-msg">{p.content}</p>}
                        {p.mediaType === 'image' && p.mediaUrl && (
                          <img src={resolveMediaUrl(p.mediaUrl)} alt={p.title} className="admin-media-thumb" />
                        )}
                        {p.mediaType === 'video' && p.mediaUrl && (
                          <video src={resolveMediaUrl(p.mediaUrl)} controls className="admin-media-thumb" />
                        )}
                      </div>

                      <div className="admin-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            setExpandedPostComments((prev) => ({ ...prev, [p._id]: !isExpanded }))
                          }
                        >
                          <MessageSquare size={14} /> Manage Comments ({comments.length})
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() =>
                            runAction(() =>
                              apiRequest(`/api/admin/posts/${p._id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: p.status === 'hidden' ? 'published' : 'hidden' }),
                              })
                            )
                          }
                        >
                          {p.status === 'hidden' ? <Eye size={14} /> : <EyeOff size={14} />}
                          {p.status === 'hidden' ? 'Publish' : 'Hide'}
                        </button>
                        {p.flagged && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              runAction(() =>
                                apiRequest(`/api/admin/posts/${p._id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ flagged: false }),
                                })
                              )
                            }
                          >
                            Clear Flag
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() =>
                            runAction(() => apiRequest(`/api/admin/posts/${p._id}`, { method: 'DELETE' }))
                          }
                        >
                          <Trash2 size={14} /> Delete Post
                        </button>
                      </div>
                    </div>

                    {/* Manage Comments Inside This Post */}
                    {isExpanded && (
                      <div className="admin-comments-drawer">
                        {comments.length === 0 ? (
                          <p className="empty-note">No comments on this post yet.</p>
                        ) : (
                          comments.map((c) => (
                            <div key={c._id} className="admin-comment-row">
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <strong>{c.pseudonym}</strong>
                                  {c.authorDoctorVerified && <VerifiedBadge verified compact />}
                                  <small className="notif-time">
                                    {c.createdAt ? new Date(c.createdAt).toLocaleString() : ''}
                                  </small>
                                </div>
                                <p className="notif-msg">{c.text}</p>
                              </div>
                              <button
                                type="button"
                                className="btn btn-danger"
                                onClick={() =>
                                  runAction(
                                    () =>
                                      apiRequest(`/api/admin/posts/${p._id}/replies/${c._id}`, {
                                        method: 'DELETE',
                                      }),
                                    'Comment removed by Admin.'
                                  )
                                }
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            </div>
                          ))
                        )}

                        <form className="admin-comment-form" onSubmit={(e) => handleAdminAddComment(e, p._id)}>
                          <input
                            type="text"
                            className="ss-input"
                            placeholder="Write official Admin comment..."
                            value={adminCommentDrafts[p._id] || ''}
                            onChange={(e) =>
                              setAdminCommentDrafts((prev) => ({ ...prev, [p._id]: e.target.value }))
                            }
                          />
                          <button type="submit" className="btn btn-primary btn-sm">
                            <Send size={14} /> Post Comment
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB 4: Bookings & QR Payments */}
      {activeTab === 'bookings' && (
        <GlassCard className="admin-panel" hover={false}>
          <h2>Session Bookings &amp; QR Payment Verifications ({bookings.length})</h2>
          <div className="admin-list">
            {bookings.length === 0 ? (
              <p className="empty-note">No session bookings yet.</p>
            ) : (
              bookings.map((b) => (
                <div key={b._id} className="admin-item">
                  <div>
                    <strong>{b.bookingCode}</strong> · Patient: <strong>{b.patientPseudonym}</strong> ({b.patientEmail})
                    <div className="item-sub">
                      Doctor: {b.doctorName} · {b.sessionDate} ({b.timeSlot}) · Mode: {b.sessionMode}
                    </div>
                    <div className="item-sub">
                      Method: <strong>{b.paymentMethod.toUpperCase()}</strong> · Amount: <strong>${b.amount}</strong> · Ref: <code>{b.paymentReference || 'N/A'}</code>
                    </div>
                  </div>
                  <div className="admin-actions">
                    <span className={`type-pill type-pill--${b.paymentStatus}`}>
                      Pay: {b.paymentStatus.replaceAll('_', ' ')}
                    </span>
                    <span className="type-pill">Session: {b.bookingStatus.replaceAll('_', ' ')}</span>
                    {(b.paymentStatus !== 'verified' || b.bookingStatus !== 'confirmed') &&
                      b.bookingStatus !== 'completed' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() =>
                            runAction(
                              () =>
                                apiRequest(`/api/admin/sessions/${b._id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ paymentStatus: 'verified', bookingStatus: 'confirmed' }),
                                }),
                              `Session ${b.bookingCode} approved & payment verified by Admin.`
                            )
                          }
                        >
                          Approve Session &amp; Verify Pay
                        </button>
                      )}
                    {b.bookingStatus === 'confirmed' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() =>
                          runAction(() =>
                            apiRequest(`/api/admin/sessions/${b._id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ bookingStatus: 'completed' }),
                            })
                          )
                        }
                      >
                        Mark Completed
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() =>
                        runAction(
                          () => apiRequest(`/api/admin/sessions/${b._id}`, { method: 'DELETE' }),
                          `Scheduled meeting ${b.bookingCode} deleted.`
                        )
                      }
                    >
                      <Trash2 size={14} /> Delete Meeting
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      )}

      {/* TAB 5: Chats & Contact Inbox */}
      {activeTab === 'chats' && (
        <div className="admin-grid">
          <GlassCard className="admin-panel" hover={false}>
            <h2>All Private Consultation Threads ({threads.length})</h2>
            <div className="admin-list">
              {threads.length === 0 ? (
                <p className="empty-note">No patient consultation threads yet.</p>
              ) : (
                threads.map((t) => (
                  <div key={t._id} className="admin-item">
                    <div>
                      <strong>{t.patientPseudonym}</strong> — {t.subject}
                      <div className="item-sub">
                        Status: {t.status} {t.crisisFlagged ? '· CRISIS FLAGGED' : ''} · {t.lastMessagePreview}
                      </div>
                    </div>
                    <div className="admin-actions">
                      <Link to="/chat" className="btn btn-outline btn-sm">Open Chat</Link>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() =>
                          runAction(() =>
                            apiRequest(`/api/admin/chats/${t._id}/status`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: t.status === 'closed' ? 'open' : 'closed' }),
                            })
                          )
                        }
                      >
                        {t.status === 'closed' ? 'Reopen' : 'Close'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() =>
                          runAction(() => apiRequest(`/api/admin/chats/${t._id}`, { method: 'DELETE' }))
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>

          <GlassCard className="admin-panel" hover={false}>
            <h2>Contact Form Inbox ({contacts.length})</h2>
            <div className="admin-list">
              {contacts.length === 0 ? (
                <p className="empty-note">No contact messages yet.</p>
              ) : (
                contacts.map((c) => (
                  <div key={c._id} className="admin-item">
                    <div>
                      <strong>{c.name}</strong> ({c.email})
                      <p className="notif-msg">{c.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </div>
      )}
    </section>
  );
}
