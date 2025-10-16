import React, { useState, useEffect, useRef } from "react";
import io, { Socket } from "socket.io-client";
import AddTaskForm from "./components/AddTaskForm";
import FilterForm from "./components/FilterForm";
import TaskList from "./components/TaskList";
import TaskDetails from "./components/TaskDetails";
import LoginForm from "./components/LoginForm";
import RegisterForm from "./components/RegisterForm";
import { Task, Filters } from "./types";

const SOCKET_SERVER = "http://localhost:3000";

let globalSocket: Socket | null = null;

const App: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filters, setFilters] = useState<Filters>({
    status: "all",
    startDate: "",
    endDate: "",
    search: "",
  });
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [error, setError] = useState<string>("");
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [showLogin, setShowLogin] = useState<boolean>(true);
  const [showRegister, setShowRegister] = useState<boolean>(false);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [token, setToken] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // Подключение без аутентификации
  useEffect(() => {
    connectSocket();

    return () => {
      if (globalSocket) {
        globalSocket.disconnect();
        globalSocket = null;
      }
    };
  }, []);

  const connectSocket = (authToken?: string) => {
    // Отключаем предыдущее соединение
    if (globalSocket && globalSocket.connected) {
      globalSocket.disconnect();
    }

    setIsConnecting(true);

    const options: any = {
      transports: ["websocket", "polling"],
    };

    // Если есть токен, добавляем его для аутентификации
    if (authToken) {
      options.auth = { token: authToken };
    }

    globalSocket = io(SOCKET_SERVER, options);
    socketRef.current = globalSocket;

    globalSocket.on("connect", () => {
      console.log("Connected to server");
      setIsConnecting(false);
      if (authToken) {
        setIsAuthenticated(true);
        loadTasks();
      }
    });

    globalSocket.on("disconnect", () => {
      console.log("Disconnected from server");
      setIsAuthenticated(false);
      setIsConnecting(false);
    });

    globalSocket.on("connect_error", (err) => {
      console.error("Connection error:", err);
      setError("Ошибка подключения к серверу: " + err.message);
      setIsConnecting(false);
    });

    // Получаем cookie от сервера
    globalSocket.on("setCookie", (data) => {
      if (data.token) {
        setCookie("token", data.token);
        setToken(data.token);
        // Переподключаемся с токеном для полной аутентификации
        setTimeout(() => {
          globalSocket?.disconnect();
          connectSocket(data.token);
        }, 100);
      }
    });

    // Real-time обновления
    globalSocket.on("taskCreated", (task: Task) => {
      setTasks((prev) => [...prev, task]);
    });

    globalSocket.on("taskUpdated", (task: Task) => {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
      if (selectedTask?.id === task.id) {
        setSelectedTask(task);
      }
    });

    globalSocket.on("taskDeleted", (id: number) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      if (selectedTask?.id === id) {
        setSelectedTask(null);
      }
    });
  };

  const setCookie = (name: string, value: string) => {
    const expires = new Date();
    expires.setTime(expires.getTime() + 24 * 60 * 60 * 1000); // 1 день
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Strict`;
  };

  const getTokenFromCookie = (): string | null => {
    if (typeof document === "undefined") return null;
    const cookies = document.cookie.split("; ");
    const tokenCookie = cookies.find((row) => row.startsWith("token="));
    return tokenCookie ? tokenCookie.split("=")[1] : null;
  };

  const loadTasks = () => {
    if (!globalSocket?.connected || !isAuthenticated) return;

    globalSocket.emit("getTasks", filters, (tasksList: Task[]) => {
      setTasks(tasksList);
      setError("");
    });
  };

  useEffect(() => {
    if (isAuthenticated && !isConnecting) {
      loadTasks();
    }
  }, [filters, isAuthenticated, isConnecting]);

  const handleAddTask = (taskData: {
    title: string;
    description?: string;
    dueDate?: string;
  }) => {
    if (!globalSocket?.connected || !isAuthenticated) {
      setError("Требуется аутентификация");
      return;
    }
    globalSocket.emit("createTask", taskData, (result: any) => {
      if (!result.success) {
        setError(result.error);
      }
    });
  };

  const handleUpdateTask = (id: number, updates: Partial<Task>) => {
    if (!globalSocket?.connected || !isAuthenticated) {
      setError("Требуется аутентификация");
      return;
    }
    globalSocket.emit("updateTask", { id, ...updates }, (result: any) => {
      if (!result.success) {
        setError(result.error);
      }
    });
  };

  const handleToggleFavorite = (id: number, isFavorite: boolean) => {
    handleUpdateTask(id, { isFavorite: !isFavorite });
  };

  const handleDeleteTask = (id: number) => {
    if (!window.confirm("Удалить задачу?")) return;
    if (!globalSocket?.connected || !isAuthenticated) {
      setError("Требуется аутентификация");
      return;
    }
    globalSocket.emit("deleteTask", id, (result: any) => {
      if (!result.success) {
        setError(result.error);
      }
    });
  };

  const handleAttachFile = async (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(
        `http://localhost:3000/tasks/${id}/attachments`,
        {
          method: "POST",
          body: formData,
          credentials: "include",
        }
      );

      if (response.status === 401) {
        setIsAuthenticated(false);
        setShowLogin(true);
        setError("Необходима аутентификация");
        return;
      }

      if (!response.ok) throw new Error("Ошибка прикрепления файла");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleShowDetails = (id: number) => {
    if (!globalSocket?.connected || !isAuthenticated) {
      setError("Требуется аутентификация");
      return;
    }
    globalSocket.emit("getTask", id, (result: any) => {
      if (result.success) {
        setSelectedTask(result.task);
      } else {
        setError(result.error);
      }
    });
  };

  const handleLogin = (credentials: { username: string; password: string }) => {
    setError("");
    if (!globalSocket?.connected) {
      setError("Нет подключения к серверу");
      return;
    }

    globalSocket.emit("login", credentials, (result: any) => {
      if (result.success) {
        setShowLogin(false);
        setShowRegister(false);
        // Аутентификация произойдет после переподключения с токеном
      } else {
        setError(result.error);
      }
    });
  };

  const handleRegister = (credentials: {
    username: string;
    password: string;
  }) => {
    setError("");
    if (!globalSocket?.connected) {
      setError("Нет подключения к серверу");
      return;
    }

    console.log("Register attempt with socket:", globalSocket.connected);
    globalSocket.emit("register", credentials, (result: any) => {
      if (result.success) {
        setShowLogin(false);
        setShowRegister(false);
        // Аутентификация произойдет после переподключения с токеном
      } else {
        setError(result.error);
      }
    });
  };

  const toggleForm = () => {
    setShowLogin(!showLogin);
    setShowRegister(!showRegister);
    setError("");
  };

  // Показываем формы входа/регистрации пока не авторизованы
  if (showLogin || showRegister) {
    return (
      <div>
        <h1>Система со списком задач</h1>
        {isConnecting && <p>Подключение к серверу...</p>}
        {!globalSocket?.connected && <p>Подключение к серверу...</p>}
        {showLogin && <LoginForm onLogin={handleLogin} error={error} />}
        {showRegister && (
          <RegisterForm onRegister={handleRegister} error={error} />
        )}
        <div style={{ textAlign: "center", marginTop: "10px" }}>
          <button onClick={toggleForm}>
            {showLogin ? "Перейти к регистрации" : "Перейти к входу"}
          </button>
        </div>
      </div>
    );
  }

  // Пока подключаемся или не авторизованы
  if (isConnecting || !isAuthenticated) {
    return (
      <div>
        <h1>Система со списком задач</h1>
        {isConnecting && <p>Подключение к серверу...</p>}
        {!isAuthenticated && (
          <p>
            Требуется аутентификация.{" "}
            <button onClick={() => setShowLogin(true)}>Войти</button>
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <h1>Система со списком задач</h1>
      <br />
      <br />
      <br />
      {error && <p className="error">{error}</p>}
      {globalSocket?.connected ? (
        selectedTask ? (
          <TaskDetails
            task={selectedTask}
            onBack={() => setSelectedTask(null)}
          />
        ) : (
          <>
            <AddTaskForm onSubmit={handleAddTask} />
            <br />
            <br />
            <br />
            <h2 style={{ textAlign: "center" }}>Список задач</h2>
            <FilterForm filters={filters} setFilters={setFilters} />
            <TaskList
              tasks={tasks}
              onUpdate={handleUpdateTask}
              onToggleFavorite={handleToggleFavorite}
              onDelete={handleDeleteTask}
              onAttachFile={handleAttachFile}
              onShowDetails={handleShowDetails}
            />
          </>
        )
      ) : (
        <p>
          Нет подключения к серверу.{" "}
          <button onClick={() => window.location.reload()}>
            Перезагрузить
          </button>
        </p>
      )}
    </div>
  );
};

export default App;
