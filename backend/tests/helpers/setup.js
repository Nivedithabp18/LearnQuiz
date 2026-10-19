// Loaded first by every test file. These tests never touch a real database or server:
//   - `express`, `mongoose` and `dotenv` are always replaced with small fakes
//   - `jsonwebtoken` and `bcryptjs` use the REAL packages when installed (fakes only if missing)
//   - each test replaces the Mongoose models with in-memory versions
const Module = require('module');

const alwaysFake = {
  express: './fakes/express',
  mongoose: './fakes/mongoose',
  dotenv: './fakes/dotenv',
};
const fakeIfMissing = {
  jsonwebtoken: './fakes/jsonwebtoken',
  bcryptjs: './fakes/bcryptjs',
};

const originalLoad = Module._load;
Module._load = function load(request, parent, isMain) {
  if (alwaysFake[request]) return require(alwaysFake[request]);
  if (fakeIfMissing[request]) {
    try {
      return originalLoad.apply(this, arguments);
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
      return require(fakeIfMissing[request]);
    }
  }
  return originalLoad.apply(this, arguments);
};
