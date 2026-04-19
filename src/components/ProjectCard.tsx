import { cn } from "@/lib/utils";
import { Trash2, Eye, Pencil } from "lucide-react";

interface ProjectCardProps {
  thumbnail: string;
  name: string;
  mode: string;
  library: string;
  date: string;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const ProjectCard = ({ thumbnail, name, mode, library, date, onView, onEdit, onDelete }: ProjectCardProps) => {
  return (
    <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
      <div className="flex gap-3 p-3">
        <div className="w-20 h-20 rounded-xl bg-muted overflow-hidden shrink-0">
          <img src={thumbnail} alt={name} className="w-full h-full object-cover" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-foreground truncate">{name}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className={cn(
              "text-xs font-semibold px-2 py-0.5 rounded-full",
              mode.includes("Q版") ? "bg-pixel/15 text-pixel" : "bg-secondary/15 text-secondary"
            )}>
              {mode}
            </span>
            <span className="text-xs text-muted-foreground">{library}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">{date}</p>
        </div>
      </div>
      <div className="flex border-t divide-x">
        <button onClick={onView} className="flex-1 py-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
          <Eye className="w-3.5 h-3.5" /> 查看
        </button>
        <button onClick={onEdit} className="flex-1 py-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
          <Pencil className="w-3.5 h-3.5" /> 编辑
        </button>
        <button onClick={onDelete} className="flex-1 py-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-destructive hover:text-destructive/80 transition-colors">
          <Trash2 className="w-3.5 h-3.5" /> 删除
        </button>
      </div>
    </div>
  );
};

export default ProjectCard;
