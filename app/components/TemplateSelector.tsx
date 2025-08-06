'use client';

import { TemplateType, templateNames } from '../lib/templateSpecs';

interface TemplateSelectorProps {
  selectedTemplate: TemplateType;
  onTemplateChange: (templateType: TemplateType) => void;
}

export default function TemplateSelector({ selectedTemplate, onTemplateChange }: TemplateSelectorProps) {
  return (
    <div className="bg-white rounded-lg border p-6">
      <h2 className="text-xl font-semibold mb-4 text-black">Select Template Type</h2>
      
      <div className="space-y-3">
        {(Object.entries(templateNames) as [TemplateType, string][]).map(([type, name]) => (
          <label
            key={type}
            className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${
              selectedTemplate === type
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="template"
              value={type}
              checked={selectedTemplate === type}
              onChange={(e) => onTemplateChange(e.target.value as TemplateType)}
              className="sr-only"
              aria-describedby={`template-${type}-description`}
            />
            <div className={`w-4 h-4 rounded-full border-2 mr-3 flex-shrink-0 ${
              selectedTemplate === type
                ? 'border-blue-500 bg-blue-500'
                : 'border-gray-300'
            }`}>
              {selectedTemplate === type && (
                <div className="w-full h-full rounded-full bg-white scale-50 transform"></div>
              )}
            </div>
            <div>
              <div className={`font-medium ${
                selectedTemplate === type ? 'text-blue-900' : 'text-gray-900'
              }`}>
                {name}
              </div>
              <div id={`template-${type}-description`} className="text-sm text-gray-700 mt-1">
                {type === 'standard' && 'Standard template for Hyundai, AL, and Mahindra brands'}
                {type === 'vw' && 'Custom template specifically designed for Volkswagen styling'}
              </div>
            </div>
          </label>
        ))}
      </div>

      <div className={`mt-4 p-4 rounded-lg ${
        selectedTemplate === 'standard' 
          ? 'bg-gradient-to-r from-blue-500 to-blue-600' 
          : 'bg-gradient-to-r from-gray-800 to-gray-900'
      }`}>
        <div className="text-white text-center">
          <div className="font-semibold">
            {templateNames[selectedTemplate]}
          </div>
          <div className="text-sm opacity-90 mt-1">
            Active Template Configuration
          </div>
        </div>
      </div>
    </div>
  );
}