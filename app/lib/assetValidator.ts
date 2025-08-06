import { AssetSpec } from './templateSpecs';
import JSZip from 'jszip';

export interface ValidationResult {
  isValid: boolean;
  errors: Array<{
    type: string;
    message: string;
    suggestion?: string;
  }>;
  warnings: Array<{
    type: string;
    message: string;
  }>;
  fileInfo: {
    dimensions: string;
    format: string;
    size: string;
    hasTransparency?: boolean;
  };
}

export interface ImageDimensions {
  width: number;
  height: number;
}

export class AssetValidator {
  private templateType: string;

  constructor(templateType: string) {
    this.templateType = templateType;
  }

  async validateFile(file: File, assetType: string, specs: AssetSpec): Promise<ValidationResult> {
    const result: ValidationResult = {
      isValid: true,
      errors: [],
      warnings: [],
      fileInfo: {
        dimensions: '',
        format: file.type || this.getFileExtension(file.name).toUpperCase(),
        size: this.formatFileSize(file.size),
      }
    };

    try {
      // Get image dimensions
      const dimensions = await this.getImageDimensions(file);
      result.fileInfo.dimensions = `${dimensions.width}x${dimensions.height}`;

      // Validate dimensions
      const expectedDimensions = this.parseDimensions(specs.dimensions);
      if (dimensions.width !== expectedDimensions.width || dimensions.height !== expectedDimensions.height) {
        result.errors.push({
          type: 'dimensions',
          message: `Expected dimensions: ${specs.dimensions}, Found: ${dimensions.width}x${dimensions.height}`,
          suggestion: `Resize image to exactly ${specs.dimensions} pixels`
        });
        result.isValid = false;
      }

      // Validate file format
      const fileExtension = this.getFileExtension(file.name).toUpperCase();
      if (!specs.formats.includes(fileExtension)) {
        result.errors.push({
          type: 'format',
          message: `Format: ${fileExtension} not supported. Use ${specs.formats.join(', ')}`,
          suggestion: `Convert to ${specs.formats.join(', ')} format`
        });
        result.isValid = false;
      }

      // Validate file size
      const maxSizeBytes = this.parseFileSize(specs.maxSize);
      if (file.size > maxSizeBytes) {
        result.errors.push({
          type: 'fileSize',
          message: `File size: ${this.formatFileSize(file.size)} exceeds limit of ${specs.maxSize}`,
          suggestion: `Compress file to under ${specs.maxSize}`
        });
        result.isValid = false;
      }

      // Check transparency if required
      if (specs.special?.includes('transparent') || specs.special?.includes('Transparent')) {
        const hasTransparency = await this.checkTransparency(file);
        result.fileInfo.hasTransparency = hasTransparency;
        if (!hasTransparency) {
          result.errors.push({
            type: 'transparency',
            message: 'Transparent background required',
            suggestion: 'Use PNG format with transparent background'
          });
          result.isValid = false;
        }
      }

      // Check aspect ratio
      const aspectRatio = dimensions.width / dimensions.height;
      const expectedAspectRatio = expectedDimensions.width / expectedDimensions.height;
      if (Math.abs(aspectRatio - expectedAspectRatio) > 0.01) {
        result.warnings.push({
          type: 'aspectRatio',
          message: 'Aspect ratio may cause distortion if resized'
        });
      }

      // Quality assessment for very small files
      const minSizeForDimensions = (dimensions.width * dimensions.height) / 1000; // Rough estimate
      if (file.size < minSizeForDimensions) {
        result.warnings.push({
          type: 'quality',
          message: 'File may be over-compressed, check image quality'
        });
      }

    } catch {
      result.errors.push({
        type: 'processing',
        message: 'Error processing image file',
        suggestion: 'Ensure file is a valid image'
      });
      result.isValid = false;
    }

    return result;
  }

