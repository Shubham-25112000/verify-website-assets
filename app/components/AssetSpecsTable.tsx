'use client';

import { TemplateSpecs } from '../lib/templateSpecs';

interface AssetSpecsTableProps {
  specs: TemplateSpecs;
  templateName: string;
}

export default function AssetSpecsTable({ specs, templateName }: AssetSpecsTableProps) {
  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <div className="bg-gray-50 px-6 py-4 border-b">
        <h2 id="specs-table-heading" className="text-xl font-semibold text-black">Asset Specifications</h2>
        <p className="text-gray-600 text-sm mt-1">
          Requirements for {templateName}
        </p>
      </div>

      <div className="overflow-x-auto" role="region" aria-labelledby="specs-table-heading">
        <table className="w-full" role="table">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-4 font-medium text-gray-900">Asset Type</th>
              <th className="text-left p-4 font-medium text-gray-900">Dimensions</th>
              <th className="text-left p-4 font-medium text-gray-900">Formats</th>
              <th className="text-left p-4 font-medium text-gray-900">Max Size</th>
              <th className="text-left p-4 font-medium text-gray-900">Special Requirements</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(specs).map(([assetType, spec], index) => (
              <tr 
                key={assetType} 
                className={`border-b hover:bg-gray-50 ${
                  index % 2 === 0 ? 'bg-white' : 'bg-gray-25'
                }`}
              >
                <td className="p-4">
                  <div className="font-medium text-gray-900">{assetType}</div>
                  {spec.brandSpecific && (
                    <div className="text-sm text-orange-700 font-semibold mt-1 bg-orange-50 px-2 py-1 rounded">
                      {spec.brandSpecific}
                    </div>
                  )}
                </td>
                <td className="p-4">
                  <code className="bg-gray-100 px-2 py-1 rounded text-sm font-mono text-black">
                    {spec.dimensions}
                  </code>
                </td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-1">
                    {spec.formats.map(format => (
                      <span 
                        key={format}
                        className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium"
                      >
                        {format}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="p-4">
                  <span className="text-sm font-semibold text-gray-800">
                    {spec.maxSize}
                  </span>
                </td>
                <td className="p-4">
                  {spec.special ? (
                    <div className="text-sm text-amber-800 bg-amber-100 px-2 py-1 rounded font-medium">
                      {spec.special}
                    </div>
                  ) : (
                    <span className="text-gray-500 text-sm font-medium">None</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-gray-50 px-6 py-4 border-t">
        <div className="text-sm text-gray-700 font-medium">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
            <span>All dimensions must match exactly</span>
          </div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-green-600 rounded-full"></div>
            <span>Files must not exceed maximum size limits</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-amber-600 rounded-full"></div>
            <span>Special requirements are mandatory when specified</span>
          </div>
        </div>
      </div>
    </div>
  );
}