import React, { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import BottomAction from "@/components/BottomAction";
import ModeCard from "@/components/ModeCard";
import ColorLibraryChip from "@/components/ColorLibraryChip";
import { ZoomIn, ZoomOut, RotateCcw, RotateCw, Info, Grid3X3, FlipHorizontal } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getPalettes } from "@/lib/palettes";
import {
  createProject,
  DEFAULT_GRID_SIZE,
  fetchProject,
  normalizeGridSize,
  updateProjectConfig,
} from "@/lib/projects";

const GRID_SIZES = ["29 × 29", "52 × 52", "72 × 72", "104 × 104"];

const COLOR_LIBRARIES = getPalettes();

const Editor = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const routeProjectId = searchParams.get('id');
  const routeStateProjectId = location.state?.projectId;
  const imageUrl = location.state?.imageUrl;
  const localOnly = location.state?.localOnly === true;

  const [projectId, setProjectId] = useState<string | null>(routeProjectId || routeStateProjectId || null);
  const [mode, setMode] = useState<"original" | "chibi">("original");
  const [selectedLibrary, setSelectedLibrary] = useState("mard");
  const [gridSize, setGridSize] = useState(DEFAULT_GRID_SIZE);
  const [loadingProject, setLoadingProject] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // 图片预览变换状态
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  // 拖拽平移状态
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // 解析实际图片 URL（兼容 projectId 加载回来的情况）
  const [displayImageUrl, setDisplayImageUrl] = useState<string | null>(imageUrl || null);

  const MIN_ZOOM = 0.3;
  const MAX_ZOOM = 5;
  const ZOOM_STEP = 0.2;

  const handleZoomIn = useCallback(() => {
    setZoom((z) => Math.min(MAX_ZOOM, parseFloat((z + ZOOM_STEP).toFixed(2))));
  }, []);
  const handleZoomOut = useCallback(() => setZoom(z => Math.max(MIN_ZOOM, parseFloat((z - ZOOM_STEP).toFixed(2)))), []);
  const handleRotateCcw = useCallback(() => setRotation(r => (r - 90 + 360) % 360), []);
  const handleRotateCw = useCallback(() => setRotation(r => (r + 90) % 360), []);
  const handleFlipH = useCallback(() => setFlipH(f => !f), []);
  const handleReset = useCallback(() => { setZoom(1); setRotation(0); setFlipH(false); setOffset({ x: 0, y: 0 }); }, []);

  // 鼠标拖拽平移
  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: offset.x, oy: offset.y };
  };
  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset({ x: dragRef.current.ox + dx, y: dragRef.current.oy + dy });
  }, []);
  const onMouseUp = useCallback(() => { dragRef.current = null; }, []);

  // 触屏拖拽平移
  const touchRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchRef.current = { startX: t.clientX, startY: t.clientY, ox: offset.x, oy: offset.y };
  };
  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchRef.current.startX;
    const dy = t.clientY - touchRef.current.startY;
    setOffset({ x: touchRef.current.ox + dx, y: touchRef.current.oy + dy });
  }, []);
  const onTouchEnd = useCallback(() => { touchRef.current = null; }, []);

  // 滚轮缩放
  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
    setZoom(z => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, parseFloat((z + delta).toFixed(2)))));
  }, []);

  useEffect(() => {
    const loadProject = async () => {
      if (!projectId) return;

      setLoadingProject(true);

      try {
        const data = await fetchProject(projectId);

        if (data) {
          setMode(data.mode === 'chibi' ? 'chibi' : 'original');
          setSelectedLibrary(data.palette_code || 'mard');
          setGridSize(normalizeGridSize(data.grid_size));
          // 如果从项目详情进来（无 imageUrl），从数据库恢复
          if (!imageUrl && data.original_image_url) {
            setDisplayImageUrl(data.original_image_url);
          }
        }
      } catch (err) {
        console.error('Error loading project by id:', err);
      } finally {
        setLoadingProject(false);
      }
    };

    loadProject();
  }, [imageUrl, projectId]);

  const saveToDatabase = async () => {
    if (!displayImageUrl) {
      setSaveError("图片URL不存在，无法保存");
      return null;
    }

    setSaving(true);
    setSaveError(null);

    try {
      if (projectId) {
        await updateProjectConfig(projectId, {
          originalImageUrl: displayImageUrl,
          mode,
          paletteCode: selectedLibrary,
          gridSize,
        });
        return projectId;
      } else {
        const newId = await createProject({
          title: `拼豆图纸 ${new Date().toLocaleString()}`,
          originalImageUrl: displayImageUrl,
          mode,
          paletteCode: selectedLibrary,
          gridSize,
        });
        setProjectId(newId);
        return newId;
      }
    } catch (error) {
      console.error('Error saving to database:', error);
      setSaveError("保存失败，请重试");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleGenerate = async () => {
    setSaveError(null);

    if (!displayImageUrl) {
      setSaveError("请先上传或选择图片");
      return;
    }

    if (mode === "chibi") {
      setSaveError("当前 MVP 先支持原图转拼豆。Q版模式下一阶段会接入 AIGC 生成，请先切换到原图模式体验。");
      return;
    }

    if (!selectedLibrary) {
      setSaveError("请选择拼豆色库");
      return;
    }

    if (!gridSize) {
      setSaveError("请选择网格尺寸");
      return;
    }

    console.log('[Editor] handleGenerate called with:', {
      displayImageUrl: displayImageUrl.substring(0, 30) + '...',
      projectId,
      mode,
      selectedLibrary,
      gridSize,
      localOnly,
    });

    let id = projectId;
    if (!localOnly) {
      console.log('[Editor] Saving to database before generation...');
      id = await saveToDatabase();

      if (!id) {
        console.error('[Editor] saveToDatabase failed, aborting generation');
        return;
      }
      console.log('[Editor] Database save success, got projectId:', id);
    }

    console.log('[Editor] Navigating to /loading with state:', {
      imageUrl: displayImageUrl.substring(0, 30) + '...',
      projectId: id,
      mode,
      paletteCode: selectedLibrary,
      gridSize: normalizeGridSize(gridSize),
      localOnly,
    });

    navigate("/loading", {
      state: {
        imageUrl: displayImageUrl,
        projectId: id,
        mode,
        paletteCode: selectedLibrary,
        gridSize: normalizeGridSize(gridSize),
        localOnly,
      },
    });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <AppHeader title="编辑" showBack backTo="/create" />

      {loadingProject && (
        <div className="px-4 pt-4">
          <div className="text-sm text-muted-foreground">正在加载项目信息...</div>
        </div>
      )}

      <div className="px-4 pt-4 space-y-5">
        {/* Module A: Image Preview */}
        <section className="bg-card rounded-2xl border shadow-sm overflow-hidden">
          {/* 预览容器 */}
          <div
            ref={previewRef}
            className="bg-muted h-64 flex items-center justify-center relative overflow-hidden select-none cursor-grab active:cursor-grabbing"
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            onWheel={onWheel}
          >
            {displayImageUrl ? (
              <>
                {/* 网格背景（透明区域） */}
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage:
                      'linear-gradient(45deg,#ccc 25%,transparent 25%),' +
                      'linear-gradient(-45deg,#ccc 25%,transparent 25%),' +
                      'linear-gradient(45deg,transparent 75%,#ccc 75%),' +
                      'linear-gradient(-45deg,transparent 75%,#ccc 75%)',
                    backgroundSize: '16px 16px',
                    backgroundPosition: '0 0,0 8px,8px -8px,-8px 0',
                  }}
                />
                <img
                  src={displayImageUrl}
                  alt="预览图"
                  draggable={false}
                  onLoad={() => { setImgLoaded(true); setImgError(false); }}
                  onError={() => setImgError(true)}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg) scaleX(${flipH ? -1 : 1})`,
                    transformOrigin: 'center center',
                    transition: dragRef.current ? 'none' : 'transform 0.15s ease',
                    userSelect: 'none',
                    pointerEvents: 'none',
                    opacity: imgLoaded ? 1 : 0,
                  }}
                />
                {/* 加载中占位 */}
                {!imgLoaded && !imgError && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                {/* 加载失败 */}
                {imgError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                    <span className="text-3xl">🖼️</span>
                    <span className="text-xs text-muted-foreground">图片加载失败</span>
                  </div>
                )}
                {/* 缩放比例提示 */}
                {imgLoaded && (
                  <div className="absolute bottom-2 right-2 bg-black/50 text-white text-xs px-2 py-0.5 rounded-full pointer-events-none">
                    {Math.round(zoom * 100)}%
                  </div>
                )}
              </>
            ) : (
              <div className="w-48 h-48 border-2 border-dashed border-primary/40 rounded-lg flex flex-col items-center justify-center gap-2">
                <span className="text-3xl">🖼️</span>
                <span className="text-xs text-muted-foreground">暂无图片预览</span>
              </div>
            )}
          </div>

          {/* 工具栏 */}
          <div className="flex items-center justify-center gap-1 py-2 border-t bg-card">
            <button
              onClick={handleZoomOut}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground disabled:opacity-30"
              title="缩小"
              disabled={zoom <= MIN_ZOOM}
            >
              <ZoomOut className="w-5 h-5" />
            </button>
            <button
              onClick={handleZoomIn}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground disabled:opacity-30"
              title="放大"
              disabled={zoom >= MAX_ZOOM}
            >
              <ZoomIn className="w-5 h-5" />
            </button>
            <div className="w-px h-5 bg-border mx-1" />
            <button
              onClick={handleRotateCcw}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
              title="逆时针旋转"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
            <button
              onClick={handleRotateCw}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
              title="顺时针旋转"
            >
              <RotateCw className="w-5 h-5" />
            </button>
            <button
              onClick={handleFlipH}
              className={`p-2 rounded-lg hover:bg-muted transition-colors ${flipH ? 'text-primary bg-primary/10' : 'text-muted-foreground'}`}
              title="水平翻转"
            >
              <FlipHorizontal className="w-5 h-5" />
            </button>
            <div className="w-px h-5 bg-border mx-1" />
            <button
              onClick={handleReset}
              className="px-3 py-1.5 rounded-lg hover:bg-muted transition-colors text-xs text-muted-foreground font-medium"
              title="重置"
            >
              重置
            </button>
          </div>
          <p className="px-4 pb-3 text-xs text-muted-foreground">
            提示：可拖拽平移、滚轮缩放；尽量保留完整发型、服饰和主体轮廓
          </p>
        </section>

        {/* Module B: Mode */}
        <section>
          <h3 className="font-bold text-foreground mb-3">生成模式</h3>
          <div className="space-y-3">
            <ModeCard
              title="原图转拼豆"
              description="保留原始照片特征与色彩"
              features={["适合风景、物体、宠物等", "色彩还原度高"]}
              selected={mode === "original"}
              onSelect={() => setMode("original")}
            />
            <ModeCard
              title="Q版转拼豆"
              description="自动去除复杂背景，生成像素小人风格"
              features={["发型识别优先级最高", "保留发色、衣着、配饰特征", "优先支持单主体全身图"]}
              selected={mode === "chibi"}
              onSelect={() => setMode("chibi")}
              highlighted
            />
          </div>
        </section>

        {/* Module C: Grid & Library */}
        <section>
          <h3 className="font-bold text-foreground mb-3">图纸参数</h3>
          <div className="bg-card rounded-2xl border shadow-sm p-4">
            <div className="flex items-center gap-3 mb-4">
              <Grid3X3 className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm text-foreground font-medium">网格尺寸</span>
              <div className="ml-auto">
                <Select value={gridSize} onValueChange={setGridSize}>
                  <SelectTrigger className="h-8 w-[120px] text-sm font-bold text-primary border-primary/30">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GRID_SIZES.map((size) => (
                      <SelectItem key={size} value={size}>{size}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <p className="text-sm text-foreground font-medium mb-3">色库选择</p>
              <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
                {COLOR_LIBRARIES.map((lib) => (
                  <ColorLibraryChip
                    key={lib.code}
                    name={lib.name}
                    count={lib.colors.length}
                    selected={selectedLibrary === lib.code}
                    onSelect={() => setSelectedLibrary(lib.code)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Module D: Chibi tips */}
        {mode === "chibi" && (
          <section className="bg-pixel/5 border border-pixel/20 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Info className="w-4 h-4 text-pixel" />
              <h4 className="text-sm font-bold text-foreground">Q版模式说明</h4>
            </div>
            <ul className="space-y-1.5 text-xs text-muted-foreground leading-relaxed">
              <li>• 自动去除复杂背景，仅保留主体</li>
              <li>• 发型识别优先级最高</li>
              <li>• 尽量保留发色、毛色、衣着与配饰</li>
              <li>• 优先支持单主体全身图</li>
            </ul>
          </section>
        )}
      </div>

      {saveError && (
        <div className="px-4 pb-4">
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
            <p className="text-sm text-destructive">{saveError}</p>
          </div>
        </div>
      )}

      <BottomAction onClick={handleGenerate} disabled={saving}>
        {saving ? "保存中..." : "生成拼豆图纸"}
      </BottomAction>
    </div>
  );
};

export default Editor;
