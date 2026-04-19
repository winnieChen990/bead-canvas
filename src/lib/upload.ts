import { supabase } from './supabase'

export interface UploadResult {
  success: boolean
  url?: string
  error?: string
}

interface UploadAssetOptions {
  bucket?: string
  folder?: string
  fileName?: string
  contentType?: string
}

const buildFilePath = (
  fileName: string,
  folder: string = 'uploads'
) => `${folder.replace(/^\/+|\/+$/g, '')}/${fileName}`

const createUniqueFileName = (extension?: string) => {
  const suffix = extension ? `.${extension.replace(/^\./, '')}` : ''
  return `${Date.now()}-${Math.random().toString(36).substring(2)}${suffix}`
}

export const uploadAsset = async (
  file: File | Blob,
  options: UploadAssetOptions = {}
): Promise<UploadResult> => {
  const {
    bucket = 'project-images',
    folder = 'uploads',
    fileName,
    contentType,
  } = options

  let filePath = '';

  try {
    const fallbackExt = file.type?.split('/')[1] || undefined
    const resolvedFileName =
      fileName || createUniqueFileName(file instanceof File ? file.name.split('.').pop() : fallbackExt)
    filePath = buildFilePath(resolvedFileName, folder)

    console.log('[uploadAsset] Starting upload:', { bucket, filePath, fileSize: file.size, fileType: file.type });

    const { error } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        contentType: contentType || file.type || undefined,
        upsert: true,
      })

    if (error) {
      console.error('[uploadAsset] Upload failed:', {
        bucket,
        filePath,
        errorName: error.name,
        errorMessage: error.message,
        details: (error as any).details,
      });
      return {
        success: false,
        error: `Upload failed [${error.name}]: ${error.message}`,
      };
    }

    const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(filePath);
    const publicUrl = publicUrlData?.publicUrl;

    if (!publicUrl) {
      console.error('[uploadAsset] Failed to get public URL:', { bucket, filePath });
      return {
        success: false,
        error: 'Failed to get public URL after upload',
      };
    }

    console.log('[uploadAsset] Upload success:', { bucket, filePath, publicUrl });

    return {
      success: true,
      url: publicUrl,
    };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('[uploadAsset] Exception during upload:', { bucket, filePath, error: errorMsg });
    return {
      success: false,
      error: `Upload exception: ${errorMsg}`,
    };
  }
}

/**
 * 上传图片到 Supabase Storage
 * @param file 要上传的文件
 * @param bucket 存储桶名称，默认为 'project-images'
 * @returns 上传结果
 */
export const uploadImage = async (
  file: File,
  bucket: string = 'project-images'
): Promise<UploadResult> => {
  return uploadAsset(file, {
    bucket,
    folder: 'uploads',
    fileName: createUniqueFileName(file.name.split('.').pop()),
  })
}

export const uploadBlob = async (
  blob: Blob,
  fileName: string,
  bucket: string = 'project-images'
): Promise<UploadResult> =>
  uploadAsset(blob, {
    bucket,
    folder: 'generated',
    fileName,
  })
