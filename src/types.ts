export interface Task {
  id: number;
  title: string;
  description: string;
  status: "pending" | "completed";
  dueDate: string | null;
  attachments: string[];
  isFavorite: boolean;
}

export interface Filters {
  status: string;
  startDate: string;
  endDate: string;
  search: string;
}
