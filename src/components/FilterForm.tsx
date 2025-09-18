import React from "react";
import { Filters } from "../types";

interface FilterFormProps {
  filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
}

const FilterForm: React.FC<FilterFormProps> = ({ filters, setFilters }) => {
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFilters({ ...filters, [name]: value });
  };

  return (
    <form onSubmit={(e) => e.preventDefault()} className="filter-form">
      <div className="status-filter">
        <label>
          Фильтр по статусу:
          <select name="status" value={filters.status} onChange={handleChange}>
            <option value="all">Все</option>
            <option value="pending">В процессе</option>
            <option value="completed">Завершено</option>
            <option value="favorites">Избранные</option>
          </select>
        </label>
        <div className="date-filters">
          <label>
            Дата с:
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleChange}
            />
          </label>
          <label>
            Дата по:
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleChange}
            />
          </label>
        </div>
        <label>
          Поиск:
          <input
            type="text"
            name="search"
            value={filters.search}
            onChange={handleChange}
            placeholder="Поиск"
          />
        </label>
      </div>
      <button type="submit">Применить</button>
    </form>
  );
};

export default FilterForm;
