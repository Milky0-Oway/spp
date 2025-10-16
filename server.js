const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const cookieParser = require("cookie-parser");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const port = 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

// Настройка multer для загрузки файлов (REST endpoint)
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

// Статическая папка для загруженных файлов и фронтенда
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(express.static(path.join(__dirname, "dist")));

// Хранение задач в памяти
let tasks = [];
let taskId = 1;

// Хранение пользователей в памяти
let users = [];

// Инициализация пользователя
const initUsers = async () => {
  const hashedPassword = await bcrypt.hash("password", 10);
  users = [{ username: "admin", password: hashedPassword }];
};
initUsers();

const JWT_SECRET = "your-secret-key";

// Middleware для аутентификации REST (для файлов)
const authRestMiddleware = (req, res, next) => {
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

// Файловая загрузка через REST (требует JWT cookie)
app.post(
  "/tasks/:id/attachments",
  authRestMiddleware,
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

    // Обновляем задачу и рассылаем обновление через Socket.IO
    task.attachments.push(req.file.filename);
    io.emit("taskUpdated", task);

    res.status(200).json({ filename: req.file.filename });
  }
);

// Socket.IO middleware - ИСПРАВЛЕНО: подключаемся БЕЗ токена, аутентификация через события
io.use((socket, next) => {
  // Разрешаем подключение без токена для login/register
  // Аутентификация будет происходить через события login/register
  next();
});

// Обработка подключения Socket.IO
io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id}`);

  let authenticatedUser = null;

  // Проверяем токен при подключении (опционально)
  const token = socket.handshake.auth.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      authenticatedUser = decoded;
      socket.user = decoded;
      console.log(`User ${socket.user.username} authenticated on connect`);
      socket.emit("tasks", tasks);
    } catch (err) {
      console.log("Invalid token on connect");
    }
  }

  // Событие login
  socket.on("login", async (credentials, callback) => {
    try {
      const { username, password } = credentials;
      const user = users.find((u) => u.username === username);
      if (!user || !(await bcrypt.compare(password, user.password))) {
        callback({ success: false, error: "Invalid credentials" });
        return;
      }
      const token = jwt.sign({ username: user.username }, JWT_SECRET, {
        expiresIn: "1h",
      });

      // Устанавливаем cookie через HTTP-only (для REST файлов)
      socket.emit("setCookie", { token });

      authenticatedUser = { username };
      socket.user = authenticatedUser;
      callback({ success: true, token });
      console.log(`User ${username} logged in`);
    } catch (err) {
      callback({ success: false, error: err.message });
    }
  });

  // Событие register
  socket.on("register", async (credentials, callback) => {
    try {
      const { username, password } = credentials;
      if (!username || !password) {
        callback({
          success: false,
          error: "Username and password are required",
        });
        return;
      }
      const existingUser = users.find((u) => u.username === username);
      if (existingUser) {
        callback({ success: false, error: "Username already exists" });
        return;
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      users.push({ username, password: hashedPassword });
      const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: "1h" });

      // Устанавливаем cookie через событие
      socket.emit("setCookie", { token });

      authenticatedUser = { username };
      socket.user = authenticatedUser;
      callback({ success: true, token });
      console.log(`User ${username} registered`);
    } catch (err) {
      callback({ success: false, error: err.message });
    }
  });

  // Защищенные события (требуют аутентификации)
  const requireAuth = (eventName) => {
    socket.on(eventName, (data, callback) => {
      if (!socket.user) {
        callback({ success: false, error: "Authentication required" });
        return;
      }
      // Продолжаем обработку
    });
  };

  socket.on("getTasks", (filters, callback) => {
    if (!socket.user) {
      callback({ success: false, error: "Authentication required" });
      return;
    }

    let filteredTasks = tasks;

    if (filters.status === "favorites") {
      filteredTasks = filteredTasks.filter((task) => task.isFavorite);
    } else if (filters.status && filters.status !== "all") {
      filteredTasks = filteredTasks.filter(
        (task) => task.status === filters.status
      );
    }

    if (filters.startDate && filters.endDate) {
      filteredTasks = filteredTasks.filter((task) => {
        if (!task.dueDate) return false;
        const taskDate = new Date(task.dueDate);
        return (
          taskDate >= new Date(filters.startDate) &&
          taskDate <= new Date(filters.endDate)
        );
      });
    }

    if (filters.search) {
      filteredTasks = filteredTasks.filter((task) =>
        task.title.toLowerCase().includes(filters.search.toLowerCase())
      );
    }

    callback(filteredTasks);
  });

  socket.on("createTask", (taskData, callback) => {
    if (!socket.user) {
      callback({ success: false, error: "Authentication required" });
      return;
    }
    if (!taskData.title) {
      callback({ success: false, error: "Название задачи обязательно" });
      return;
    }
    const newTask = {
      id: taskId++,
      title: taskData.title,
      description: taskData.description || "",
      status: "pending",
      dueDate: taskData.dueDate || null,
      attachments: [],
      isFavorite: false,
    };
    tasks.push(newTask);
    io.emit("taskCreated", newTask);
    callback({ success: true, task: newTask });
  });

  socket.on("updateTask", (taskData, callback) => {
    if (!socket.user) {
      callback({ success: false, error: "Authentication required" });
      return;
    }
    const task = tasks.find((t) => t.id === taskData.id);
    if (!task) {
      callback({ success: false, error: "Задача не найдена" });
      return;
    }
    const { status, dueDate, isFavorite } = taskData;
    if (status !== undefined) task.status = status;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (isFavorite !== undefined) task.isFavorite = isFavorite;
    io.emit("taskUpdated", task);
    callback({ success: true, task });
  });

  socket.on("deleteTask", (id, callback) => {
    if (!socket.user) {
      callback({ success: false, error: "Authentication required" });
      return;
    }
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) {
      callback({ success: false, error: "Задача не найдена" });
      return;
    }
    const deletedTask = tasks.splice(index, 1)[0];
    io.emit("taskDeleted", deletedTask.id);
    callback({ success: true });
  });

  socket.on("getTask", (id, callback) => {
    if (!socket.user) {
      callback({ success: false, error: "Authentication required" });
      return;
    }
    const task = tasks.find((t) => t.id === id);
    if (!task) {
      callback({ success: false, error: "Задача не найдена" });
      return;
    }
    callback({ success: true, task });
  });

  socket.on("disconnect", () => {
    console.log(`Client disconnected: ${socket.id}`);
    if (socket.user) {
      console.log(`User ${socket.user.username} disconnected`);
    }
  });
});

// Запуск сервера
server.listen(port, () => {
  console.log(`Socket.IO сервер запущен на http://localhost:${port}`);
});
