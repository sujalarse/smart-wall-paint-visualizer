const express = require("express"),
  { MongoClient, ObjectId } = require("mongodb"),
  jwt = require("jsonwebtoken"),
  crypto = require("node:crypto"),
  sharp = require("sharp"),
  { promisify } = require("node:util");
const app = express(),
  prod = process.env.NODE_ENV === "production",
  key = process.env.JWT_SECRET || (!prod && crypto.randomBytes(48)),
  uri =
    process.env.MONGODB_URI || (!prod && "mongodb://127.0.0.1:27029/tintroom");
if (!uri || !key || key.length < 32)
  throw Error("Configure MONGODB_URI and JWT_SECRET (32+ characters)");
const mongo = new MongoClient(uri),
  db = mongo.db(),
  users = db.collection("users"),
  projects = db.collection("projects"),
  catalog = db.collection("catalog"),
  events = db.collection("events"),
  settings = db.collection("settings");
function check(ok, status = 400, message = "Check your input and try again") {
  if (!ok) throw Object.assign(Error(message), { codeHTTP: status });
}
const str = (v, n = 50) => {
  check(typeof v === "string" && v.trim() && v.length <= n);
  return v.trim();
};
const id = (v) => new ObjectId(str(v, 24)),
  hex = (v) => {
    check(typeof v === "string" && /^#[a-f0-9]{6}$/i.test(v));
    return v;
  };
const config = async () =>
  (await settings.findOne({ _id: "studio" })) || { open: true, opacity: 90 };
const profile = (u) =>
  u && { name: u.name, admin: u.admin, favourites: u.favourites || [] };
const event = (u, type, value) =>
  events.insertOne({ user: u._id, type, value, at: new Date() });
const hash = (password, salt) => promisify(crypto.scrypt)(password, salt, 64);
if (prod) app.set("trust proxy", 1);
app.use(
  require("helmet")({
    contentSecurityPolicy: {
      directives: {
        "script-src": ["'self'", "'unsafe-eval'"],
        "img-src": ["'self'", "data:", "blob:"],
      },
    },
  }),
  express.static("public"),
);
app.use("/api", require("cookie-parser")(), async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET") check(req.is("application/json"), 415);
  try {
    let { sub } = jwt.verify(req.cookies.session, key, {
      algorithms: ["HS256"],
    });
    req.user = await users.findOne({ _id: id(sub), disabled: { $ne: true } });
  } catch (e) {
    if (e.name?.startsWith("Mongo")) throw e;
  }
  next();
});
app.get("/api/start", async (req, res) =>
  res.json({
    user: profile(req.user),
    items: await catalog.find().toArray(),
    config: await config(),
  }),
);
app.post(
  "/api/auth",
  require("express-rate-limit").rateLimit({
    windowMs: 600000,
    limit: 25,
    message: { error: "Try again in ten minutes" },
  }),
  express.json(),
  async (req, res) => {
    let { email, password, name, register } = req.body;
    email = str(email, 180).toLowerCase();
    check(
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) &&
        typeof password === "string" &&
        password.length >= 8 &&
        password.length <= 128,
    );
    let u = await users.findOne({ email });
    if (register === true) {
      check((await config()).open, 403, "Registration paused");
      check(!u, 409, "Email already registered");
      let salt = crypto.randomUUID();
      u = {
        email,
        name: str(name),
        salt,
        digest: (await hash(password, salt)).toString("hex"),
        admin: false,
        created: new Date(),
      };
      await users.insertOne(u);
    } else
      check(
        u &&
          !u.disabled &&
          crypto.timingSafeEqual(
            await hash(password, u.salt),
            Buffer.from(u.digest, "hex"),
          ),
        401,
        "Sign-in failed",
      );
    await event(u, "login");
    res
      .cookie(
        "session",
        jwt.sign({ sub: String(u._id) }, key, { expiresIn: "8h" }),
        { httpOnly: true, sameSite: "strict", secure: prod },
      )
      .json(profile(u));
  },
);
app.post("/api/logout", (req, res) => res.clearCookie("session").json(true));
app.use("/api", (req, res, next) => {
  check(req.user, 401, "Please sign in again");
  next();
});
app.post(
  "/api/projects",
  require("express-rate-limit").rateLimit({ windowMs: 60000, limit: 15 }),
  express.json({ limit: "10mb" }),
  async ({ user, body: b }, res) => {
    const read = async (data, mask = false) => {
      check(
        typeof data === "string" &&
          /^data:image\/(jpeg|png);base64,/.test(data),
      );
      let image = sharp(Buffer.from(data.split(",")[1], "base64"), {
        limitInputPixels: 4000000,
      });
      let { width, height, format } = await image.metadata();
      check(
        ["jpeg", "png"].includes(format) && width <= 1800 && height <= 1800,
      );
      return {
        width,
        height,
        url: mask
          ? "data:image/png;base64," +
            (await image.png().toBuffer()).toString("base64")
          : "data:image/jpeg;base64," +
            (await image.jpeg({ quality: 94 }).toBuffer()).toString("base64"),
      };
    };
    const photo = await read(b.photo),
      mask = await read(b.mask, true);
    check(mask.width === photo.width && mask.height === photo.height);
    check(
      [0, 1, 2, 3, 4].includes(b.mode) &&
        Number.isInteger(b.size) &&
        b.size >= 10 &&
        b.size <= 300 &&
        Number.isInteger(b.opacity) &&
        b.opacity >= 0 &&
        b.opacity <= 100,
    );
    const p = {
      owner: user._id,
      title: str(b.title),
      photo: photo.url,
      mask: mask.url,
      colour: hex(b.colour),
      secondary: hex(b.secondary),
      mode: b.mode,
      size: b.size,
      opacity: b.opacity,
      created: new Date(),
      thumb: (await read(b.thumb)).url,
    };
    await projects.insertOne(p);
    await event(user, "save");
    res.json({ id: p._id });
  },
);
const scope = (req) => (req.user.admin ? {} : { owner: req.user._id });
const list = (owner) =>
  projects
    .find(owner, { projection: { photo: 0, mask: 0 } })
    .sort({ created: -1 })
    .toArray();
