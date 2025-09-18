import React from "react";
import { Task } from "../types";

interface TaskDetailsProps {
  task: Task;
  onBack: () => void;
}

const TaskDetails: React.FC<TaskDetailsProps> = ({ task, onBack }) => {
  return (
    <div className="task-details">
      <h1>Подробности задачи #{task.id}</h1>
      <p>
        <strong>Название:</strong> {task.title}
      </p>
      <p>
        <strong>Описание:</strong> {task.description || "Нет описания"}
      </p>
      <p>
        <strong>Статус:</strong>{" "}
        {task.status === "pending" ? "В процессе" : "Завершено"}
      </p>
      <p>
        <strong>Ожидаемая дата завершения:</strong>{" "}
        {task.dueDate || "Не указана"}
      </p>
      <p>
        <strong>Избранное:</strong>{" "}
        <span className={task.isFavorite ? "favorite" : ""}>
          {task.isFavorite ? "★ Да" : "☆ Нет"}
        </span>
      </p>
      <p>
        <strong>Вложения:</strong>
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
          " Нет вложений"
        )}
      </p>
      <button className="back-button" onClick={onBack}>
        Назад
      </button>
    </div>
  );
};

export default TaskDetails;
