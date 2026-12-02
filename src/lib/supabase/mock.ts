import type { Database } from '@/lib/types';

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return false;
  if (
    url.includes('your_supabase') ||
    url.includes('your-project') ||
    key.includes('your_supabase') ||
    key.includes('your-anon-key')
  ) {
    return false;
  }
  return url.startsWith('http://') || url.startsWith('https://');
}

export const MOCK_SESSION_COOKIE = 'quizwise_mock_session';

interface MockUserRecord {
  id: string;
  email: string;
  password: string;
  created_at: string;
}

interface MockDbState {
  users: MockUserRecord[];
  profiles: Database['public']['Tables']['profiles']['Row'][];
  quizzes: Database['public']['Tables']['quizzes']['Row'][];
  questions: Database['public']['Tables']['questions']['Row'][];
  participants: Database['public']['Tables']['participants']['Row'][];
  attempts: Database['public']['Tables']['attempts']['Row'][];
  answers: Database['public']['Tables']['answers']['Row'][];
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const DEMO_USER_ID = '11111111-1111-4111-8111-111111111111';
const DEMO_QUIZ_ID = '22222222-2222-4222-8222-222222222222';

function getMockDb(): MockDbState {
  const g = globalThis as unknown as { __quizwiseMockDb?: MockDbState };
  if (!g.__quizwiseMockDb) {
    const now = new Date().toISOString();
    g.__quizwiseMockDb = {
      users: [
        {
          id: DEMO_USER_ID,
          email: 'teacher@quizwise.app',
          password: 'password123',
          created_at: now,
        },
      ],
      profiles: [
        {
          id: DEMO_USER_ID,
          email: 'teacher@quizwise.app',
          created_at: now,
        },
      ],
      quizzes: [
        {
          id: DEMO_QUIZ_ID,
          teacher_id: DEMO_USER_ID,
          title: 'General Science Starter Quiz',
          description: 'A sample interactive quiz ready to preview, edit, or share.',
          is_active: true,
          quiz_mode: 'practice',
          time_limit: 300,
          created_at: now,
        },
      ],
      questions: [
        {
          id: '33333333-3333-4333-8333-333333333331',
          quiz_id: DEMO_QUIZ_ID,
          question_text: 'Which planet is known as the Red Planet?',
          question_type: 'MCQ single',
          options: {
            options: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
            correctAnswers: ['Mars'],
          },
          image_url: null,
        },
        {
          id: '33333333-3333-4333-8333-333333333332',
          quiz_id: DEMO_QUIZ_ID,
          question_text: 'Water boils at 100 degrees Celsius at standard atmospheric pressure.',
          question_type: 'True/False',
          options: {
            options: ['True', 'False'],
            correctAnswers: ['True'],
          },
          image_url: null,
        },
        {
          id: '33333333-3333-4333-8333-333333333333',
          quiz_id: DEMO_QUIZ_ID,
          question_text: 'What is the chemical symbol for gold? (single word)',
          question_type: 'Short Answer',
          options: {
            options: [],
            correctAnswers: ['au'],
          },
          image_url: null,
        },
      ],
      participants: [],
      attempts: [],
      answers: [],
    };
  }
  return g.__quizwiseMockDb;
}

export interface CookieAdapter {
  getSessionUserId: () => Promise<string | null> | string | null;
  setSessionUserId: (userId: string | null) => Promise<void> | void;
}

type TableName = keyof Database['public']['Tables'];

function applySelectRelations(table: TableName, row: any, selectClause: string, db: MockDbState) {
  const cloned = { ...row };
  if (table === 'participants' && selectClause.includes('attempts')) {
    cloned.attempts = db.attempts.filter((a) => a.participant_id === row.id);
  }
  if (table === 'attempts' && selectClause.includes('participants')) {
    const p = db.participants.find((item) => item.id === row.participant_id) || null;
    cloned.participants = p ? { id: p.id, name: p.name, email: p.email } : null;
  }
  if (table === 'answers' && selectClause.includes('questions')) {
    const q = db.questions.find((item) => item.id === row.question_id) || null;
    cloned.questions = q
      ? {
          id: q.id,
          question_text: q.question_text,
          question_type: q.question_type,
          options: q.options,
        }
      : null;
  }
  return cloned;
}

class MockQueryBuilder {
  private table: TableName;
  private mode: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private selectClause = '*';
  private filters: Array<{ col: string; val: any }> = [];
  private orderBy: { col: string; ascending: boolean } | null = null;
  private limitCount: number | null = null;
  private singleMode: 'none' | 'single' | 'maybeSingle' = 'none';
  private payload: any = null;
  private returnAfterMutation = false;