  private async getImageDimensions(file: File): Promise<ImageDimensions> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };
      
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load image'));
      };
      
      img.src = url;
    });
  }

  private async checkTransparency(file: File): Promise<boolean> {
    if (!file.type.includes('png')) return false;

    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx?.drawImage(img, 0, 0);

        const imageData = ctx?.getImageData(0, 0, canvas.width, canvas.height);
        if (!imageData) {
          URL.revokeObjectURL(url);
          resolve(false);
          return;
        }

        // Check for any transparent pixels
        for (let i = 3; i < imageData.data.length; i += 4) {
          if (imageData.data[i] < 255) {
            URL.revokeObjectURL(url);
            resolve(true);
            return;
          }
        }

        URL.revokeObjectURL(url);
        resolve(false);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(false);
      };

      img.src = url;
    });
  }

  private parseDimensions(dimensions: string): { width: number; height: number } {
    const [width, height] = dimensions.split('x').map(Number);
    return { width, height };
  }

  private parseFileSize(sizeStr: string): number {
    const size = parseInt(sizeStr);
    if (sizeStr.includes('KB')) return size * 1024;
    if (sizeStr.includes('MB')) return size * 1024 * 1024;
    return size;
  }

  private formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)}KB`;
    return `${Math.round(bytes / (1024 * 1024))}MB`;
  }

  private getFileExtension(filename: string): string {
    return filename.split('.').pop()?.toUpperCase() || '';
  }

  generateReport(validationResults: Record<string, ValidationResult>): string {
    const passed = Object.values(validationResults).filter(r => r.isValid).length;
    const failed = Object.values(validationResults).filter(r => !r.isValid).length;
    const warnings = Object.values(validationResults).reduce((sum, r) => sum + r.warnings.length, 0);

    return `Validation Complete: ${passed} passed, ${failed} failed, ${warnings} warnings`;
  }

  detectAssetTypeFromFilename(filename: string): string | null {
    const name = filename.toLowerCase();
    
    if (name.includes('desktop') && name.includes('banner')) return 'Desktop Banner';
    if (name.includes('mobile') && name.includes('banner')) return 'Mobile Banner';
    if (name.includes('favicon')) return 'Favicon';
    if (name.includes('slider')) return 'Slider';
    if (name.includes('logo') && name.includes('mobile')) return 'Logo Header Mobile';
    if (name.includes('logo')) return 'Logo Header';
    if (name.includes('feature')) return 'Feature Section Image';
    if (name.includes('explore') && name.includes('range')) return 'Explore Range Section';
    if (name.includes('offer') && name.includes('icon')) return 'Offer Section Icons';
    
    return null;
  }

  detectAssetTypeFromDimensions(width: number, height: number): string | null {
    const dimension = `${width}x${height}`;
    
    const commonDimensions: Record<string, string> = {
      '1860x720': 'Desktop Banner',
      '1833x697': 'Desktop Banner',
      '1440x1883': 'Mobile Banner',
      '1538x2077': 'Mobile Banner',
      '16x16': 'Favicon',
      '620x322': 'Slider',
      '150x80': 'Logo Header',
      '225x93': 'Logo Header',
      '50x66': 'Logo Header Mobile',
      '100x60': 'Logo Header Mobile',
      '1360x660': 'Feature Section Image',
      '686x228': 'Explore Range Section',
      '375x375': 'Offer Section Icons',
      '404x262': 'Feature Section'
    };
    
    return commonDimensions[dimension] || null;
  }

  async extractZipFiles(zipFile: File): Promise<File[]> {
    try {
      const zip = await JSZip.loadAsync(zipFile);
      const files: File[] = [];

      for (const filename of Object.keys(zip.files)) {
        const zipEntry = zip.files[filename];
        if (!zipEntry.dir && this.isImageFile(filename)) {
          const blob = await zipEntry.async('blob');
          const file = new File([blob], filename, { type: this.getMimeType(filename) });
          files.push(file);
        }
      }

      return files;
    } catch {
      throw new Error('Failed to extract ZIP file');
    }
  }

  private isImageFile(filename: string): boolean {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.ico', '.bmp', '.gif'];
    return imageExtensions.some(ext => filename.toLowerCase().endsWith(ext));
  }

  private getMimeType(filename: string): string {
    const extension = filename.toLowerCase().split('.').pop();
    const mimeTypes: Record<string, string> = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'webp': 'image/webp',
      'ico': 'image/x-icon',
      'bmp': 'image/bmp',
      'gif': 'image/gif'
    };
    return mimeTypes[extension || ''] || 'application/octet-stream';
  }

  checkForDuplicates(files: File[]): Array<{ file: File; duplicates: File[] }> {
    const duplicates: Array<{ file: File; duplicates: File[] }> = [];
    const fileMap = new Map<string, File[]>();

    // Group files by name
    files.forEach(file => {
      const name = file.name.toLowerCase();
      if (!fileMap.has(name)) {
        fileMap.set(name, []);
      }
      fileMap.get(name)!.push(file);
    });

    // Find duplicates
    fileMap.forEach((fileList) => {
      if (fileList.length > 1) {
        duplicates.push({
          file: fileList[0],
          duplicates: fileList.slice(1)
        });
      }
    });

    return duplicates;
  }

  generateOptimizationSuggestions(validationResult: ValidationResult, specs: AssetSpec): string[] {
    const suggestions: string[] = [];

    validationResult.errors.forEach(error => {
      switch (error.type) {
        case 'dimensions':
          suggestions.push(`Use image editing software to resize to exactly ${specs.dimensions} pixels`);
          suggestions.push('Recommended tools: Photoshop, GIMP, or online resizers like Canva');
          break;
        case 'fileSize':
          suggestions.push('Compress the image using tools like TinyPNG, ImageOptim, or Squoosh');
          suggestions.push('Consider reducing image quality slightly to meet size requirements');
          break;
        case 'format':
          suggestions.push(`Convert to ${specs.formats.join(' or ')} format using online converters`);
          suggestions.push('Use "Save for Web" feature in image editors for optimal formats');
          break;
        case 'transparency':
          suggestions.push('Use PNG format and ensure the background is transparent');
          suggestions.push('Remove or make transparent any solid background colors');
          break;
      }
    });

    return [...new Set(suggestions)]; // Remove duplicates
  }

  async batchValidate(files: File[], specs: Record<string, AssetSpec>): Promise<Array<{
    file: File;
    assetType: string;
    validationResult: ValidationResult;
  }>> {
    const results = await Promise.all(
      files.map(async (file) => {
        let assetType = this.detectAssetTypeFromFilename(file.name);
        
        if (!assetType) {
          try {
            const dimensions = await this.getImageDimensions(file);
            assetType = this.detectAssetTypeFromDimensions(dimensions.width, dimensions.height);
          } catch {
            assetType = 'Unknown';
          }
        }

        const spec = specs[assetType || ''];
        const validationResult = spec 
          ? await this.validateFile(file, assetType || '', spec)
          : {
              isValid: false,
              errors: [{ type: 'unknown', message: `Cannot determine asset type for ${file.name}` }],
              warnings: [],
              fileInfo: { dimensions: '', format: '', size: this.formatFileSize(file.size) }
            } as ValidationResult;

        return {
          file,
          assetType: assetType || 'Unknown',
          validationResult
        };
      })
    );

    return results;
  }
}