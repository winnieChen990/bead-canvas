import { supabase } from '@/lib/supabase';
import type { BeadCell, ColorStat, ProjectRecord } from '@/types/bead';

export const PROJECTS_TABLE = 'bead-pattern-maker';
export const DEFAULT_GRID_SIZE = '52 × 52';

interface ProjectConfigInput {
  title?: string;
  originalImageUrl: string;
  mode: 'original' | 'chibi';
  paletteCode: string;
  gridSize: string;
}

interface ProjectGenerationInput {
  grid: BeadCell[][];
  stats: ColorStat[];
  patternImageUrl?: string | null;
}

const normalizeProject = (project: ProjectRecord | null): ProjectRecord | null => {
  if (!project) return null;

  return {
    ...project,
    mode: project.mode === 'chibi' ? 'chibi' : 'original',
    grid_size: normalizeGridSize(project.grid_size),
  };
};

export function normalizeGridSize(gridSize?: string | null): string {
  const matched = gridSize?.match(/\d+/)?.[0];
  if (!matched) return DEFAULT_GRID_SIZE;

  return `${matched} × ${matched}`;
}

export function formatModeLabel(mode: string): string {
  return mode === 'chibi' ? 'Q版转拼豆' : '原图转拼豆';
}

export async function fetchProject(projectId: string): Promise<ProjectRecord | null> {
  const { data, error } = await supabase
    .from(PROJECTS_TABLE)
    .select('*')
    .eq('id', projectId)
    .single();

  if (error) {
    throw error;
  }

  return normalizeProject(data as ProjectRecord | null);
}

export async function listProjects(): Promise<ProjectRecord[]> {
  const { data, error } = await supabase
    .from(PROJECTS_TABLE)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data as ProjectRecord[] | null)?.map((item) => normalizeProject(item)!) || [];
}

export async function createProject(input: ProjectConfigInput): Promise<string> {
  const { data, error } = await supabase
    .from(PROJECTS_TABLE)
    .insert([
      {
        title: input.title || '未命名项目',
        original_image_url: input.originalImageUrl,
        mode: input.mode,
        palette_code: input.paletteCode,
        grid_size: normalizeGridSize(input.gridSize),
      },
    ])
    .select('id')
    .single();

  if (error) {
    throw error;
  }

  return data.id as string;
}

export async function updateProjectConfig(
  projectId: string,
  input: Omit<ProjectConfigInput, 'originalImageUrl'> & { originalImageUrl?: string }
): Promise<void> {
  const payload = {
    ...(input.title ? { title: input.title } : {}),
    ...(input.originalImageUrl ? { original_image_url: input.originalImageUrl } : {}),
    mode: input.mode,
    palette_code: input.paletteCode,
    grid_size: normalizeGridSize(input.gridSize),
  };

  const { error } = await supabase
    .from(PROJECTS_TABLE)
    .update(payload)
    .eq('id', projectId);

  if (error) {
    throw error;
  }
}

export async function saveProjectGeneration(
  projectId: string,
  input: ProjectGenerationInput,
  metadata?: { palette_code?: string; grid_size?: string; mode?: string }
): Promise<void> {
  const updatePayload: any = {
    pixel_grid_data: input.grid,
    color_stats: input.stats,
    pattern_image_url: input.patternImageUrl || null,
  };

  // 如果提供了元数据，一并更新确保数据完整性
  if (metadata?.palette_code) {
    updatePayload.palette_code = metadata.palette_code;
  }
  if (metadata?.grid_size) {
    updatePayload.grid_size = metadata.grid_size;
  }
  if (metadata?.mode) {
    updatePayload.mode = metadata.mode;
  }

  console.log('[saveProjectGeneration] Saving for projectId:', projectId, 'payload:', updatePayload);

  const { error } = await supabase
    .from(PROJECTS_TABLE)
    .update(updatePayload)
    .eq('id', projectId);

  if (error) {
    console.error('[saveProjectGeneration] Database error:', {
      projectId,
      errorCode: error.code,
      errorMessage: error.message,
      details: error.details,
    });
    throw new Error(`保存项目生成结果失败 (${error.code}): ${error.message}`);
  }

  console.log('[saveProjectGeneration] Success for projectId:', projectId);
}

export async function deleteProject(projectId: string): Promise<void> {
  const { error } = await supabase
    .from(PROJECTS_TABLE)
    .delete()
    .eq('id', projectId);

  if (error) {
    throw error;
  }
}
