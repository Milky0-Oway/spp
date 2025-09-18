import React, { useState, useEffect } from "react";
import AddTaskForm from "./components/AddTaskForm";
import FilterForm from "./components/FilterForm";
import TaskList from "./components/TaskList";
import TaskDetails from "./components/TaskDetails";
import LoginForm from "./components/LoginForm";
import RegisterForm from "./components/RegisterForm";
import { Task, Filters } from "./types";

const API_BASE = "";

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
  const [showLogin, setShowLogin] = useState<boolean>(true);
  const [showRegister, setShowRegister] = useState<boolean>(false);

  useEffect(() => {
    if (!showLogin && !showRegister) {
      loadTasks(filters);
    }
  }, [filters, showLogin, showRegister]);

  const loadTasks = async (filters: Filters) => {
    try {
      const params = new URLSearchParams(
        Object.entries(filters).filter(([_, v]) => v) as [string, string][]
      );
      const response = await fetch(`/tasks?${params}`, {
        credentials: "include",
      });
      if (response.status === 401) {
        setShowLogin(true);
        setShowRegister(false);
        setError("Необходима аутентификация");
        return;
      }
      if (!response.ok) throw new Error("Ошибка загрузки задач");
      const data: Task[] = await response.json();
      setTasks(data);
      setError("");
    } catch (err) {
      setError((err as Error).message);
      if ((err as Error).message.includes("401")) {
        setShowLogin(true);
        setShowRegister(false);
      }
    }
  };

  const handleAddTask = async (task: {
    title: string;
    description?: string;
    dueDate?: string;
  }) => {
    try {
      const response = await fetch(`/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(task),
        credentials: "include",
      });
      if (response.status === 401) {
        setShowLogin(true);
        setShowRegister(false);
        setError("Необходима аутентификация");
        return;
      }
      if (!response.ok) throw new Error("Ошибка добавления задачи");
      loadTasks(filters);
    } catch (err) {
      setError((err as Error).message);
      if ((err as Error).message.includes("401")) {
        setShowLogin(true);
        setShowRegister(false);
      }
    }
  };

  const handleUpdateTask = async (id: number, updates: Partial<Task>) => {
    try {
      const response = await fetch(`/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
        credentials: "include",
      });
      if (response.status === 401) {
        setShowLogin(true);
        setShowRegister(false);
        setError("Необходима аутентификация");
        return;
      }
      if (!response.ok) throw new Error("Ошибка обновления задачи");
      loadTasks(filters);
    } catch (err) {
      setError((err as Error).message);
      if ((err as Error).message.includes("401")) {
        setShowLogin(true);
        setShowRegister(false);
      }
    }
  };

  const handleToggleFavorite = (id: number, isFavorite: boolean) => {
    handleUpdateTask(id, { isFavorite: !isFavorite });
  };

  const handleDeleteTask = async (id: number) => {
    if (!window.confirm("Удалить задачу?")) return;
    try {
      const response = await fetch(`/tasks/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (response.status === 401) {
        setShowLogin(true);
        setShowRegister(false);
        setError("Необходима аутентификация");
        return;
      }
      if (!response.ok) throw new Error("Ошибка удаления задачи");
      loadTasks(filters);
      if (selectedTask && selectedTask.id === id) setSelectedTask(null);
    } catch (err) {
      setError((err as Error).message);
      if ((err as Error).message.includes("401")) {
        setShowLogin(true);
        setShowRegister(false);
      }
    }
  };

  const handleAttachFile = async (id: number, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await fetch(`/tasks/${id}/attachments`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (response.status === 401) {
        setShowLogin(true);
        setShowRegister(false);
        setError("Необходима аутентификация");
        return;
      }
      if (!response.ok) throw new Error("Ошибка прикрепления файла");
      loadTasks(filters);
      if (selectedTask && selectedTask.id === id) {
        const taskResponse = await fetch(`/tasks/${id}`, {
          credentials: "include",
        });
        if (taskResponse.ok) setSelectedTask(await taskResponse.json());
      }
    } catch (err) {
      setError((err as Error).message);
      if ((err as Error).message.includes("401")) {
        setShowLogin(true);
        setShowRegister(false);
      }
    }
  };

  const handleShowDetails = async (id: number) => {
    try {
      const response = await fetch(`/tasks/${id}`, { credentials: "include" });
      if (response.status === 401) {
        setShowLogin(true);
        setShowRegister(false);
        setError("Необходима аутентификация");
        return;
      }
      if (!response.ok) throw new Error("Задача не найдена");
      const task: Task = await response.json();
      setSelectedTask(task);
    } catch (err) {
      setError((err as Error).message);
      if ((err as Error).message.includes("401")) {
        setShowLogin(true);
        setShowRegister(false);
      }
    }
  };

  const handleLogin = async (credentials: {
    username: string;
    password: string;
  }) => {
    try {
      const response = await fetch(`/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
        credentials: "include",
      });
      if (response.status === 401) {
        setError("Неверные учетные данные");
        return;
      }
      if (!response.ok) throw new Error("Ошибка входа");
      setShowLogin(false);
      setShowRegister(false);
      setError("");
      loadTasks(filters);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleRegister = async (credentials: {
    username: string;
    password: string;
  }) => {
    try {
      const response = await fetch(`/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
        credentials: "include",
      });
      if (response.status === 409) {
        setError("Пользователь с таким именем уже существует");
        return;
      }
      if (!response.ok) throw new Error("Ошибка регистрации");
      setShowLogin(false);
      setShowRegister(false);
      setError("");
      loadTasks(filters);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleLogout = async () => {
    try {
      const response = await fetch(`/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!response.ok) throw new Error("Ошибка при выходе");
      setShowLogin(true);
      setShowRegister(false);
      setError("");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const toggleForm = () => {
    setShowLogin(!showLogin);
    setShowRegister(!showRegister);
    setError("");
  };

  if (showLogin || showRegister) {
    return (
      <div>
        <h1>Система со списком задач</h1>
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

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          padding: "20px",
        }}
      >
        <h1>Система со списком задач</h1>
        <button onClick={handleLogout} style={{ height: "40px" }}>
          Выйти
        </button>
      </div>
      <br />
      <br />
      <br />
      {error && <p className="error">{error}</p>}
      {selectedTask ? (
        <TaskDetails task={selectedTask} onBack={() => setSelectedTask(null)} />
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
      )}
    </div>
  );
};

export default App;
