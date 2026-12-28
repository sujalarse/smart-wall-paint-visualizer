import "zone.js";
import "@angular/compiler";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/fraunces/latin-500.css";
import { Component, ChangeDetectorRef, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  Brush,
  Eraser,
  Undo2,
  Redo2,
  Download,
  Upload,
  SplitSquareHorizontal,
  Heart,
  PenTool,
  Trash2,
  Check,
  Plus,
  Bookmark,
  ChevronDown,
  CircleHelp,
  ArrowRight,
  Palette,
  FolderOpen,
  X,
  Menu,
  createIcons,
} from "lucide";
import template from "./view.html";
import { canvas, paint, image, sample } from "./paint";
const icons = {
  Brush,
  Eraser,
  Undo2,
  Redo2,
  Download,
  Upload,
  SplitSquareHorizontal,
  Heart,
  PenTool,
  Trash2,
  Check,
  Plus,
  Bookmark,
  ChevronDown,
  CircleHelp,
  ArrowRight,
  Palette,
  FolderOpen,
  X,
  Menu,
};
class Studio {
  cd = inject(ChangeDetectorRef);
  page = "studio";
  title = "Living room";
  items = [];
  config = {};
  colour = "#d48769";
  secondary = "#f3ead9";
  opacity = 90;
  mode = 0;
  size = 60;
  tool = "Brush";
  radius = 28;
  undo = [];
  redo = [];
  points = [];
  tab = "Colours";
  filter = "All";
  split = 50;
  email = "";
  password = "";
  name = "";
  gallery = [];
  draft = {};
  start = Date.now();
  modes = ["Solid", "Two tone", "Stripes", "Checks", "Dots"];
  tools = ["Brush", "Pen tool", "Eraser"];
  async api(path, body, method) {
    let r = await fetch("/api/" + path, {
      method: method || (body ? "POST" : "GET"),
      headers: { "Content-Type": "application/json" },
      body: body
        ? JSON.stringify(body)
        : method === "DELETE"
          ? "{}"
          : undefined,
    });
    let data = await r.json().catch(() => ({ error: "Request failed" }));
    if (!r.ok) throw Error(data.error || "Request failed");
    return data;
  }
  async run(fn) {
    try {
      await fn();
    } catch (e) {
      this.notify(e.message || "Try again");
    } finally {
      this.update();
    }
  }
  update() {
    this.cd.detectChanges();
    createIcons({ icons });
    if (this.page === "studio") this.draw();
  }
  notify(s) {
    this.notice = s;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.notice = "";
      this.cd.detectChanges();
    }, 4200);
    this.cd.detectChanges();
  }
  async ngOnInit() {
    window.onhashchange = () => this.route();
    window.addEventListener("pagehide", () => {
      if (this.user) this.logSession();
    });
    await this.run(async () => {
      await this.load("/room.jpg");
      await this.reload();
      this.opacity = this.config.opacity;
      this.render();
      this.route();
    });
  }
  sampleRoom() {
    this.run(async () => {
      await this.load("/room.jpg");
      this.go("studio");
    });
  }
  async reload() {
    Object.assign(this, await this.api("start"));
  }
  go(p) {
    if (location.hash === "#" + p) this.route();
    else location.hash = p;
  }
  route() {
    this.run(async () => {
      clearInterval(this.poll);
      let p = location.hash.slice(1) || "studio";
      if (["saved", "admin"].includes(p) && !this.user) {
        this.next = p;
        p = "login";
      }
      if (p === "admin" && !this.user?.admin) p = "studio";
      this.page = [
        "studio",
        "login",
        "register",
        "upload",
        "saved",
        "admin",
        "guide",
        "palette",
      ].includes(p)
        ? p
        : "studio";
      this.points = [];
      this.drag = false;
      this.compare = false;
      this.accepted = false;
      window.scrollTo(0, 0);
      if (p === "saved") this.gallery = await this.api("projects");
      if (p === "admin") {
        await this.stats();
        this.poll = setInterval(() => this.run(() => this.stats()), 15000);
      }
    });
  }
  async stats() {
    this.dashboard = await this.api("admin");
  }
  get shades() {
    return this.items.filter((i) => i.kind === "shade");
  }
  get patterns() {
    return this.items.filter((i) => i.kind === "pattern");
  }
  get groups() {
    return ["All", "Favourites", ...new Set(this.shades.map((i) => i.group))];
  }
  get visible() {
    return this.shades.filter(
      (i) =>
        this.filter === "All" ||
        i.group === this.filter ||
        (this.filter === "Favourites" && this.fav(i)),
    );
  }
  get selected() {
    return this.shades.find((i) => i.hex === this.colour);
  }
  fav(i) {
    return this.user?.favourites?.includes(i?._id);
  }
  star(i) {
    if (!this.user) return this.go("login");
    this.run(async () => {
      let a = this.user.favourites;
      this.user.favourites = await this.api("favourites", {
        items: this.fav(i) ? a.filter((x) => x !== i._id) : [i._id, ...a],
      });
    });
  }
  choose(i) {
    this.colour = i.hex;
    this.render();
    if (this.page === "palette") this.go("studio");
  }
  pattern(i) {
    this.mode = i.mode;
    this.size = i.size;
    this.render();
  }
  async load(src, p) {
    let im = await image(src),
      ratio = Math.min(1, 1600 / Math.max(im.width, im.height));
    let photo = canvas(
      Math.max(1, Math.round(im.width * ratio)),
      Math.max(1, Math.round(im.height * ratio)),
    );
    photo.getContext("2d").drawImage(im, 0, 0, photo.width, photo.height);
    let mask = canvas(photo.width, photo.height);
    if (p) {
      mask.getContext("2d").drawImage(await image(p.mask), 0, 0);
      for (let k of ["colour", "secondary", "size", "mode", "opacity", "title"])
        this[k] = p[k];
    } else {
      if (src === "/room.jpg") sample(mask);
      this.title = src === "/room.jpg" ? "Living room" : "My room";
      this.mode = 0;
      this.opacity = this.config.opacity ?? 90;
    }
    this.photo = photo;
    this.mask = mask;
    this.undo = [];
    this.redo = [];
    this.points = [];
    this.compare = false;
    this.tool = "Brush";
    this.render();
  }
  upload(file) {
    this.run(async () => {
      if (
        !file ||
        !["image/jpeg", "image/png"].includes(file.type) ||
        file.size > 10000000
      )
        throw Error("Choose a JPG or PNG up to 10 MB");
      const url = URL.createObjectURL(file);
      try {
        await this.load(url);
        this.go("studio");
        this.notify("Brush over a wall or outline it with the pen.");
        if (this.user) await this.api("event", { type: "upload" });
      } finally {
        URL.revokeObjectURL(url);
      }
    });
  }
  render() {
    if (this.photo) {
      this.result = paint(this.photo, this.mask, this);
      this.draw();
    }
  }
  draw() {
    const el = document.querySelector("#room");
    if (!el || !this.result) return;
    let w = (el.width = this.result.width),
      h = (el.height = this.result.height),
      c = el.getContext("2d");
    c.drawImage(this.result, 0, 0);
    if (this.compare) {
      let x = (w * this.split) / 100;
      c.drawImage(this.photo, 0, 0, x, h, 0, 0, x, h);
      c.fillStyle = "white";
      c.fillRect(x, 0, 4, h);
    }
    if (this.points.length) {
      c.strokeStyle = "white";
      c.fillStyle = "#603ae5";
      c.lineWidth = w / 350;
      c.beginPath();
      for (let [x, y] of this.points) c.lineTo(x, y);
      c.stroke();
      for (let [x, y] of this.points) {
        c.beginPath();
        c.arc(x, y, w / 135, 0, 7);
        c.fill();
        c.stroke();
      }
    }
  }
  snapshot() {
    let c = canvas(this.mask.width, this.mask.height);
    c.getContext("2d").drawImage(this.mask, 0, 0);
    return c;
  }
  remember() {
    this.undo.push(this.snapshot());
    if (this.undo.length > 12) this.undo.shift();
    this.redo = [];
  }
  history(from, to) {
    if (this.points.length) {
      this.points.pop();
      return this.draw();
    }
    if (!from.length) return;
    to.push(this.mask);
    this.mask = from.pop();
    this.render();
  }
  clear() {
    this.remember();
    this.mask
      .getContext("2d")
      .clearRect(0, 0, this.mask.width, this.mask.height);
    this.points = [];
    this.render();
  }
  pointer(e, down) {
    if (this.compare || !this.mask || !e.isPrimary || (!down && !this.drag))
      return;
    let r = e.target.getBoundingClientRect(),
      scale = this.mask.width / r.width,
      x = (e.clientX - r.left) * scale,
      y = (e.clientY - r.top) * scale;
    if (this.tool === "Pen tool") {
      if (down) this.points.push([x, y]);
      return this.draw();
    }
    if (down) {
      e.target.setPointerCapture(e.pointerId);
      this.remember();
      this.drag = true;
      this.last = [x, y];
    }
    let c = this.mask.getContext("2d");
    c.globalCompositeOperation =
      this.tool === "Eraser" ? "destination-out" : "source-over";
    c.lineCap = "round";
    c.lineWidth = this.radius * scale;
    c.beginPath();
    c.moveTo(...this.last);
    c.lineTo(x + 0.01, y);
    c.stroke();
    this.last = [x, y];
    if (!this.frame)
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.render();
      });
  }
  fill() {
    if (this.points.length < 3) return;
    this.remember();
    let c = this.mask.getContext("2d");
    c.globalCompositeOperation = "source-over";
    c.beginPath();
    for (let p of this.points) c.lineTo(...p);
    c.closePath();
    c.fill();
    this.points = [];
    this.render();
  }
  download() {
    let a = document.createElement("a");
    a.href = this.result.toDataURL();
    a.download = this.title + ".png";
    a.click();
  }
  save() {
    if (!this.user) {
      this.next = "studio";
      this.notify("Sign in, then click Save design again.");
      return this.go("login");
    }
    if (
      !confirm(
        "Save a new copy? Administrators can review saved room photos and designs.",
      )
    )
      return;
    this.run(async () => {
      let t = canvas(
        320,
        Math.max(1, Math.round((320 * this.mask.height) / this.mask.width)),
      );
      if (t.height > 640) t.height = 640;
      t.getContext("2d").drawImage(this.result, 0, 0, t.width, t.height);
      let { colour, secondary, opacity, size, mode, title } = this;
      await this.api("projects", {
        colour,
        secondary,
        opacity,
        size,
        mode,
        title,
        thumb: t.toDataURL("image/jpeg"),
        photo: this.photo.toDataURL("image/jpeg", 0.93),
        mask: this.mask.toDataURL(),
      });
      this.notify("New version saved to My designs");
    });
  }
  open(p) {
    this.run(async () => {
      let data = await this.api("projects/" + p._id);
      await this.load(data.photo, data);
      this.go("studio");
    });
  }
  remove(p) {
    if (confirm("Delete this saved version?"))
      this.run(async () => {
        await this.api("projects/" + p._id, null, "DELETE");
        this.route();
      });
  }
  auth() {
    this.run(async () => {
      this.user = await this.api("auth", {
        email: this.email,
        password: this.password,
        name: this.name,
        register: this.page === "register",
      });
      this.password = "";
      this.start = Date.now();
      this.go(this.next || "studio");
      this.next = "";
    });
  }
  logSession() {
    return fetch("/api/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        type: "session",
        value: Math.min(28800, Math.round((Date.now() - this.start) / 1000)),
      }),
    });
  }
  logout() {
    this.run(async () => {
      await this.logSession();
      await this.api("logout", {});
      this.user = null;
      location.hash = "studio";
      location.reload();
    });
  }
  rate(value) {
    this.run(async () => {
      await this.api("event", { type: "rating", value });
      this.notify("Thank you for rating Tintroom");
    });
  }
  edit(i) {
    this.draft = { ...i };
  }
  admin(path, body, del = false) {
    if (del && !confirm("Remove from the catalogue?")) return;
    this.run(async () => {
      await this.api("admin/" + path, body, del ? "DELETE" : "POST");
      this.draft = {};
      await this.reload();
      await this.stats();
      this.notify("Updated");
    });
  }
  owner(id) {
    return this.dashboard?.users.find((u) => u._id === id)?.name || "Unknown";
  }
  metric(type) {
    const row = this.dashboard.stats.find((x) => x._id === type);
    return type === "session" || type === "rating"
      ? (row?.average.toFixed(1) ?? "—")
      : row?.total || 0;
  }
}
Component({
  selector: "studio-root",
  standalone: true,
  imports: [CommonModule],
  template,
})(Studio);
bootstrapApplication(Studio);
