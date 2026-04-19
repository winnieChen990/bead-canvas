import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import ProjectCard from "@/components/ProjectCard";
import { Search } from "lucide-react";
import { deleteProject, formatModeLabel, listProjects } from "@/lib/projects";
import { getPaletteByCode } from "@/lib/palettes";
import type { ProjectRecord } from "@/types/bead";

const FILTERS = ["全部", "原图", "Q版"];

const Projects = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("全部");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setProjects(await listProjects());
    } catch (error) {
      console.error("Error fetching projects:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!confirm("确定要删除这个项目吗？")) return;

    try {
      await deleteProject(id);
      await fetchProjects();
    } catch (error) {
      console.error("Error deleting project:", error);
      alert("删除失败，请重试");
    }
  };

  const filtered = projects.filter((project) => {
    if (filter === "原图" && project.mode !== "original") return false;
    if (filter === "Q版" && project.mode !== "chibi") return false;
    if (search && !project.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("zh-CN");
  };

  return (
    <div className="min-h-screen bg-background pb-8">
      <AppHeader title="我的作品" showBack />

      <div className="px-4 pt-4 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="搜索项目…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-card border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <div className="flex gap-2">
          {FILTERS.map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                filter === item
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-16 text-muted-foreground text-sm">加载中...</div>
          ) : filtered.length > 0 ? (
            filtered.map((project) => (
              <ProjectCard
                key={project.id}
                thumbnail={project.original_image_url}
                name={project.title}
                mode={formatModeLabel(project.mode)}
                library={getPaletteByCode(project.palette_code)?.name || project.palette_code}
                date={formatDate(project.created_at)}
                onView={() => navigate(`/project/${project.id}`)}
                onEdit={() => navigate(`/editor?id=${project.id}`)}
                onDelete={() => handleDeleteProject(project.id)}
              />
            ))
          ) : (
            <div className="text-center py-16 text-muted-foreground text-sm">暂无项目</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Projects;
