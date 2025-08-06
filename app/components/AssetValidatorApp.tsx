'use client';

import { useState, useCallback, useMemo } from 'react';
import { templateSpecs, templateNames, TemplateType } from '../lib/templateSpecs';
import { AssetValidator, ValidationResult } from '../lib/assetValidator';
import { AccessibilityProvider } from './AccessibilityProvider';
import AccessibilityToolbar from './AccessibilityToolbar';
import TemplateSelector from './TemplateSelector';
import AssetSpecsTable from './AssetSpecsTable';
import FileUploader from './FileUploader';
import ValidationResults from './ValidationResults';

export interface UploadedAsset {
  file: File;
  assetType: string;
  validationResult?: ValidationResult;
  preview?: string;
}

function AssetValidatorAppContent() {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('standard');
  const [uploadedAssets, setUploadedAssets] = useState<UploadedAsset[]>([]);
  const [isValidating, setIsValidating] = useState(false);
  const [validationComplete, setValidationComplete] = useState(false);

  const validator = useMemo(() => new AssetValidator(selectedTemplate), [selectedTemplate]);

  const handleTemplateChange = useCallback((templateType: TemplateType) => {
    setSelectedTemplate(templateType);
    setUploadedAssets([]);
    setValidationComplete(false);
  }, []);

  const handleFilesUploaded = useCallback((files: File[], assetType?: string) => {
    const newAssets: UploadedAsset[] = files.map(file => {
      const detectedType = assetType || 
        validator.detectAssetTypeFromFilename(file.name) || 
        'Unknown';
      
      return {
        file,
        assetType: detectedType,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined
      };
    });

    setUploadedAssets(prev => [...prev, ...newAssets]);
    setValidationComplete(false);
  }, [validator]);

  const handleValidateAll = useCallback(async () => {
    setIsValidating(true);
    const specs = templateSpecs[selectedTemplate];
    
    const validatedAssets = await Promise.all(
      uploadedAssets.map(async (asset) => {
        const spec = specs[asset.assetType];
        if (!spec) {
          return {
            ...asset,
            validationResult: {
              isValid: false,
              errors: [{ type: 'unknown', message: `Unknown asset type: ${asset.assetType}` }],
              warnings: [],
              fileInfo: { dimensions: '', format: '', size: '' }
            } as ValidationResult
          };
        }

        const validationResult = await validator.validateFile(asset.file, asset.assetType, spec);
        return { ...asset, validationResult };
      })
    );

    setUploadedAssets(validatedAssets);
    setValidationComplete(true);
    setIsValidating(false);
  }, [uploadedAssets, selectedTemplate, validator]);

  const handleRemoveAsset = useCallback((index: number) => {
    setUploadedAssets(prev => {
      const newAssets = [...prev];
      if (newAssets[index].preview) {
        URL.revokeObjectURL(newAssets[index].preview!);
      }
      newAssets.splice(index, 1);
      return newAssets;
    });
  }, []);

  const handleAssetTypeChange = useCallback((index: number, newAssetType: string) => {
    setUploadedAssets(prev => {
      const newAssets = [...prev];
      newAssets[index] = { ...newAssets[index], assetType: newAssetType, validationResult: undefined };
      return newAssets;
    });
    setValidationComplete(false);
  }, []);

  const getValidationSummary = () => {
    if (!validationComplete || uploadedAssets.length === 0) return null;
    
    const passed = uploadedAssets.filter(asset => asset.validationResult?.isValid).length;
    const failed = uploadedAssets.filter(asset => !asset.validationResult?.isValid).length;
    const warnings = uploadedAssets.reduce((sum, asset) => 
      sum + (asset.validationResult?.warnings.length || 0), 0);

    return { passed, failed, warnings };
  };

  return (
    <>
      <AccessibilityToolbar />
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8">
          <h1 id="main-content" className="text-3xl font-bold text-gray-900 mb-2" tabIndex={-1}>
            Asset Validation for Automotive Templates
          </h1>
          <p className="text-gray-700 font-medium">
            Validate your template assets to ensure they meet all requirements
          </p>
        </header>

      <div className="space-y-8">
        <TemplateSelector
          selectedTemplate={selectedTemplate}
          onTemplateChange={handleTemplateChange}
        />

        <AssetSpecsTable
          specs={templateSpecs[selectedTemplate]}
          templateName={templateNames[selectedTemplate]}
        />

        <FileUploader
          onFilesUploaded={handleFilesUploaded}
          uploadedAssets={uploadedAssets}
          onRemoveAsset={handleRemoveAsset}
          onAssetTypeChange={handleAssetTypeChange}
          availableAssetTypes={Object.keys(templateSpecs[selectedTemplate])}
          templateType={selectedTemplate}
        />

        {uploadedAssets.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <button
              onClick={handleValidateAll}
              disabled={isValidating}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg font-medium transition-colors"
            >
              {isValidating ? 'Validating...' : 'Validate All Assets'}
            </button>

            {validationComplete && (
              <div className="flex-1">
                <ValidationSummary summary={getValidationSummary()} />
              </div>
            )}
          </div>
        )}

        {validationComplete && uploadedAssets.length > 0 && (
          <ValidationResults
            assets={uploadedAssets}
            templateType={selectedTemplate}
          />
        )}
        </div>
      </div>
    </>
  );
}

export default function AssetValidatorApp() {
  return (
    <AccessibilityProvider>
      <AssetValidatorAppContent />
    </AccessibilityProvider>
  );
}

function ValidationSummary({ summary }: { summary: { passed: number; failed: number; warnings: number } | null }) {
  if (!summary) return null;

  return (
    <div className="bg-white rounded-lg border p-4">
      <h3 className="font-semibold mb-2">Validation Summary</h3>
      <div className="flex gap-4 text-sm">
        <span className="text-green-700 font-semibold">✅ {summary.passed} passed</span>
        <span className="text-red-700 font-semibold">❌ {summary.failed} failed</span>
        <span className="text-yellow-700 font-semibold">⚠️ {summary.warnings} warnings</span>
      </div>
    </div>
  );
}