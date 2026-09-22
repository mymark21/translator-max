'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Search,
  MessageSquare,
  CheckCheck,
} from 'lucide-react';

interface CommentItem {
  id: number;
  email: string;
  content: string;
  from_url: string;
  created_at: string;
  status: string;
}

const API_BASE = 'https://translator-api.tangchijin.workers.dev';

export default function AdminCommentsPage() {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchComments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/admin/comments`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setComments(data.data);
      } else {
        throw new Error(data.error || 'Failed to fetch comments');
      }
    } catch (err: any) {
      setError(err.message || 'Error connecting to API');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, []);

  const handleUpdateStatus = async (id: number, newStatus: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`${API_BASE}/api/admin/comments/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setComments((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
        );
        showToast(
          newStatus === '1' || newStatus === 'approved'
            ? `评论 #${id} 已设为公开展示`
            : `评论 #${id} 已更新为 ${newStatus}`
        );
      } else {
        throw new Error(data.error || 'Update failed');
      }
    } catch (err: any) {
      alert('操作失败: ' + err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleApproveAllPending = async () => {
    const pendingList = comments.filter(
      (c) => c.status === 'pending' || !c.status || c.status === '0'
    );
    if (pendingList.length === 0) {
      alert('当前没有待审核的评论');
      return;
    }

    if (!confirm(`确定要将所有 ${pendingList.length} 条待审评论一键设为【公开展示】吗？`)) {
      return;
    }

    setLoading(true);
    let successCount = 0;
    for (const item of pendingList) {
      try {
        const res = await fetch(`${API_BASE}/api/admin/comments/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id, status: '1' }),
        });
        if (res.ok) successCount++;
      } catch {}
    }
    await fetchComments();
    showToast(`批量审核完成：已将 ${successCount} 条评论设为公开展示！`);
  };

  const isApproved = (status: string) => status === '1' || status === 'approved';
  const isRejected = (status: string) => status === 'rejected' || status === '-1';
  const isPending = (status: string) => !isApproved(status) && !isRejected(status);

  const pendingCount = comments.filter((c) => isPending(c.status)).length;
  const approvedCount = comments.filter((c) => isApproved(c.status)).length;
  const rejectedCount = comments.filter((c) => isRejected(c.status)).length;

  const filteredComments = comments.filter((c) => {
    if (filter === 'pending' && !isPending(c.status)) return false;
    if (filter === 'approved' && !isApproved(c.status)) return false;
    if (filter === 'rejected' && !isRejected(c.status)) return false;

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        c.content.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.from_url && c.from_url.toLowerCase().includes(q))
      );
    }
    return true;
  });

  function maskUsername(name: string): string {
    if (!name) return 'anonymous';
    if (name.length <= 3) {
      const mid = Math.floor(name.length / 2);
      return name.slice(0, mid) + '***' + name.slice(mid);
    }
    const start = Math.round((name.length - 3) / 2);
    return name.slice(0, start) + '***' + name.slice(start + 3);
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-indigo-600 font-semibold text-sm tracking-wide uppercase">
                <ShieldCheck size={18} />
                <span>Translator Max 管理后台</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">
                评论与用户反馈审核中心
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                控制前台是否展示用户评论，一键审核真实反馈与拦截垃圾内容。
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={fetchComments}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                刷新数据
              </button>

              {pendingCount > 0 && (
                <button
                  type="button"
                  onClick={handleApproveAllPending}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm transition"
                >
                  <CheckCheck size={16} />
                  一键放行待审 ({pendingCount})
                </button>
              )}
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100">
            <button
              onClick={() => setFilter('all')}
              className={`p-3 rounded-xl border text-left transition ${
                filter === 'all'
                  ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-medium text-slate-500">全部评论</div>
              <div className="text-2xl font-bold text-slate-900 mt-0.5">{comments.length}</div>
            </button>

            <button
              onClick={() => setFilter('pending')}
              className={`p-3 rounded-xl border text-left transition ${
                filter === 'pending'
                  ? 'border-amber-500 bg-amber-50/50 ring-1 ring-amber-500'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-medium text-amber-600 flex items-center gap-1">
                <Clock size={12} />
                待审核（未展示）
              </div>
              <div className="text-2xl font-bold text-amber-600 mt-0.5">{pendingCount}</div>
            </button>

            <button
              onClick={() => setFilter('approved')}
              className={`p-3 rounded-xl border text-left transition ${
                filter === 'approved'
                  ? 'border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-medium text-emerald-600 flex items-center gap-1">
                <CheckCircle2 size={12} />
                已放行（公开展示中）
              </div>
              <div className="text-2xl font-bold text-emerald-600 mt-0.5">{approvedCount}</div>
            </button>

            <button
              onClick={() => setFilter('rejected')}
              className={`p-3 rounded-xl border text-left transition ${
                filter === 'rejected'
                  ? 'border-rose-500 bg-rose-50/50 ring-1 ring-rose-500'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-medium text-rose-600 flex items-center gap-1">
                <XCircle size={12} />
                已隐藏（不展示）
              </div>
              <div className="text-2xl font-bold text-rose-600 mt-0.5">{rejectedCount}</div>
            </button>
          </div>

          {/* Search bar */}
          <div className="mt-4 relative">
            <Search className="absolute left-3.5 top-3 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="搜索评论内容、邮箱前缀、或翻译器页面路径..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition"
            />
          </div>
        </div>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-sm flex items-center gap-2 animate-fade-in">
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl mb-6 text-sm">
            {error}
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
            <RefreshCw size={24} className="animate-spin mx-auto text-indigo-600" />
            <p className="text-sm text-slate-500 mt-2">正在从 Cloudflare D1 拉取评论数据...</p>
          </div>
        ) : filteredComments.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
            <MessageSquare size={32} className="mx-auto text-slate-300" />
            <h3 className="text-base font-semibold text-slate-800 mt-2">暂无符合条件的评论</h3>
            <p className="text-sm text-slate-500 mt-1">切换上方筛选标签查看其他评论。</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredComments.map((item) => {
              const approved = isApproved(item.status);
              const rejected = isRejected(item.status);
              const pending = isPending(item.status);

              return (
                <div
                  key={item.id}
                  className={`bg-white rounded-2xl border p-5 transition shadow-sm ${
                    approved
                      ? 'border-emerald-200 ring-1 ring-emerald-100'
                      : rejected
                      ? 'border-slate-200 opacity-60'
                      : 'border-amber-200 bg-amber-50/20'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {/* Meta header */}
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="text-xs font-bold text-slate-400 font-mono">
                          #{item.id}
                        </span>

                        {/* Status Badge */}
                        {approved && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 size={12} />
                            已放行展示
                          </span>
                        )}
                        {pending && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock size={12} />
                            待审核 (不展示)
                          </span>
                        )}
                        {rejected && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                            <XCircle size={12} />
                            已隐藏
                          </span>
                        )}

                        <span className="text-xs font-medium text-slate-700">
                          {maskUsername(item.email.split('@')[0])}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          ({item.email})
                        </span>

                        <span className="text-xs text-slate-400 ml-auto">
                          {new Date(item.created_at).toLocaleString()}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="bg-slate-50 rounded-xl p-3.5 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap border border-slate-100 font-normal">
                        {item.content}
                      </div>

                      {/* URL path */}
                      {item.from_url && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                          <span>来源页面:</span>
                          <a
                            href={item.from_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-600 hover:underline truncate max-w-md font-mono"
                          >
                            <span>{item.from_url}</span>
                            <ExternalLink size={12} className="shrink-0" />
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0 pt-1 sm:pt-0">
                      {!approved && (
                        <button
                          type="button"
                          disabled={updatingId === item.id}
                          onClick={() => handleUpdateStatus(item.id, '1')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition disabled:opacity-50"
                        >
                          <CheckCircle2 size={14} />
                          {updatingId === item.id ? '更新中...' : '设为展示'}
                        </button>
                      )}

                      {!rejected && (
                        <button
                          type="button"
                          disabled={updatingId === item.id}
                          onClick={() => handleUpdateStatus(item.id, 'rejected')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition disabled:opacity-50"
                        >
                          <XCircle size={14} />
                          {updatingId === item.id ? '更新中...' : '隐藏屏蔽'}
                        </button>
                      )}

                      {!pending && (
                        <button
                          type="button"
                          disabled={updatingId === item.id}
                          onClick={() => handleUpdateStatus(item.id, 'pending')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
                        >
                          重置待审
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
