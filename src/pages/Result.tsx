import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import {
  createPatternDataUrl,
  createPreviewDataUrl,
} from "@/lib/generation";
import {
  fetchProject,
  formatModeLabel,
  normalizeGridSize,
} from "@/lib/projects";
import { getPaletteByCode } from "@/lib/palettes";
import type { ProjectRecord } from "@/types/bead";
import { Download, RefreshCw, FolderOpen } from "lucide-react";

const downloadUrl = (url: string, filename: string) => {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
};

const Result = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const routeProjectId = searchParams.get("id") || location.state?.projectId;
  const localOnly = location.state?.localOnly === true;
  const transientResult = location.state?.transientResult as
    | {
        title: string;
        mode: "original" | "chibi";
        paletteCode: string;
        gridSize: string;
        stats: ProjectRecord["color_stats"];
        totalBeads: number;
      }
    | undefined;

  const [tab, setTab] = useState<"preview" | "pattern">("preview");
  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(location.state?.previewUrl || null);
  const [patternUrl, setPatternUrl] = useState<string | null>(location.state?.patternUrl || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (localOnly) {
      setLoading(false);
      return;
    }

    if (!routeProjectId) {
      setError("未找到生成结果，请返回重新生成。");
      setLoading(false);
      return;
    }

    const loadProject = async () => {
      try {
        const data = await fetchProject(routeProjectId);
        setProject(data);
      } catch (err) {
        console.error("Fetch project failed:", err);
        setError("读取结果失败，请稍后重试。");
      } finally {
        setLoading(false);
      }
    };

    loadProject();
  }, [localOnly, routeProjectId]);

  useEffect(() => {
    if (!project?.pixel_grid_data?.length) return;

    if (!previewUrl) {
      setPreviewUrl(createPreviewDataUrl(project.pixel_grid_data));
    }

    if (!patternUrl && project.color_stats?.length) {
      setPatternUrl(
        project.pattern_image_url ||
          createPatternDataUrl(
            project.pixel_grid_data,
            project.color_stats,
            `${project.title || "拼豆图纸"}`
          )
      );
    }
  }, [patternUrl, previewUrl, project]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-8 flex items-center justify-center">
        <div className="text-muted-foreground">结果加载中...</div>
      </div>
    );
  }

  if (error || (!project && !localOnly)) {
    return (
      <div className="min-h-screen bg-background pb-8 flex flex-col">
        <AppHeader title="生成结果" showBack backTo="/editor" />
        <div className="flex-1 flex items-center justify-center px-4 text-center text-muted-foreground">
          {error || "未找到项目结果"}
        </div>
      </div>
    );
  }

  const stats = (localOnly ? transientResult?.stats : project?.color_stats) || [];
  const totalBeads =
    transientResult?.totalBeads ||
    stats.reduce((sum, item) => sum + item.count, 0) ||
    project?.pixel_grid_data?.length ** 2 ||
    0;
  const paletteCode = localOnly ? transientResult?.paletteCode : project?.palette_code;
  const palette = paletteCode ? getPaletteByCode(paletteCode) : undefined;
  const paletteName = palette?.name || paletteCode || "-";
  const modeLabel = formatModeLabel(localOnly ? transientResult?.mode || "original" : project!.mode);
  const sizeLabel = normalizeGridSize(localOnly ? transientResult?.gridSize : project?.grid_size);
  const resultTitle = localOnly ? transientResult?.title || "离线生成结果" : project!.title;

  return (
    <div className="min-h-screen bg-background pb-6">
      <AppHeader title="生成结果" showBack backTo={localOnly ? "/editor" : `/editor?id=${project!.id}`} />

      <div className="px-4 pt-3 pb-4">
        <div className="flex bg-muted rounded-xl p-1">
          <button
            onClick={() => setTab("preview")}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              tab === "preview"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            成品效果图
          </button>
          <button
            onClick={() => setTab("pattern")}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              tab === "pattern"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground"
            }`}
          >
            拼豆图纸
          </button>
        </div>
      </div>

      {tab === "preview" ? (
        <div className="px-4 space-y-4">
          <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">
            <div className="aspect-square bg-[#f6f7fb] flex items-center justify-center p-4">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="拼豆效果图"
                  className="w-full h-full object-contain rounded-xl shadow-sm"
                />
              ) : (
                <span className="text-sm text-muted-foreground">效果图生成中...</span>
              )}
            </div>
          </div>

          <div className="bg-card rounded-2xl border shadow-sm p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">模式</span>
              <span className="font-medium text-foreground">{modeLabel}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">尺寸</span>
              <span className="font-medium text-foreground">{sizeLabel}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">色库</span>
              <span className="font-medium text-foreground">{paletteName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">使用色数</span>
              <span className="font-medium text-foreground">{stats.length} 色</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">总拼豆数</span>
              <span className="font-medium text-foreground">{totalBeads.toLocaleString()}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={() => previewUrl && downloadUrl(previewUrl, `${resultTitle || "bead-preview"}.png`)}
              disabled={!previewUrl}
              className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> 下载效果图
            </button>
            <div className="flex gap-2.5">
              <button
                onClick={() => navigate(localOnly ? "/create" : `/editor?id=${project!.id}`)}
                className="flex-1 h-11 rounded-xl bg-muted text-foreground font-medium text-sm flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> {localOnly ? "重新上传" : "重新生成"}
              </button>
              {!localOnly && (
                <button
                  onClick={() => navigate(`/project/${project!.id}`)}
                  className="flex-1 h-11 rounded-xl bg-muted text-foreground font-medium text-sm flex items-center justify-center gap-1.5"
                >
                  <FolderOpen className="w-3.5 h-3.5" /> 查看项目
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="px-4 space-y-4">
          <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">
            <div className="p-3">
              <div className="bg-muted rounded-xl p-3 flex justify-center">
                {patternUrl ? (
                  <img
                    src={patternUrl}
                    alt="拼豆图纸"
                    className="w-full h-auto rounded-lg border bg-white"
                  />
                ) : (
                  <span className="text-sm text-muted-foreground py-16">图纸加载中...</span>
                )}
              </div>
            </div>
          </div>

          <div className="bg-card rounded-2xl border shadow-sm p-4">
            <h3 className="font-bold text-foreground mb-3">色号统计</h3>
            {stats.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                {stats.map((stat) => (
                  <div key={stat.code} className="flex items-center gap-2 bg-muted rounded-lg px-2.5 py-2">
                    <div
                      className="w-4 h-4 rounded-sm border border-border/50 shrink-0"
                      style={{ backgroundColor: stat.hex }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">{stat.code}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{stat.name}</div>
                    </div>
                    <span className="text-xs text-muted-foreground ml-auto">× {stat.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">暂无色号统计</div>
            )}
          </div>

          <div className="bg-card rounded-2xl border shadow-sm p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">色库</span>
              <span className="font-medium text-foreground">{paletteName}</span>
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
              <span className="text-muted-foreground">生成模式</span>
              <span className="font-medium text-foreground">{modeLabel}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={() => patternUrl && downloadUrl(patternUrl, `${resultTitle || "bead-pattern"}.png`)}
              disabled={!patternUrl}
              className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> 下载拼豆图纸
            </button>
            <div className="flex gap-2.5">
              <button
                onClick={() => setTab("preview")}
                className="flex-1 h-11 rounded-xl bg-muted text-foreground font-medium text-sm flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> 查看效果图
              </button>
              {!localOnly && (
                <button
                  onClick={() => navigate(`/project/${project!.id}`)}
                  className="flex-1 h-11 rounded-xl bg-muted text-foreground font-medium text-sm flex items-center justify-center gap-1.5"
                >
                  <FolderOpen className="w-3.5 h-3.5" /> 查看项目
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Result;
