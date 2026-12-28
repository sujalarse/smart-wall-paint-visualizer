const { MongoClient } = require("mongodb"),
  { spawn } = require("child_process"),
  assert = require("node:assert/strict");
const uri =
  "mongodb://127.0.0.1:27029/test_" +
  require("crypto").randomUUID().replaceAll("-", "");
const mongo = new MongoClient(uri);
async function main() {
  const server = spawn(process.execPath, ["server.js"], {
    env: { ...process.env, PORT: 3117, MONGODB_URI: uri, NODE_ENV: "test" },
  });
  try {
    await new Promise((resolve, reject) => {
      server.stdout.once("data", resolve);
      server.on("exit", () => reject(Error("Check MongoDB and port 3117")));
    });
    let cookie = "";
    async function call(path, body, status = 200, method) {
      const res = await fetch("http://127.0.0.1:3117/api/" + path, {
        method: method || (body ? "POST" : "GET"),
        headers: { cookie, "Content-Type": "application/json" },
        body: body
          ? JSON.stringify(body)
          : method === "DELETE"
            ? "{}"
            : undefined,
      });
      assert.equal(res.status, status, path);
      if (res.headers.has("set-cookie"))
        cookie = res.headers.get("set-cookie").split(";")[0];
      return res.json();
    }
    const user = {
      email: "qa@example.invalid",
      password: require("crypto").randomUUID(),
      register: true,
      name: "Tester",
      admin: true,
    };
    await call("admin", null, 401);
    assert.equal((await call("auth", user)).admin, false);
    await call("admin", null, 403);
    await call("projects", { photo: "wrong" }, 400);
    let photo =
      "data:image/jpeg;base64," +
      require("fs").readFileSync("public/room.jpg", "base64");
    let { id } = await call("projects", {
      photo,
      mask: photo,
      thumb: photo,
      title: "Sample",
      colour: "#abcdef",
      secondary: "#ffffff",
      opacity: 80,
      size: 50,
      mode: 1,
    });
    await call("auth", { ...user, email: "other@example.invalid" });
    await call("projects/" + id, null, 404);
    await call("projects/" + id, null, 200, "DELETE");
    await mongo
      .db()
      .collection("users")
      .updateOne({ email: "other@example.invalid" }, { $set: { admin: true } });
    let d = await call("admin");
    assert.equal(d.projects.length, 1);
    assert(!JSON.stringify(d).includes("digest"));
    await call("admin/config", { open: false, opacity: 65 });
    await call("auth", { ...user, email: "paused@example.invalid" }, 403);
    await call("admin/items", {
      kind: "pattern",
      name: "Test",
      size: 40,
      mode: 3,
    });
    let item = (await call("start")).items.find((x) => x.name === "Test");
    await call("admin/items", { ...item, size: 80 });
    await call("admin/items/" + item._id, null, 200, "DELETE");
    assert(!(await call("start")).items.some((x) => x.name === "Test"));
    await call("admin/users", {
      id: d.users.find((x) => !x.admin)._id,
      disabled: true,
    });
    await call("auth", { ...user, register: false }, 401);
    console.log(
      "Passed authentication, access, image validation, owner isolation, admin settings, catalogue CRUD and disabled login",
    );
  } finally {
    server.kill();
    await mongo.db().dropDatabase();
    await mongo.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
