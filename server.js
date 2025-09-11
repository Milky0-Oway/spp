const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const port = 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});
const upload = multer({ storage });

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

let tasks = [];
let taskId = 1;

app.get("/", (req, res) => {
  const statusFilter = req.query.status || "all";
  const startDate = req.query.startDate || null;
  const endDate = req.query.endDate || null;
  const searchQuery = req.query.search || "";
  let filteredTasks = tasks;

  if (statusFilter === "favorites") {
    filteredTasks = filteredTasks.filter((task) => task.isFavorite);
  } else if (statusFilter !== "all") {
    filteredTasks = filteredTasks.filter(
      (task) => task.status === statusFilter
    );
  }

  if (startDate && endDate) {
    filteredTasks = filteredTasks.filter((task) => {
      if (!task.dueDate) return false;
      const taskDate = new Date(task.dueDate);
      return taskDate >= new Date(startDate) && taskDate <= new Date(endDate);
    });
  }

  if (searchQuery) {
    filteredTasks = filteredTasks.filter((task) =>
      task.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }

  res.render("index", {
    tasks: filteredTasks,
    statusFilter,
    startDate,
    endDate,
    searchQuery,
  });
});

app.get("/task/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const task = tasks.find((t) => t.id === id);
  if (!task) {
    return res.status(404).send("Задача не найдена");
  }
  res.render("task", { task });
});

app.post("/add", (req, res) => {
  const { title, description, dueDate } = req.body;
  tasks.push({
    id: taskId++,
    title,
    description: description || "",
    status: "pending",
    dueDate: dueDate || null,
    attachments: [],
    isFavorite: false,
  });
  res.redirect("/");
});

app.post("/update/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const { status, dueDate } = req.body;
  const task = tasks.find((t) => t.id === id);

  if (task) {
    if (status) task.status = status;
    if (dueDate) task.dueDate = dueDate;
  }

  res.redirect("/");
});

app.post("/toggle-favorite/:id", (req, res) => {
  const id = parseInt(req.params.id);
  const task = tasks.find((t) => t.id === id);

  if (task) {
    task.isFavorite = !task.isFavorite;
  }

  res.redirect("/");
});

app.post("/attach/:id", upload.single("file"), (req, res) => {
  const id = parseInt(req.params.id);
  const task = tasks.find((t) => t.id === id);

  if (task && req.file) {
    task.attachments.push(req.file.filename);
  }

  res.redirect("/");
});

app.listen(port, () => {
  console.log(`Сервер запущен на http://localhost:${port}`);
});
