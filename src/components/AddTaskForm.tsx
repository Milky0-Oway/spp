import React from "react";

interface AddTaskFormProps {
  onSubmit: (task: {
    title: string;
    description?: string;
    dueDate?: string;
  }) => void;
}

const AddTaskForm: React.FC<AddTaskFormProps> = ({ onSubmit }) => {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const task = {
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      dueDate: formData.get("dueDate") as string,
    };
    onSubmit(task);
    e.currentTarget.reset();
  };

  return (
    <form onSubmit={handleSubmit} className="add-form">
      <h2>Добавить задачу</h2>
      <label>
        Название задачи:
        <input type="text" name="title" required />
      </label>
      <label>
        Описание:
        <textarea name="description" rows={4} cols={50} />
      </label>
      <label>
        Ожидаемая дата завершения:
        <input type="date" name="dueDate" />
      </label>
      <button type="submit">Добавить</button>
    </form>
  );
};

export default AddTaskForm;
