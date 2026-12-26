import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import standaloneCode from 'ajv/dist/standalone/index.js';
import {
  attemptSchema,
  backupSchema,
  projectSchema
} from '../src/domain/schemas.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ajv = new Ajv({ allErrors: true, code: { esm: true, source: true } });
ajv.addSchema(projectSchema, 'project');
ajv.addSchema(attemptSchema, 'attempt');
ajv.addSchema(backupSchema, 'backup');

const generated = standaloneCode(ajv, {
  validateProjectFn: 'project',
  validateAttemptFn: 'attempt',
  validateBackupFn: 'backup'
}).replace(
  /const (func\d+) = require\("ajv\/dist\/runtime\/ucs2length"\)\.default;/,
  'import ucs2length from "ajv/dist/runtime/ucs2length.js";\nconst $1 = ucs2length;'
);
await writeFile(resolve(root, 'src/domain/generatedValidators.js'), `${generated}\n`);
