-- 评论表
CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  content TEXT NOT NULL,
  from_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'pending' -- pending, approved, rejected
);

-- 功能请求表
CREATE TABLE feature_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  feature_request TEXT NOT NULL,
  use_case TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  status TEXT DEFAULT 'pending'
);

-- 创建索引以提高查询性能
CREATE INDEX idx_comments_email ON comments(email);
CREATE INDEX idx_comments_created_at ON comments(created_at);
CREATE INDEX idx_feature_requests_email ON feature_requests(email);
CREATE INDEX idx_feature_requests_created_at ON feature_requests(created_at);
