const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const cookieParser = require("cookie-parser");

const app = express();
const port = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "http://localhost:5173");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept"
  );
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Credentials", "true");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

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
app.use(express.static(path.join(__dirname, "dist")));

let tasks = [];
let taskId = 1;

let users = [];

const initUsers = async () => {
  const hashedPassword = await bcrypt.hash("password", 10);
  users = [{ username: "admin", password: hashedPassword }];
};
initUsers();

const JWT_SECRET = "your-secret-key";

const authMiddleware = (req, res, next) => {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
};

app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res
      .status(400)
      .json({ error: "Username and password are required" });
  }
  const existingUser = users.find((u) => u.username === username);
  if (existingUser) {
    return res.status(409).json({ error: "Username already exists" });
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  users.push({ username, password: hashedPassword });
  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: "1h" });
  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "strict",
  });
  res.json({ success: true });
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = users.find((u) => u.username === username);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ username: user.username }, JWT_SECRET, {
    expiresIn: "1h",
  });
  res.cookie("token", token, {
    httpOnly: true,
    secure: false,
    sameSite: "strict",
  });
  res.json({ success: true });
});

app.post("/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ success: true });
});

app.get("/tasks", authMiddleware, (req, res) => {
  const { status, startDate, endDate, search } = req.query;
  let filteredTasks = tasks;

  if (status === "favorites") {
    filteredTasks = filteredTasks.filter((task) => task.isFavorite);
  } else if (status && status !== "all") {
    filteredTasks = filteredTasks.filter((task) => task.status === status);
  }

  if (startDate && endDate) {
    filteredTasks = filteredTasks.filter((task) => {
      if (!task.dueDate) return false;
      const taskDate = new Date(task.dueDate);
      return taskDate >= new Date(startDate) && taskDate <= new Date(endDate);
    });
  }

  if (search) {
    filteredTasks = filteredTasks.filter((task) =>
      task.title.toLowerCase().includes(search.toLowerCase())
    );
  }

  res.status(200).json(filteredTasks);
});

app.get("/tasks/:id", authMiddleware, (req, res) => {
  const id = parseInt(req.params.id);
  const task = tasks.find((t) => t.id === id);
  if (!task) {
    return res.status(404).json({ error: "Задача не найдена" });
  }
  res.status(200).json(task);
});

app.post("/tasks", authMiddleware, (req, res) => {
  const { title, description, dueDate } = req.body;
  if (!title) {
    return res.status(400).json({ error: "Название задачи обязательно" });
  }
  const newTask = {
    id: taskId++,
    title,
    description: description || "",
    status: "pending",
    dueDate: dueDate || null,
    attachments: [],
    isFavorite: false,
  };
  tasks.push(newTask);
  res.status(201).json(newTask);
});

app.put("/tasks/:id", authMiddleware, (req, res) => {
  const id = parseInt(req.params.id);
  const task = tasks.find((t) => t.id === id);
  if (!task) {
    return res.status(404).json({ error: "Задача не найдена" });
  }
  const { status, dueDate, isFavorite } = req.body;
  if (status) task.status = status;
  if (dueDate !== undefined) task.dueDate = dueDate;
  if (isFavorite !== undefined) task.isFavorite = isFavorite;
  res.status(200).json(task);
});

app.delete("/tasks/:id", authMiddleware, (req, res) => {
  const id = parseInt(req.params.id);
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Задача не найдена" });
  }
  tasks.splice(index, 1);
  res.status(200).json({ message: "Задача удалена" });
});

app.post(
  "/tasks/:id/attachments",
  authMiddleware,
  upload.single("file"),
  (req, res) => {
    const id = parseInt(req.params.id);
    const task = tasks.find((t) => t.id === id);
    if (!task) {
      return res.status(404).json({ error: "Задача не найдена" });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Файл не загружен" });
    }
    task.attachments.push(req.file.filename);
    res.status(200).json({ filename: req.file.filename });
  }
);

app.listen(port, () => {
  console.log(`REST API сервер запущен на http://localhost:${port}`);
});
