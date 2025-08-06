'use client';

import { useState, useCallback, useRef, useMemo } from 'react';
import { UploadedAsset } from './AssetValidatorApp';
import { AssetValidator } from '../lib/assetValidator';

interface FileUploaderProps {
  onFilesUploaded: (files: File[], assetType?: string) => void;
  uploadedAssets: UploadedAsset[];
  onRemoveAsset: (index: number) => void;
  onAssetTypeChange: (index: number, newAssetType: string) => void;
  availableAssetTypes: string[];
  templateType: string;
}

export default function FileUploader({
  onFilesUploaded,
  uploadedAssets,
  onRemoveAsset,
  onAssetTypeChange,
  availableAssetTypes,
  templateType
}: FileUploaderProps) {
  const [uploadMode, setUploadMode] = useState<'bulk' | 'individual'>('bulk');
  const [isDragging, setIsDragging] = useState(false);
  const [selectedAssetType, setSelectedAssetType] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bulkInputRef = useRef<HTMLInputElement>(null);
  
  const validator = useMemo(() => new AssetValidator(templateType), [templateType]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFiles = useCallback(async (files: File[]) => {
    const processedFiles: File[] = [];

    for (const file of files) {
      if (file.type === 'application/zip' || file.name.toLowerCase().endsWith('.zip')) {
        try {
          const extractedFiles = await validator.extractZipFiles(file);
          processedFiles.push(...extractedFiles);
        } catch (error) {
          console.error(`Error extracting ZIP file ${file.name}:`, error);
          processedFiles.push(file);
        }
      } else {
        processedFiles.push(file);
      }
    }

    const duplicates = validator.checkForDuplicates(processedFiles);
    if (duplicates.length > 0) {
      const shouldProceed = confirm(
        `Found ${duplicates.length} duplicate files. Do you want to proceed? Duplicates will be skipped.`
      );
      if (!shouldProceed) return;
      
      const uniqueFiles = processedFiles.filter((file, index, arr) => 
        arr.findIndex(f => f.name.toLowerCase() === file.name.toLowerCase()) === index
      );
      onFilesUploaded(uniqueFiles, uploadMode === 'individual' ? selectedAssetType : undefined);
    } else {
      onFilesUploaded(processedFiles, uploadMode === 'individual' ? selectedAssetType : undefined);
    }
  }, [validator, onFilesUploaded, uploadMode, selectedAssetType]);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    setIsProcessing(true);

    try {
      const files = Array.from(e.dataTransfer.files);
      await processFiles(files);
    } catch (error) {
      console.error('Error processing dropped files:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [processFiles]);

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setIsProcessing(true);
      try {
        await processFiles(files);
      } catch (error) {
        console.error('Error processing selected files:', error);
      } finally {
        setIsProcessing(false);
      }
    }
    e.target.value = '';
  }, [processFiles]);


  const openFileDialog = () => {
    if (uploadMode === 'bulk') {
      bulkInputRef.current?.click();
    } else {
      fileInputRef.current?.click();
    }
  };

  return (
    <div className="bg-white rounded-lg border">
      <div className="p-6 border-b">
        <h2 className="text-xl font-semibold mb-4">Upload Assets</h2>
        
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setUploadMode('bulk')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              uploadMode === 'bulk'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Bulk Upload
          </button>
          <button
            onClick={() => setUploadMode('individual')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              uploadMode === 'individual'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Individual Upload
          </button>
        </div>

        {uploadMode === 'individual' && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Asset Type
            </label>
            <select
              value={selectedAssetType}
              onChange={(e) => setSelectedAssetType(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Auto-detect from filename</option>
              {availableAssetTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        )}

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={isProcessing ? undefined : openFileDialog}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isProcessing 
              ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
              : isDragging
              ? 'border-blue-500 bg-blue-50 cursor-pointer'
              : 'border-gray-300 hover:border-gray-400 cursor-pointer'
          }`}
        >
          <div className="space-y-4">
            <div className="text-4xl">
              {isProcessing ? '⏳' : uploadMode === 'bulk' ? '📁' : '🖼️'}
            </div>
            <div>
              <p className="text-lg font-medium text-gray-900">
                {isProcessing 
                  ? 'Processing files...'
                  : uploadMode === 'bulk' 
                  ? 'Drop files or folders here, or click to browse'
                  : 'Drop image files here, or click to browse'
                }
              </p>
              <p className="text-sm text-gray-700 mt-2 font-medium">
                {isProcessing
                  ? 'Extracting ZIP files and detecting asset types'
                  : uploadMode === 'bulk' 
                  ? 'Supports multiple files, folders, and ZIP archives'
                  : 'Upload files one by one with specific asset type selection'
                }
              </p>
            </div>
          </div>

          <input
            ref={bulkInputRef}
            type="file"
            multiple
            accept="image/*,.zip"
            onChange={handleFileSelect}
            className="hidden"
            {...(uploadMode === 'bulk' && { webkitdirectory: '' })}
          />
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      </div>

      {uploadedAssets.length > 0 && (
        <div className="p-6">
          <h3 className="text-lg font-medium mb-4 text-black">
            Uploaded Assets ({uploadedAssets.length})
          </h3>
          
          <div className="space-y-3">
            {uploadedAssets.map((asset, index) => (
              <div key={index} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                {asset.preview && (
                  <img
                    src={asset.preview}
                    alt="Preview"
                    className="w-12 h-12 object-cover rounded border"
                  />
                )}
                
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">
                    {asset.file.name}
                  </p>
                  <p className="text-sm text-gray-700 font-medium">
                    {(asset.file.size / 1024).toFixed(1)} KB
                  </p>
                </div>

                <select
                  value={asset.assetType}
                  onChange={(e) => onAssetTypeChange(index, e.target.value)}
                  className="p-2 border border-gray-300 rounded text-sm text-black focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="Unknown">Unknown</option>
                  {availableAssetTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>

                <button
                  onClick={() => onRemoveAsset(index)}
                  className="text-red-600 hover:text-red-800 p-2"
                  title="Remove asset"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">Upload Tips</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Files are automatically categorized based on filename patterns</li>
              <li>• You can manually adjust the asset type for each file</li>
              <li>• Remove files that aren&apos;t needed before validation</li>
              <li>• Bulk upload supports folders and ZIP files for batch processing</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}