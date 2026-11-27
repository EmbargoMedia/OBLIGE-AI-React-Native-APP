const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

// 1. Ensure ajv for ajv-keywords
const schemaAjv = path.join(root, 'node_modules/schema-utils/node_modules/ajv');
const targetAjv = path.join(root, 'node_modules/ajv-keywords/node_modules/ajv');
if (fs.existsSync(schemaAjv) && !fs.existsSync(targetAjv)) {
  fs.mkdirSync(path.join(root, 'node_modules/ajv-keywords/node_modules'), { recursive: true });
  fs.cpSync(schemaAjv, targetAjv, { recursive: true });
}

// 2. Helper to create shim package if not already installed
function ensureShim(pkgName, mainContent, typesContent = '') {
  const pkgDir = path.join(root, 'node_modules', pkgName);
  if (!fs.existsSync(pkgDir)) {
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(
      path.join(pkgDir, 'package.json'),
      JSON.stringify({ name: pkgName, version: '1.0.0', main: 'index.js', types: 'index.d.ts' }, null, 2)
    );
    fs.writeFileSync(path.join(pkgDir, 'index.js'), mainContent);
    if (typesContent) {
      fs.writeFileSync(path.join(pkgDir, 'index.d.ts'), typesContent);
    }
  }
}

// react-native-health-connect shim
ensureShim(
  'react-native-health-connect',
  `const SdkAvailabilityStatus = { SDK_UNAVAILABLE: 1, SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED: 2, SDK_AVAILABLE: 3 };
module.exports = {
  SdkAvailabilityStatus,
  getSdkStatus: async () => SdkAvailabilityStatus.SDK_UNAVAILABLE,
  initialize: async () => false,
  requestPermission: async () => [],
  getGrantedPermissions: async () => [],
  aggregateRecord: async () => ({ COUNT_TOTAL: 0 }),
  readRecords: async () => ({ records: [] }),
  openHealthConnectSettings: () => {},
};`,
  `export declare const SdkAvailabilityStatus: { readonly SDK_UNAVAILABLE: 1; readonly SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED: 2; readonly SDK_AVAILABLE: 3; };
export declare function getSdkStatus(): Promise<number>;
export declare function initialize(): Promise<boolean>;
export declare function requestPermission(permissions: any[]): Promise<any[]>;
export declare function getGrantedPermissions(): Promise<any[]>;
export declare function aggregateRecord(options: any): Promise<any>;
export declare function readRecords(recordType: string, options: any): Promise<{ records: any[]; pageToken?: string }>;
export declare function openHealthConnectSettings(): void;
export type ReadRecordsResult<T extends string> = { records: any[]; pageToken?: string };`
);

// @kingstinct/react-native-healthkit shim
ensureShim(
  '@kingstinct/react-native-healthkit',
  `module.exports = {
  isHealthDataAvailable: async () => false,
  requestAuthorization: async () => {},
  queryStatisticsForQuantity: async () => ({ sumQuantity: { quantity: 0 } }),
  queryCategorySamples: async () => [],
};`,
  `export declare function isHealthDataAvailable(): Promise<boolean>;
export declare function requestAuthorization(options: any): Promise<void>;
export declare function queryStatisticsForQuantity(identifier: string, options: any, filter: any): Promise<any>;
export declare function queryCategorySamples(identifier: string, options: any): Promise<any[]>;`
);

// react-native-nitro-modules shim
ensureShim('react-native-nitro-modules', `module.exports = {};`);
