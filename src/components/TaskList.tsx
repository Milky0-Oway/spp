import React from "react";
import { Task } from "../types";

interface TaskListProps {
  tasks: Task[];
  onUpdate: (id: number, updates: Partial<Task>) => void;
  onToggleFavorite: (id: number, isFavorite: boolean) => void;
  onDelete: (id: number) => void;
  onAttachFile: (id: number, file: File) => void;
  onShowDetails: (id: number) => void;
}

const TaskList: React.FC<TaskListProps> = ({
  tasks,
  onUpdate,
  onToggleFavorite,
  onDelete,
  onAttachFile,
  onShowDetails,
}) => {
  return (
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Название</th>
          <th>Описание</th>
          <th>Статус</th>
          <th>Ожидаемая дата</th>
          <th>Избранное</th>
          <th>Вложения</th>
          <th>Действия</th>
        </tr>
      </thead>
      <tbody>
        {tasks.length === 0 ? (
          <tr>
            <td colSpan={8}>Нет задач</td>
          </tr>
        ) : (
          tasks.map((task) => (
            <tr key={task.id}>
              <td>{task.id}</td>
              <td>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    onShowDetails(task.id);
                  }}
                >
                  {task.title}
                </a>
              </td>
              <td>{task.description || "Нет описания"}</td>
              <td>{task.status === "pending" ? "В процессе" : "Завершено"}</td>
              <td>{task.dueDate || "Не указана"}</td>
              <td>
                <button
                  className="favorite-button"
                  onClick={() => onToggleFavorite(task.id, task.isFavorite)}
                >
                  <span className={task.isFavorite ? "favorite" : ""}>
                    {task.isFavorite ? "★" : "☆"}
                  </span>
                </button>
              </td>
              <td>
                {task.attachments.length > 0 ? (
                  <ul>
                    {task.attachments.map((file) => (
                      <li key={file}>
                        <a href={`/uploads/${file}`} target="_blank">
                          {file}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  "Нет вложений"
                )}
              </td>
              <td style={{ display: "flex", flexDirection: "column" }}>
                <form
                  className="task-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    onUpdate(task.id, {
                      status: formData.get("status") as
                        | "pending"
                        | "completed"
                        | undefined,
                      dueDate: (formData.get("dueDate") as string) || null,
                    });
                  }}
                >
                  <select name="status" defaultValue={task.status}>
                    <option value="pending">В процессе</option>
                    <option value="completed">Завершено</option>
                  </select>
                  <input
                    type="date"
                    name="dueDate"
                    defaultValue={task.dueDate || ""}
                  />
                  <button type="submit">Обновить</button>
                </form>
                <form
                  className="task-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const file = (
                      e.currentTarget.elements.namedItem(
                        "file"
                      ) as HTMLInputElement
                    ).files?.[0];
                    if (file) onAttachFile(task.id, file);
                  }}
                >
                  <input type="file" name="file" />
                  <button type="submit">Прикрепить</button>
                </form>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onDelete(task.id);
                  }}
                >
                  <button type="submit">Удалить</button>
                </form>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
};

export default TaskList;
