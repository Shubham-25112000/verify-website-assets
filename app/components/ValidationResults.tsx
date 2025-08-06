'use client';

import { useRef } from 'react';
import { UploadedAsset } from './AssetValidatorApp';
import { TemplateType } from '../lib/templateSpecs';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface ValidationResultsProps {
  assets: UploadedAsset[];
  templateType: TemplateType;
}

export default function ValidationResults({ assets, templateType }: ValidationResultsProps) {
  const validAssets = assets.filter(asset => asset.validationResult?.isValid);
  const invalidAssets = assets.filter(asset => !asset.validationResult?.isValid);
  const reportRef = useRef<HTMLDivElement>(null);

  const exportResults = (format: 'json' | 'csv' | 'pdf' = 'json') => {
    const results = {
      template: templateType,
      timestamp: new Date().toISOString(),
      summary: {
        total: assets.length,
        passed: validAssets.length,
        failed: invalidAssets.length,
        warnings: assets.reduce((sum, asset) => sum + (asset.validationResult?.warnings.length || 0), 0)
      },
      assets: assets.map(asset => ({
        filename: asset.file.name,
        assetType: asset.assetType,
        fileSize: asset.file.size,
        isValid: asset.validationResult?.isValid || false,
        errors: asset.validationResult?.errors || [],
        warnings: asset.validationResult?.warnings || [],
        fileInfo: asset.validationResult?.fileInfo || { dimensions: '', format: '', size: '' }
      }))
    };

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(results, null, 2)], { type: 'application/json' });
      downloadFile(blob, `validation-report-${templateType}-${Date.now()}.json`);
    } else if (format === 'csv') {
      const csvContent = generateCSV(results);
      const blob = new Blob([csvContent], { type: 'text/csv' });
      downloadFile(blob, `validation-report-${templateType}-${Date.now()}.csv`);
    } else if (format === 'pdf') {
      generatePDF();
    }
  };

  const generateCSV = (data: {
    assets: Array<{
      filename: string;
      assetType: string;
      fileSize: number;
      isValid: boolean;
      errors: Array<{ message: string }>;
      warnings: Array<{ message: string }>;
      fileInfo: { dimensions?: string; format?: string; size?: string };
    }>;
  }) => {
    const headers = ['Filename', 'Asset Type', 'File Size (bytes)', 'Valid', 'Dimensions', 'Format', 'Size', 'Errors', 'Warnings'];
    const rows = data.assets.map((asset) => [
      asset.filename,
      asset.assetType,
      asset.fileSize,
      asset.isValid ? 'Yes' : 'No',
      asset.fileInfo.dimensions || '',
      asset.fileInfo.format || '',
      asset.fileInfo.size || '',
      asset.errors.map((e) => e.message).join('; '),
      asset.warnings.map((w) => w.message).join('; ')
    ]);

    return [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
  };

  const generatePDF = async () => {
    if (!reportRef.current) return;

    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF();
      
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`validation-report-${templateType}-${Date.now()}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    }
  };

  const downloadFile = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const printResults = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div ref={reportRef} className="bg-white rounded-lg border">
        <div className="flex justify-between items-center p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold">Validation Results</h2>
            <p className="text-gray-700 text-sm mt-1 font-medium">
              Detailed validation report for all uploaded assets
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <button
                onClick={() => exportResults('json')}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download JSON
              </button>
            </div>
            
            <button
              onClick={() => exportResults('csv')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download CSV
            </button>

            <button
              onClick={() => exportResults('pdf')}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              Download PDF
            </button>
            
            <button
              onClick={printResults}
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Print Results
            </button>
          </div>
        </div>

        <div className="p-6">
          {validAssets.length > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-medium text-green-800 mb-4 flex items-center gap-2">
                <span className="text-2xl">✅</span>
                Passed Validation ({validAssets.length})
              </h3>
              <div className="space-y-3">
                {validAssets.map((asset, index) => (
                  <div key={index} className="border border-green-200 bg-green-50 rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-medium text-green-900">
                          {asset.assetType} - {asset.file.name}
                        </h4>
                        <p className="text-green-700 text-sm mt-1">
                          File meets all requirements
                        </p>
                      </div>
                      {asset.preview && (
                        <img
                          src={asset.preview}
                          alt="Preview"
                          className="w-16 h-16 object-cover rounded border"
                        />
                      )}
                    </div>
                    
                    <div className="flex flex-wrap gap-4 mt-3 text-sm">
                      <span className="text-green-700 font-medium">
                        Dimensions: {asset.validationResult?.fileInfo.dimensions} ✓
                      </span>
                      <span className="text-green-700 font-medium">
                        Format: {asset.validationResult?.fileInfo.format} ✓
                      </span>
                      <span className="text-green-700 font-medium">
                        Size: {asset.validationResult?.fileInfo.size} ✓
                      </span>
                      {asset.validationResult?.fileInfo.hasTransparency !== undefined && (
                        <span className="text-green-700 font-medium">
                          Transparency: {asset.validationResult.fileInfo.hasTransparency ? 'Yes' : 'No'} ✓
                        </span>
                      )}
                    </div>

                    {asset.validationResult?.warnings && asset.validationResult.warnings.length > 0 && (
                      <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
                        <h5 className="font-medium text-yellow-800 text-sm">Warnings:</h5>
                        <ul className="text-yellow-700 text-sm mt-1 space-y-1">
                          {asset.validationResult.warnings.map((warning, idx) => (
                            <li key={idx}>• {warning.message}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {invalidAssets.length > 0 && (
            <div>
              <h3 className="text-lg font-medium text-red-800 mb-4 flex items-center gap-2">
                <span className="text-2xl">❌</span>
                Failed Validation ({invalidAssets.length})
              </h3>
              <div className="space-y-4">
                {invalidAssets.map((asset, index) => (
                  <div key={index} className="border border-red-200 bg-red-50 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="font-medium text-red-900">
                          {asset.assetType} - {asset.file.name}
                        </h4>
                      </div>
                      {asset.preview && (
                        <img
                          src={asset.preview}
                          alt="Preview"
                          className="w-16 h-16 object-cover rounded border"
                        />
                      )}
                    </div>

                    {asset.validationResult?.errors && asset.validationResult.errors.length > 0 && (
                      <div className="mb-4">
                        <h5 className="font-medium text-red-800 text-sm mb-2">Errors:</h5>
                        <ul className="space-y-2">
                          {asset.validationResult.errors.map((error, idx) => (
                            <li key={idx} className="text-red-700 text-sm">
                              <span className="font-medium">• {error.message}</span>
                              {error.suggestion && (
                                <div className="ml-4 mt-1 text-red-600">
                                  💡 Suggestion: {error.suggestion}
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="p-3 bg-white border border-red-200 rounded">
                      <h5 className="font-semibold text-gray-900 text-sm mb-2">File Information:</h5>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                        <div>
                          <span className="text-gray-700 font-medium">Dimensions:</span>
                          <span className="ml-1 font-mono text-gray-800">{asset.validationResult?.fileInfo.dimensions || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-gray-700 font-medium">Format:</span>
                          <span className="ml-1 font-mono text-gray-800">{asset.validationResult?.fileInfo.format || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-gray-700 font-medium">Size:</span>
                          <span className="ml-1 font-mono text-gray-800">{asset.validationResult?.fileInfo.size || 'N/A'}</span>
                        </div>
                        {asset.validationResult?.fileInfo.hasTransparency !== undefined && (
                          <div>
                            <span className="text-gray-700 font-medium">Transparency:</span>
                            <span className="ml-1 font-mono text-gray-800">
                              {asset.validationResult.fileInfo.hasTransparency ? 'Yes' : 'No'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}