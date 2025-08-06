'use client';

import { useAccessibility } from './AccessibilityProvider';

export default function AccessibilityToolbar() {
  const { highContrast, toggleHighContrast } = useAccessibility();

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-2">
      <div className="container mx-auto flex justify-between items-center">
        <div className="text-sm text-gray-700 font-medium">
          <span className="sr-only">Accessibility options:</span>
          Use Tab to navigate, Space to select, and Enter to activate buttons.
        </div>
        
        <div className="flex items-center gap-4">
          <button
            onClick={toggleHighContrast}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors focus:ring-2 focus:ring-blue-500 focus:outline-none ${
              highContrast
                ? 'bg-gray-900 text-white hover:bg-gray-800'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
            aria-pressed={highContrast}
          >
            {highContrast ? 'Disable' : 'Enable'} High Contrast
          </button>
          
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-blue-600 text-white px-3 py-2 rounded z-50"
          >
            Skip to main content
          </a>
        </div>
      </div>
    </div>
  );
}