  constructor(table: TableName) {
    this.table = table;
  }

  select(columns = '*') {
    if (this.mode === 'insert' || this.mode === 'update' || this.mode === 'delete') {
      this.returnAfterMutation = true;
    } else {
      this.mode = 'select';
    }
    this.selectClause = columns;
    return this;
  }

  insert(data: any) {
    this.mode = 'insert';
    this.payload = data;
    return this;
  }

  update(data: any) {
    this.mode = 'update';
    this.payload = data;
    return this;
  }

  delete() {
    this.mode = 'delete';
    return this;
  }

  eq(col: string, val: any) {
    this.filters.push({ col, val });
    return this;
  }

  order(col: string, options?: { ascending?: boolean }) {
    this.orderBy = { col, ascending: options?.ascending ?? true };
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  single() {
    this.singleMode = 'single';
    return this;
  }

  maybeSingle() {
    this.singleMode = 'maybeSingle';
    return this;
  }

  private async execute(): Promise<{ data: any; error: any }> {
    const db = getMockDb();
    const rows = db[this.table] as any[];

    if (this.mode === 'insert') {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const now = new Date().toISOString();
      const inserted = items.map((item) => {
        const base: any = { ...item };
        if (!base.id) base.id = generateUuid();
        if (this.table === 'quizzes') {
          if (base.is_active === undefined) base.is_active = false;
          if (!base.quiz_mode) base.quiz_mode = 'practice';
          if (base.time_limit === undefined) base.time_limit = null;
          if (!base.created_at) base.created_at = now;
        } else if (this.table === 'participants') {
          if (!base.created_at) base.created_at = now;
        } else if (this.table === 'attempts') {
          if (!base.submitted_at) base.submitted_at = now;
        }
        return base;
      });
      rows.push(...inserted);

      if (this.singleMode === 'single' || this.singleMode === 'maybeSingle') {
        return { data: inserted[0] ?? null, error: null };
      }
      return { data: this.returnAfterMutation ? inserted : null, error: null };
    }

    const matchesFilters = (r: any) => this.filters.every((f) => r[f.col] === f.val);

    if (this.mode === 'update') {
      const updated: any[] = [];
      for (const r of rows) {
        if (matchesFilters(r)) {
          Object.assign(r, this.payload);
          updated.push(r);
        }
      }
      if (this.singleMode === 'single') {
        return updated[0]
          ? { data: updated[0], error: null }
          : { data: null, error: { message: 'Row not found' } };
      }
      return { data: this.returnAfterMutation ? updated : null, error: null };
    }

    if (this.mode === 'delete') {
      const removed: any[] = [];
      for (let i = rows.length - 1; i >= 0; i--) {
        if (matchesFilters(rows[i])) {
          const [deletedRow] = rows.splice(i, 1);
          removed.push(deletedRow);
          if (this.table === 'quizzes') {
            db.questions = db.questions.filter((q) => q.quiz_id !== deletedRow.id);
            const removedParticipants = db.participants
              .filter((p) => p.quiz_id === deletedRow.id)
              .map((p) => p.id);
            db.participants = db.participants.filter((p) => p.quiz_id !== deletedRow.id);
            const removedAttempts = db.attempts
              .filter((a) => a.quiz_id === deletedRow.id || removedParticipants.includes(a.participant_id))
              .map((a) => a.id);
            db.attempts = db.attempts.filter(
              (a) => a.quiz_id !== deletedRow.id && !removedParticipants.includes(a.participant_id)
            );
            db.answers = db.answers.filter((ans) => !removedAttempts.includes(ans.attempt_id));
          } else if (this.table === 'attempts') {
            db.answers = db.answers.filter((ans) => ans.attempt_id !== deletedRow.id);
          }
        }
      }
      return { data: this.returnAfterMutation ? removed : null, error: null };
    }

    // SELECT
    let result = rows.filter(matchesFilters).map((r) => applySelectRelations(this.table, r, this.selectClause, db));

    if (this.orderBy) {
      const { col, ascending } = this.orderBy;
      result.sort((a, b) => {
        const av = a[col];
        const bv = b[col];
        if (av === bv) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        return (av > bv ? 1 : -1) * (ascending ? 1 : -1);
      });
    }

    if (this.limitCount !== null) {
      result = result.slice(0, this.limitCount);
    }

    if (this.singleMode === 'single') {
      if (result.length === 0) {
        return { data: null, error: { message: 'No rows found', code: 'PGRST116' } };
      }
      return { data: result[0], error: null };
    }

    if (this.singleMode === 'maybeSingle') {
      return { data: result[0] ?? null, error: null };
    }

    return { data: result, error: null };
  }

  then<TResult1 = { data: any; error: any }, TResult2 = never>(
    onfulfilled?: ((value: { data: any; error: any }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

function toAuthUser(u: MockUserRecord) {
  return {
    id: u.id,
    email: u.email,
    aud: 'authenticated',
    role: 'authenticated',
    created_at: u.created_at,
    app_metadata: {},
    user_metadata: {},
  };
}

export function createMockSupabaseClient(cookieAdapter: CookieAdapter): any {
  const auth = {
    async getUser() {
      const userId = await cookieAdapter.getSessionUserId();
      if (!userId) return { data: { user: null }, error: null };
      const db = getMockDb();
      const found = db.users.find((u) => u.id === userId) || null;
      return { data: { user: found ? toAuthUser(found) : null }, error: null };
    },

    async getSession() {
      const { data } = await auth.getUser();
      const session = data.user
        ? {
            access_token: `mock-token-${data.user.id}`,
            refresh_token: `mock-refresh-${data.user.id}`,
            user: data.user,
          }
        : null;
      return { data: { session }, error: null };
    },

    async signUp({ email, password }: { email: string; password: string; options?: any }) {
      const db = getMockDb();
      const normalized = email.trim().toLowerCase();
      const existing = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (existing) {
        return { data: { user: null, session: null }, error: { message: 'User already registered.' } };
      }
      const user: MockUserRecord = {
        id: generateUuid(),
        email: normalized,
        password,
        created_at: new Date().toISOString(),
      };
      db.users.push(user);
      return { data: { user: toAuthUser(user), session: null }, error: null };
    },

    async signInWithPassword({ email, password }: { email: string; password: string }) {
      const db = getMockDb();
      const normalized = email.trim().toLowerCase();
      const user = db.users.find((u) => u.email.toLowerCase() === normalized && u.password === password);
      if (!user) {
        return {
          data: { user: null, session: null },
          error: { message: 'Invalid login credentials' },
        };
      }
      await cookieAdapter.setSessionUserId(user.id);
      const authUser = toAuthUser(user);
      return {
        data: {
          user: authUser,
          session: {
            access_token: `mock-token-${user.id}`,
            refresh_token: `mock-refresh-${user.id}`,
            user: authUser,
          },
        },
        error: null,
      };
    },

    async signOut() {
      await cookieAdapter.setSessionUserId(null);
      return { error: null };
    },

    async resetPasswordForEmail(_email: string, _options?: any) {
      return { data: {}, error: null };
    },

    async updateUser({ password }: { password?: string }) {
      const userId = await cookieAdapter.getSessionUserId();
      const db = getMockDb();
      const user = db.users.find((u) => u.id === userId);
      if (!user) {
        return { data: { user: null }, error: { message: 'Not authenticated' } };
      }
      if (password) {
        user.password = password;
      }
      return { data: { user: toAuthUser(user) }, error: null };
    },

    async setSession(_tokens: { access_token: string; refresh_token: string }) {
      return auth.getSession();
    },

    async exchangeCodeForSession(_code: string) {
      return auth.getSession();
    },
  };

  return {
    auth,
    from(table: TableName) {
      return new MockQueryBuilder(table);
    },
  };
}