app.get("/api/projects", async (req, res) =>
  res.json(await list({ owner: req.user._id })),
);
app.get("/api/projects/:id", async (req, res) => {
  let p = await projects.findOne({ ...scope(req), _id: id(req.params.id) });
  check(p, 404);
  res.json(p);
});
app.delete("/api/projects/:id", async (req, res) =>
  res.json(
    await projects.deleteOne({ owner: req.user._id, _id: id(req.params.id) }),
  ),
);
app.use(express.json());
app.post("/api/favourites", async ({ user, body }, res) => {
  let favourites = body.items.slice(0, 100).map((x) => str(x, 24));
  await users.updateOne({ _id: user._id }, { $set: { favourites } });
  res.json(favourites);
});
app.post("/api/event", async ({ user, body: b }, res) => {
  check(
    b.type === "upload" ||
      (b.type === "rating" && [1, 2, 3, 4, 5].includes(b.value)) ||
      (b.type === "session" &&
        Number.isFinite(b.value) &&
        b.value >= 0 &&
        b.value <= 28800),
  );
  await event(user, b.type, Number(b.value) || 0);
  res.json(true);
});
app.use("/api/admin", (req, res, next) => {
  check(req.user.admin, 403);
  next();
});
app.get("/api/admin", async (req, res) =>
  res.json({
    users: await users
      .find(
        {},
        {
          projection: { name: 1, email: 1, disabled: 1, admin: 1, created: 1 },
        },
      )
      .toArray(),
    stats: await events
      .aggregate([
        {
          $group: {
            _id: "$type",
            total: { $sum: 1 },
            average: { $avg: "$value" },
          },
        },
      ])
      .toArray(),
    activity: await events.find().sort({ at: -1 }).limit(20).toArray(),
    projects: await list({}),
  }),
);
app.post("/api/admin/users", async ({ body: b }, res) =>
  res.json(
    await users.updateOne(
      { _id: id(b.id), admin: false },
      { $set: { disabled: b.disabled === true } },
    ),
  ),
);
app.post("/api/admin/config", async ({ body: b }, res) => {
  check(Number.isInteger(b.opacity) && b.opacity >= 0 && b.opacity <= 100);
  await settings.updateOne(
    { _id: "studio" },
    { $set: { open: b.open === true, opacity: b.opacity } },
    { upsert: true },
  );
  res.json(true);
});
app.delete("/api/admin/items/:id", async (req, res) =>
  res.json(await catalog.deleteOne({ _id: id(req.params.id) })),
);
app.post("/api/admin/items", async ({ body: b }, res) => {
  let item = { name: str(b.name), kind: b.kind };
  if (b.kind === "shade")
    Object.assign(item, {
      hex: hex(b.hex),
      brand: str(b.brand),
      group: str(b.group),
    });
  else {
    check(
      b.kind === "pattern" &&
        [0, 1, 2, 3, 4].includes(b.mode) &&
        Number.isInteger(b.size) &&
        b.size >= 10 &&
        b.size <= 300,
    );
    Object.assign(item, { size: b.size, mode: b.mode });
  }
  if (b._id) await catalog.replaceOne({ _id: id(b._id) }, item);
  else await catalog.insertOne(item);
  res.json(true);
});
app.use((err, req, res, next) => {
  if (!err.codeHTTP) console.error(err.name);
  res
    .status(err.codeHTTP || err.status || 400)
    .json({
      error: err.codeHTTP
        ? err.message
        : "Request failed. Check the file or input.",
    });
});
async function start() {
  await mongo.connect();
  await users.createIndex({ email: 1 }, { unique: true });
  await projects.createIndex({ owner: 1, created: -1 });
  if (process.argv[2] === "promote") {
    const result = await users.updateOne(
      { email: str(process.argv[3], 180).toLowerCase() },
      { $set: { admin: true, disabled: false } },
    );
    console.log(result.matchedCount ? "Admin enabled" : "Account not found");
    return mongo.close();
  }
  if (!(await settings.findOne({ _id: "seed" }))) {
    await catalog.insertMany(require("./catalog"));
    await settings.insertOne({ _id: "seed" });
  }
  app.listen(process.env.PORT || 3100, prod ? "0.0.0.0" : "127.0.0.1", () =>
    console.log("Tintroom ready"),
  );
}
start().catch((e) => {
  console.error("Startup failed", e.name, e.code);
  process.exit(1);
});
