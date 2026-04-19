import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import BottomAction from "@/components/BottomAction";
import { Camera, ImagePlus, X, RefreshCw, Info } from "lucide-react";
import { uploadImage } from "@/lib/upload";
import { createProject, DEFAULT_GRID_SIZE } from "@/lib/projects";

const Create = () => {
  const navigate = useNavigate();
  const [image, setImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const saveProjectToDatabase = async (): Promise<string | null> => {
    if (!uploadedUrl) {
      console.error('No uploaded URL available');
      return null;
    }

    try {
      return await createProject({
        title: '未命名项目',
        originalImageUrl: uploadedUrl,
        mode: 'original',
        paletteCode: 'mard',
        gridSize: DEFAULT_GRID_SIZE,
      });
    } catch (error) {
      console.error('Error saving project:', error);
      return null;
    }
  };

  const handleStartEditing = async () => {
    if (!image) return;

    if (!uploadedUrl) {
      navigate("/editor", { state: { imageUrl: image, localOnly: true } });
      return;
    }

    setSaving(true);
    const projectId = await saveProjectToDatabase();
    setSaving(false);

    if (projectId) {
      navigate(`/editor?id=${projectId}`, { state: { imageUrl: uploadedUrl, projectId } });
    } else {
      alert('保存项目失败，请重试');
    }
  };

  const uploadImageToSupabase = async (file: File) => {
    setUploading(true);
    setUploadError(null);

    const result = await uploadImage(file);

    if (result.success && result.url) {
      setUploadedUrl(result.url);
      setImage(result.url); // 更新预览为 Supabase URL
    } else {
      setUploadError(result.error || '上传失败，请重试');
      // 回退到本地预览
      const url = URL.createObjectURL(file);
      setImage(url);
    }

    setUploading(false);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 先显示本地预览
      const url = URL.createObjectURL(file);
      setImage(url);
      // 然后上传到 Supabase
      uploadImageToSupabase(file);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <AppHeader title="上传照片" showBack />

      <div className="px-4 pt-6">
        {/* Upload area */}
        {!image ? (
          <div className="rounded-2xl border-2 border-dashed border-border bg-card p-8 flex flex-col items-center justify-center min-h-[280px] mb-6">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <ImagePlus className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground mb-6 text-center">
              选择一张照片开始制作拼豆图纸
            </p>
            <div className="flex gap-3 w-full">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 h-12 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
              >
                <ImagePlus className="w-4 h-4" /> 从相册上传
              </button>
              <button
                onClick={() => cameraInputRef.current?.click()}
                className="flex-1 h-12 rounded-xl bg-card border-2 border-border text-foreground font-semibold text-sm flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" /> 拍照上传
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-6">
            <div className="rounded-2xl overflow-hidden border bg-card shadow-sm mb-3 relative">
              <img src={image} alt="已上传图片" className="w-full h-auto max-h-[400px] object-contain bg-muted" />
              {uploading && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="bg-white rounded-lg p-4 flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span className="text-sm">上传中...</span>
                  </div>
                </div>
              )}
            </div>
            {uploadError && (
              <div className="mb-3 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                <p className="text-sm text-destructive">{uploadError}</p>
              </div>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex-1 h-10 rounded-xl bg-muted text-foreground font-medium text-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" /> 替换图片
              </button>
              <button
                onClick={() => {
                  setImage(null);
                  setUploadedUrl(null);
                  setUploadError(null);
                }}
                disabled={uploading}
                className="h-10 px-4 rounded-xl bg-muted text-destructive font-medium text-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" /> 删除
              </button>
            </div>
          </div>
        )}

        {/* Tips */}
        <div className="rounded-2xl bg-muted p-4 flex gap-3">
          <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-xs text-muted-foreground leading-relaxed">
            <p>• 建议上传单主体、主体清晰的图片</p>
            <p>• Q版模式优先支持单主体全身图</p>
            <p>• 复杂背景会自动去除</p>
          </div>
        </div>

        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
        <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleFile} className="hidden" />
      </div>

      <BottomAction onClick={handleStartEditing} disabled={!image || uploading || saving}>
        {uploading ? "上传中..." : saving ? "保存中..." : uploadedUrl ? "开始编辑" : image ? "离线继续" : "开始编辑"}
      </BottomAction>
    </div>
  );
};

export default Create;
