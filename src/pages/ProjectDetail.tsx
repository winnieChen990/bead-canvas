import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import AppHeader from "@/components/AppHeader";
import { Download, Pencil, Trash2, Image as ImageIcon } from "lucide-react";
import {
  fetchProject,
  deleteProject as removeProject,
  formatModeLabel,
  normalizeGridSize,
} from "@/lib/projects";
import { getPaletteByCode } from "@/lib/palettes";
import {
  createPatternDataUrl,
  createPreviewDataUrl,
} from "@/lib/generation";
import type { ProjectRecord } from "@/types/bead";

const downloadUrl = (url: string, filename: string) => {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
};

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [patternUrl, setPatternUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const loadProject = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchProject(id);
        setProject(data);
      } catch (err) {
        console.error("Error fetching project:", err);
        setError("获取项目详情失败");
      } finally {
        setLoading(false);
      }
    };

    loadProject();
  }, [id]);

  useEffect(() => {
    if (!project?.pixel_grid_data?.length) return;

    setPreviewUrl(createPreviewDataUrl(project.pixel_grid_data));

    if (project.color_stats?.length) {
      setPatternUrl(
        project.pattern_image_url ||
          createPatternDataUrl(project.pixel_grid_data, project.color_stats, project.title)
      );
    }
  }, [project]);

  const handleDeleteProject = async () => {
    if (!id || !confirm("确定要删除这个项目吗？")) return;

    try {
      await removeProject(id);
      navigate("/projects");
    } catch (err) {
      console.error("Error deleting project:", err);
      alert("删除项目失败，请重试");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-8 flex items-center justify-center">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-background pb-8 flex items-center justify-center px-4">
        <div className="text-center text-muted-foreground">{error || "未找到项目"}</div>
      </div>
    );
  }

  const modeLabel = formatModeLabel(project.mode);
  const formattedGridSize = normalizeGridSize(project.grid_size);
  const createdAtText = new Date(project.created_at).toLocaleString("zh-CN", { hour12: false });
  const paletteName = getPaletteByCode(project.palette_code)?.name || project.palette_code;
  const stats = project.color_stats || [];
  const totalBeads =
    stats.reduce((sum, item) => sum + item.count, 0) ||
    project.pixel_grid_data?.length ** 2 ||
    0;

  return (
    <div className="min-h-screen bg-background pb-8">
      <AppHeader title="项目详情" showBack backTo="/projects" />

      <div className="px-4 pt-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">
            <div className="aspect-square bg-muted flex items-center justify-center">
              {project.original_image_url ? (
                <img src={project.original_image_url} alt="original" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs text-muted-foreground">暂无图片</span>
              )}
            </div>
            <div className="px-3 py-2 text-xs text-center text-muted-foreground font-medium">原始图片</div>
          </div>
          <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">
            <div className="aspect-square bg-muted flex items-center justify-center">
              {previewUrl ? (
                <img src={previewUrl} alt="preview" className="w-full h-full object-contain bg-[#f6f7fb]" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <ImageIcon className="w-5 h-5" />
                  <span className="text-xs">尚未生成效果图</span>
                </div>
              )}
            </div>
            <div className="px-3 py-2 text-xs text-center text-muted-foreground font-medium">拼豆效果图</div>
          </div>
        </div>

        <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">
          <div className="p-3 bg-muted/50">
            {patternUrl ? (
              <img src={patternUrl} alt="pattern" className="w-full h-auto rounded-lg border bg-white" />
            ) : (
              <div className="h-44 flex items-center justify-center text-sm text-muted-foreground">
                尚未生成拼豆图纸
              </div>
            )}
          </div>
          <div className="px-3 py-2 text-xs text-center text-muted-foreground font-medium">拼豆图纸</div>
        </div>

        <div className="bg-card rounded-2xl border shadow-sm p-4 space-y-2.5">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">项目名称</span>
            <span className="font-medium text-foreground">{project.title || "未命名项目"}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">模式</span>
            <span className="font-medium text-foreground">{modeLabel}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">色库</span>
            <span className="font-medium text-foreground">{paletteName}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">尺寸</span>
            <span className="font-medium text-foreground">{formattedGridSize}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">总色数</span>
            <span className="font-medium text-foreground">{stats.length} 色</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">总拼豆数</span>
            <span className="font-medium text-foreground">{totalBeads.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">创建时间</span>
            <span className="font-medium text-foreground">{createdAtText}</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            onClick={() => previewUrl && downloadUrl(previewUrl, `${project.title || "preview"}.png`)}
            disabled={!previewUrl}
            className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> 下载效果图
          </button>
          <button
            onClick={() => patternUrl && downloadUrl(patternUrl, `${project.title || "pattern"}.png`)}
            disabled={!patternUrl}
            className="w-full h-11 rounded-xl bg-muted text-foreground font-medium text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4" /> 下载图纸
          </button>
          <div className="flex gap-2.5">
            <button
              onClick={() => navigate(`/editor?id=${project.id}`)}
              className="flex-1 h-11 rounded-xl bg-muted text-foreground font-medium text-sm flex items-center justify-center gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5" /> 重新编辑
            </button>
            <button
              onClick={handleDeleteProject}
              className="flex-1 h-11 rounded-xl bg-destructive/10 text-destructive font-medium text-sm flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> 删除项目
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetail;
