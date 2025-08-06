export interface AssetSpec {
  dimensions: string;
  formats: string[];
  maxSize: string;
  special?: string;
  brandSpecific?: string;
}

export interface TemplateSpecs {
  [assetType: string]: AssetSpec;
}

export const templateSpecs: Record<string, TemplateSpecs> = {
  standard: {
    "Desktop Banner": { 
      dimensions: "1860x720", 
      formats: ["JPG", "PNG", "WEBP"], 
      maxSize: "200KB" 
    },
    "Mobile Banner": { 
      dimensions: "1440x1883", 
      formats: ["JPG", "PNG", "WEBP"], 
      maxSize: "200KB" 
    },
    "Favicon": { 
      dimensions: "16x16", 
      formats: ["PNG", "ICO"], 
      maxSize: "2KB" 
    },
    "Slider": { 
      dimensions: "620x322", 
      formats: ["PNG"], 
      maxSize: "150KB", 
      special: "Transparent background required" 
    },
    "Logo Header": { 
      dimensions: "150x80", 
      formats: ["PNG"], 
      maxSize: "8KB" 
    },
    "Logo Header Mobile": { 
      dimensions: "50x66", 
      formats: ["PNG"], 
      maxSize: "4KB" 
    },
    "Feature Section Image": { 
      dimensions: "1360x660", 
      formats: ["JPG"], 
      maxSize: "150KB", 
      brandSpecific: "Mahindra only" 
    }
  },
  vw: {
    "Desktop Banner": { 
      dimensions: "1833x697", 
      formats: ["JPG", "PNG", "WEBP"], 
      maxSize: "200KB" 
    },
    "Mobile Banner": { 
      dimensions: "1538x2077", 
      formats: ["JPG", "PNG", "WEBP"], 
      maxSize: "200KB" 
    },
    "Explore Range Section": { 
      dimensions: "686x228", 
      formats: ["PNG"], 
      maxSize: "150KB" 
    },
    "Offer Section Icons": { 
      dimensions: "375x375", 
      formats: ["PNG"], 
      maxSize: "50KB", 
      special: "Icon centered with whitespace" 
    },
    "Feature Section": { 
      dimensions: "404x262", 
      formats: ["PNG"], 
      maxSize: "150KB" 
    },
    "Logo Header": { 
      dimensions: "225x93", 
      formats: ["PNG"], 
      maxSize: "8KB" 
    },
    "Logo Header Mobile": { 
      dimensions: "100x60", 
      formats: ["PNG"], 
      maxSize: "4KB" 
    },
    "Favicon": { 
      dimensions: "16x16", 
      formats: ["PNG", "ICO"], 
      maxSize: "2KB" 
    }
  }
};

export type TemplateType = keyof typeof templateSpecs;

export const templateNames: Record<TemplateType, string> = {
  standard: "Standard (Hyundai/AL/Mahindra)",
  vw: "Custom VW Style"
};