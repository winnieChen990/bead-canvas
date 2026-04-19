import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import PixelLoader from "@/components/PixelLoader";
import { generateProjectAssets } from "@/lib/generation";
import { saveProjectGeneration } from "@/lib/projects";

const FALLBACK_STEPS = [
  "正在读取原图...",
  "正在像素化拆分网格...",
  "正在匹配拼豆色库...",
  "正在统计色号数量...",
  "正在渲染效果图...",
  "正在渲染拼豆图纸...",
  "正在保存图纸...",
];

const Loading = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { imageUrl, projectId, mode, paletteCode, gridSize, localOnly } = location.state || {};

  const [step, setStep] = useState(0);
  const [steps, setSteps] = useState(FALLBACK_STEPS);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // 前置参数校验
    console.log('[Loading] Validating parameters:', {
      imageUrl: imageUrl ? imageUrl.substring(0, 30) + '...' : null,
      projectId,
      mode,
      paletteCode,
      gridSize,
      localOnly,
    });

    if (!imageUrl) {
      setError("缺少图片 URL，无法生成拼豆图纸。请返回编辑页上传图片后重试。");
      return;
    }

    if (!paletteCode) {
      setError("缺少色库信息，无法生成拼豆图纸。请返回编辑页选择色库后重试。");
      return;
    }

    if (!gridSize) {
      setError("缺少网格尺寸，无法生成拼豆图纸。请返回编辑页选择尺寸后重试。");
      return;
    }

    if (mode === "chibi") {
      setError("当前 MVP 先支持原图转拼豆，Q版生成会在下一阶段接入。");
      return;
    }

    // 校验 projectId 与 localOnly 的一致性
    if (!localOnly && !projectId) {
      setError("项目 ID 缺失，无法保存生成结果。请返回编辑页使用『开始编辑』且已保存到数据库的项目。");
      return;
    }

    let cancelled = false;

    const run = async () => {
      try {
        console.log('[Loading] Starting generateProjectAssets...');
        const result = await generateProjectAssets({
          projectId,
          imageUrl,
          paletteCode,
          gridSize,
          onProgress: (progress) => {
            if (cancelled) return;
            setStep(progress.step - 1);
            setSteps((prev) => {
              if (prev[progress.step - 1] === progress.label) return prev;
              const next = [...prev];
              next[progress.step - 1] = progress.label;
              return next;
            });
          },
        });

        console.log('[Loading] generateProjectAssets complete, result:', {
          gridSize: result.grid?.length,
          statsCount: result.stats?.length,
          hasPatternImageUrl: !!result.patternImageUrl,
        });

        if (projectId && !localOnly) {
          console.log('[Loading] Saving generation result to database for projectId:', projectId);
          try {
            await saveProjectGeneration(
              projectId,
              {
                grid: result.grid,
                stats: result.stats,
                patternImageUrl: result.patternImageUrl,
              },
              {
                palette_code: paletteCode,
                grid_size: gridSize,
                mode,
              }
            );
            console.log('[Loading] Database save success');
          } catch (dbErr) {
            const dbErrorMsg = dbErr instanceof Error ? dbErr.message : String(dbErr);
            console.error('[Loading] Database save failed:', dbErrorMsg);
            // 即使数据库保存失败也允许进入结果页查看本地结果
            console.warn('[Loading] Continuing to result page despite database error');
          }
        } else {
          console.log('[Loading] Skipping database save: projectId=', projectId, 'localOnly=', localOnly);
        }

        if (cancelled) return;

        navigate(projectId && !localOnly ? `/result?id=${projectId}` : "/result", {
          replace: true,
          state: {
            projectId,
            previewUrl: result.previewDataUrl,
            patternUrl: result.patternImageUrl || result.patternDataUrl,
            transientResult: {
              title: "离线生成结果",
              mode,
              paletteCode,
              gridSize,
              stats: result.stats,
              totalBeads: result.totalBeads,
            },
            localOnly,
          },
        });
      } catch (err) {
        console.error("Generate project failed:", err);
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "生成失败，请稍后重试。");
        }
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [gridSize, imageUrl, localOnly, mode, navigate, paletteCode, projectId]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader title="生成中" showBack backTo="/editor" />

      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <div className="mb-10">
          <PixelLoader />
        </div>

        <h2 className="text-xl font-bold text-foreground mb-8">
          {error ? "生成中断" : "正在生成中"}
        </h2>

        {error ? (
          <div className="w-full max-w-sm rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive text-center">
            {error}
          </div>
        ) : (
          <div className="w-full max-w-xs space-y-3">
            {steps.map((s, i) => (
              <div
                key={i}
                className={`flex items-center gap-3 text-sm transition-all duration-300 ${
                  i <= step ? "text-foreground" : "text-muted-foreground/40"
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full transition-colors ${
                    i < step ? "bg-secondary" : i === step ? "bg-primary" : "bg-border"
                  }`}
                />
                {s}
              </div>
            ))}
          </div>
        )}

        <p className="mt-10 text-xs text-muted-foreground text-center">
          {error ? "返回编辑页调整后可以重新生成" : "图片越清晰，拼豆图纸效果越稳定"}
        </p>
      </div>
    </div>
  );
};

export default Loading;
