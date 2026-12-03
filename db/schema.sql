-- MiniClock companion notes: a single minimal table.
-- Apply with: npm run db:setup   (uses DATABASE_URL_UNPOOLED, the direct
-- connection, as Neon guidance requires for schema changes; the app
-- itself queries over the pooled DATABASE_URL.)

CREATE TABLE IF NOT EXISTS notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
  category TEXT NOT NULL DEFAULT 'todo' CHECK (category IN ('todo', 'get')),
  completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Active-notes polling orders by recency within uncompleted rows.
CREATE INDEX IF NOT EXISTS notes_active_created_idx
  ON notes (created_at DESC)
  WHERE completed = false;
