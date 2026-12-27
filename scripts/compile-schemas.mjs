import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import standaloneCode from 'ajv/dist/standalone/index.js';
import {
  attemptSchema,
  backupSchema,
  projectSchema,
  sectorCasePackageSchema
} from '../src/domain/schemaDefinitions.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ajv = new Ajv({ allErrors: true, code: { esm: true, source: true } });
ajv.addSchema(projectSchema, 'project');
ajv.addSchema(attemptSchema, 'attempt');
ajv.addSchema(backupSchema, 'backup');
ajv.addSchema(sectorCasePackageSchema, 'sectorCases');

const targets = [
  ['project', 'generatedProjectValidator.js'],
  ['attempt', 'generatedAttemptValidator.js'],
  ['backup', 'generatedBackupValidator.js'],
  ['sectorCases', 'generatedSectorCasesValidator.js']
];

for (const [schemaId, fileName] of targets) {
  const generated = standaloneCode(ajv, {
    [`validate${schemaId[0].toUpperCase()}${schemaId.slice(1)}Fn`]: schemaId
  }).replace(
    /const (func\d+) = require\("ajv\/dist\/runtime\/ucs2length"\)\.default;/,
    'import ucs2length from "ajv/dist/runtime/ucs2length.js";\nconst $1 = ucs2length;'
  );
  await writeFile(resolve(root, `src/domain/${fileName}`), `${generated}\n`);
}
