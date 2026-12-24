'use strict';

// Configure safe isolated test environment defaults BEFORE requiring app modules
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/interviewforge_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_ci_at_least_32_chars';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';
process.env.AI_PROVIDER = 'gemini';
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'test-dummy-gemini-key';
process.env.USE_AI_MOCK = 'false';
process.env.ENABLE_TEST_LOGS = 'false';

const makeMockRes = () => {
  const cookies = {};
  const out = {
    statusCode: null,
    body: null,
    cookies,
    locals: {},
  };

  const res = {
    locals: out.locals,
    status(code) {
      out.statusCode = code;
      return res;
    },
    json(payload) {
      out.body = payload;
      return res;
    },
    send(payload) {
      out.body = payload;
      return res;
    },
    cookie(name, val, opts) {
      cookies[name] = { val, opts };
      return res;
    },
    clearCookie(name, opts) {
      cookies[name] = { val: null, cleared: true, opts };
      return res;
    },
    out,
  };

  return res;
};

const invokeController = async (fn, req) => {
  const res = makeMockRes();
  let err = null;
  await fn(req, res, (e) => {
    err = e;
  });
  if (err) throw err;
  return res.out;
};

const createInMemorySessionStore = () => {
  let store = null;
  return {
    getStore: () => store,
    setStore: (doc) => {
      store = doc;
    },
    mockCreate: async (doc) => {
      store = {
        _id: doc._id || '507f1f77bcf86cd799439099',
        ...doc,
        answers: doc.answers || [],
        evaluations: doc.evaluations || [],
        followUps: doc.followUps || [],
        codeSubmissions: doc.codeSubmissions || [],
        difficultyHistory: doc.difficultyHistory || [],
        liveTranscript: doc.liveTranscript || [],
        status: doc.status || 'in-progress',
        startedAt: doc.startedAt || new Date(Date.now() - 120000),
        toJSON() {
          return { ...this, id: this._id };
        },
      };
      return store;
    },
    mockFindOne: (filter) => {
      const match =
        store &&
        (!filter?._id || String(store._id) === String(filter._id)) &&
        (!filter?.userId || String(store.userId) === String(filter.userId))
          ? store
          : null;
      const q = Promise.resolve(match);
      q.select = () => Promise.resolve(match);
      return q;
    },
    mockFindOneAndUpdate: async (filter, update) => {
      if (!store) return null;
      if (filter?._id && String(store._id) !== String(filter._id)) return null;
      if (filter?.userId && String(store.userId) !== String(filter.userId)) return null;
      if (filter?.status && store.status !== filter.status) return null;

      if (
        filter?.['answers.questionIndex']?.$ne !== undefined &&
        store.answers.some((a) => a.questionIndex === filter['answers.questionIndex'].$ne)
      ) {
        return null;
      }
      if (
        filter?.['evaluations.questionIndex']?.$ne !== undefined &&
        store.evaluations.some((e) => e.questionIndex === filter['evaluations.questionIndex'].$ne)
      ) {
        return null;
      }
      if (
        filter?.['followUps.questionIndex']?.$ne !== undefined &&
        store.followUps.some((f) => f.questionIndex === filter['followUps.questionIndex'].$ne)
      ) {
        return null;
      }
      if (
        filter?.['codeSubmissions.questionIndex']?.$ne !== undefined &&
        store.codeSubmissions.some(
          (c) => c.questionIndex === filter['codeSubmissions.questionIndex'].$ne
        )
      ) {
        return null;
      }
      if (
        filter?.['questions.orderIndex']?.$ne !== undefined &&
        store.questions.some((q) => q.orderIndex === filter['questions.orderIndex'].$ne)
      ) {
        return null;
      }
      if (filter?.followUps?.$elemMatch) {
        const em = filter.followUps.$elemMatch;
        const fu = store.followUps.find((f) => f.questionIndex === em.questionIndex);
        if (!fu || (em.answerText === '' && fu.answerText !== '') || fu.evaluation) {
          return null;
        }
      }

      if (update.$set) {
        for (const [k, v] of Object.entries(update.$set)) {
          if (k.startsWith('followUps.$.')) {
            const prop = k.replace('followUps.$.', '');
            const targetIdx = filter.followUps?.$elemMatch?.questionIndex;
            const fu = store.followUps.find((f) => f.questionIndex === targetIdx);
            if (fu) fu[prop] = v;
          } else {
            store[k] = v;
          }
        }
      }
      if (update.$push) {
        for (const [k, v] of Object.entries(update.$push)) {
          store[k] = store[k] || [];
          store[k].push(v);
        }
      }
      for (const [k, v] of Object.entries(update)) {
        if (!k.startsWith('$')) {
          store[k] = v;
        }
      }

      return store;
    },
  };
};

module.exports = {
  makeMockRes,
  invokeController,
  createInMemorySessionStore,
};
